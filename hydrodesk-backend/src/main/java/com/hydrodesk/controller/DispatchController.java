package com.hydrodesk.controller;

import com.hydrodesk.dto.DispatchDtos.JobResponse;
import com.hydrodesk.dto.DispatchDtos.ScheduleRequest;
import com.hydrodesk.dto.ServiceRequestDtos.ServiceRequestResponse;
import com.hydrodesk.service.DispatchService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/requests")
@PreAuthorize("hasAnyRole('ADMINISTRATOR', 'DISPATCHER')")
public class DispatchController {

    private final DispatchService dispatch;

    public DispatchController(DispatchService dispatch) {
        this.dispatch = dispatch;
    }

    @GetMapping("/unscheduled")
    List<ServiceRequestResponse> unscheduled() {
        return dispatch.unscheduledRequests();
    }

    @PostMapping("/{id}/schedule")
    @ResponseStatus(HttpStatus.CREATED)
    JobResponse schedule(@PathVariable Long id, @Valid @RequestBody ScheduleRequest request) {
        return dispatch.schedule(id, request);
    }
}
