package com.hydrodesk.controller;

import com.hydrodesk.dto.PagedResponse;
import com.hydrodesk.dto.ServiceRequestDtos.ServiceRequestCreate;
import com.hydrodesk.dto.ServiceRequestDtos.ServiceRequestResponse;
import com.hydrodesk.dto.ServiceRequestDtos.ServiceRequestStatusUpdate;
import com.hydrodesk.service.ServiceRequestService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/requests")
@PreAuthorize("hasAnyRole('ADMINISTRATOR', 'DISPATCHER', 'ACCOUNTANT')")
public class ServiceRequestController {

    private final ServiceRequestService requests;

    public ServiceRequestController(ServiceRequestService requests) {
        this.requests = requests;
    }

    @GetMapping
    PagedResponse<ServiceRequestResponse> list(
            @RequestParam(required = false) Long customerId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return requests.list(customerId, page, size);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'DISPATCHER')")
    @ResponseStatus(HttpStatus.CREATED)
    ServiceRequestResponse create(@Valid @RequestBody ServiceRequestCreate request) {
        return requests.create(request);
    }

    @GetMapping("/{id}")
    ServiceRequestResponse detail(@PathVariable Long id) {
        return requests.detail(id);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'DISPATCHER')")
    ServiceRequestResponse updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody ServiceRequestStatusUpdate request
    ) {
        return requests.updateStatus(id, request.status());
    }
}
