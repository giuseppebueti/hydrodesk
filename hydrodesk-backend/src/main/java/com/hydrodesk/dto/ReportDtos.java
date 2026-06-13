package com.hydrodesk.dto;

import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.DomainEnums.ServiceRequestType;
import com.hydrodesk.entity.DomainEnums.TechnicianSeniority;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class ReportDtos {
    private ReportDtos() {
    }

    public record KpiResponse(
            LocalDate from,
            LocalDate to,
            long totalJobs,
            long completedJobs,
            long inProgressJobs,
            long emergencyRequests,
            long unpaidInvoices,
            BigDecimal invoiceTotal,
            BigDecimal materialCostTotal,
            List<TechnicianWorkload> technicianWorkloads,
            List<InterventionTypeCount> interventionTypes
    ) {
    }

    public record ProfitabilityResponse(
            LocalDate from,
            LocalDate to,
            long totalJobs,
            long lossMakingJobs,
            BigDecimal totalQuotedAmount,
            BigDecimal totalCost,
            BigDecimal totalMargin,
            List<TeamPerformance> teamPerformances,
            List<JobProfitability> jobs
    ) {
    }

    public record JobProfitability(
            Long jobId,
            Long serviceRequestId,
            String customerName,
            ServiceRequestType type,
            Instant scheduledStart,
            Instant completedAt,
            BigDecimal quotedAmount,
            BigDecimal materialCost,
            BigDecimal returnedMaterialCost,
            BigDecimal netMaterialCost,
            BigDecimal laborCost,
            BigDecimal totalCost,
            BigDecimal margin,
            boolean loss,
            String teamName,
            List<TeamMember> team,
            List<MaterialCostLine> materialLines
    ) {
    }

    public record MaterialCostLine(
            String partSku,
            String partName,
            int quantity,
            int returnedQuantity,
            BigDecimal unitCostSnapshot,
            BigDecimal grossCost,
            BigDecimal returnedCost,
            BigDecimal netCost
    ) {
    }

    public record TeamPerformance(
            String teamKey,
            String teamName,
            long jobCount,
            long nearQuoteCount,
            long lossCount,
            BigDecimal totalQuotedAmount,
            BigDecimal totalCost,
            BigDecimal totalMargin,
            BigDecimal averageCostRatio,
            List<TeamMember> team
    ) {
    }

    public record TeamMember(
            Long technicianId,
            Long userId,
            String name,
            TechnicianSeniority seniority,
            BigDecimal dailyCost
    ) {
    }

    public record TechnicianWorkload(
            Long technicianId,
            String technicianName,
            long jobCount
    ) {
    }

    public record InterventionTypeCount(
            ServiceRequestType type,
            long count
    ) {
    }

    public record ComplianceEvidenceResponse(
            Long installationId,
            String installationLabel,
            LocalDate nextServiceDate,
            List<ComplianceJobEvidence> jobs
    ) {
    }

    public record ComplianceJobEvidence(
            Long jobId,
            ServiceRequestType requestType,
            ServiceRequestStatus status,
            Instant scheduledStart,
            Instant completedAt,
            String completionNotes,
            List<ComplianceAttachment> attachments,
            ComplianceSignature signature,
            List<ComplianceMaterial> materials
    ) {
    }

    public record ComplianceAttachment(
            Long id,
            String type,
            String fileName,
            String contentType,
            String storageKey,
            Instant uploadedAt
    ) {
    }

    public record ComplianceSignature(
            Long id,
            String signerName,
            Instant capturedAt,
            String storageKey
    ) {
    }

    public record ComplianceMaterial(
            Long id,
            String partSku,
            String partName,
            int quantity,
            BigDecimal unitCostSnapshot,
            Instant usedAt
    ) {
    }
}
