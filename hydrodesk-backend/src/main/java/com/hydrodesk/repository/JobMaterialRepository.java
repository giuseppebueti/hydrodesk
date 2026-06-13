package com.hydrodesk.repository;

import com.hydrodesk.entity.JobMaterial;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface JobMaterialRepository extends JpaRepository<JobMaterial, Long> {

    @EntityGraph(attributePaths = {"part", "job"})
    List<JobMaterial> findByJobIdOrderByUsedAtDescIdDesc(Long jobId);

    @EntityGraph(attributePaths = {"part", "job"})
    List<JobMaterial> findByJobIdInOrderByUsedAtDescIdDesc(List<Long> jobIds);
}
