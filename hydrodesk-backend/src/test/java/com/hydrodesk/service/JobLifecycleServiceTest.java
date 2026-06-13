package com.hydrodesk.service;

import com.hydrodesk.audit.AuditService;
import com.hydrodesk.dto.InventoryDtos.MaterialUsageRequest;
import com.hydrodesk.dto.JobLifecycleDtos.JobLifecycleTransitionRequest;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.DomainEnums.Role;
import com.hydrodesk.entity.Job;
import com.hydrodesk.exception.BusinessRuleException;
import com.hydrodesk.notification.NotificationEventPublisher;
import com.hydrodesk.repository.JobRepository;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class JobLifecycleServiceTest {

    private final JobRepository jobs = mock(JobRepository.class);
    private final AuditService audit = mock(AuditService.class);
    private final StatusHistoryService statusHistory = mock(StatusHistoryService.class);
    private final InventoryService inventory = mock(InventoryService.class);
    private final NotificationEventPublisher notificationEvents = mock(NotificationEventPublisher.class);
    private final JobLifecycleService service = new JobLifecycleService(jobs, audit, statusHistory, inventory, notificationEvents);

    @Test
    void allowsValidTransitionAndWritesAudit() {
        Job job = job(77L, ServiceRequestStatus.SCHEDULED);
        when(jobs.findById(77L)).thenReturn(Optional.of(job));
        when(jobs.save(any(Job.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.transition(
                2L,
                Set.of(Role.DISPATCHER),
                77L,
                new JobLifecycleTransitionRequest(ServiceRequestStatus.IN_PROGRESS, false, null, List.of(new MaterialUsageRequest(5L, 1)), null)
        );

        assertThat(response.previousStatus()).isEqualTo(ServiceRequestStatus.SCHEDULED);
        assertThat(response.currentStatus()).isEqualTo(ServiceRequestStatus.IN_PROGRESS);
        verify(audit).record(
                eq("JOB_STATUS_CHANGED"),
                eq("Job"),
                eq(77L),
                eq(2L),
                eq("SCHEDULED"),
                eq("IN_PROGRESS")
        );
        verify(notificationEvents).publishJobStarted(any(Job.class));
    }

    @Test
    void blocksPaymentBeforeCompletion() {
        Job job = job(77L, ServiceRequestStatus.SCHEDULED);
        when(jobs.findById(77L)).thenReturn(Optional.of(job));

        assertThatThrownBy(() -> service.transition(
                4L,
                Set.of(Role.ACCOUNTANT),
                77L,
                new JobLifecycleTransitionRequest(ServiceRequestStatus.PAID, false, null, null, null)
        )).isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("Invalid lifecycle transition");
    }

    @Test
    void blocksInvalidTransitionWithoutOverride() {
        Job job = job(77L, ServiceRequestStatus.SCHEDULED);
        when(jobs.findById(77L)).thenReturn(Optional.of(job));

        assertThatThrownBy(() -> service.transition(
                2L,
                Set.of(Role.DISPATCHER),
                77L,
                new JobLifecycleTransitionRequest(ServiceRequestStatus.COMPLETED, false, "ok", null, null)
        )).isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("Invalid lifecycle transition");
    }

    @Test
    void allowsOverrideForAdministrator() {
        Job job = job(77L, ServiceRequestStatus.SCHEDULED);
        when(jobs.findById(77L)).thenReturn(Optional.of(job));
        when(jobs.save(any(Job.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.transition(
                1L,
                Set.of(Role.ADMINISTRATOR),
                77L,
                new JobLifecycleTransitionRequest(ServiceRequestStatus.CANCELLED, true, null, null, null)
        );

        assertThat(response.currentStatus()).isEqualTo(ServiceRequestStatus.CANCELLED);
    }

    @Test
    void requiresCompletionNotesForCompletion() {
        Job job = job(77L, ServiceRequestStatus.IN_PROGRESS);
        when(jobs.findById(77L)).thenReturn(Optional.of(job));

        assertThatThrownBy(() -> service.transition(
                3L,
                Set.of(Role.DISPATCHER),
                77L,
                new JobLifecycleTransitionRequest(ServiceRequestStatus.COMPLETED, false, "   ", null, null)
        )).isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("Completion notes");
    }

    private Job job(Long id, ServiceRequestStatus status) {
        Job job = new Job();
        job.setStatus(status);
        setPrivateField(Job.class, job, "id", id);
        return job;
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
