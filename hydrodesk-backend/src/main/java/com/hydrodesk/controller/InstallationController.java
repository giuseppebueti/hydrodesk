package com.hydrodesk.controller;

import com.hydrodesk.dto.CustomerDtos.InstallationRequest;
import com.hydrodesk.dto.CustomerDtos.InstallationResponse;
import com.hydrodesk.dto.PagedResponse;
import com.hydrodesk.dto.ReportDtos.ComplianceEvidenceResponse;
import com.hydrodesk.service.InstallationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/installations")
@PreAuthorize("hasAnyRole('ADMINISTRATOR', 'DISPATCHER', 'ACCOUNTANT')")
public class InstallationController {

    private final InstallationService installations;

    public InstallationController(InstallationService installations) {
        this.installations = installations;
    }

    @GetMapping
    PagedResponse<InstallationResponse> list(
            @RequestParam(required = false) Long customerId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return installations.list(customerId, page, size);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'DISPATCHER')")
    @ResponseStatus(HttpStatus.CREATED)
    InstallationResponse create(@Valid @RequestBody InstallationRequest request) {
        return installations.create(request);
    }

    @GetMapping("/{id}")
    InstallationResponse detail(@PathVariable Long id) {
        return installations.detail(id);
    }

    @GetMapping("/{id}/compliance")
    ComplianceEvidenceResponse compliance(@PathVariable Long id) {
        return installations.complianceEvidence(id);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'DISPATCHER')")
    InstallationResponse update(@PathVariable Long id, @Valid @RequestBody InstallationRequest request) {
        return installations.update(id, request);
    }
}
