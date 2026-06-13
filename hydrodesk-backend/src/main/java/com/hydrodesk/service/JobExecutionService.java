package com.hydrodesk.service;

import com.hydrodesk.audit.AuditService;
import com.hydrodesk.dto.JobLifecycleDtos.JobLifecycleTransitionRequest;
import com.hydrodesk.dto.TechnicianJobDtos.AttachmentCreateRequest;
import com.hydrodesk.dto.TechnicianJobDtos.AttachmentResponse;
import com.hydrodesk.dto.TechnicianJobDtos.CompleteJobRequest;
import com.hydrodesk.dto.TechnicianJobDtos.DocumentationRequest;
import com.hydrodesk.dto.TechnicianJobDtos.SignatureCreateRequest;
import com.hydrodesk.dto.TechnicianJobDtos.SignatureResponse;
import com.hydrodesk.dto.TechnicianJobDtos.TechnicianJobDetail;
import com.hydrodesk.dto.TechnicianJobDtos.TechnicianJobSummary;
import com.hydrodesk.entity.Customer;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.Job;
import com.hydrodesk.entity.JobDocumentationEntities.Attachment;
import com.hydrodesk.entity.JobDocumentationEntities.Signature;
import com.hydrodesk.entity.ServiceRequest;
import com.hydrodesk.entity.TechnicianProfile;
import com.hydrodesk.exception.BusinessRuleException;
import com.hydrodesk.repository.AttachmentRepository;
import com.hydrodesk.repository.JobRepository;
import com.hydrodesk.repository.SignatureRepository;
import com.hydrodesk.repository.TechnicianProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class JobExecutionService {

    private final JobRepository jobs;
    private final TechnicianProfileRepository technicians;
    private final AttachmentRepository attachments;
    private final SignatureRepository signatures;
    private final JobLifecycleService lifecycle;
    private final AuditService audit;

    public JobExecutionService(
            JobRepository jobs,
            TechnicianProfileRepository technicians,
            AttachmentRepository attachments,
            SignatureRepository signatures,
            JobLifecycleService lifecycle,
            AuditService audit
    ) {
        this.jobs = jobs;
        this.technicians = technicians;
        this.attachments = attachments;
        this.signatures = signatures;
        this.lifecycle = lifecycle;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<TechnicianJobSummary> myJobs(Long userId) {
        TechnicianProfile technician = activeTechnicianProfile(userId);
        return jobs.findDistinctByTechniciansUserIdOrderByScheduledStartAscIdAsc(technician.getUser().getId()).stream()
                .map(this::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public TechnicianJobDetail detail(Long userId, Long jobId) {
        Job job = assignedJob(userId, jobId);
        return toDetail(job);
    }

    @Transactional
    public TechnicianJobDetail start(Long userId, Long jobId) {
        TechnicianProfile technician = activeTechnicianProfile(userId);
        assignedJob(technician, jobId);
        lifecycle.transition(
                userId,
                technician.getUser().getRoles(),
                jobId,
                new JobLifecycleTransitionRequest(ServiceRequestStatus.IN_PROGRESS, false, null, null, null)
        );
        return detail(userId, jobId);
    }

    @Transactional
    public TechnicianJobDetail document(Long userId, Long jobId, DocumentationRequest request) {
        Job job = assignedJob(userId, jobId);
        ensureDocumentable(job);
        String technical = normalizeText(request.technicalNotes());
        String materials = normalizeText(request.materialsUsed());
        if (technical == null && materials == null) {
            throw new BusinessRuleException("At least one documentation field is required");
        }
        job.setInternalNotes(mergeNotes(job.getInternalNotes(), technical, materials));
        Job saved = jobs.save(job);
        audit.record("JOB_DOCUMENTED", "Job", saved.getId());
        return toDetail(saved);
    }

    @Transactional
    public AttachmentResponse addAttachment(Long userId, Long jobId, AttachmentCreateRequest request) {
        Job job = assignedJob(userId, jobId);
        ensureDocumentable(job);
        Attachment attachment = new Attachment();
        attachment.setJob(job);
        attachment.setInstallation(job.getInstallation());
        attachment.setType(request.type().trim());
        attachment.setFileName(request.fileName().trim());
        attachment.setContentType(request.contentType().trim());
        attachment.setSizeBytes(request.sizeBytes());
        attachment.setStorageKey(request.storageKey().trim());
        attachment.setUploadedBy(userId);
        attachment.setUploadedAt(Instant.now());
        Attachment saved = attachments.save(attachment);
        audit.record("JOB_ATTACHMENT_ADDED", "Job", job.getId());
        return toAttachmentResponse(saved);
    }

    @Transactional
    public SignatureResponse addSignature(Long userId, Long jobId, SignatureCreateRequest request) {
        Job job = assignedJob(userId, jobId);
        ensureDocumentable(job);
        Signature signature = signatures.findFirstByJobIdOrderByCapturedAtDescIdDesc(jobId).orElseGet(Signature::new);
        signature.setJob(job);
        signature.setSignerName(request.signerName().trim());
        signature.setStorageKey(request.storageKey().trim());
        signature.setCapturedAt(request.capturedAt() == null ? Instant.now() : request.capturedAt());
        Signature saved = signatures.save(signature);
        audit.record("JOB_SIGNATURE_CAPTURED", "Job", job.getId());
        return toSignatureResponse(saved);
    }

    @Transactional
    public TechnicianJobDetail complete(Long userId, Long jobId, CompleteJobRequest request) {
        TechnicianProfile technician = activeTechnicianProfile(userId);
        assignedJob(technician, jobId);
        lifecycle.transition(
                userId,
                technician.getUser().getRoles(),
                jobId,
                new JobLifecycleTransitionRequest(ServiceRequestStatus.COMPLETED, false, request.completionNotes(), null, null)
        );
        return detail(userId, jobId);
    }

    private TechnicianProfile activeTechnicianProfile(Long userId) {
        TechnicianProfile technician = technicians.findByUserId(userId)
                .orElseThrow(() -> new BusinessRuleException("Technician profile not found"));
        if (!technician.isActive() || !technician.getUser().isActive()) {
            throw new BusinessRuleException("Technician profile is inactive");
        }
        return technician;
    }

    private Job assignedJob(Long userId, Long jobId) {
        TechnicianProfile technician = activeTechnicianProfile(userId);
        return assignedJob(technician, jobId);
    }

    private Job assignedJob(TechnicianProfile technician, Long jobId) {
        Job job = jobs.findById(jobId)
                .orElseThrow(() -> new BusinessRuleException("Job not found"));
        boolean assigned = job.getTechnicians().stream()
                .anyMatch(candidate -> candidate.getId().equals(technician.getId()));
        if (!assigned) {
            throw new BusinessRuleException("Job is not assigned to the current technician");
        }
        return job;
    }

    private void ensureDocumentable(Job job) {
        if (job.getStatus() != ServiceRequestStatus.IN_PROGRESS && job.getStatus() != ServiceRequestStatus.COMPLETED) {
            throw new BusinessRuleException("Job documentation is allowed only for IN_PROGRESS or COMPLETED jobs");
        }
    }

    private TechnicianJobSummary toSummary(Job job) {
        ServiceRequest request = job.getServiceRequest();
        Customer customer = request.getCustomer();
        return new TechnicianJobSummary(
                job.getId(),
                request.getId(),
                customer.getId(),
                displayName(customer),
                request.getLocation(),
                request.getType(),
                job.getScheduledStart(),
                job.getScheduledEnd(),
                request.getStatus(),
                job.getStartedAt(),
                job.getCompletedAt()
        );
    }

    private TechnicianJobDetail toDetail(Job job) {
        ServiceRequest request = job.getServiceRequest();
        Customer customer = request.getCustomer();
        List<AttachmentResponse> attachmentList = attachments.findByJobIdOrderByUploadedAtAscIdAsc(job.getId()).stream()
                .map(this::toAttachmentResponse)
                .toList();
        SignatureResponse signature = signatures.findFirstByJobIdOrderByCapturedAtDescIdDesc(job.getId())
                .map(this::toSignatureResponse)
                .orElse(null);
        return new TechnicianJobDetail(
                job.getId(),
                request.getId(),
                customer.getId(),
                displayName(customer),
                job.getInstallation() == null ? null : job.getInstallation().getId(),
                request.getLocation(),
                request.getType(),
                job.getScheduledStart(),
                job.getScheduledEnd(),
                request.getStatus(),
                job.getStartedAt(),
                job.getCompletedAt(),
                job.getInternalNotes(),
                job.getCompletionNotes(),
                attachmentList,
                signature
        );
    }

    private AttachmentResponse toAttachmentResponse(Attachment attachment) {
        return new AttachmentResponse(
                attachment.getId(),
                attachment.getJob().getId(),
                attachment.getInstallation() == null ? null : attachment.getInstallation().getId(),
                attachment.getType(),
                attachment.getFileName(),
                attachment.getContentType(),
                attachment.getSizeBytes(),
                attachment.getStorageKey(),
                attachment.getUploadedBy(),
                attachment.getUploadedAt()
        );
    }

    private SignatureResponse toSignatureResponse(Signature signature) {
        return new SignatureResponse(
                signature.getId(),
                signature.getJob().getId(),
                signature.getSignerName(),
                signature.getCapturedAt(),
                signature.getStorageKey()
        );
    }

    private String displayName(Customer customer) {
        return customer.getCompanyName() != null ? customer.getCompanyName() : customer.getFullName();
    }

    private String mergeNotes(String existing, String technical, String materials) {
        StringBuilder merged = new StringBuilder(existing == null ? "" : existing.trim());
        if (technical != null) {
            if (!merged.isEmpty()) {
                merged.append('\n');
            }
            merged.append("Technical notes: ").append(technical);
        }
        if (materials != null) {
            if (!merged.isEmpty()) {
                merged.append('\n');
            }
            merged.append("Materials used: ").append(materials);
        }
        return merged.toString();
    }

    private String normalizeText(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
