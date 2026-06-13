package com.hydrodesk.dto;

import com.hydrodesk.entity.DomainEnums.CustomerStatus;
import com.hydrodesk.entity.DomainEnums.CustomerType;
import com.hydrodesk.entity.DomainEnums.InstallationStatus;
import com.hydrodesk.entity.DomainEnums.InstallationType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class CustomerDtos {
    private CustomerDtos() {
    }

    public record CustomerRequest(
            CustomerType type,
            String fullName,
            String companyName,
            String taxCode,
            String vatNumber,
            @NotBlank String phone,
            String whatsappPhone,
            String email,
            String address,
            String notes,
            CustomerStatus status
    ) {
    }

    public record CustomerSummary(
            Long id,
            CustomerType type,
            String fullName,
            String companyName,
            String phone,
            String email,
            String address,
            CustomerStatus status,
            List<String> duplicateWarnings
    ) {
    }

    public record CustomerDetail(
            Long id,
            CustomerType type,
            String fullName,
            String companyName,
            String taxCode,
            String vatNumber,
            String phone,
            String whatsappPhone,
            String email,
            String address,
            String notes,
            CustomerStatus status,
            Instant createdAt,
            Instant updatedAt,
            List<String> duplicateWarnings,
            List<InstallationResponse> installations,
            List<String> serviceHistory
    ) {
    }

    public record InstallationRequest(
            @NotNull Long customerId,
            InstallationType type,
            String brand,
            String model,
            String serialNumber,
            LocalDate installDate,
            LocalDate nextServiceDate,
            String location,
            String notes,
            InstallationStatus status
    ) {
    }

    public record InstallationResponse(
            Long id,
            Long customerId,
            String customerName,
            InstallationType type,
            String brand,
            String model,
            String serialNumber,
            LocalDate installDate,
            LocalDate nextServiceDate,
            String location,
            String notes,
            InstallationStatus status
    ) {
    }
}
