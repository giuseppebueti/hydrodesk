package com.hydrodesk.service;

import com.hydrodesk.dto.ReportDtos.InterventionTypeCount;
import com.hydrodesk.dto.ReportDtos.JobProfitability;
import com.hydrodesk.dto.ReportDtos.KpiResponse;
import com.hydrodesk.dto.ReportDtos.MaterialCostLine;
import com.hydrodesk.dto.ReportDtos.ProfitabilityResponse;
import com.hydrodesk.dto.ReportDtos.TeamPerformance;
import com.hydrodesk.dto.ReportDtos.TeamMember;
import com.hydrodesk.dto.ReportDtos.TechnicianWorkload;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.Job;
import com.hydrodesk.entity.TechnicianProfile;
import com.hydrodesk.repository.ReportRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class ReportService {

    private final ReportRepository reports;

    public ReportService(ReportRepository reports) {
        this.reports = reports;
    }

    @Transactional(readOnly = true)
    public KpiResponse kpis(LocalDate from, LocalDate to) {
        DateRange range = normalize(from, to);
        long totalJobs = reports.countJobs(range.fromInstant(), range.toExclusiveInstant(), null);
        long completedJobs = reports.countJobs(range.fromInstant(), range.toExclusiveInstant(), ServiceRequestStatus.COMPLETED);
        long inProgressJobs = reports.countJobs(range.fromInstant(), range.toExclusiveInstant(), ServiceRequestStatus.IN_PROGRESS);
        long emergencyRequests = reports.countEmergencyRequests(range.fromInstant(), range.toExclusiveInstant());
        BigDecimal materialTotal = reports.materialCostTotal(range.fromInstant(), range.toExclusiveInstant());
        List<TechnicianWorkload> workloads = reports.technicianWorkloads(range.fromInstant(), range.toExclusiveInstant());
        List<InterventionTypeCount> interventionTypes = reports.interventionTypes(range.fromInstant(), range.toExclusiveInstant());
        return new KpiResponse(
                range.from(),
                range.to(),
                totalJobs,
                completedJobs,
                inProgressJobs,
                emergencyRequests,
                0,
                BigDecimal.ZERO,
                materialTotal,
                workloads,
                interventionTypes
        );
    }

    @Transactional(readOnly = true)
    public String exportCsv(LocalDate from, LocalDate to) {
        ProfitabilityResponse report = profitability(from, to);
        StringBuilder csv = new StringBuilder("jobId,customer,type,scheduledStart,quotedAmount,materialCost,returnedMaterialCost,netMaterialCost,laborCost,totalCost,margin,loss,team\n");
        report.jobs().forEach(job -> csv
                .append(job.jobId()).append(',')
                .append(escape(job.customerName())).append(',')
                .append(job.type()).append(',')
                .append(job.scheduledStart()).append(',')
                .append(job.quotedAmount()).append(',')
                .append(job.materialCost()).append(',')
                .append(job.returnedMaterialCost()).append(',')
                .append(job.netMaterialCost()).append(',')
                .append(job.laborCost()).append(',')
                .append(job.totalCost()).append(',')
                .append(job.margin()).append(',')
                .append(job.loss()).append(',')
                .append(escape(job.teamName()))
                .append('\n'));
        return csv.toString();
    }

    @Transactional(readOnly = true)
    public ProfitabilityResponse profitability(LocalDate from, LocalDate to) {
        DateRange range = normalize(from, to);
        List<Job> jobs = reports.profitabilityJobs(range.fromInstant(), range.toExclusiveInstant());
        Map<Long, BigDecimal> materialCosts = reports.materialCostsByJob(range.fromInstant(), range.toExclusiveInstant());
        Map<Long, BigDecimal> returnedCosts = reports.returnedMaterialCostsByJob(range.fromInstant(), range.toExclusiveInstant());
        Map<Long, List<MaterialCostLine>> materialLines = reports.materialLinesByJob(range.fromInstant(), range.toExclusiveInstant());
        List<JobProfitability> rows = jobs.stream()
                .map(job -> profitabilityRow(job, materialCosts, returnedCosts, materialLines))
                .toList();
        BigDecimal totalQuoted = rows.stream().map(JobProfitability::quotedAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalCost = rows.stream().map(JobProfitability::totalCost).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalMargin = rows.stream().map(JobProfitability::margin).reduce(BigDecimal.ZERO, BigDecimal::add);
        long lossCount = rows.stream().filter(JobProfitability::loss).count();
        List<TeamPerformance> teamPerformances = teamPerformances(rows);
        return new ProfitabilityResponse(
                range.from(),
                range.to(),
                rows.size(),
                lossCount,
                totalQuoted,
                totalCost,
                totalMargin,
                teamPerformances,
                rows
        );
    }

    private JobProfitability profitabilityRow(
            Job job,
            Map<Long, BigDecimal> materialCosts,
            Map<Long, BigDecimal> returnedCosts,
            Map<Long, List<MaterialCostLine>> materialLines
    ) {
        BigDecimal quoted = amount(job.getQuotedAmount());
        BigDecimal material = amount(materialCosts.get(job.getId()));
        BigDecimal returned = amount(returnedCosts.get(job.getId()));
        BigDecimal netMaterial = material.subtract(returned);
        List<TeamMember> team = teamMembers(job);
        BigDecimal labor = laborCost(job, team);
        BigDecimal totalCost = netMaterial.add(labor);
        BigDecimal margin = quoted.subtract(totalCost);
        String teamName = team.isEmpty()
                ? "-"
                : team.stream().map(member -> member.name() + " (" + member.seniority() + ")").reduce((a, b) -> a + "; " + b).orElse("-");
        return new JobProfitability(
                job.getId(),
                job.getServiceRequest().getId(),
                displayName(job),
                job.getServiceRequest().getType(),
                job.getScheduledStart(),
                job.getCompletedAt(),
                quoted,
                material,
                returned,
                netMaterial,
                labor,
                totalCost,
                margin,
                margin.signum() < 0,
                teamName,
                team,
                materialLines.getOrDefault(job.getId(), List.of())
        );
    }

    private List<TeamMember> teamMembers(Job job) {
        return job.getTechnicians().stream()
                .sorted(Comparator.comparing(TechnicianProfile::getId))
                .map(technician -> new TeamMember(
                        technician.getId(),
                        technician.getUser().getId(),
                        technician.getUser().getDisplayName(),
                        technician.getSeniority(),
                        amount(technician.getDailyCost())
                ))
                .toList();
    }

    private BigDecimal laborCost(Job job, List<TeamMember> team) {
        if (!team.isEmpty() && job.getScheduledStart() != null && job.getScheduledEnd() != null) {
            BigDecimal days = BigDecimal.valueOf(Math.max(1, Math.ceil(Duration.between(job.getScheduledStart(), job.getScheduledEnd()).toHours() / 8.0)));
            BigDecimal dailyTeamCost = team.stream().map(TeamMember::dailyCost).reduce(BigDecimal.ZERO, BigDecimal::add);
            return dailyTeamCost.multiply(days);
        }
        return amount(job.getLaborCostAmount());
    }

    private List<TeamPerformance> teamPerformances(List<JobProfitability> rows) {
        return rows.stream()
                .filter(row -> !row.team().isEmpty())
                .collect(Collectors.groupingBy(this::teamKey, LinkedHashMap::new, Collectors.toList()))
                .entrySet().stream()
                .map(entry -> teamPerformance(entry.getKey(), entry.getValue()))
                .sorted(Comparator.comparing(TeamPerformance::lossCount).thenComparing(TeamPerformance::nearQuoteCount).reversed())
                .toList();
    }

    private TeamPerformance teamPerformance(String teamKey, List<JobProfitability> rows) {
        BigDecimal quoted = rows.stream().map(JobProfitability::quotedAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal cost = rows.stream().map(JobProfitability::totalCost).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal margin = rows.stream().map(JobProfitability::margin).reduce(BigDecimal.ZERO, BigDecimal::add);
        long nearQuote = rows.stream().filter(row -> costRatio(row).compareTo(new BigDecimal("0.90")) >= 0).count();
        long losses = rows.stream().filter(JobProfitability::loss).count();
        BigDecimal averageRatio = rows.isEmpty()
                ? BigDecimal.ZERO
                : rows.stream().map(this::costRatio).reduce(BigDecimal.ZERO, BigDecimal::add)
                        .divide(BigDecimal.valueOf(rows.size()), 4, RoundingMode.HALF_UP);
        JobProfitability first = rows.get(0);
        return new TeamPerformance(teamKey, first.teamName(), rows.size(), nearQuote, losses, quoted, cost, margin, averageRatio, first.team());
    }

    private String teamKey(JobProfitability row) {
        return row.team().stream().map(member -> String.valueOf(member.technicianId())).collect(Collectors.joining("|"));
    }

    private BigDecimal costRatio(JobProfitability row) {
        if (row.quotedAmount().signum() <= 0) {
            return BigDecimal.ZERO;
        }
        return row.totalCost().divide(row.quotedAmount(), 4, RoundingMode.HALF_UP);
    }

    private String displayName(Job job) {
        var customer = job.getServiceRequest().getCustomer();
        return customer.getCompanyName() != null ? customer.getCompanyName() : customer.getFullName();
    }

    private BigDecimal amount(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private DateRange normalize(LocalDate from, LocalDate to) {
        LocalDate normalizedTo = to == null ? LocalDate.now(ZoneOffset.UTC) : to;
        LocalDate normalizedFrom = from == null ? normalizedTo.minusDays(30) : from;
        if (normalizedFrom.isAfter(normalizedTo)) {
            LocalDate swap = normalizedFrom;
            normalizedFrom = normalizedTo;
            normalizedTo = swap;
        }
        return new DateRange(
                normalizedFrom,
                normalizedTo,
                normalizedFrom.atStartOfDay().toInstant(ZoneOffset.UTC),
                normalizedTo.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC)
        );
    }

    private String escape(String value) {
        if (value == null) {
            return "";
        }
        if (value.contains(",") || value.contains("\"") || value.contains("\n")) {
            return "\"" + value.replace("\"", "\"\"") + "\"";
        }
        return value;
    }

    private record DateRange(
            LocalDate from,
            LocalDate to,
            Instant fromInstant,
            Instant toExclusiveInstant
    ) {
    }
}
