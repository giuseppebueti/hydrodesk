package com.hydrodesk.repository;

import com.hydrodesk.entity.JobDocumentationEntities.Attachment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AttachmentRepository extends JpaRepository<Attachment, Long> {

    List<Attachment> findByJobIdOrderByUploadedAtAscIdAsc(Long jobId);

    List<Attachment> findByInstallationIdOrderByUploadedAtAscIdAsc(Long installationId);
}
