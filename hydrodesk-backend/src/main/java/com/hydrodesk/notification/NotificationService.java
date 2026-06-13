package com.hydrodesk.notification;

import com.hydrodesk.dto.NotificationDtos.NotificationLogResponse;
import com.hydrodesk.dto.PagedResponse;
import com.hydrodesk.entity.DomainEnums.NotificationChannel;
import com.hydrodesk.entity.DomainEnums.NotificationStatus;
import com.hydrodesk.entity.NotificationLog;
import com.hydrodesk.exception.BusinessRuleException;
import com.hydrodesk.notification.NotificationEventPublisher.CustomerNotificationEvent;
import com.hydrodesk.notification.WhatsAppNotificationProvider.WhatsAppMessage;
import com.hydrodesk.repository.CustomerRepository;
import com.hydrodesk.repository.JobRepository;
import com.hydrodesk.repository.NotificationLogRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.event.TransactionPhase;

import java.time.Instant;

@Service
public class NotificationService {

    private final NotificationLogRepository logs;
    private final JobRepository jobs;
    private final CustomerRepository customers;
    private final WhatsAppNotificationProvider provider;

    public NotificationService(
            NotificationLogRepository logs,
            JobRepository jobs,
            CustomerRepository customers,
            WhatsAppNotificationProvider provider
    ) {
        this.logs = logs;
        this.jobs = jobs;
        this.customers = customers;
        this.provider = provider;
    }

    @Async
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void handle(CustomerNotificationEvent event) {
        dispatch(event);
    }

    @Transactional(readOnly = true)
    public PagedResponse<NotificationLogResponse> list(NotificationStatus status, int page, int size) {
        PageRequest pageable = PageRequest.of(normalizePage(page), normalizeSize(size));
        var result = status == null
                ? logs.findAllByOrderByLastAttemptAtDescIdDesc(pageable)
                : logs.findByStatusOrderByLastAttemptAtDescIdDesc(status, pageable);
        return PagedResponse.from(result.map(this::toResponse));
    }

    @Transactional
    public NotificationLogResponse retry(Long id) {
        NotificationLog log = logs.findById(id)
                .orElseThrow(() -> new BusinessRuleException("Notification log not found"));
        if (log.getStatus() != NotificationStatus.FAILED) {
            throw new BusinessRuleException("Only failed notifications can be retried");
        }
        sendAndUpdate(log);
        return toResponse(logs.save(log));
    }

    public NotificationLogResponse dispatch(CustomerNotificationEvent event) {
        NotificationLog log = new NotificationLog();
        log.setChannel(NotificationChannel.WHATSAPP);
        log.setEventType(event.eventType());
        log.setRecipientPhone(event.recipientPhone());
        log.setPayloadSummary(truncate(event.payloadSummary(), 1000));
        log.setMessageBody(truncate(event.messageBody(), 2000));
        log.setProvider(provider.providerName());
        if (event.jobId() != null) {
            jobs.findById(event.jobId()).ifPresent(log::setJob);
        }
        if (event.customerId() != null) {
            customers.findById(event.customerId()).ifPresent(log::setCustomer);
        }
        NotificationLog saved = logs.save(log);
        sendAndUpdate(saved);
        return toResponse(logs.save(saved));
    }

    private void sendAndUpdate(NotificationLog log) {
        log.setStatus(NotificationStatus.SENDING);
        log.setAttemptCount(log.getAttemptCount() + 1);
        log.setLastAttemptAt(Instant.now());
        log.setErrorMessage(null);
        try {
            var result = provider.send(new WhatsAppMessage(
                    log.getRecipientPhone(),
                    log.getMessageBody(),
                    log.getEventType().name()
            ));
            log.setProviderMessageId(result.providerMessageId());
            log.setStatus(NotificationStatus.SENT);
        } catch (RuntimeException ex) {
            log.setStatus(NotificationStatus.FAILED);
            log.setErrorMessage(truncate(ex.getMessage(), 1000));
        }
    }

    private NotificationLogResponse toResponse(NotificationLog log) {
        return new NotificationLogResponse(
                log.getId(),
                log.getJob() == null ? null : log.getJob().getId(),
                log.getCustomer() == null ? null : log.getCustomer().getId(),
                log.getChannel(),
                log.getEventType(),
                log.getRecipientPhone(),
                log.getPayloadSummary(),
                log.getProvider(),
                log.getProviderMessageId(),
                log.getStatus(),
                log.getAttemptCount(),
                log.getLastAttemptAt(),
                log.getErrorMessage(),
                log.getCreatedAt(),
                log.getUpdatedAt()
        );
    }

    private int normalizePage(int page) {
        return Math.max(page, 0);
    }

    private int normalizeSize(int size) {
        if (size <= 0) {
            return 20;
        }
        return Math.min(size, 100);
    }

    private String truncate(String value, int length) {
        if (value == null || value.length() <= length) {
            return value;
        }
        return value.substring(0, length);
    }
}
