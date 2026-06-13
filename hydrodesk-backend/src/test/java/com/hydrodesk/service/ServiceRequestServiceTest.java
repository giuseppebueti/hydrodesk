package com.hydrodesk.service;

import com.hydrodesk.audit.AuditService;
import com.hydrodesk.dto.ServiceRequestDtos.ServiceRequestCreate;
import com.hydrodesk.entity.Customer;
import com.hydrodesk.entity.DomainEnums.CustomerType;
import com.hydrodesk.entity.DomainEnums.ServiceRequestPriority;
import com.hydrodesk.entity.DomainEnums.ServiceRequestSourceChannel;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.DomainEnums.ServiceRequestType;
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
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ServiceRequestServiceTest {

    private final ServiceRequestRepository requests = mock(ServiceRequestRepository.class);
    private final JobRepository jobs = mock(JobRepository.class);
    private final CustomerRepository customers = mock(CustomerRepository.class);
    private final InstallationRepository installations = mock(InstallationRepository.class);
    private final AuditService audit = mock(AuditService.class);
    private final StatusHistoryService statusHistory = mock(StatusHistoryService.class);
    private final NotificationEventPublisher notificationEvents = mock(NotificationEventPublisher.class);
    private final ServiceRequestService service = new ServiceRequestService(
            requests,
            jobs,
            customers,
            installations,
            new ServiceRequestMapper(),
            audit,
            statusHistory,
            notificationEvents
    );

    @Test
    void forcesEmergencyPriorityAndReceivedStatus() {
        Customer customer = customer(10L);
        when(customers.findById(10L)).thenReturn(Optional.of(customer));
        when(requests.save(any(ServiceRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.create(new ServiceRequestCreate(
                10L,
                null,
                "Via Roma 1",
                ServiceRequestType.EMERGENCY,
                "Water leak in kitchen",
                ServiceRequestPriority.LOW,
                ServiceRequestSourceChannel.PHONE,
                null
        ));

        assertThat(response.priority()).isEqualTo(ServiceRequestPriority.EMERGENCY);
        assertThat(response.status()).isEqualTo(ServiceRequestStatus.RECEIVED);

        ArgumentCaptor<ServiceRequest> captor = ArgumentCaptor.forClass(ServiceRequest.class);
        verify(requests).save(captor.capture());
        assertThat(captor.getValue().getPriority()).isEqualTo(ServiceRequestPriority.EMERGENCY);
        assertThat(captor.getValue().getStatus()).isEqualTo(ServiceRequestStatus.RECEIVED);
        verify(audit).record("SERVICE_REQUEST_CREATED", "ServiceRequest", null);
        verify(notificationEvents).publishEmergency(any(ServiceRequest.class));
    }

    @Test
    void keepsPreferredDateAndDefaultsPriorityForRoutineRequest() {
        Customer customer = customer(10L);
        when(customers.findById(10L)).thenReturn(Optional.of(customer));
        when(requests.save(any(ServiceRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));
        Instant preferredAt = Instant.parse("2026-06-02T09:00:00Z");

        var response = service.create(new ServiceRequestCreate(
                10L,
                null,
                "Via Roma 1",
                ServiceRequestType.MAINTENANCE,
                "Annual service",
                null,
                ServiceRequestSourceChannel.OFFICE,
                preferredAt
        ));

        assertThat(response.priority()).isEqualTo(ServiceRequestPriority.NORMAL);
        assertThat(response.preferredAppointmentAt()).isEqualTo(preferredAt);
    }

    @Test
    void rejectsInstallationFromAnotherCustomer() {
        Customer customer = customer(10L);
        Customer otherCustomer = customer(11L);
        Installation installation = installation(90L, otherCustomer);
        when(customers.findById(10L)).thenReturn(Optional.of(customer));
        when(installations.findById(90L)).thenReturn(Optional.of(installation));

        assertThatThrownBy(() -> service.create(new ServiceRequestCreate(
                10L,
                90L,
                "Via Roma 1",
                ServiceRequestType.REPAIR,
                "Repair pressure issue",
                ServiceRequestPriority.HIGH,
                ServiceRequestSourceChannel.PHONE,
                null
        )))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("Installation does not belong to customer");
    }

    @Test
    void acceptedQuoteCreatesJobToSchedule() {
        ServiceRequest request = request(42L, ServiceRequestStatus.QUOTE_SENT);
        when(requests.findById(42L)).thenReturn(Optional.of(request));
        when(requests.save(any(ServiceRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(jobs.findByServiceRequestId(42L)).thenReturn(Optional.empty());
        when(jobs.save(any(Job.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.updateStatus(42L, ServiceRequestStatus.QUOTE_ACCEPTED);

        assertThat(response.status()).isEqualTo(ServiceRequestStatus.TO_SCHEDULE);
        ArgumentCaptor<Job> captor = ArgumentCaptor.forClass(Job.class);
        verify(jobs).save(captor.capture());
        assertThat(captor.getValue().getStatus().name()).isEqualTo("TO_SCHEDULE");
    }

    private Customer customer(Long idValue) {
        Customer customer = new Customer();
        customer.setType(CustomerType.RESIDENTIAL);
        customer.setFullName("Mario Rossi");
        customer.setPhone("+39021234567");
        try {
            var id = Customer.class.getDeclaredField("id");
            id.setAccessible(true);
            id.set(customer, idValue);
        } catch (ReflectiveOperationException ex) {
            throw new IllegalStateException(ex);
        }
        return customer;
    }

    private Installation installation(Long idValue, Customer customer) {
        Installation installation = new Installation();
        installation.setCustomer(customer);
        try {
            var id = Installation.class.getDeclaredField("id");
            id.setAccessible(true);
            id.set(installation, idValue);
        } catch (ReflectiveOperationException ex) {
            throw new IllegalStateException(ex);
        }
        return installation;
    }

    private ServiceRequest request(Long idValue, ServiceRequestStatus status) {
        ServiceRequest request = new ServiceRequest();
        request.setCustomer(customer(10L));
        request.setLocation("Via Roma 1");
        request.setType(ServiceRequestType.REPAIR);
        request.setDescription("Repair pressure issue");
        request.setPriority(ServiceRequestPriority.HIGH);
        request.setSourceChannel(ServiceRequestSourceChannel.PHONE);
        request.setStatus(status);
        try {
            var id = ServiceRequest.class.getDeclaredField("id");
            id.setAccessible(true);
            id.set(request, idValue);
        } catch (ReflectiveOperationException ex) {
            throw new IllegalStateException(ex);
        }
        return request;
    }
}
