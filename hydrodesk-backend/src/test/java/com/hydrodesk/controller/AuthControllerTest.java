package com.hydrodesk.controller;

import com.hydrodesk.entity.DomainEnums.Role;
import com.hydrodesk.repository.UserRepository;
import com.hydrodesk.security.HydrodeskPrincipalFactory;
import com.hydrodesk.security.HydrodeskPrincipal;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.util.Set;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AuthController.class)
@AutoConfigureMockMvc(addFilters = false)
class AuthControllerTest {

    @Autowired
    MockMvc mvc;

    @MockBean
    UserRepository userRepository;

    @MockBean
    JwtDecoder jwtDecoder;

    @MockBean
    HydrodeskPrincipalFactory hydrodeskPrincipalFactory;

    @Test
    void returnsAuthenticatedSession() throws Exception {
        mvc.perform(get("/api/v1/auth/session").with(auth()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("admin"))
                .andExpect(jsonPath("$.displayName").value("Administrator"))
                .andExpect(jsonPath("$.roles[0]").value("ADMINISTRATOR"));
    }

    private RequestPostProcessor auth() {
        HydrodeskPrincipal principal = new HydrodeskPrincipal(1L, "admin", "Administrator", Set.of(Role.ADMINISTRATOR));
        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                principal,
                null,
                Set.of(new SimpleGrantedAuthority("ROLE_ADMINISTRATOR"))
        );
        SecurityContextHolder.getContext().setAuthentication(auth);
        return request -> request;
    }
}
