package com.hydrodesk.service;

import com.hydrodesk.audit.AuditService;
import com.hydrodesk.dto.InventoryDtos.MaterialUsageRequest;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.DomainEnums.Role;
import com.hydrodesk.entity.Job;
import com.hydrodesk.entity.JobMaterial;
import com.hydrodesk.entity.Part;
import com.hydrodesk.entity.TechnicianProfile;
import com.hydrodesk.entity.User;
import com.hydrodesk.exception.BusinessRuleException;
import com.hydrodesk.repository.JobMaterialRepository;
import com.hydrodesk.repository.JobMaterialReturnRepository;
import com.hydrodesk.repository.JobRepository;
import com.hydrodesk.repository.PartRepository;
import com.hydrodesk.repository.TechnicianProfileRepository;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.LinkedHashSet;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class InventoryServiceTest {

    private final PartRepository parts = mock(PartRepository.class);
    private final JobRepository jobs = mock(JobRepository.class);
    private final JobMaterialRepository jobMaterials = mock(JobMaterialRepository.class);
    private final JobMaterialReturnRepository jobMaterialReturns = mock(JobMaterialReturnRepository.class);
    private final TechnicianProfileRepository technicians = mock(TechnicianProfileRepository.class);
    private final AuditService audit = mock(AuditService.class);
    private final InventoryService service = new InventoryService(parts, jobs, jobMaterials, jobMaterialReturns, technicians, audit);

    @Test
    void allocatesMaterialAndReducesStock() {
        TechnicianProfile technician = technician(5L, 3L);
        Job job = job(77L, ServiceRequestStatus.IN_PROGRESS, technician);
        Part part = part(9L, "FILTER-STD", 4, 6);
        when(jobs.findById(77L)).thenReturn(Optional.of(job));
        when(parts.findById(9L)).thenReturn(Optional.of(part));
        when(technicians.findByUserId(3L)).thenReturn(Optional.of(technician));
        when(parts.save(any(Part.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(jobMaterials.save(any(JobMaterial.class))).thenAnswer(invocation -> {
            JobMaterial material = invocation.getArgument(0);
            setPrivateField(JobMaterial.class, material, "id", 20L);
            return material;
        });

        var response = service.addMaterialUsage(3L, Set.of(Role.TECHNICIAN), 77L, new MaterialUsageRequest(9L, 2));

        assertThat(response.quantity()).isEqualTo(2);
        assertThat(part.getStockQuantity()).isEqualTo(2);
        verify(audit).record("JOB_MATERIAL_ADDED", "Job", 77L, 3L, null, "partId=9;quantity=2");
    }

    @Test
    void rejectsInsufficientStock() {
        Job job = job(77L, ServiceRequestStatus.IN_PROGRESS, technician(5L, 3L));
        Part part = part(9L, "FILTER-STD", 1, 6);
        when(jobs.findById(77L)).thenReturn(Optional.of(job));
        when(parts.findById(9L)).thenReturn(Optional.of(part));

        assertThatThrownBy(() -> service.addMaterialUsage(2L, Set.of(Role.DISPATCHER), 77L, new MaterialUsageRequest(9L, 2)))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("Insufficient stock");
    }

    @Test
    void rejectsMaterialUsageForScheduledJob() {
        Job job = job(77L, ServiceRequestStatus.SCHEDULED, technician(5L, 3L));
        when(jobs.findById(77L)).thenReturn(Optional.of(job));

        assertThatThrownBy(() -> service.addMaterialUsage(2L, Set.of(Role.DISPATCHER), 77L, new MaterialUsageRequest(9L, 1)))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("IN_PROGRESS or COMPLETED");
    }

    private Job job(Long id, ServiceRequestStatus status, TechnicianProfile technician) {
        Job job = new Job();
        job.setStatus(status);
        LinkedHashSet<TechnicianProfile> assigned = new LinkedHashSet<>();
        assigned.add(technician);
        job.setTechnicians(assigned);
        setPrivateField(Job.class, job, "id", id);
        return job;
    }

    private Part part(Long id, String sku, int stock, int threshold) {
        Part part = new Part();
        part.setSku(sku);
        part.setName("Filter");
        part.setStockQuantity(stock);
        part.setMinStockThreshold(threshold);
        part.setUnitCost(new BigDecimal("12.00"));
        part.setActive(true);
        setPrivateField(Part.class, part, "id", id);
        return part;
    }

    private TechnicianProfile technician(Long technicianId, Long userId) {
        User user = new User();
        user.setRoles(Set.of(Role.TECHNICIAN));
        user.setActive(true);
        setPrivateField(User.class, user, "id", userId);

        TechnicianProfile technician = new TechnicianProfile();
        technician.setUser(user);
        technician.setActive(true);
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
