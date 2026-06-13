package com.hydrodesk.repository;

import com.hydrodesk.entity.JobDocumentationEntities.Signature;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SignatureRepository extends JpaRepository<Signature, Long> {

    Optional<Signature> findFirstByJobIdOrderByCapturedAtDescIdDesc(Long jobId);

    List<Signature> findByJobIdIn(List<Long> jobIds);
}
