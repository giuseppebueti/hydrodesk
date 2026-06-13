package com.hydrodesk.mapper;

import com.hydrodesk.dto.ServiceRequestDtos.ServiceRequestCreate;
import com.hydrodesk.dto.ServiceRequestDtos.ServiceRequestResponse;
import com.hydrodesk.entity.Customer;
import com.hydrodesk.entity.Installation;
import com.hydrodesk.entity.ServiceRequest;
import org.springframework.stereotype.Component;

@Component
public class ServiceRequestMapper {

    public ServiceRequest toEntity(ServiceRequestCreate request, Customer customer, Installation installation) {
        ServiceRequest serviceRequest = new ServiceRequest();
        serviceRequest.setCustomer(customer);
        serviceRequest.setInstallation(installation);
        serviceRequest.setLocation(request.location().trim());
        serviceRequest.setType(request.type());
        serviceRequest.setDescription(request.description().trim());
        serviceRequest.setSourceChannel(request.sourceChannel());
        serviceRequest.setPreferredAppointmentAt(request.preferredAppointmentAt());
        return serviceRequest;
    }

    public ServiceRequestResponse toResponse(ServiceRequest request) {
        Customer customer = request.getCustomer();
        Installation installation = request.getInstallation();
        return new ServiceRequestResponse(
                request.getId(),
                customer.getId(),
                displayName(customer),
                installation == null ? null : installation.getId(),
                request.getLocation(),
                request.getType(),
                request.getDescription(),
                request.getPriority(),
                request.getSourceChannel(),
                request.getPreferredAppointmentAt(),
                request.getStatus(),
                request.getCreatedAt(),
                request.getUpdatedAt()
        );
    }

    private String displayName(Customer customer) {
        return customer.getCompanyName() != null ? customer.getCompanyName() : customer.getFullName();
    }
}
