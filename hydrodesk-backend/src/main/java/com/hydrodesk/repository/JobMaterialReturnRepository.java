package com.hydrodesk.repository;

import com.hydrodesk.entity.JobMaterialReturn;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface JobMaterialReturnRepository extends JpaRepository<JobMaterialReturn, Long> {

    @EntityGraph(attributePaths = {"jobMaterial", "jobMaterial.part", "jobMaterial.job"})
    List<JobMaterialReturn> findByJobMaterialJobId(Long jobId);
}
