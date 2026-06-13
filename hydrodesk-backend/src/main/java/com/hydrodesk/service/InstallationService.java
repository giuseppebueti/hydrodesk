package com.hydrodesk.service;

import com.hydrodesk.audit.AuditService;
import com.hydrodesk.dto.CustomerDtos.InstallationRequest;
import com.hydrodesk.dto.CustomerDtos.InstallationResponse;
import com.hydrodesk.dto.PagedResponse;
import com.hydrodesk.dto.ReportDtos.ComplianceAttachment;
import com.hydrodesk.dto.ReportDtos.ComplianceEvidenceResponse;
import com.hydrodesk.dto.ReportDtos.ComplianceJobEvidence;
import com.hydrodesk.dto.ReportDtos.ComplianceMaterial;
import com.hydrodesk.dto.ReportDtos.ComplianceSignature;
import com.hydrodesk.entity.Customer;
import com.hydrodesk.entity.Installation;
import com.hydrodesk.entity.Job;
import com.hydrodesk.entity.JobDocumentationEntities.Attachment;
import com.hydrodesk.entity.JobDocumentationEntities.Signature;
import com.hydrodesk.entity.JobMaterial;
import com.hydrodesk.exception.BusinessRuleException;
import com.hydrodesk.mapper.CustomerMapper;
import com.hydrodesk.repository.AttachmentRepository;
import com.hydrodesk.repository.CustomerRepository;
import com.hydrodesk.repository.InstallationRepository;
import com.hydrodesk.repository.JobMaterialRepository;
import com.hydrodesk.repository.ReportRepository;
import com.hydrodesk.repository.SignatureRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class InstallationService {

    private final InstallationRepository installations;
    private final CustomerRepository customers;
    private final ReportRepository reports;
    private final AttachmentRepository attachments;
    private final SignatureRepository signatures;
    private final JobMaterialRepository materials;
    private final CustomerMapper mapper;
    private final AuditService audit;

    public InstallationService(
            InstallationRepository installations,
            CustomerRepository customers,
            ReportRepository reports,
            AttachmentRepository attachments,
            SignatureRepository signatures,
            JobMaterialRepository materials,
            CustomerMapper mapper,
            AuditService audit
    ) {
        this.installations = installations;
        this.customers = customers;
        this.reports = reports;
        this.attachments = attachments;
        this.signatures = signatures;
        this.materials = materials;
        this.mapper = mapper;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PagedResponse<InstallationResponse> list(Long customerId, int page, int size) {
        PageRequest pageable = PageRequest.of(normalizePage(page), normalizeSize(size));
        Page<Installation> result = customerId == null
                ? installations.findAllByOrderByNextServiceDateAscIdAsc(pageable)
                : installations.findByCustomerIdOrderByNextServiceDateAscIdAsc(customerId, pageable);
        return PagedResponse.from(result.map(mapper::toInstallation));
    }

    @Transactional
    public InstallationResponse create(InstallationRequest request) {
        Customer customer = customers.findById(request.customerId())
                .orElseThrow(() -> new BusinessRuleException("Customer not found"));
        Installation saved = installations.save(mapper.toInstallation(request, customer));
        audit.record("INSTALLATION_CREATED", "Installation", saved.getId());
        return mapper.toInstallation(saved);
    }

    @Transactional(readOnly = true)
    public InstallationResponse detail(Long id) {
        return installations.findById(id)
                .map(mapper::toInstallation)
                .orElseThrow(() -> new BusinessRuleException("Installation not found"));
    }

    @Transactional(readOnly = true)
    public ComplianceEvidenceResponse complianceEvidence(Long id) {
        Installation installation = installations.findById(id)
                .orElseThrow(() -> new BusinessRuleException("Installation not found"));
        List<Job> jobs = reports.installationJobs(id);
        List<Long> jobIds = jobs.stream().map(Job::getId).toList();
        Map<Long, List<Attachment>> attachmentsByJob = attachments.findByInstallationIdOrderByUploadedAtAscIdAsc(id).stream()
                .collect(Collectors.groupingBy(attachment -> attachment.getJob().getId()));
        Map<Long, Signature> signaturesByJob = jobIds.isEmpty()
                ? Map.of()
                : signatures.findByJobIdIn(jobIds).stream()
                        .collect(Collectors.toMap(signature -> signature.getJob().getId(), signature -> signature, (first, second) -> first));
        Map<Long, List<JobMaterial>> materialsByJob = jobIds.isEmpty()
                ? Map.of()
                : materials.findByJobIdInOrderByUsedAtDescIdDesc(jobIds).stream()
                        .collect(Collectors.groupingBy(material -> material.getJob().getId()));
        return new ComplianceEvidenceResponse(
                installation.getId(),
                label(installation),
                installation.getNextServiceDate(),
                jobs.stream()
                        .map(job -> toEvidence(job, attachmentsByJob, signaturesByJob, materialsByJob))
                        .toList()
        );
    }

    @Transactional
    public InstallationResponse update(Long id, InstallationRequest request) {
        Installation installation = installations.findById(id)
                .orElseThrow(() -> new BusinessRuleException("Installation not found"));
        Customer customer = customers.findById(request.customerId())
                .orElseThrow(() -> new BusinessRuleException("Customer not found"));
        mapper.updateInstallation(installation, request, customer);
        Installation saved = installations.save(installation);
        audit.record("INSTALLATION_UPDATED", "Installation", saved.getId());
        return mapper.toInstallation(saved);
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

    private ComplianceJobEvidence toEvidence(
            Job job,
            Map<Long, List<Attachment>> attachmentsByJob,
            Map<Long, Signature> signaturesByJob,
            Map<Long, List<JobMaterial>> materialsByJob
    ) {
        Signature signature = signaturesByJob.get(job.getId());
        return new ComplianceJobEvidence(
                job.getId(),
                job.getServiceRequest().getType(),
                job.getServiceRequest().getStatus(),
                job.getScheduledStart(),
                job.getCompletedAt(),
                job.getCompletionNotes(),
                attachmentsByJob.getOrDefault(job.getId(), List.of()).stream()
                        .map(this::toAttachment)
                        .toList(),
                signature == null ? null : toSignature(signature),
                materialsByJob.getOrDefault(job.getId(), List.of()).stream()
                        .map(this::toMaterial)
                        .toList()
        );
    }

    private ComplianceAttachment toAttachment(Attachment attachment) {
        return new ComplianceAttachment(
                attachment.getId(),
                attachment.getType(),
                attachment.getFileName(),
                attachment.getContentType(),
                attachment.getStorageKey(),
                attachment.getUploadedAt()
        );
    }

    private ComplianceSignature toSignature(Signature signature) {
        return new ComplianceSignature(
                signature.getId(),
                signature.getSignerName(),
                signature.getCapturedAt(),
                signature.getStorageKey()
        );
    }

    private ComplianceMaterial toMaterial(JobMaterial material) {
        return new ComplianceMaterial(
                material.getId(),
                material.getPart().getSku(),
                material.getPart().getName(),
                material.getQuantity(),
                material.getUnitCostSnapshot(),
                material.getUsedAt()
        );
    }

    private String label(Installation installation) {
        String model = installation.getModel() == null ? "" : " " + installation.getModel();
        String brand = installation.getBrand() == null ? installation.getType().name() : installation.getBrand();
        return brand + model;
    }
}
