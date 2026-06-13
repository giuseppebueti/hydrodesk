package com.hydrodesk.service;

import com.hydrodesk.audit.AuditService;
import com.hydrodesk.dto.InventoryDtos.JobMaterialResponse;
import com.hydrodesk.dto.InventoryDtos.JobMaterialReturnResponse;
import com.hydrodesk.dto.InventoryDtos.MaterialReturnRequest;
import com.hydrodesk.dto.InventoryDtos.MaterialUsageRequest;
import com.hydrodesk.dto.InventoryDtos.PartCreateRequest;
import com.hydrodesk.dto.InventoryDtos.PartResponse;
import com.hydrodesk.dto.PagedResponse;
import com.hydrodesk.entity.DomainEnums.Role;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.Job;
import com.hydrodesk.entity.JobMaterial;
import com.hydrodesk.entity.JobMaterialReturn;
import com.hydrodesk.entity.Part;
import com.hydrodesk.entity.TechnicianProfile;
import com.hydrodesk.exception.BusinessRuleException;
import com.hydrodesk.repository.JobMaterialRepository;
import com.hydrodesk.repository.JobMaterialReturnRepository;
import com.hydrodesk.repository.JobRepository;
import com.hydrodesk.repository.PartRepository;
import com.hydrodesk.repository.TechnicianProfileRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Set;

@Service
public class InventoryService {

    private final PartRepository parts;
    private final JobRepository jobs;
    private final JobMaterialRepository jobMaterials;
    private final JobMaterialReturnRepository jobMaterialReturns;
    private final TechnicianProfileRepository technicians;
    private final AuditService audit;

    public InventoryService(
            PartRepository parts,
            JobRepository jobs,
            JobMaterialRepository jobMaterials,
            JobMaterialReturnRepository jobMaterialReturns,
            TechnicianProfileRepository technicians,
            AuditService audit
    ) {
        this.parts = parts;
        this.jobs = jobs;
        this.jobMaterials = jobMaterials;
        this.jobMaterialReturns = jobMaterialReturns;
        this.technicians = technicians;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PagedResponse<PartResponse> listParts(String query, int page, int size) {
        PageRequest pageable = PageRequest.of(normalizePage(page), normalizeSize(size));
        Page<Part> source = query == null || query.isBlank()
                ? parts.findByActiveTrueOrderByNameAsc(pageable)
                : parts.findByActiveTrueAndNameContainingIgnoreCaseOrActiveTrueAndSkuContainingIgnoreCaseOrderByNameAsc(
                        query.trim(),
                        query.trim(),
                        pageable
                );
        return PagedResponse.from(source.map(this::toPartResponse));
    }

    @Transactional(readOnly = true)
    public List<PartResponse> lowStock() {
        return parts.findLowStock().stream()
                .map(this::toPartResponse)
                .toList();
    }

    @Transactional
    public PartResponse createPart(PartCreateRequest request, Long actorUserId) {
        parts.findBySkuIgnoreCase(request.sku().trim())
                .ifPresent(existing -> {
                    throw new BusinessRuleException("Part SKU already exists");
                });
        Part part = new Part();
        part.setSku(request.sku().trim());
        part.setName(request.name().trim());
        part.setDescription(blankToNull(request.description()));
        part.setStockQuantity(request.stockQuantity());
        part.setMinStockThreshold(request.minStockThreshold());
        part.setUnitCost(request.unitCost());
        part.setActive(request.active() == null || request.active());
        Part saved = parts.save(part);
        audit.record("PART_CREATED", "Part", saved.getId(), actorUserId, null, stockState(saved));
        return toPartResponse(saved);
    }

    @Transactional
    public JobMaterialResponse addMaterialUsage(
            Long actorUserId,
            Set<Role> actorRoles,
            Long jobId,
            MaterialUsageRequest request
    ) {
        Job job = jobs.findById(jobId).orElseThrow(() -> new BusinessRuleException("Job not found"));
        ensureUsageAllowed(job);
        ensureTechnicianAssigned(actorUserId, actorRoles, job);
        return addMaterialUsageInternal(actorUserId, job, request);
    }

    @Transactional
    public JobMaterialResponse allocateMaterialOnStart(
            Long actorUserId,
            Set<Role> actorRoles,
            Long jobId,
            MaterialUsageRequest request
    ) {
        Job job = jobs.findById(jobId).orElseThrow(() -> new BusinessRuleException("Job not found"));
        ensureTechnicianAssigned(actorUserId, actorRoles, job);
        return addMaterialUsageInternal(actorUserId, job, request);
    }

    private JobMaterialResponse addMaterialUsageInternal(Long actorUserId, Job job, MaterialUsageRequest request) {
        Part part = parts.findById(request.partId())
                .orElseThrow(() -> new BusinessRuleException("Part not found"));
        if (!part.isActive()) {
            throw new BusinessRuleException("Inactive parts cannot be allocated");
        }
        if (part.getStockQuantity() < request.quantity()) {
            throw new BusinessRuleException("Insufficient stock for part " + part.getSku());
        }

        String beforeStock = stockState(part);
        part.setStockQuantity(part.getStockQuantity() - request.quantity());
        Part savedPart = parts.save(part);

        JobMaterial material = new JobMaterial();
        material.setJob(job);
        material.setPart(savedPart);
        material.setQuantity(request.quantity());
        material.setUnitCostSnapshot(savedPart.getUnitCost());
        material.setCreatedBy(actorUserId);
        material.setUsedAt(Instant.now());
        JobMaterial saved = jobMaterials.save(material);

        audit.record("JOB_MATERIAL_ADDED", "Job", job.getId(), actorUserId, null, "partId=" + savedPart.getId() + ";quantity=" + request.quantity());
        audit.record("PART_STOCK_ALLOCATED", "Part", savedPart.getId(), actorUserId, beforeStock, stockState(savedPart));
        return toJobMaterialResponse(saved);
    }

    @Transactional
    public JobMaterialReturnResponse returnMaterial(
            Long actorUserId,
            Set<Role> actorRoles,
            Long jobId,
            MaterialReturnRequest request
    ) {
        Job job = jobs.findById(jobId).orElseThrow(() -> new BusinessRuleException("Job not found"));
        ensureTechnicianAssigned(actorUserId, actorRoles, job);
        JobMaterial material = jobMaterials.findById(request.jobMaterialId())
                .orElseThrow(() -> new BusinessRuleException("Job material not found"));
        if (!material.getJob().getId().equals(job.getId())) {
            throw new BusinessRuleException("Material does not belong to this job");
        }
        int alreadyReturned = jobMaterialReturns.findByJobMaterialJobId(jobId).stream()
                .filter(returned -> returned.getJobMaterial().getId().equals(material.getId()))
                .mapToInt(JobMaterialReturn::getQuantity)
                .sum();
        if (alreadyReturned + request.quantity() > material.getQuantity()) {
            throw new BusinessRuleException("Returned quantity exceeds allocated quantity");
        }

        Part part = material.getPart();
        String beforeStock = stockState(part);
        part.setStockQuantity(part.getStockQuantity() + request.quantity());
        Part savedPart = parts.save(part);

        JobMaterialReturn returned = new JobMaterialReturn();
        returned.setJobMaterial(material);
        returned.setQuantity(request.quantity());
        returned.setCreatedBy(actorUserId);
        returned.setReturnedAt(Instant.now());
        JobMaterialReturn saved = jobMaterialReturns.save(returned);

        audit.record("JOB_MATERIAL_RETURNED", "Job", job.getId(), actorUserId, null, "jobMaterialId=" + material.getId() + ";quantity=" + request.quantity());
        audit.record("PART_STOCK_RETURNED", "Part", savedPart.getId(), actorUserId, beforeStock, stockState(savedPart));
        return new JobMaterialReturnResponse(saved.getId(), material.getId(), saved.getQuantity(), saved.getCreatedBy(), saved.getReturnedAt());
    }

    @Transactional(readOnly = true)
    public List<JobMaterialResponse> jobMaterials(Long jobId) {
        return jobMaterials.findByJobIdOrderByUsedAtDescIdDesc(jobId).stream()
                .map(this::toJobMaterialResponse)
                .toList();
    }

    private void ensureUsageAllowed(Job job) {
        if (job.getStatus() != ServiceRequestStatus.IN_PROGRESS && job.getStatus() != ServiceRequestStatus.COMPLETED) {
            throw new BusinessRuleException("Material usage is allowed only for IN_PROGRESS or COMPLETED jobs");
        }
    }

    private void ensureTechnicianAssigned(Long actorUserId, Set<Role> actorRoles, Job job) {
        if (actorRoles == null || !actorRoles.contains(Role.TECHNICIAN)) {
            return;
        }
        TechnicianProfile technician = technicians.findByUserId(actorUserId)
                .orElseThrow(() -> new BusinessRuleException("Technician profile not found"));
        boolean assigned = job.getTechnicians().stream()
                .anyMatch(candidate -> candidate.getId().equals(technician.getId()));
        if (!assigned) {
            throw new BusinessRuleException("Job is not assigned to the current technician");
        }
    }

    private PartResponse toPartResponse(Part part) {
        return new PartResponse(
                part.getId(),
                part.getSku(),
                part.getName(),
                part.getDescription(),
                part.getStockQuantity(),
                part.getMinStockThreshold(),
                part.getUnitCost(),
                part.isActive(),
                part.getStockQuantity() <= part.getMinStockThreshold()
        );
    }

    private JobMaterialResponse toJobMaterialResponse(JobMaterial material) {
        Part part = material.getPart();
        return new JobMaterialResponse(
                material.getId(),
                material.getJob().getId(),
                part.getId(),
                part.getSku(),
                part.getName(),
                material.getQuantity(),
                material.getUnitCostSnapshot(),
                material.getCreatedBy(),
                material.getUsedAt()
        );
    }

    private String stockState(Part part) {
        return "stockQuantity=" + part.getStockQuantity() + ";minStockThreshold=" + part.getMinStockThreshold();
    }

    private String blankToNull(String value) {
        if (value == null || value.trim().isEmpty()) {
            return null;
        }
        return value.trim();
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
