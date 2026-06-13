package com.hydrodesk.controller;

import com.hydrodesk.dto.TechnicianJobDtos.AttachmentCreateRequest;
import com.hydrodesk.dto.TechnicianJobDtos.AttachmentResponse;
import com.hydrodesk.dto.TechnicianJobDtos.CompleteJobRequest;
import com.hydrodesk.dto.TechnicianJobDtos.DocumentationRequest;
import com.hydrodesk.dto.TechnicianJobDtos.SignatureCreateRequest;
import com.hydrodesk.dto.TechnicianJobDtos.SignatureResponse;
import com.hydrodesk.dto.TechnicianJobDtos.TechnicianJobDetail;
import com.hydrodesk.dto.TechnicianJobDtos.TechnicianJobSummary;
import com.hydrodesk.security.HydrodeskPrincipal;
import com.hydrodesk.service.JobExecutionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/technician")
@PreAuthorize("hasRole('TECHNICIAN')")
public class TechnicianJobController {

    private final JobExecutionService jobExecution;

    public TechnicianJobController(JobExecutionService jobExecution) {
        this.jobExecution = jobExecution;
    }

    @GetMapping("/my-jobs")
    List<TechnicianJobSummary> myJobs(@AuthenticationPrincipal HydrodeskPrincipal principal) {
        return jobExecution.myJobs(principal.userId());
    }

    @GetMapping("/jobs/{id}")
    TechnicianJobDetail detail(@AuthenticationPrincipal HydrodeskPrincipal principal, @PathVariable Long id) {
        return jobExecution.detail(principal.userId(), id);
    }

    @PostMapping("/jobs/{id}/start")
    TechnicianJobDetail start(@AuthenticationPrincipal HydrodeskPrincipal principal, @PathVariable Long id) {
        return jobExecution.start(principal.userId(), id);
    }

    @PostMapping("/jobs/{id}/documentation")
    TechnicianJobDetail document(
            @AuthenticationPrincipal HydrodeskPrincipal principal,
            @PathVariable Long id,
            @RequestBody DocumentationRequest request
    ) {
        return jobExecution.document(principal.userId(), id, request);
    }

    @PostMapping("/jobs/{id}/attachments")
    @ResponseStatus(HttpStatus.CREATED)
    AttachmentResponse addAttachment(
            @AuthenticationPrincipal HydrodeskPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody AttachmentCreateRequest request
    ) {
        return jobExecution.addAttachment(principal.userId(), id, request);
    }

    @PostMapping("/jobs/{id}/signature")
    @ResponseStatus(HttpStatus.CREATED)
    SignatureResponse addSignature(
            @AuthenticationPrincipal HydrodeskPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody SignatureCreateRequest request
    ) {
        return jobExecution.addSignature(principal.userId(), id, request);
    }

    @PostMapping("/jobs/{id}/complete")
    TechnicianJobDetail complete(
            @AuthenticationPrincipal HydrodeskPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody CompleteJobRequest request
    ) {
        return jobExecution.complete(principal.userId(), id, request);
    }
}
