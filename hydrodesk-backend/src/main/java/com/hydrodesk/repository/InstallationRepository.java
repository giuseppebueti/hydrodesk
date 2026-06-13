package com.hydrodesk.repository;

import com.hydrodesk.entity.Installation;
import com.hydrodesk.entity.DomainEnums.InstallationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface InstallationRepository extends JpaRepository<Installation, Long> {
    @EntityGraph(attributePaths = "customer")
    Page<Installation> findAllByOrderByNextServiceDateAscIdAsc(Pageable pageable);

    @EntityGraph(attributePaths = "customer")
    Page<Installation> findByCustomerIdOrderByNextServiceDateAscIdAsc(Long customerId, Pageable pageable);

    @EntityGraph(attributePaths = "customer")
    List<Installation> findByNextServiceDateLessThanEqualAndStatusOrderByNextServiceDateAscIdAsc(
            LocalDate nextServiceDate,
            InstallationStatus status
    );
}
