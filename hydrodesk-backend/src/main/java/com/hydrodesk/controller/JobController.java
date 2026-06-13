package com.hydrodesk.controller;

import com.hydrodesk.dto.DispatchDtos.AssignTechniciansRequest;
import com.hydrodesk.dto.DispatchDtos.JobResponse;
import com.hydrodesk.dto.DispatchDtos.TechnicianResponse;
import com.hydrodesk.dto.JobLifecycleDtos.JobLifecycleResponse;
import com.hydrodesk.dto.JobLifecycleDtos.JobLifecycleTransitionRequest;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.security.HydrodeskPrincipal;
import com.hydrodesk.service.DispatchService;
import com.hydrodesk.service.JobLifecycleService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/v1/jobs")
@PreAuthorize("hasAnyRole('ADMINISTRATOR', 'DISPATCHER', 'ACCOUNTANT')")
public class JobController {

    private final DispatchService dispatch;
    private final JobLifecycleService lifecycle;

    public JobController(DispatchService dispatch, JobLifecycleService lifecycle) {
        this.dispatch = dispatch;
        this.lifecycle = lifecycle;
    }

    @GetMapping
    List<JobResponse> list(
            @RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to,
            @RequestParam(required = false) ServiceRequestStatus status
    ) {
        return dispatch.listJobs(from, to, status);
    }

    @GetMapping("/technicians")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'DISPATCHER')")
    List<TechnicianResponse> technicians() {
        return dispatch.activeTechnicians();
    }

    @GetMapping("/{id}")
    JobResponse detail(@PathVariable Long id) {
        return dispatch.detail(id);
    }

    @PostMapping("/{id}/assign")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'DISPATCHER')")
    JobResponse assign(@PathVariable Long id, @Valid @RequestBody AssignTechniciansRequest request) {
        return dispatch.assign(id, request);
    }

    @PostMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'DISPATCHER', 'ACCOUNTANT', 'TECHNICIAN')")
    JobLifecycleResponse transition(
            @AuthenticationPrincipal HydrodeskPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody JobLifecycleTransitionRequest request
    ) {
        return lifecycle.transition(principal.userId(), principal.roles(), id, request);
    }
}
