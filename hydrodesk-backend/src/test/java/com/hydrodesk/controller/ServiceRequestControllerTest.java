package com.hydrodesk.controller;

import com.hydrodesk.dto.PagedResponse;
import com.hydrodesk.dto.ServiceRequestDtos.ServiceRequestCreate;
import com.hydrodesk.dto.ServiceRequestDtos.ServiceRequestResponse;
import com.hydrodesk.entity.DomainEnums.ServiceRequestPriority;
import com.hydrodesk.entity.DomainEnums.ServiceRequestSourceChannel;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.DomainEnums.ServiceRequestType;
import com.hydrodesk.repository.UserRepository;
import com.hydrodesk.security.HydrodeskPrincipalFactory;
import com.hydrodesk.service.ServiceRequestService;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ServiceRequestController.class)
@AutoConfigureMockMvc(addFilters = false)
class ServiceRequestControllerTest {

    @Autowired
    MockMvc mvc;

    @MockBean
    ServiceRequestService requestService;

    @MockBean
    UserRepository userRepository;

    @MockBean
    JwtDecoder jwtDecoder;

    @MockBean
    HydrodeskPrincipalFactory hydrodeskPrincipalFactory;

    @Test
    void createsEmergencyRequestAndReturnsHighestPriority() throws Exception {
        Mockito.when(requestService.create(any(ServiceRequestCreate.class))).thenReturn(response());

        mvc.perform(post("/api/v1/requests")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "customerId": 10,
                                  "location": "Via Roma 1",
                                  "type": "EMERGENCY",
                                  "description": "Water leak",
                                  "sourceChannel": "PHONE"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("RECEIVED"))
                .andExpect(jsonPath("$.priority").value("EMERGENCY"));
    }

    @Test
    void listsRequests() throws Exception {
        Mockito.when(requestService.list(null, 0, 20))
                .thenReturn(new PagedResponse<>(List.of(response()), 0, 20, 1, 1, true, true));

        mvc.perform(get("/api/v1/requests"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].customerName").value("Mario Rossi"));
    }

    private ServiceRequestResponse response() {
        return new ServiceRequestResponse(
                42L,
                10L,
                "Mario Rossi",
                null,
                "Via Roma 1",
                ServiceRequestType.EMERGENCY,
                "Water leak",
                ServiceRequestPriority.EMERGENCY,
                ServiceRequestSourceChannel.PHONE,
                Instant.parse("2026-05-30T08:00:00Z"),
                ServiceRequestStatus.RECEIVED,
                Instant.parse("2026-05-29T10:00:00Z"),
                Instant.parse("2026-05-29T10:00:00Z")
        );
    }
}
