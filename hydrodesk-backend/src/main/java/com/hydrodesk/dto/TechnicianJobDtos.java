package com.hydrodesk.dto;

import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.DomainEnums.ServiceRequestType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

import java.time.Instant;
import java.util.List;

public final class TechnicianJobDtos {
    private TechnicianJobDtos() {
    }

    public record TechnicianJobSummary(
            Long id,
            Long serviceRequestId,
            Long customerId,
            String customerName,
            String location,
            ServiceRequestType requestType,
            Instant scheduledStart,
            Instant scheduledEnd,
            ServiceRequestStatus status,
            Instant startedAt,
            Instant completedAt
    ) {
    }

    public record TechnicianJobDetail(
            Long id,
            Long serviceRequestId,
            Long customerId,
            String customerName,
            Long installationId,
            String location,
            ServiceRequestType requestType,
            Instant scheduledStart,
            Instant scheduledEnd,
            ServiceRequestStatus status,
            Instant startedAt,
            Instant completedAt,
            String internalNotes,
            String completionNotes,
            List<AttachmentResponse> attachments,
            SignatureResponse signature
    ) {
    }

    public record DocumentationRequest(
            String technicalNotes,
            String materialsUsed
    ) {
    }

    public record AttachmentCreateRequest(
            @NotBlank String type,
            @NotBlank String fileName,
            @NotBlank String contentType,
            @Positive long sizeBytes,
            @NotBlank String storageKey
    ) {
    }

    public record SignatureCreateRequest(
            @NotBlank String signerName,
            @NotBlank String storageKey,
            Instant capturedAt
    ) {
    }

    public record CompleteJobRequest(
            @NotBlank String completionNotes
    ) {
    }

    public record AttachmentResponse(
            Long id,
            Long jobId,
            Long installationId,
            String type,
            String fileName,
            String contentType,
            long sizeBytes,
            String storageKey,
            Long uploadedBy,
            Instant uploadedAt
    ) {
    }

    public record SignatureResponse(
            Long id,
            Long jobId,
            String signerName,
            Instant capturedAt,
            String storageKey
    ) {
    }
}
