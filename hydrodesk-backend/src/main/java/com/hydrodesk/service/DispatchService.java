package com.hydrodesk.service;

import com.hydrodesk.audit.AuditService;
import com.hydrodesk.dto.DispatchDtos.AssignTechniciansRequest;
import com.hydrodesk.dto.DispatchDtos.JobResponse;
import com.hydrodesk.dto.DispatchDtos.ScheduleRequest;
import com.hydrodesk.dto.DispatchDtos.TechnicianResponse;
import com.hydrodesk.dto.ServiceRequestDtos.ServiceRequestResponse;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.Job;
import com.hydrodesk.entity.ServiceRequest;
import com.hydrodesk.entity.TechnicianProfile;
import com.hydrodesk.exception.BusinessRuleException;
import com.hydrodesk.mapper.JobMapper;
import com.hydrodesk.mapper.ServiceRequestMapper;
import com.hydrodesk.notification.NotificationEventPublisher;
import com.hydrodesk.repository.JobRepository;
import com.hydrodesk.repository.ServiceRequestRepository;
import com.hydrodesk.repository.TechnicianProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class DispatchService {

    private final ServiceRequestRepository requests;
    private final JobRepository jobs;
    private final TechnicianProfileRepository technicians;
    private final JobMapper mapper;
    private final ServiceRequestMapper requestMapper;
    private final AuditService audit;
    private final StatusHistoryService statusHistory;
    private final NotificationEventPublisher notificationEvents;

    public DispatchService(
            ServiceRequestRepository requests,
            JobRepository jobs,
            TechnicianProfileRepository technicians,
            JobMapper mapper,
            ServiceRequestMapper requestMapper,
            AuditService audit,
            StatusHistoryService statusHistory,
            NotificationEventPublisher notificationEvents
    ) {
        this.requests = requests;
        this.jobs = jobs;
        this.technicians = technicians;
        this.mapper = mapper;
        this.requestMapper = requestMapper;
        this.audit = audit;
        this.statusHistory = statusHistory;
        this.notificationEvents = notificationEvents;
    }

    @Transactional(readOnly = true)
    public List<ServiceRequestResponse> unscheduledRequests() {
        return requests.findReadyForScheduling().stream()
                .map(requestMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TechnicianResponse> activeTechnicians() {
        return technicians.findActive().stream()
                .map(technician -> new TechnicianResponse(
                        technician.getId(),
                        technician.getUser().getId(),
                        technician.getUser().getDisplayName(),
                        technician.getSeniority(),
                        technician.getDailyCost(),
                        technician.isActive() && technician.getUser().isActive()
                ))
                .toList();
    }

    @Transactional
    public JobResponse schedule(Long requestId, ScheduleRequest schedule) {
        if (!schedule.scheduledStart().isBefore(schedule.scheduledEnd())) {
            throw new BusinessRuleException("scheduledStart must be before scheduledEnd");
        }
        ServiceRequest request = requests.findById(requestId)
                .orElseThrow(() -> new BusinessRuleException("Service request not found"));
        if (request.getStatus() != ServiceRequestStatus.RECEIVED && request.getStatus() != ServiceRequestStatus.QUOTE_ACCEPTED) {
            throw new BusinessRuleException("Only RECEIVED or QUOTE_ACCEPTED requests can be scheduled");
        }
        List<TechnicianProfile> assignedTechnicians = activeTechniciansByIds(schedule.technicianIds());
        Job job = jobs.findByServiceRequestId(requestId)
                .orElseGet(() -> mapper.fromSchedule(request, assignedTechnicians, schedule));
        ServiceRequestStatus previousServiceRequestStatus = job.getStatus();
        job.setTechnicians(new LinkedHashSet<>(assignedTechnicians));
        job.setScheduledStart(schedule.scheduledStart());
        job.setScheduledEnd(schedule.scheduledEnd());
        job.setStatus(ServiceRequestStatus.SCHEDULED);
        Job saved = jobs.save(job);
        ServiceRequestStatus previousRequestStatus = request.getStatus();
        request.setStatus(ServiceRequestStatus.SCHEDULED);
        requests.save(request);
        statusHistory.record("ServiceRequest", request.getId(), previousRequestStatus, request.getStatus());
        statusHistory.record("Job", saved.getId(), previousServiceRequestStatus, saved.getStatus());
        audit.record("REQUEST_SCHEDULED", "ServiceRequest", request.getId());
        audit.record("JOB_SCHEDULED", "Job", saved.getId());
        notificationEvents.publishScheduled(saved);
        return mapper.toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<JobResponse> listJobs(Instant from, Instant to, ServiceRequestStatus status) {
        List<Job> result;
        if (from == null && to == null) {
            result = jobs.findDistinctByOrderByScheduledStartAscIdAsc();
        } else if (from != null && to != null) {
            result = jobs.findDistinctByScheduledStartGreaterThanEqualAndScheduledEndLessThanEqualOrderByScheduledStartAscIdAsc(from, to);
        } else if (from != null) {
            result = jobs.findDistinctByScheduledStartGreaterThanEqualOrderByScheduledStartAscIdAsc(from);
        } else {
            result = jobs.findDistinctByScheduledEndLessThanEqualOrderByScheduledStartAscIdAsc(to);
        }
        return result.stream()
                .filter(job -> status == null || job.getStatus() == status)
                .map(mapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public JobResponse detail(Long id) {
        Job job = jobs.findById(id)
                .orElseThrow(() -> new BusinessRuleException("Job not found"));
        return mapper.toResponse(job);
    }

    @Transactional
    public JobResponse assign(Long id, AssignTechniciansRequest assignment) {
        Job job = jobs.findById(id)
                .orElseThrow(() -> new BusinessRuleException("Job not found"));
        Set<Long> previousIds = job.getTechnicians().stream().map(TechnicianProfile::getId).collect(Collectors.toSet());
        List<TechnicianProfile> technicianSet = activeTechniciansByIds(assignment.technicianIds());
        job.setTechnicians(new LinkedHashSet<>(technicianSet));
        Job saved = jobs.save(job);
        Set<Long> newIds = technicianSet.stream().map(TechnicianProfile::getId).collect(Collectors.toSet());
        if (previousIds.isEmpty()) {
            audit.record("JOB_ASSIGNED", "Job", saved.getId());
        } else if (!previousIds.equals(newIds)) {
            audit.record("JOB_REASSIGNED", "Job", saved.getId());
        }
        return mapper.toResponse(saved);
    }

    private List<TechnicianProfile> activeTechniciansByIds(List<Long> technicianIds) {
        if (technicianIds == null || technicianIds.isEmpty()) {
            throw new BusinessRuleException("At least one technician is required");
        }
        List<Long> deduplicated = technicianIds.stream()
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        if (deduplicated.isEmpty()) {
            throw new BusinessRuleException("At least one technician is required");
        }
        return deduplicated.stream().map(this::activeTechnician).toList();
    }

    private TechnicianProfile activeTechnician(Long id) {
        TechnicianProfile technician = technicians.findById(id)
                .orElseThrow(() -> new BusinessRuleException("Technician not found"));
        if (!technician.isActive() || !technician.getUser().isActive()) {
            throw new BusinessRuleException("Cannot assign inactive technician");
        }
        return technician;
    }
}
