package com.hydrodesk.dto;

import com.hydrodesk.dto.InventoryDtos.MaterialReturnRequest;
import com.hydrodesk.dto.InventoryDtos.MaterialUsageRequest;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.util.List;

public final class JobLifecycleDtos {
    private JobLifecycleDtos() {
    }

    public record JobLifecycleTransitionRequest(
            @NotNull ServiceRequestStatus targetStatus,
            boolean override,
            String completionNotes,
            List<MaterialUsageRequest> materialsUsed,
            List<MaterialReturnRequest> materialsReturned
    ) {
    }

    public record JobLifecycleResponse(
            Long id,
            ServiceRequestStatus previousStatus,
            ServiceRequestStatus currentStatus,
            Instant startedAt,
            Instant completedAt,
            String completionNotes
    ) {
    }
}
