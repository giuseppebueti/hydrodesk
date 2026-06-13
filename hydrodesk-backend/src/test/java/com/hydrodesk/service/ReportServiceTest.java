package com.hydrodesk.service;

import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.DomainEnums.ServiceRequestType;
import com.hydrodesk.entity.Customer;
import com.hydrodesk.entity.Job;
import com.hydrodesk.entity.ServiceRequest;
import com.hydrodesk.repository.ReportRepository;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Map;
import java.util.Set;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ReportServiceTest {

    private final ReportRepository repository = mock(ReportRepository.class);
    private final ReportService service = new ReportService(repository);

    @Test
    void returnsDateFilteredKpis() {
        when(repository.countJobs(any(Instant.class), any(Instant.class), eq(null))).thenReturn(12L);
        when(repository.countJobs(any(Instant.class), any(Instant.class), eq(ServiceRequestStatus.COMPLETED))).thenReturn(8L);
        when(repository.countJobs(any(Instant.class), any(Instant.class), eq(ServiceRequestStatus.IN_PROGRESS))).thenReturn(2L);
        when(repository.countEmergencyRequests(any(Instant.class), any(Instant.class))).thenReturn(3L);
        when(repository.materialCostTotal(any(Instant.class), any(Instant.class))).thenReturn(new BigDecimal("42.50"));
        when(repository.technicianWorkloads(any(Instant.class), any(Instant.class))).thenReturn(List.of());
        when(repository.interventionTypes(any(Instant.class), any(Instant.class))).thenReturn(List.of());

        var response = service.kpis(LocalDate.parse("2026-06-01"), LocalDate.parse("2026-06-03"));

        assertThat(response.totalJobs()).isEqualTo(12);
        assertThat(response.completedJobs()).isEqualTo(8);
        assertThat(response.unpaidInvoices()).isZero();
        assertThat(response.materialCostTotal()).isEqualByComparingTo("42.50");
    }

    @Test
    void exportsCsvMetrics() {
        Job job = profitabilityJob(new BigDecimal("900.00"), new BigDecimal("350.00"));
        when(repository.profitabilityJobs(any(Instant.class), any(Instant.class))).thenReturn(List.of(job));
        when(repository.materialCostsByJob(any(Instant.class), any(Instant.class))).thenReturn(Map.of(77L, new BigDecimal("700.00")));
        when(repository.returnedMaterialCostsByJob(any(Instant.class), any(Instant.class))).thenReturn(Map.of(77L, new BigDecimal("80.00")));
        when(repository.materialLinesByJob(any(Instant.class), any(Instant.class))).thenReturn(Map.of());

        String csv = service.exportCsv(LocalDate.parse("2026-06-01"), LocalDate.parse("2026-06-01"));

        assertThat(csv).contains("jobId,customer,type");
        assertThat(csv).contains("77,Acme Spa,REPAIR");
        assertThat(csv).contains("-70.00,true");
    }

    @Test
    void reportsLossMakingJobsWhenCostsExceedQuote() {
        Job job = profitabilityJob(new BigDecimal("900.00"), new BigDecimal("350.00"));
        when(repository.profitabilityJobs(any(Instant.class), any(Instant.class))).thenReturn(List.of(job));
        when(repository.materialCostsByJob(any(Instant.class), any(Instant.class))).thenReturn(Map.of(77L, new BigDecimal("700.00")));
        when(repository.returnedMaterialCostsByJob(any(Instant.class), any(Instant.class))).thenReturn(Map.of(77L, new BigDecimal("80.00")));
        when(repository.materialLinesByJob(any(Instant.class), any(Instant.class))).thenReturn(Map.of());

        var response = service.profitability(LocalDate.parse("2026-06-01"), LocalDate.parse("2026-06-30"));

        assertThat(response.totalJobs()).isEqualTo(1);
        assertThat(response.lossMakingJobs()).isEqualTo(1);
        assertThat(response.jobs().getFirst().netMaterialCost()).isEqualByComparingTo("620.00");
        assertThat(response.jobs().getFirst().totalCost()).isEqualByComparingTo("970.00");
        assertThat(response.jobs().getFirst().margin()).isEqualByComparingTo("-70.00");
    }

    private Job profitabilityJob(BigDecimal quotedAmount, BigDecimal laborCost) {
        Customer customer = mock(Customer.class);
        when(customer.getCompanyName()).thenReturn("Acme Spa");

        ServiceRequest request = mock(ServiceRequest.class);
        when(request.getId()).thenReturn(12L);
        when(request.getCustomer()).thenReturn(customer);
        when(request.getType()).thenReturn(ServiceRequestType.REPAIR);

        Job job = mock(Job.class);
        when(job.getId()).thenReturn(77L);
        when(job.getServiceRequest()).thenReturn(request);
        when(job.getScheduledStart()).thenReturn(Instant.parse("2026-06-10T09:00:00Z"));
        when(job.getCompletedAt()).thenReturn(Instant.parse("2026-06-10T16:00:00Z"));
        when(job.getQuotedAmount()).thenReturn(quotedAmount);
        when(job.getLaborCostAmount()).thenReturn(laborCost);
        when(job.getTechnicians()).thenReturn(Set.of());
        return job;
    }
}
