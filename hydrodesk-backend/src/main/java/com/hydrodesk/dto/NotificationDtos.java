package com.hydrodesk.dto;

import com.hydrodesk.entity.DomainEnums.NotificationChannel;
import com.hydrodesk.entity.DomainEnums.NotificationEventType;
import com.hydrodesk.entity.DomainEnums.NotificationStatus;

import java.time.Instant;

public final class NotificationDtos {
    private NotificationDtos() {
    }

    public record NotificationLogResponse(
            Long id,
            Long jobId,
            Long customerId,
            NotificationChannel channel,
            NotificationEventType eventType,
            String recipientPhone,
            String payloadSummary,
            String provider,
            String providerMessageId,
            NotificationStatus status,
            int attemptCount,
            Instant lastAttemptAt,
            String errorMessage,
            Instant createdAt,
            Instant updatedAt
    ) {
    }

    public record MaintenanceReminderRunResponse(
            int queued
    ) {
    }
}
