package com.hydrodesk.controller;

import com.hydrodesk.dto.CustomerDtos.CustomerDetail;
import com.hydrodesk.dto.CustomerDtos.CustomerRequest;
import com.hydrodesk.dto.PagedResponse;
import com.hydrodesk.entity.DomainEnums.CustomerStatus;
import com.hydrodesk.entity.DomainEnums.CustomerType;
import com.hydrodesk.repository.UserRepository;
import com.hydrodesk.security.HydrodeskPrincipalFactory;
import com.hydrodesk.service.CustomerService;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(CustomerController.class)
@AutoConfigureMockMvc(addFilters = false)
class CustomerControllerTest {

    @Autowired
    MockMvc mvc;

    @MockBean
    CustomerService customerService;

    @MockBean
    UserRepository userRepository;

    @MockBean
    JwtDecoder jwtDecoder;

    @MockBean
    HydrodeskPrincipalFactory hydrodeskPrincipalFactory;

    @Test
    void createsCustomerAndReturnsDuplicateWarnings() throws Exception {
        Mockito.when(customerService.create(any(CustomerRequest.class))).thenReturn(detail());

        mvc.perform(post("/api/v1/customers")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "type": "RESIDENTIAL",
                                  "fullName": "Mario Rossi",
                                  "phone": "+39021234567"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(42))
                .andExpect(jsonPath("$.duplicateWarnings[0]").value("Phone matches another customer."));
    }

    @Test
    void searchesCustomers() throws Exception {
        Mockito.when(customerService.search("rossi", 0, 20))
                .thenReturn(new PagedResponse<>(List.of(), 0, 20, 0, 0, true, true));

        mvc.perform(get("/api/v1/customers?q=rossi"))
                .andExpect(status().isOk());
    }

    @Test
    void updatesCustomer() throws Exception {
        Mockito.when(customerService.update(eq(42L), any(CustomerRequest.class))).thenReturn(detail());

        mvc.perform(put("/api/v1/customers/42")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "type": "RESIDENTIAL",
                                  "fullName": "Mario Rossi",
                                  "phone": "+39021234567"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Mario Rossi"));
    }

    private CustomerDetail detail() {
        return new CustomerDetail(
                42L,
                CustomerType.RESIDENTIAL,
                "Mario Rossi",
                null,
                null,
                null,
                "+39021234567",
                null,
                "mario@example.test",
                "Via Roma 1",
                null,
                CustomerStatus.ACTIVE,
                null,
                null,
                List.of("Phone matches another customer."),
                List.of(),
                List.of()
        );
    }
}
