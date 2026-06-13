package com.hydrodesk.dto;

import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.DomainEnums.ServiceRequestType;
import com.hydrodesk.entity.DomainEnums.TechnicianSeniority;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class DispatchDtos {
    private DispatchDtos() {
    }

    public record ScheduleRequest(
            @NotEmpty List<Long> technicianIds,
            @NotNull Instant scheduledStart,
            @NotNull Instant scheduledEnd
    ) {
    }

    public record AssignTechniciansRequest(
            @NotEmpty List<Long> technicianIds
    ) {
    }

    public record JobResponse(
            Long id,
            Long serviceRequestId,
            Long customerId,
            String customerName,
            Long installationId,
            ServiceRequestType requestType,
            List<TechnicianAssignment> technicians,
            Instant scheduledStart,
            Instant scheduledEnd,
            ServiceRequestStatus status
    ) {
    }

    public record TechnicianAssignment(
            Long id,
            String name,
            TechnicianSeniority seniority
    ) {
    }

    public record TechnicianResponse(
            Long id,
            Long userId,
            String name,
            TechnicianSeniority seniority,
            BigDecimal dailyCost,
            boolean active
    ) {
    }
}
