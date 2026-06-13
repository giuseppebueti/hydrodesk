package com.hydrodesk.repository;

import com.hydrodesk.entity.DomainEnums.NotificationStatus;
import com.hydrodesk.entity.NotificationLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NotificationLogRepository extends JpaRepository<NotificationLog, Long> {

    @EntityGraph(attributePaths = {"job", "customer"})
    Page<NotificationLog> findAllByOrderByLastAttemptAtDescIdDesc(Pageable pageable);

    @EntityGraph(attributePaths = {"job", "customer"})
    Page<NotificationLog> findByStatusOrderByLastAttemptAtDescIdDesc(NotificationStatus status, Pageable pageable);
}
