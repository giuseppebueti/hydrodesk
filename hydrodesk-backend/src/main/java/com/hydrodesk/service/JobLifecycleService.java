package com.hydrodesk.service;

import com.hydrodesk.audit.AuditService;
import com.hydrodesk.dto.InventoryDtos.MaterialReturnRequest;
import com.hydrodesk.dto.InventoryDtos.MaterialUsageRequest;
import com.hydrodesk.dto.JobLifecycleDtos.JobLifecycleResponse;
import com.hydrodesk.dto.JobLifecycleDtos.JobLifecycleTransitionRequest;
import com.hydrodesk.entity.DomainEnums.Role;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.Job;
import com.hydrodesk.entity.ServiceRequest;
import com.hydrodesk.exception.BusinessRuleException;
import com.hydrodesk.notification.NotificationEventPublisher;
import com.hydrodesk.repository.JobRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Set;

@Service
public class JobLifecycleService {

    private final JobRepository jobs;
    private final AuditService audit;
    private final StatusHistoryService statusHistory;
    private final InventoryService inventory;
    private final NotificationEventPublisher notificationEvents;

    public JobLifecycleService(
            JobRepository jobs,
            AuditService audit,
            StatusHistoryService statusHistory,
            InventoryService inventory,
            NotificationEventPublisher notificationEvents
    ) {
        this.jobs = jobs;
        this.audit = audit;
        this.statusHistory = statusHistory;
        this.inventory = inventory;
        this.notificationEvents = notificationEvents;
    }

    @Transactional
    public JobLifecycleResponse transition(
            Long actorUserId,
            Set<Role> actorRoles,
            Long jobId,
            JobLifecycleTransitionRequest request
    ) {
        Job job = jobs.findById(jobId).orElseThrow(() -> new BusinessRuleException("Job not found"));
        ServiceRequestStatus source = job.getStatus();
        ServiceRequestStatus target = request.targetStatus();
        if (target == null) {
            throw new BusinessRuleException("Target status is required");
        }
        validateTechnicianAccess(actorUserId, actorRoles, job, source, target);
        if (source == target) {
            return toResponse(job, source);
        }

        if (target == ServiceRequestStatus.COMPLETED && isBlank(request.completionNotes())) {
            throw new BusinessRuleException("Completion notes are required");
        }
        if (source == ServiceRequestStatus.SCHEDULED && target == ServiceRequestStatus.IN_PROGRESS && isEmpty(request.materialsUsed())) {
            throw new BusinessRuleException("Materials used are required when starting a job");
        }
        if (source == ServiceRequestStatus.IN_PROGRESS && target == ServiceRequestStatus.COMPLETED && isEmpty(request.materialsReturned())) {
            throw new BusinessRuleException("Returned materials are required when completing a job");
        }

        boolean allowed = isTransitionAllowed(source, target);
        if (!allowed) {
            if (!request.override()) {
                throw new BusinessRuleException("Invalid lifecycle transition from " + source + " to " + target);
            }
            if (!hasOverridePermission(actorRoles)) {
                throw new BusinessRuleException("Override transition requires administrator role");
            }
        }

        applyMaterialMovements(actorUserId, actorRoles, job.getId(), source, target, request.materialsUsed(), request.materialsReturned());
        applyTransition(job, target, request.completionNotes());
        Job saved = jobs.save(job);
        statusHistory.record("Job", saved.getId(), actorUserId, source, saved.getStatus());
        syncRequestStatus(saved, actorUserId, source, target);
        audit.record(
                "JOB_STATUS_CHANGED",
                "Job",
                saved.getId(),
                actorUserId,
                source.name(),
                saved.getStatus().name()
        );
        publishNotification(source, saved);
        return toResponse(saved, source);
    }

    private void applyTransition(Job job, ServiceRequestStatus target, String completionNotes) {
        Instant now = Instant.now();
        if (target == ServiceRequestStatus.IN_PROGRESS && job.getStartedAt() == null) {
            job.setStartedAt(now);
        }
        if (target == ServiceRequestStatus.COMPLETED) {
            job.setCompletionNotes(completionNotes == null ? null : completionNotes.trim());
            job.setCompletedAt(now);
        }
        job.setStatus(target);
    }

    private boolean isTransitionAllowed(ServiceRequestStatus source, ServiceRequestStatus target) {
        return switch (source) {
            case RECEIVED -> target == ServiceRequestStatus.TO_SCHEDULE || target == ServiceRequestStatus.SCHEDULED || target == ServiceRequestStatus.ON_HOLD || target == ServiceRequestStatus.CANCELLED || target == ServiceRequestStatus.REFUSED_BY_CLIENT || target == ServiceRequestStatus.REFUSED_BY_US;
            case TO_SCHEDULE -> target == ServiceRequestStatus.SCHEDULED || target == ServiceRequestStatus.REFUSED_BY_CLIENT || target == ServiceRequestStatus.REFUSED_BY_US || target == ServiceRequestStatus.ON_HOLD || target == ServiceRequestStatus.CANCELLED;
            case SCHEDULED -> target == ServiceRequestStatus.IN_PROGRESS || target == ServiceRequestStatus.ON_HOLD || target == ServiceRequestStatus.CANCELLED;
            case IN_PROGRESS -> target == ServiceRequestStatus.COMPLETED || target == ServiceRequestStatus.ON_HOLD;
            case COMPLETED -> target == ServiceRequestStatus.PARTIALLY_PAID || target == ServiceRequestStatus.PAID;
            case PARTIALLY_PAID -> target == ServiceRequestStatus.PAID;
            case ON_HOLD -> target == ServiceRequestStatus.TO_SCHEDULE || target == ServiceRequestStatus.SCHEDULED || target == ServiceRequestStatus.CANCELLED;
            case REFUSED_BY_CLIENT, REFUSED_BY_US -> target == ServiceRequestStatus.CLOSED;
            case SURVEY_DONE, QUOTE_SENT, QUOTE_ACCEPTED, PAID, CLOSED, CANCELLED -> false;
        };
    }

    private void syncRequestStatus(Job job, Long actorUserId, ServiceRequestStatus source, ServiceRequestStatus target) {
        ServiceRequest request = job.getServiceRequest();
        if (request == null) {
            return;
        }
        ServiceRequestStatus previous = request.getStatus();
        ServiceRequestStatus next = switch (target) {
            case SCHEDULED -> ServiceRequestStatus.SCHEDULED;
            case TO_SCHEDULE -> ServiceRequestStatus.TO_SCHEDULE;
            case IN_PROGRESS -> ServiceRequestStatus.IN_PROGRESS;
            case COMPLETED -> ServiceRequestStatus.COMPLETED;
            case REFUSED_BY_CLIENT -> ServiceRequestStatus.REFUSED_BY_CLIENT;
            case REFUSED_BY_US -> ServiceRequestStatus.REFUSED_BY_US;
            case PARTIALLY_PAID -> ServiceRequestStatus.PARTIALLY_PAID;
            case PAID -> ServiceRequestStatus.PAID;
            case CLOSED -> ServiceRequestStatus.CLOSED;
            case CANCELLED -> ServiceRequestStatus.CANCELLED;
            case ON_HOLD -> ServiceRequestStatus.ON_HOLD;
            default -> previous;
        };
        if (previous == next) {
            return;
        }
        request.setStatus(next);
        statusHistory.record("ServiceRequest", request.getId(), actorUserId, previous, next);
    }

    private void validateTechnicianAccess(Long actorUserId, Set<Role> roles, Job job, ServiceRequestStatus source, ServiceRequestStatus target) {
        if (roles == null || !roles.contains(Role.TECHNICIAN) || hasOverridePermission(roles) || roles.contains(Role.DISPATCHER) || roles.contains(Role.ACCOUNTANT)) {
            return;
        }
        boolean assigned = job.getTechnicians().stream()
                .anyMatch(technician -> technician.getUser().getId().equals(actorUserId));
        if (!assigned) {
            throw new BusinessRuleException("Technician can change only assigned jobs");
        }
        boolean allowed = (source == ServiceRequestStatus.SCHEDULED && target == ServiceRequestStatus.IN_PROGRESS)
                || (source == ServiceRequestStatus.IN_PROGRESS && target == ServiceRequestStatus.COMPLETED);
        if (!allowed) {
            throw new BusinessRuleException("Technician can only start or complete assigned jobs");
        }
    }

    private boolean hasOverridePermission(Set<Role> roles) {
        return roles != null && roles.contains(Role.ADMINISTRATOR);
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }

    private boolean isEmpty(List<?> values) {
        return values == null || values.isEmpty();
    }

    private void applyMaterialMovements(
            Long actorUserId,
            Set<Role> actorRoles,
            Long jobId,
            ServiceRequestStatus source,
            ServiceRequestStatus target,
            List<MaterialUsageRequest> materialsUsed,
            List<MaterialReturnRequest> materialsReturned
    ) {
        if (source == ServiceRequestStatus.SCHEDULED && target == ServiceRequestStatus.IN_PROGRESS) {
            materialsUsed.forEach(material -> inventory.allocateMaterialOnStart(actorUserId, actorRoles, jobId, material));
        }
        if (source == ServiceRequestStatus.IN_PROGRESS && target == ServiceRequestStatus.COMPLETED) {
            materialsReturned.forEach(material -> inventory.returnMaterial(actorUserId, actorRoles, jobId, material));
        }
    }

    private void publishNotification(ServiceRequestStatus source, Job job) {
        if (source == ServiceRequestStatus.SCHEDULED && job.getStatus() == ServiceRequestStatus.IN_PROGRESS) {
            notificationEvents.publishJobStarted(job);
        }
        if (source == ServiceRequestStatus.IN_PROGRESS && job.getStatus() == ServiceRequestStatus.COMPLETED) {
            notificationEvents.publishJobCompleted(job);
        }
    }

    private JobLifecycleResponse toResponse(Job job, ServiceRequestStatus source) {
        return new JobLifecycleResponse(
                job.getId(),
                source,
                job.getStatus(),
                job.getStartedAt(),
                job.getCompletedAt(),
                job.getCompletionNotes()
        );
    }
}
