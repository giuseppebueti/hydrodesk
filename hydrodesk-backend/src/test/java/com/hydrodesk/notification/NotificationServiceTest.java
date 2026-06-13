package com.hydrodesk.notification;

import com.hydrodesk.entity.DomainEnums.NotificationEventType;
import com.hydrodesk.entity.DomainEnums.NotificationStatus;
import com.hydrodesk.entity.NotificationLog;
import com.hydrodesk.exception.BusinessRuleException;
import com.hydrodesk.notification.NotificationEventPublisher.CustomerNotificationEvent;
import com.hydrodesk.notification.WhatsAppNotificationProvider.WhatsAppMessage;
import com.hydrodesk.notification.WhatsAppNotificationProvider.WhatsAppSendResult;
import com.hydrodesk.repository.CustomerRepository;
import com.hydrodesk.repository.JobRepository;
import com.hydrodesk.repository.NotificationLogRepository;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class NotificationServiceTest {

    private final NotificationLogRepository logs = mock(NotificationLogRepository.class);
    private final JobRepository jobs = mock(JobRepository.class);
    private final CustomerRepository customers = mock(CustomerRepository.class);
    private final WhatsAppNotificationProvider provider = mock(WhatsAppNotificationProvider.class);
    private final NotificationService service = new NotificationService(logs, jobs, customers, provider);

    @Test
    void providerFailureIsCapturedAsRetryableLog() {
        when(provider.providerName()).thenReturn("test-provider");
        when(provider.send(any(WhatsAppMessage.class))).thenThrow(new IllegalStateException("provider unavailable"));
        when(logs.save(any(NotificationLog.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.dispatch(new CustomerNotificationEvent(
                77L,
                10L,
                NotificationEventType.JOB_STARTED,
                "+39021234567",
                "Job 77 started",
                "HydroDesk: started"
        ));

        assertThat(response.status()).isEqualTo(NotificationStatus.FAILED);
        assertThat(response.attemptCount()).isEqualTo(1);
        assertThat(response.errorMessage()).contains("provider unavailable");
    }

    @Test
    void retryFailedNotificationRecordsSecondAttempt() {
        NotificationLog failed = new NotificationLog();
        failed.setEventType(NotificationEventType.JOB_COMPLETED);
        failed.setRecipientPhone("+39021234567");
        failed.setMessageBody("HydroDesk: complete");
        failed.setProvider("test-provider");
        failed.setStatus(NotificationStatus.FAILED);
        failed.setAttemptCount(1);

        when(logs.findById(20L)).thenReturn(Optional.of(failed));
        when(provider.send(any(WhatsAppMessage.class))).thenReturn(new WhatsAppSendResult("msg-20", "accepted"));
        when(logs.save(any(NotificationLog.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.retry(20L);

        assertThat(response.status()).isEqualTo(NotificationStatus.SENT);
        assertThat(response.attemptCount()).isEqualTo(2);
        assertThat(response.providerMessageId()).isEqualTo("msg-20");
    }

    @Test
    void blocksRetryForNonFailedNotification() {
        NotificationLog sent = new NotificationLog();
        sent.setStatus(NotificationStatus.SENT);
        when(logs.findById(20L)).thenReturn(Optional.of(sent));

        assertThatThrownBy(() -> service.retry(20L))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("Only failed notifications");
    }
}
