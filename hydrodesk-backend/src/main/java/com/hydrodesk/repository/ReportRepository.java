package com.hydrodesk.repository;

import com.hydrodesk.dto.ReportDtos.InterventionTypeCount;
import com.hydrodesk.dto.ReportDtos.MaterialCostLine;
import com.hydrodesk.dto.ReportDtos.TechnicianWorkload;
import com.hydrodesk.entity.DomainEnums.ServiceRequestStatus;
import com.hydrodesk.entity.DomainEnums.ServiceRequestPriority;
import com.hydrodesk.entity.Job;
import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.List;

@Repository
public class ReportRepository {

    private final EntityManager entityManager;

    public ReportRepository(EntityManager entityManager) {
        this.entityManager = entityManager;
    }

    public long countJobs(Instant from, Instant to, ServiceRequestStatus status) {
        String statusClause = status == null ? "" : " and j.status = :status";
        var query = entityManager.createQuery("""
                select count(j) from Job j
                where j.scheduledStart >= :from and j.scheduledStart < :to
                """ + statusClause, Long.class);
        query.setParameter("from", from);
        query.setParameter("to", to);
        if (status != null) {
            query.setParameter("status", status);
        }
        return query.getSingleResult();
    }

    public long countEmergencyRequests(Instant from, Instant to) {
        return entityManager.createQuery("""
                select count(r) from ServiceRequest r
                where r.createdAt >= :from and r.createdAt < :to
                  and r.priority = :priority
                """, Long.class)
                .setParameter("from", from)
                .setParameter("to", to)
                .setParameter("priority", ServiceRequestPriority.EMERGENCY)
                .getSingleResult();
    }

    public BigDecimal materialCostTotal(Instant from, Instant to) {
        BigDecimal result = entityManager.createQuery("""
                select coalesce(sum(m.unitCostSnapshot * m.quantity), 0)
                from JobMaterial m
                where m.usedAt >= :from and m.usedAt < :to
                """, BigDecimal.class)
                .setParameter("from", from)
                .setParameter("to", to)
                .getSingleResult();
        return result == null ? BigDecimal.ZERO : result;
    }

    public List<TechnicianWorkload> technicianWorkloads(Instant from, Instant to) {
        List<Object[]> rows = entityManager.createQuery("""
                select t.id, u.displayName, count(j)
                from Job j
                join j.technicians t
                join t.user u
                where j.scheduledStart >= :from and j.scheduledStart < :to
                group by t.id, u.displayName
                order by count(j) desc, u.displayName asc
                """, Object[].class)
                .setParameter("from", from)
                .setParameter("to", to)
                .getResultList();
        return rows.stream()
                .map(row -> new TechnicianWorkload((Long) row[0], (String) row[1], (Long) row[2]))
                .toList();
    }

    public List<InterventionTypeCount> interventionTypes(Instant from, Instant to) {
        List<Object[]> rows = entityManager.createQuery("""
                select r.type, count(j)
                from Job j
                join j.serviceRequest r
                where j.scheduledStart >= :from and j.scheduledStart < :to
                group by r.type
                order by count(j) desc, r.type asc
                """, Object[].class)
                .setParameter("from", from)
                .setParameter("to", to)
                .getResultList();
        return rows.stream()
                .map(row -> new InterventionTypeCount((com.hydrodesk.entity.DomainEnums.ServiceRequestType) row[0], (Long) row[1]))
                .toList();
    }

    public List<Job> installationJobs(Long installationId) {
        return entityManager.createQuery("""
                select distinct j from Job j
                join fetch j.serviceRequest r
                join fetch r.customer c
                left join fetch j.installation i
                left join fetch j.technicians t
                left join fetch t.user u
                where i.id = :installationId
                order by j.scheduledStart desc, j.id desc
                """, Job.class)
                .setParameter("installationId", installationId)
                .getResultList();
    }

    public List<Job> profitabilityJobs(Instant from, Instant to) {
        return entityManager.createQuery("""
                select distinct j from Job j
                join fetch j.serviceRequest r
                join fetch r.customer c
                left join fetch j.technicians t
                left join fetch t.user u
                where j.scheduledStart >= :from and j.scheduledStart < :to
                  and j.status <> :cancelled
                order by j.scheduledStart desc, j.id desc
                """, Job.class)
                .setParameter("from", from)
                .setParameter("to", to)
                .setParameter("cancelled", ServiceRequestStatus.CANCELLED)
                .getResultList();
    }

    public Map<Long, BigDecimal> materialCostsByJob(Instant from, Instant to) {
        return costMap("""
                select jm.job_id, coalesce(sum(jm.quantity * jm.unit_cost_snapshot), 0)
                from job_materials jm
                join jobs j on j.id = jm.job_id
                where j.scheduled_start >= :from and j.scheduled_start < :to
                group by jm.job_id
                """, from, to);
    }

    public Map<Long, BigDecimal> returnedMaterialCostsByJob(Instant from, Instant to) {
        return costMap("""
                select jm.job_id, coalesce(sum(jmr.quantity * jm.unit_cost_snapshot), 0)
                from job_material_returns jmr
                join job_materials jm on jm.id = jmr.job_material_id
                join jobs j on j.id = jm.job_id
                where j.scheduled_start >= :from and j.scheduled_start < :to
                group by jm.job_id
                """, from, to);
    }

    public Map<Long, List<MaterialCostLine>> materialLinesByJob(Instant from, Instant to) {
        @SuppressWarnings("unchecked")
        List<Object[]> rows = entityManager.createNativeQuery("""
                select
                    jm.job_id,
                    p.sku,
                    p.name,
                    jm.quantity,
                    coalesce(sum(jmr.quantity), 0) as returned_quantity,
                    jm.unit_cost_snapshot
                from job_materials jm
                join jobs j on j.id = jm.job_id
                join parts p on p.id = jm.part_id
                left join job_material_returns jmr on jmr.job_material_id = jm.id
                where j.scheduled_start >= :from and j.scheduled_start < :to
                group by jm.id, jm.job_id, p.sku, p.name, jm.quantity, jm.unit_cost_snapshot
                order by jm.job_id, p.name
                """)
                .setParameter("from", from)
                .setParameter("to", to)
                .getResultList();
        return rows.stream()
                .collect(Collectors.groupingBy(
                        row -> ((Number) row[0]).longValue(),
                        LinkedHashMap::new,
                        Collectors.mapping(this::materialLine, Collectors.toList())
                ));
    }

    private Map<Long, BigDecimal> costMap(String sql, Instant from, Instant to) {
        @SuppressWarnings("unchecked")
        List<Object[]> rows = entityManager.createNativeQuery(sql)
                .setParameter("from", from)
                .setParameter("to", to)
                .getResultList();
        return rows.stream()
                .collect(Collectors.toMap(
                        row -> ((Number) row[0]).longValue(),
                        row -> (BigDecimal) row[1]
                ));
    }

    private MaterialCostLine materialLine(Object[] row) {
        int quantity = ((Number) row[3]).intValue();
        int returnedQuantity = ((Number) row[4]).intValue();
        BigDecimal unitCost = (BigDecimal) row[5];
        BigDecimal grossCost = unitCost.multiply(BigDecimal.valueOf(quantity));
        BigDecimal returnedCost = unitCost.multiply(BigDecimal.valueOf(returnedQuantity));
        return new MaterialCostLine(
                (String) row[1],
                (String) row[2],
                quantity,
                returnedQuantity,
                unitCost,
                grossCost,
                returnedCost,
                grossCost.subtract(returnedCost)
        );
    }
}
