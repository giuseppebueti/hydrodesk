package com.hydrodesk.service;

import com.hydrodesk.audit.AuditService;
import com.hydrodesk.dto.DispatchDtos.AssignTechniciansRequest;
import com.hydrodesk.dto.DispatchDtos.ScheduleRequest;
import com.hydrodesk.entity.Customer;
import com.hydrodesk.entity.DomainEnums.CustomerType;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.DomainEnums.ServiceRequestType;
import com.hydrodesk.entity.Job;
import com.hydrodesk.entity.ServiceRequest;
import com.hydrodesk.entity.TechnicianProfile;
import com.hydrodesk.entity.User;
import com.hydrodesk.exception.BusinessRuleException;
import com.hydrodesk.mapper.JobMapper;
import com.hydrodesk.mapper.ServiceRequestMapper;
import com.hydrodesk.notification.NotificationEventPublisher;
import com.hydrodesk.repository.JobRepository;
import com.hydrodesk.repository.ServiceRequestRepository;
import com.hydrodesk.repository.TechnicianProfileRepository;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class DispatchServiceTest {

    private final ServiceRequestRepository requests = mock(ServiceRequestRepository.class);
    private final JobRepository jobs = mock(JobRepository.class);
    private final TechnicianProfileRepository technicians = mock(TechnicianProfileRepository.class);
    private final AuditService audit = mock(AuditService.class);
    private final StatusHistoryService statusHistory = mock(StatusHistoryService.class);
    private final NotificationEventPublisher notificationEvents = mock(NotificationEventPublisher.class);
    private final DispatchService service = new DispatchService(
            requests,
            jobs,
            technicians,
            new JobMapper(),
            new ServiceRequestMapper(),
            audit,
            statusHistory,
            notificationEvents
    );

    @Test
    void rejectsInactiveTechnicianAssignment() {
        Job job = job(70L);
        TechnicianProfile inactive = technician(8L, false, true);
        when(jobs.findById(70L)).thenReturn(Optional.of(job));
        when(technicians.findById(8L)).thenReturn(Optional.of(inactive));

        assertThatThrownBy(() -> service.assign(70L, new AssignTechniciansRequest(List.of(8L))))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("inactive technician");
    }

    @Test
    void schedulesRequestAndSetsStatuses() {
        ServiceRequest request = request(42L, ServiceRequestStatus.RECEIVED);
        TechnicianProfile technician = technician(5L, true, true);
        when(requests.findById(42L)).thenReturn(Optional.of(request));
        when(jobs.findByServiceRequestId(42L)).thenReturn(Optional.empty());
        when(technicians.findById(5L)).thenReturn(Optional.of(technician));
        when(jobs.save(any(Job.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(requests.save(any(ServiceRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.schedule(42L, new ScheduleRequest(
                List.of(5L),
                Instant.parse("2026-06-01T08:00:00Z"),
                Instant.parse("2026-06-01T09:00:00Z")
        ));

        assertThat(response.status()).isEqualTo(ServiceRequestStatus.SCHEDULED);
        assertThat(response.technicians()).hasSize(1);
        assertThat(response.technicians().get(0).id()).isEqualTo(5L);
        assertThat(request.getStatus()).isEqualTo(ServiceRequestStatus.SCHEDULED);
        verify(audit).record("REQUEST_SCHEDULED", "ServiceRequest", 42L);
        verify(notificationEvents).publishScheduled(any(Job.class));
    }

    private ServiceRequest request(Long idValue, ServiceRequestStatus status) {
        Customer customer = new Customer();
        customer.setType(CustomerType.RESIDENTIAL);
        customer.setFullName("Mario Rossi");
        customer.setPhone("+39021234567");
        setPrivateField(Customer.class, customer, "id", 10L);

        ServiceRequest request = new ServiceRequest();
        request.setCustomer(customer);
        request.setLocation("Via Roma 1");
        request.setType(ServiceRequestType.REPAIR);
        request.setDescription("Boiler issue");
        request.setStatus(status);
        setPrivateField(ServiceRequest.class, request, "id", idValue);
        return request;
    }

    private Job job(Long idValue) {
        Job job = new Job();
        setPrivateField(Job.class, job, "id", idValue);
        return job;
    }

    private TechnicianProfile technician(Long idValue, boolean active, boolean userActive) {
        User user = new User();
        setPrivateField(User.class, user, "displayName", "Technician");
        setPrivateField(User.class, user, "active", userActive);

        TechnicianProfile technician = new TechnicianProfile();
        technician.setUser(user);
        technician.setActive(active);
        setPrivateField(TechnicianProfile.class, technician, "id", idValue);
        return technician;
    }

    private void setPrivateField(Class<?> type, Object instance, String fieldName, Object value) {
        try {
            var field = type.getDeclaredField(fieldName);
            field.setAccessible(true);
            field.set(instance, value);
        } catch (ReflectiveOperationException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
