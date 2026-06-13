package com.hydrodesk.controller;

import com.hydrodesk.dto.NotificationDtos.MaintenanceReminderRunResponse;
import com.hydrodesk.dto.NotificationDtos.NotificationLogResponse;
import com.hydrodesk.dto.PagedResponse;
import com.hydrodesk.entity.DomainEnums.NotificationChannel;
import com.hydrodesk.entity.DomainEnums.NotificationEventType;
import com.hydrodesk.entity.DomainEnums.NotificationStatus;
import com.hydrodesk.notification.NotificationEventPublisher;
import com.hydrodesk.notification.NotificationService;
import com.hydrodesk.repository.UserRepository;
import com.hydrodesk.security.HydrodeskPrincipalFactory;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import static org.mockito.ArgumentMatchers.eq;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(NotificationController.class)
@AutoConfigureMockMvc(addFilters = false)
class NotificationControllerTest {

    @Autowired
    MockMvc mvc;

    @MockBean
    NotificationService notifications;

    @MockBean
    NotificationEventPublisher publisher;

    @MockBean
    UserRepository userRepository;

    @MockBean
    JwtDecoder jwtDecoder;

    @MockBean
    HydrodeskPrincipalFactory hydrodeskPrincipalFactory;

    @Test
    void listsNotificationLogs() throws Exception {
        Mockito.when(notifications.list(NotificationStatus.FAILED, 0, 20))
                .thenReturn(new PagedResponse<>(List.of(log()), 0, 20, 1, 1, true, true));

        mvc.perform(get("/api/v1/notifications?status=FAILED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].eventType").value("JOB_COMPLETED"))
                .andExpect(jsonPath("$.content[0].status").value("FAILED"));
    }

    @Test
    void retriesFailedNotification() throws Exception {
        Mockito.when(notifications.retry(12L)).thenReturn(log());

        mvc.perform(post("/api/v1/notifications/12/retry"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.provider").value("dev-stub"));
    }

    @Test
    void queuesDueReminders() throws Exception {
        Mockito.when(publisher.publishDueMaintenanceReminders(eq(LocalDate.parse("2026-06-20")))).thenReturn(3);

        mvc.perform(post("/api/v1/notifications/reminders/due?through=2026-06-20"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.queued").value(3));
    }

    private NotificationLogResponse log() {
        return new NotificationLogResponse(
                12L,
                77L,
                10L,
                NotificationChannel.WHATSAPP,
                NotificationEventType.JOB_COMPLETED,
                "+39021234567",
                "Job 77 completed",
                "dev-stub",
                null,
                NotificationStatus.FAILED,
                1,
                Instant.parse("2026-06-03T08:00:00Z"),
                "provider unavailable",
                Instant.parse("2026-06-03T08:00:00Z"),
                Instant.parse("2026-06-03T08:00:00Z")
        );
    }
}
