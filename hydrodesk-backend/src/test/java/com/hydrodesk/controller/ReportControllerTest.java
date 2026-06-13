package com.hydrodesk.controller;

import com.hydrodesk.dto.ReportDtos.KpiResponse;
import com.hydrodesk.dto.ReportDtos.JobProfitability;
import com.hydrodesk.dto.ReportDtos.ProfitabilityResponse;
import com.hydrodesk.repository.UserRepository;
import com.hydrodesk.security.HydrodeskPrincipalFactory;
import com.hydrodesk.service.ReportService;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.eq;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ReportController.class)
@AutoConfigureMockMvc(addFilters = false)
class ReportControllerTest {

    @Autowired
    MockMvc mvc;

    @MockBean
    ReportService reportService;

    @MockBean
    UserRepository userRepository;

    @MockBean
    JwtDecoder jwtDecoder;

    @MockBean
    HydrodeskPrincipalFactory hydrodeskPrincipalFactory;

    @Test
    void returnsKpis() throws Exception {
        Mockito.when(reportService.kpis(eq(LocalDate.parse("2026-06-01")), eq(LocalDate.parse("2026-06-03"))))
                .thenReturn(kpis());

        mvc.perform(get("/api/v1/reports/kpi?from=2026-06-01&to=2026-06-03"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalJobs").value(10))
                .andExpect(jsonPath("$.unpaidInvoices").value(0));
    }

    @Test
    void exportsCsv() throws Exception {
        Mockito.when(reportService.exportCsv(eq(LocalDate.parse("2026-06-01")), eq(LocalDate.parse("2026-06-03"))))
                .thenReturn("metric,value\ncompletedJobs,4\n");

        mvc.perform(get("/api/v1/reports/export?from=2026-06-01&to=2026-06-03"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", "attachment; filename=hydrodesk-report.csv"))
                .andExpect(content().string("metric,value\ncompletedJobs,4\n"));
    }

    @Test
    void returnsProfitability() throws Exception {
        Mockito.when(reportService.profitability(eq(LocalDate.parse("2025-01-01")), eq(LocalDate.parse("2025-12-31"))))
                .thenReturn(new ProfitabilityResponse(
                        LocalDate.parse("2025-01-01"),
                        LocalDate.parse("2025-12-31"),
                        1,
                        1,
                        new BigDecimal("900.00"),
                        new BigDecimal("970.00"),
                        new BigDecimal("-70.00"),
                        List.of(),
                        List.of(new JobProfitability(
                                77L,
                                12L,
                                "Acme Spa",
                                com.hydrodesk.entity.DomainEnums.ServiceRequestType.REPAIR,
                                Instant.parse("2025-06-10T09:00:00Z"),
                                Instant.parse("2025-06-10T16:00:00Z"),
                                new BigDecimal("900.00"),
                                new BigDecimal("700.00"),
                                new BigDecimal("80.00"),
                                new BigDecimal("620.00"),
                                new BigDecimal("350.00"),
                                new BigDecimal("970.00"),
                                new BigDecimal("-70.00"),
                                true,
                                "-",
                                List.of(),
                                List.of()
                        ))
                ));

        mvc.perform(get("/api/v1/reports/profitability?from=2025-01-01&to=2025-12-31"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalJobs").value(1))
                .andExpect(jsonPath("$.lossMakingJobs").value(1))
                .andExpect(jsonPath("$.jobs[0].margin").value(-70.00))
                .andExpect(jsonPath("$.jobs[0].loss").value(true));
    }

    private KpiResponse kpis() {
        return new KpiResponse(
                LocalDate.parse("2026-06-01"),
                LocalDate.parse("2026-06-03"),
                10,
                4,
                2,
                1,
                0,
                BigDecimal.ZERO,
                new BigDecimal("15.50"),
                List.of(),
                List.of()
        );
    }
}
