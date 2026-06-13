package com.hydrodesk.dto;

import com.hydrodesk.entity.DomainEnums.ServiceRequestPriority;
import com.hydrodesk.entity.DomainEnums.ServiceRequestSourceChannel;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.DomainEnums.ServiceRequestType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;

public final class ServiceRequestDtos {
    private ServiceRequestDtos() {
    }

    public record ServiceRequestCreate(
            @NotNull Long customerId,
            Long installationId,
            @NotBlank String location,
            @NotNull ServiceRequestType type,
            @NotBlank String description,
            ServiceRequestPriority priority,
            @NotNull ServiceRequestSourceChannel sourceChannel,
            Instant preferredAppointmentAt
    ) {
    }

    public record ServiceRequestResponse(
            Long id,
            Long customerId,
            String customerName,
            Long installationId,
            String location,
            ServiceRequestType type,
            String description,
            ServiceRequestPriority priority,
            ServiceRequestSourceChannel sourceChannel,
            Instant preferredAppointmentAt,
            ServiceRequestStatus status,
            Instant createdAt,
            Instant updatedAt
    ) {
    }

    public record ServiceRequestStatusUpdate(
            @NotNull ServiceRequestStatus status
    ) {
    }
}
