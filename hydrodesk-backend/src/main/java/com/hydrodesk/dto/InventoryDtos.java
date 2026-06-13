package com.hydrodesk.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.Instant;

public final class InventoryDtos {
    private InventoryDtos() {
    }

    public record PartCreateRequest(
            @NotBlank String sku,
            @NotBlank String name,
            String description,
            @Min(0) int stockQuantity,
            @Min(0) int minStockThreshold,
            @NotNull @DecimalMin("0.00") BigDecimal unitCost,
            Boolean active
    ) {
    }

    public record PartResponse(
            Long id,
            String sku,
            String name,
            String description,
            int stockQuantity,
            int minStockThreshold,
            BigDecimal unitCost,
            boolean active,
            boolean lowStock
    ) {
    }

    public record MaterialUsageRequest(
            @NotNull Long partId,
            @Min(1) int quantity
    ) {
    }

    public record MaterialReturnRequest(
            @NotNull Long jobMaterialId,
            @Min(1) int quantity
    ) {
    }

    public record JobMaterialResponse(
            Long id,
            Long jobId,
            Long partId,
            String partSku,
            String partName,
            int quantity,
            BigDecimal unitCostSnapshot,
            Long createdBy,
            Instant usedAt
    ) {
    }

    public record JobMaterialReturnResponse(
            Long id,
            Long jobMaterialId,
            int quantity,
            Long createdBy,
            Instant returnedAt
    ) {
    }
}
