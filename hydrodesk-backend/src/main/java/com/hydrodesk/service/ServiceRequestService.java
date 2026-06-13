package com.hydrodesk.service;

import com.hydrodesk.audit.AuditService;
import com.hydrodesk.dto.PagedResponse;
import com.hydrodesk.dto.ServiceRequestDtos.ServiceRequestCreate;
import com.hydrodesk.dto.ServiceRequestDtos.ServiceRequestResponse;
import com.hydrodesk.entity.Customer;
import com.hydrodesk.entity.DomainEnums.ServiceRequestPriority;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.DomainEnums.ServiceRequestType;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.Installation;
import com.hydrodesk.entity.Job;
import com.hydrodesk.entity.ServiceRequest;
import com.hydrodesk.exception.BusinessRuleException;
import com.hydrodesk.mapper.ServiceRequestMapper;
import com.hydrodesk.notification.NotificationEventPublisher;
import com.hydrodesk.repository.CustomerRepository;
import com.hydrodesk.repository.InstallationRepository;
import com.hydrodesk.repository.JobRepository;
import com.hydrodesk.repository.ServiceRequestRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ServiceRequestService {

    private final ServiceRequestRepository requests;
    private final JobRepository jobs;
    private final CustomerRepository customers;
    private final InstallationRepository installations;
    private final ServiceRequestMapper mapper;
    private final AuditService audit;
    private final StatusHistoryService statusHistory;
    private final NotificationEventPublisher notificationEvents;

    public ServiceRequestService(
            ServiceRequestRepository requests,
            JobRepository jobs,
            CustomerRepository customers,
            InstallationRepository installations,
            ServiceRequestMapper mapper,
            AuditService audit,
            StatusHistoryService statusHistory,
            NotificationEventPublisher notificationEvents
    ) {
        this.requests = requests;
        this.jobs = jobs;
        this.customers = customers;
        this.installations = installations;
        this.mapper = mapper;
        this.audit = audit;
        this.statusHistory = statusHistory;
        this.notificationEvents = notificationEvents;
    }

    @Transactional(readOnly = true)
    public PagedResponse<ServiceRequestResponse> list(Long customerId, int page, int size) {
        PageRequest pageable = PageRequest.of(normalizePage(page), normalizeSize(size));
        Page<ServiceRequest> source = customerId == null
                ? requests.findAllByOrderByCreatedAtDescIdDesc(pageable)
                : requests.findByCustomerIdOrderByCreatedAtDescIdDesc(customerId, pageable);
        return PagedResponse.from(source.map(mapper::toResponse));
    }

    @Transactional
    public ServiceRequestResponse create(ServiceRequestCreate request) {
        Customer customer = customers.findById(request.customerId())
                .orElseThrow(() -> new BusinessRuleException("Customer not found"));
        Installation installation = resolveInstallation(customer, request.installationId());
        ServiceRequest serviceRequest = mapper.toEntity(request, customer, installation);
        serviceRequest.setStatus(ServiceRequestStatus.RECEIVED);
        serviceRequest.setPriority(resolvePriority(request.type(), request.priority()));
        ServiceRequest saved = requests.save(serviceRequest);
        statusHistory.record("ServiceRequest", saved.getId(), null, saved.getStatus());
        audit.record("SERVICE_REQUEST_CREATED", "ServiceRequest", saved.getId());
        notificationEvents.publishEmergency(saved);
        return mapper.toResponse(saved);
    }

    @Transactional(readOnly = true)
    public ServiceRequestResponse detail(Long id) {
        ServiceRequest request = requests.findById(id)
                .orElseThrow(() -> new BusinessRuleException("Service request not found"));
        return mapper.toResponse(request);
    }

    @Transactional
    public ServiceRequestResponse updateStatus(Long id, ServiceRequestStatus status) {
        ServiceRequest request = requests.findById(id)
                .orElseThrow(() -> new BusinessRuleException("Service request not found"));
        ServiceRequestStatus previous = request.getStatus();
        validateStatusTransition(request.getStatus(), status);
        request.setStatus(status);
        ServiceRequest saved = requests.save(request);
        statusHistory.record("ServiceRequest", saved.getId(), previous, saved.getStatus());
        if (status == ServiceRequestStatus.QUOTE_ACCEPTED) {
            ensureJobToSchedule(saved);
            saved = requests.save(saved);
        } else if (status == ServiceRequestStatus.REFUSED_BY_CLIENT || status == ServiceRequestStatus.REFUSED_BY_US) {
            updateJobRefusal(saved, status);
        }
        audit.record("SERVICE_REQUEST_STATUS_UPDATED", "ServiceRequest", saved.getId());
        return mapper.toResponse(saved);
    }

    private void validateStatusTransition(ServiceRequestStatus current, ServiceRequestStatus next) {
        if (current == next) {
            return;
        }
        boolean allowed = switch (current) {
            case RECEIVED -> next == ServiceRequestStatus.SURVEY_DONE
                    || next == ServiceRequestStatus.QUOTE_SENT
                    || next == ServiceRequestStatus.ON_HOLD
                    || next == ServiceRequestStatus.CLOSED
                    || next == ServiceRequestStatus.CANCELLED;
            case SURVEY_DONE -> next == ServiceRequestStatus.QUOTE_SENT || next == ServiceRequestStatus.CLOSED || next == ServiceRequestStatus.ON_HOLD;
            case QUOTE_SENT -> next == ServiceRequestStatus.QUOTE_ACCEPTED || next == ServiceRequestStatus.REFUSED_BY_CLIENT || next == ServiceRequestStatus.REFUSED_BY_US || next == ServiceRequestStatus.CLOSED || next == ServiceRequestStatus.ON_HOLD;
            case QUOTE_ACCEPTED -> next == ServiceRequestStatus.TO_SCHEDULE || next == ServiceRequestStatus.REFUSED_BY_CLIENT || next == ServiceRequestStatus.REFUSED_BY_US || next == ServiceRequestStatus.CLOSED || next == ServiceRequestStatus.ON_HOLD;
            case TO_SCHEDULE -> next == ServiceRequestStatus.SCHEDULED || next == ServiceRequestStatus.REFUSED_BY_CLIENT || next == ServiceRequestStatus.REFUSED_BY_US || next == ServiceRequestStatus.ON_HOLD || next == ServiceRequestStatus.CANCELLED;
            case SCHEDULED -> next == ServiceRequestStatus.IN_PROGRESS || next == ServiceRequestStatus.ON_HOLD || next == ServiceRequestStatus.CANCELLED;
            case IN_PROGRESS -> next == ServiceRequestStatus.COMPLETED || next == ServiceRequestStatus.ON_HOLD || next == ServiceRequestStatus.CANCELLED;
            case COMPLETED -> next == ServiceRequestStatus.PARTIALLY_PAID || next == ServiceRequestStatus.PAID;
            case PARTIALLY_PAID -> next == ServiceRequestStatus.PAID;
            case ON_HOLD -> next == ServiceRequestStatus.RECEIVED || next == ServiceRequestStatus.QUOTE_SENT || next == ServiceRequestStatus.QUOTE_ACCEPTED || next == ServiceRequestStatus.CLOSED || next == ServiceRequestStatus.CANCELLED;
            case REFUSED_BY_CLIENT, REFUSED_BY_US -> next == ServiceRequestStatus.CLOSED;
            case PAID, CLOSED, CANCELLED -> false;
        };
        if (!allowed) {
            throw new BusinessRuleException("Invalid service request status transition");
        }
    }

    private void ensureJobToSchedule(ServiceRequest request) {
        jobs.findByServiceRequestId(request.getId()).ifPresentOrElse(job -> {
            ServiceRequestStatus previous = job.getStatus();
            job.setStatus(ServiceRequestStatus.TO_SCHEDULE);
            Job saved = jobs.save(job);
            statusHistory.record("Job", saved.getId(), previous, saved.getStatus());
        }, () -> {
            Job job = new Job();
            job.setServiceRequest(request);
            job.setInstallation(request.getInstallation());
            job.setStatus(ServiceRequestStatus.TO_SCHEDULE);
            Job saved = jobs.save(job);
            statusHistory.record("Job", saved.getId(), null, saved.getStatus());
        });
        ServiceRequestStatus previous = request.getStatus();
        request.setStatus(ServiceRequestStatus.TO_SCHEDULE);
        statusHistory.record("ServiceRequest", request.getId(), previous, request.getStatus());
    }

    private void updateJobRefusal(ServiceRequest request, ServiceRequestStatus status) {
        ServiceRequestStatus target = status == ServiceRequestStatus.REFUSED_BY_CLIENT
                ? ServiceRequestStatus.REFUSED_BY_CLIENT
                : ServiceRequestStatus.REFUSED_BY_US;
        jobs.findByServiceRequestId(request.getId()).ifPresent(job -> {
            ServiceRequestStatus previous = job.getStatus();
            job.setStatus(target);
            Job saved = jobs.save(job);
            statusHistory.record("Job", saved.getId(), previous, saved.getStatus());
        });
    }

    private Installation resolveInstallation(Customer customer, Long installationId) {
        if (installationId == null) {
            return null;
        }
        Installation installation = installations.findById(installationId)
                .orElseThrow(() -> new BusinessRuleException("Installation not found"));
        if (!installation.getCustomer().getId().equals(customer.getId())) {
            throw new BusinessRuleException("Installation does not belong to customer");
        }
        return installation;
    }

    private ServiceRequestPriority resolvePriority(ServiceRequestType type, ServiceRequestPriority requestedPriority) {
        if (type == ServiceRequestType.EMERGENCY) {
            return ServiceRequestPriority.EMERGENCY;
        }
        return requestedPriority == null ? ServiceRequestPriority.NORMAL : requestedPriority;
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
}
