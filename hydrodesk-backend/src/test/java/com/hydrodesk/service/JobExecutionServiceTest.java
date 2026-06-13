package com.hydrodesk.service;

import com.hydrodesk.audit.AuditService;
import com.hydrodesk.dto.TechnicianJobDtos.CompleteJobRequest;
import com.hydrodesk.entity.Customer;
import com.hydrodesk.entity.DomainEnums.CustomerType;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.Job;
import com.hydrodesk.entity.ServiceRequest;
import com.hydrodesk.entity.TechnicianProfile;
import com.hydrodesk.entity.User;
import com.hydrodesk.exception.BusinessRuleException;
import com.hydrodesk.repository.AttachmentRepository;
import com.hydrodesk.repository.JobRepository;
import com.hydrodesk.repository.SignatureRepository;
import com.hydrodesk.repository.TechnicianProfileRepository;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class JobExecutionServiceTest {

    private final JobRepository jobs = mock(JobRepository.class);
    private final TechnicianProfileRepository technicians = mock(TechnicianProfileRepository.class);
    private final AttachmentRepository attachments = mock(AttachmentRepository.class);
    private final SignatureRepository signatures = mock(SignatureRepository.class);
    private final JobLifecycleService lifecycle = mock(JobLifecycleService.class);
    private final AuditService audit = mock(AuditService.class);
    private final JobExecutionService service = new JobExecutionService(
            jobs,
            technicians,
            attachments,
            signatures,
            lifecycle,
            audit
    );

    @Test
    void rejectsCompletionWithoutNotes() {
        TechnicianProfile technician = technician(5L, 3L, true, true);
        Job job = assignedJob(77L, technician, ServiceRequestStatus.IN_PROGRESS);
        when(technicians.findByUserId(3L)).thenReturn(Optional.of(technician));
        when(jobs.findById(77L)).thenReturn(Optional.of(job));
        doThrow(new BusinessRuleException("Completion notes are required"))
                .when(lifecycle).transition(eq(3L), any(), eq(77L), any());

        assertThatThrownBy(() -> service.complete(3L, 77L, new CompleteJobRequest("   ")))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("Completion notes");
    }

    @Test
    void rejectsTechnicianNotAssignedToJob() {
        TechnicianProfile technician = technician(5L, 3L, true, true);
        TechnicianProfile other = technician(9L, 11L, true, true);
        Job job = assignedJob(77L, other, ServiceRequestStatus.SCHEDULED);
        when(technicians.findByUserId(3L)).thenReturn(Optional.of(technician));
        when(jobs.findById(77L)).thenReturn(Optional.of(job));

        assertThatThrownBy(() -> service.start(3L, 77L))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("not assigned");
    }

    @Test
    void startsAssignedScheduledJob() {
        TechnicianProfile technician = technician(5L, 3L, true, true);
        Job job = assignedJob(77L, technician, ServiceRequestStatus.SCHEDULED);
        when(technicians.findByUserId(3L)).thenReturn(Optional.of(technician));
        when(jobs.findById(77L)).thenReturn(Optional.of(job));
        when(attachments.findByJobIdOrderByUploadedAtAscIdAsc(77L)).thenReturn(List.of());
        when(signatures.findFirstByJobIdOrderByCapturedAtDescIdDesc(77L)).thenReturn(Optional.empty());

        var response = service.start(3L, 77L);

        verify(lifecycle).transition(eq(3L), any(), eq(77L), any());
        assertThat(response.id()).isEqualTo(77L);
    }

    private Job assignedJob(Long id, TechnicianProfile assignedTechnician, ServiceRequestStatus status) {
        Customer customer = new Customer();
        customer.setType(CustomerType.RESIDENTIAL);
        customer.setFullName("Mario Rossi");
        customer.setPhone("+39021234567");
        setPrivateField(Customer.class, customer, "id", 10L);

        ServiceRequest request = new ServiceRequest();
        request.setCustomer(customer);
        request.setLocation("Via Roma 1");
        setPrivateField(ServiceRequest.class, request, "id", 42L);

        Job job = new Job();
        job.setServiceRequest(request);
        job.setScheduledStart(Instant.parse("2026-06-01T08:00:00Z"));
        job.setScheduledEnd(Instant.parse("2026-06-01T10:00:00Z"));
        job.setStatus(status);
        LinkedHashSet<TechnicianProfile> assigned = new LinkedHashSet<>();
        assigned.add(assignedTechnician);
        job.setTechnicians(assigned);
        setPrivateField(Job.class, job, "id", id);
        return job;
    }

    private TechnicianProfile technician(Long technicianId, Long userId, boolean active, boolean userActive) {
        User user = new User();
        setPrivateField(User.class, user, "id", userId);
        setPrivateField(User.class, user, "displayName", "Tech");
        setPrivateField(User.class, user, "active", userActive);

        TechnicianProfile technician = new TechnicianProfile();
        technician.setUser(user);
        technician.setActive(active);
        setPrivateField(TechnicianProfile.class, technician, "id", technicianId);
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
