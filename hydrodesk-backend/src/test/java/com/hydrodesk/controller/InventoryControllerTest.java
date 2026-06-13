package com.hydrodesk.controller;

import com.hydrodesk.dto.InventoryDtos.JobMaterialResponse;
import com.hydrodesk.dto.InventoryDtos.MaterialUsageRequest;
import com.hydrodesk.dto.InventoryDtos.PartCreateRequest;
import com.hydrodesk.dto.InventoryDtos.PartResponse;
import com.hydrodesk.dto.PagedResponse;
import com.hydrodesk.entity.DomainEnums.Role;
import com.hydrodesk.repository.UserRepository;
import com.hydrodesk.security.HydrodeskPrincipal;
import com.hydrodesk.security.HydrodeskPrincipalFactory;
import com.hydrodesk.service.InventoryService;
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

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(InventoryController.class)
@AutoConfigureMockMvc(addFilters = false)
class InventoryControllerTest {

    @Autowired
    MockMvc mvc;

    @MockBean
    InventoryService inventory;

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
    void listsLowStockParts() throws Exception {
        Mockito.when(inventory.lowStock()).thenReturn(List.of(part()));

        mvc.perform(get("/api/v1/inventory/parts/low-stock").with(auth(Role.DISPATCHER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].lowStock").value(true));
    }

    @Test
    void createsPart() throws Exception {
        Mockito.when(inventory.createPart(any(PartCreateRequest.class), eq(2L))).thenReturn(part());

        mvc.perform(post("/api/v1/inventory/parts")
                        .with(auth(Role.DISPATCHER))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "sku": "FILTER-STD",
                                  "name": "HVAC standard filter",
                                  "stockQuantity": 4,
                                  "minStockThreshold": 6,
                                  "unitCost": 12.00,
                                  "active": true
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sku").value("FILTER-STD"));
    }

    @Test
    void allocatesJobMaterial() throws Exception {
        Mockito.when(inventory.addMaterialUsage(eq(2L), any(), eq(77L), any(MaterialUsageRequest.class))).thenReturn(material());

        mvc.perform(post("/api/v1/jobs/77/materials")
                        .with(auth(Role.TECHNICIAN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "partId": 9,
                                  "quantity": 2
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.quantity").value(2));
    }

    @Test
    void listsPartsPaged() throws Exception {
        Mockito.when(inventory.listParts(null, 0, 20))
                .thenReturn(new PagedResponse<>(List.of(part()), 0, 20, 1, 1, true, true));

        mvc.perform(get("/api/v1/inventory/parts").with(auth(Role.DISPATCHER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].sku").value("FILTER-STD"));
    }

    private RequestPostProcessor auth(Role role) {
        HydrodeskPrincipal principal = new HydrodeskPrincipal(2L, "user", "User", Set.of(role));
        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                principal,
                null,
                List.of(new SimpleGrantedAuthority("ROLE_" + role.name()))
        );
        SecurityContextHolder.getContext().setAuthentication(auth);
        return request -> request;
    }

    private PartResponse part() {
        return new PartResponse(
                9L,
                "FILTER-STD",
                "HVAC standard filter",
                null,
                4,
                6,
                new BigDecimal("12.00"),
                true,
                true
        );
    }

    private JobMaterialResponse material() {
        return new JobMaterialResponse(
                20L,
                77L,
                9L,
                "FILTER-STD",
                "HVAC standard filter",
                2,
                new BigDecimal("12.00"),
                2L,
                Instant.parse("2026-06-03T08:00:00Z")
        );
    }
}
