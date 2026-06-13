package com.hydrodesk.mapper;

import com.hydrodesk.dto.CustomerDtos.CustomerDetail;
import com.hydrodesk.dto.CustomerDtos.CustomerRequest;
import com.hydrodesk.dto.CustomerDtos.CustomerSummary;
import com.hydrodesk.dto.CustomerDtos.InstallationRequest;
import com.hydrodesk.dto.CustomerDtos.InstallationResponse;
import com.hydrodesk.entity.Customer;
import com.hydrodesk.entity.DomainEnums.CustomerStatus;
import com.hydrodesk.entity.DomainEnums.CustomerType;
import com.hydrodesk.entity.DomainEnums.InstallationStatus;
import com.hydrodesk.entity.DomainEnums.InstallationType;
import com.hydrodesk.entity.Installation;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class CustomerMapper {

    public Customer toCustomer(CustomerRequest request) {
        Customer customer = new Customer();
        updateCustomer(customer, request);
        return customer;
    }

    public void updateCustomer(Customer customer, CustomerRequest request) {
        customer.setType(request.type() == null ? CustomerType.RESIDENTIAL : request.type());
        customer.setFullName(trimToNull(request.fullName()));
        customer.setCompanyName(trimToNull(request.companyName()));
        customer.setTaxCode(trimToNull(request.taxCode()));
        customer.setVatNumber(trimToNull(request.vatNumber()));
        customer.setPhone(request.phone().trim());
        customer.setWhatsappPhone(trimToNull(request.whatsappPhone()));
        customer.setEmail(trimToNull(request.email()));
        customer.setAddress(trimToNull(request.address()));
        customer.setNotes(trimToNull(request.notes()));
        customer.setStatus(request.status() == null ? CustomerStatus.ACTIVE : request.status());
    }

    public CustomerSummary toSummary(Customer customer, List<String> duplicateWarnings) {
        return new CustomerSummary(
                customer.getId(),
                customer.getType(),
                customer.getFullName(),
                customer.getCompanyName(),
                customer.getPhone(),
                customer.getEmail(),
                customer.getAddress(),
                customer.getStatus(),
                duplicateWarnings
        );
    }

    public CustomerDetail toDetail(Customer customer, List<String> duplicateWarnings, List<String> serviceHistory) {
        return new CustomerDetail(
                customer.getId(),
                customer.getType(),
                customer.getFullName(),
                customer.getCompanyName(),
                customer.getTaxCode(),
                customer.getVatNumber(),
                customer.getPhone(),
                customer.getWhatsappPhone(),
                customer.getEmail(),
                customer.getAddress(),
                customer.getNotes(),
                customer.getStatus(),
                customer.getCreatedAt(),
                customer.getUpdatedAt(),
                duplicateWarnings,
                customer.getInstallations().stream().map(this::toInstallation).toList(),
                serviceHistory
        );
    }

    public Installation toInstallation(InstallationRequest request, Customer customer) {
        Installation installation = new Installation();
        updateInstallation(installation, request, customer);
        return installation;
    }

    public void updateInstallation(Installation installation, InstallationRequest request, Customer customer) {
        installation.setCustomer(customer);
        installation.setType(request.type() == null ? InstallationType.OTHER : request.type());
        installation.setBrand(trimToNull(request.brand()));
        installation.setModel(trimToNull(request.model()));
        installation.setSerialNumber(trimToNull(request.serialNumber()));
        installation.setInstallDate(request.installDate());
        installation.setNextServiceDate(request.nextServiceDate());
        installation.setLocation(trimToNull(request.location()));
        installation.setNotes(trimToNull(request.notes()));
        installation.setStatus(request.status() == null ? InstallationStatus.ACTIVE : request.status());
    }

    public InstallationResponse toInstallation(Installation installation) {
        Customer customer = installation.getCustomer();
        return new InstallationResponse(
                installation.getId(),
                customer.getId(),
                displayName(customer),
                installation.getType(),
                installation.getBrand(),
                installation.getModel(),
                installation.getSerialNumber(),
                installation.getInstallDate(),
                installation.getNextServiceDate(),
                installation.getLocation(),
                installation.getNotes(),
                installation.getStatus()
        );
    }

    private String displayName(Customer customer) {
        return customer.getCompanyName() != null ? customer.getCompanyName() : customer.getFullName();
    }

    private String trimToNull(String value) {
        if (value == null || value.trim().isEmpty()) {
            return null;
        }
        return value.trim();
    }
}
