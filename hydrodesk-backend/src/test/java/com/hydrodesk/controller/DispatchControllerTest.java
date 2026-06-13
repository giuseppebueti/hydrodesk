package com.hydrodesk.controller;

import com.hydrodesk.dto.DispatchDtos.JobResponse;
import com.hydrodesk.dto.DispatchDtos.TechnicianAssignment;
import com.hydrodesk.dto.DispatchDtos.ScheduleRequest;
import com.hydrodesk.dto.ServiceRequestDtos.ServiceRequestResponse;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.DomainEnums.ServiceRequestPriority;
import com.hydrodesk.entity.DomainEnums.ServiceRequestSourceChannel;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.DomainEnums.ServiceRequestType;
import com.hydrodesk.entity.DomainEnums.TechnicianSeniority;
import com.hydrodesk.repository.UserRepository;
import com.hydrodesk.security.HydrodeskPrincipalFactory;
import com.hydrodesk.service.DispatchService;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(DispatchController.class)
@AutoConfigureMockMvc(addFilters = false)
class DispatchControllerTest {

    @Autowired
    MockMvc mvc;

    @MockBean
    DispatchService dispatch;

    @MockBean
    UserRepository userRepository;

    @MockBean
    JwtDecoder jwtDecoder;

    @MockBean
    HydrodeskPrincipalFactory hydrodeskPrincipalFactory;

    @Test
    void listsUnscheduledRequests() throws Exception {
        Mockito.when(dispatch.unscheduledRequests()).thenReturn(List.of(request()));

        mvc.perform(get("/api/v1/requests/unscheduled"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status").value("RECEIVED"));
    }

    @Test
    void schedulesRequest() throws Exception {
        Mockito.when(dispatch.schedule(eq(42L), any(ScheduleRequest.class))).thenReturn(job());

        mvc.perform(post("/api/v1/requests/42/schedule")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "technicianIds": [5],
                                  "scheduledStart": "2026-06-01T08:00:00Z",
                                  "scheduledEnd": "2026-06-01T10:00:00Z"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("SCHEDULED"))
                .andExpect(jsonPath("$.technicians[0].id").value(5));
    }

    private ServiceRequestResponse request() {
        return new ServiceRequestResponse(
                42L,
                10L,
                "Mario Rossi",
                null,
                "Via Roma 1",
                ServiceRequestType.REPAIR,
                "Boiler issue",
                ServiceRequestPriority.HIGH,
                ServiceRequestSourceChannel.PHONE,
                Instant.parse("2026-06-01T08:00:00Z"),
                ServiceRequestStatus.RECEIVED,
                Instant.parse("2026-05-29T10:00:00Z"),
                Instant.parse("2026-05-29T10:00:00Z")
        );
    }

    private JobResponse job() {
        return new JobResponse(
                77L,
                42L,
                10L,
                "Mario Rossi",
                null,
                ServiceRequestType.REPAIR,
                List.of(new TechnicianAssignment(5L, "Technician", TechnicianSeniority.SENIOR)),
                Instant.parse("2026-06-01T08:00:00Z"),
                Instant.parse("2026-06-01T10:00:00Z"),
                ServiceRequestStatus.SCHEDULED
        );
    }
}
