package com.hydrodesk.controller;

import com.hydrodesk.dto.CustomerDtos.CustomerDetail;
import com.hydrodesk.dto.CustomerDtos.CustomerRequest;
import com.hydrodesk.dto.CustomerDtos.CustomerSummary;
import com.hydrodesk.dto.PagedResponse;
import com.hydrodesk.service.CustomerService;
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
@RequestMapping("/api/v1/customers")
@PreAuthorize("hasAnyRole('ADMINISTRATOR', 'DISPATCHER', 'ACCOUNTANT')")
public class CustomerController {

    private final CustomerService customers;

    public CustomerController(CustomerService customers) {
        this.customers = customers;
    }

    @GetMapping
    PagedResponse<CustomerSummary> list(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return customers.search(q, page, size);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'DISPATCHER')")
    @ResponseStatus(HttpStatus.CREATED)
    CustomerDetail create(@Valid @RequestBody CustomerRequest request) {
        return customers.create(request);
    }

    @GetMapping("/{id}")
    CustomerDetail detail(@PathVariable Long id) {
        return customers.detail(id);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMINISTRATOR', 'DISPATCHER')")
    CustomerDetail update(@PathVariable Long id, @Valid @RequestBody CustomerRequest request) {
        return customers.update(id, request);
    }
}
