package com.hydrodesk.controller;

import com.hydrodesk.dto.TechnicianJobDtos.AttachmentResponse;
import com.hydrodesk.dto.TechnicianJobDtos.SignatureResponse;
import com.hydrodesk.dto.TechnicianJobDtos.TechnicianJobDetail;
import com.hydrodesk.dto.TechnicianJobDtos.TechnicianJobSummary;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.DomainEnums.Role;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.DomainEnums.ServiceRequestType;
import com.hydrodesk.repository.UserRepository;
import com.hydrodesk.security.HydrodeskPrincipal;
import com.hydrodesk.security.HydrodeskPrincipalFactory;
import com.hydrodesk.service.JobExecutionService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.time.Instant;
import java.util.List;
import java.util.Set;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(TechnicianJobController.class)
@AutoConfigureMockMvc(addFilters = false)
class TechnicianJobControllerTest {

    @Autowired
    MockMvc mvc;

    @MockBean
    JobExecutionService jobExecutionService;

    @MockBean
    UserRepository userRepository;

    @MockBean
    JwtDecoder jwtDecoder;

    @MockBean
    HydrodeskPrincipalFactory hydrodeskPrincipalFactory;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void listsAssignedTechnicianJobs() throws Exception {
        Mockito.when(jobExecutionService.myJobs(3L)).thenReturn(List.of(summary()));

        mvc.perform(get("/api/v1/technician/my-jobs").with(technicianAuthentication()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(77))
                .andExpect(jsonPath("$[0].status").value("SCHEDULED"))
                .andExpect(jsonPath("$[0].requestStatus").doesNotExist());
    }

    @Test
    void startsAssignedJob() throws Exception {
        Mockito.when(jobExecutionService.start(eq(3L), eq(77L))).thenReturn(detail(ServiceRequestStatus.IN_PROGRESS));

        mvc.perform(post("/api/v1/technician/jobs/77/start").with(technicianAuthentication()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.requestStatus").doesNotExist())
                .andExpect(jsonPath("$.startedAt").exists());
    }

    @Test
    void completesJobWithNotes() throws Exception {
        Mockito.when(jobExecutionService.complete(eq(3L), eq(77L), any())).thenReturn(detail(ServiceRequestStatus.COMPLETED));

        mvc.perform(post("/api/v1/technician/jobs/77/complete")
                        .with(technicianAuthentication())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "completionNotes": "Work completed and system tested."
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.completionNotes").value("Work completed and system tested."));
    }

    @Test
    void rejectsBlankCompletionNotes() throws Exception {
        mvc.perform(post("/api/v1/technician/jobs/77/complete")
                        .with(technicianAuthentication())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "completionNotes": "   "
                                }
                                """))
                .andExpect(status().isBadRequest());
    }

    private RequestPostProcessor technicianAuthentication() {
        HydrodeskPrincipal principal = new HydrodeskPrincipal(
                3L,
                "technician",
                "Field Tech",
                Set.of(Role.TECHNICIAN)
        );
        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                principal,
                null,
                List.of(new SimpleGrantedAuthority("ROLE_TECHNICIAN"))
        );
        SecurityContextHolder.getContext().setAuthentication(auth);
        return request -> request;
    }

    private TechnicianJobSummary summary() {
        return new TechnicianJobSummary(
                77L,
                42L,
                10L,
                "Mario Rossi",
                "Via Roma 1",
                ServiceRequestType.REPAIR,
                Instant.parse("2026-06-01T08:00:00Z"),
                Instant.parse("2026-06-01T09:00:00Z"),
                ServiceRequestStatus.SCHEDULED,
                null,
                null
        );
    }

    private TechnicianJobDetail detail(ServiceRequestStatus status) {
        return new TechnicianJobDetail(
                77L,
                42L,
                10L,
                "Mario Rossi",
                null,
                "Via Roma 1",
                ServiceRequestType.REPAIR,
                Instant.parse("2026-06-01T08:00:00Z"),
                Instant.parse("2026-06-01T09:00:00Z"),
                ServiceRequestStatus.valueOf(status.name()),
                Instant.parse("2026-06-01T08:10:00Z"),
                status == ServiceRequestStatus.COMPLETED ? Instant.parse("2026-06-01T09:05:00Z") : null,
                "Technical notes: Checked unit",
                status == ServiceRequestStatus.COMPLETED ? "Work completed and system tested." : null,
                List.of(new AttachmentResponse(
                        12L,
                        77L,
                        null,
                        "PHOTO",
                        "before.jpg",
                        "image/jpeg",
                        1024,
                        "jobs/77/before.jpg",
                        3L,
                        Instant.parse("2026-06-01T08:20:00Z")
                )),
                new SignatureResponse(
                        9L,
                        77L,
                        "Mario Rossi",
                        Instant.parse("2026-06-01T09:00:00Z"),
                        "jobs/77/signature.png"
                )
        );
    }
}
