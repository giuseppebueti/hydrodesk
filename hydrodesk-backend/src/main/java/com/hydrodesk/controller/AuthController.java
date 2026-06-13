package com.hydrodesk.controller;

import com.hydrodesk.dto.AuthDtos.SessionResponse;
import com.hydrodesk.security.HydrodeskPrincipal;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    @GetMapping("/session")
    @PreAuthorize("isAuthenticated()")
    SessionResponse session(@AuthenticationPrincipal HydrodeskPrincipal principal) {
        return new SessionResponse(
                principal.username(),
                principal.roles().stream().map(Enum::name).collect(Collectors.toSet()),
                principal.displayName()
        );
    }
}
