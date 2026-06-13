package com.hydrodesk.service;

import com.hydrodesk.audit.AuditService;
import com.hydrodesk.dto.CustomerDtos.CustomerDetail;
import com.hydrodesk.dto.CustomerDtos.CustomerRequest;
import com.hydrodesk.dto.CustomerDtos.CustomerSummary;
import com.hydrodesk.dto.PagedResponse;
import com.hydrodesk.entity.Customer;
import com.hydrodesk.exception.BusinessRuleException;
import com.hydrodesk.mapper.CustomerMapper;
import com.hydrodesk.repository.CustomerRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class CustomerService {

    private final CustomerRepository customers;
    private final CustomerMapper mapper;
    private final AuditService audit;

    public CustomerService(CustomerRepository customers, CustomerMapper mapper, AuditService audit) {
        this.customers = customers;
        this.mapper = mapper;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PagedResponse<CustomerSummary> search(String query, int page, int size) {
        String normalized = normalizeQuery(query);
        PageRequest pageable = PageRequest.of(normalizePage(page), normalizeSize(size));
        Page<Customer> entries = normalized == null
                ? customers.findAllByOrderByUpdatedAtDescIdDesc(pageable)
                : customers.searchByQuery(normalized, pageable);
        return PagedResponse.from(entries.map(customer -> mapper.toSummary(customer, duplicateWarnings(customer))));
    }

    @Transactional
    public CustomerDetail create(CustomerRequest request) {
        validateName(request.fullName(), request.companyName());
        Customer customer = mapper.toCustomer(request);
        Customer saved = customers.save(customer);
        audit.record("CUSTOMER_CREATED", "Customer", saved.getId());
        return detail(saved.getId());
    }

    @Transactional(readOnly = true)
    public CustomerDetail detail(Long id) {
        Customer customer = customers.findWithInstallationsById(id)
                .orElseThrow(() -> new BusinessRuleException("Customer not found"));
        return mapper.toDetail(customer, duplicateWarnings(customer), List.of());
    }

    @Transactional
    public CustomerDetail update(Long id, CustomerRequest request) {
        validateName(request.fullName(), request.companyName());
        Customer customer = customers.findById(id)
                .orElseThrow(() -> new BusinessRuleException("Customer not found"));
        mapper.updateCustomer(customer, request);
        Customer saved = customers.save(customer);
        audit.record("CUSTOMER_UPDATED", "Customer", saved.getId());
        return detail(saved.getId());
    }

    private List<String> duplicateWarnings(Customer customer) {
        List<String> warnings = new ArrayList<>();
        Long id = customer.getId() == null ? -1L : customer.getId();
        if (hasText(customer.getPhone()) && !customers.findTop5ByPhoneAndIdNot(customer.getPhone(), id).isEmpty()) {
            warnings.add("Phone matches another customer.");
        }
        if (hasText(customer.getTaxCode()) && !customers.findTop5ByTaxCodeAndIdNot(customer.getTaxCode(), id).isEmpty()) {
            warnings.add("Tax code matches another customer.");
        }
        if (hasText(customer.getVatNumber()) && !customers.findTop5ByVatNumberAndIdNot(customer.getVatNumber(), id).isEmpty()) {
            warnings.add("VAT number matches another customer.");
        }
        return warnings;
    }

    private void validateName(String fullName, String companyName) {
        if (!hasText(fullName) && !hasText(companyName)) {
            throw new BusinessRuleException("Customer requires fullName or companyName");
        }
    }

    private String normalizeQuery(String query) {
        return hasText(query) ? query.trim() : null;
    }

    private int normalizePage(int page) {
        return Math.max(page, 0);
    }

    private int normalizeSize(int size) {
        if (size <= 0) {
            return 20;
        }
        return Math.min(size, 100);
    }

    private boolean hasText(String value) {
        return value != null && !value.trim().isEmpty();
    }
}
