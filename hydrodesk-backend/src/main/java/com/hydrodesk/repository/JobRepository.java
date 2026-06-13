package com.hydrodesk.repository;

import com.hydrodesk.entity.Job;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface JobRepository extends JpaRepository<Job, Long> {

    @EntityGraph(attributePaths = {"serviceRequest", "serviceRequest.customer", "installation", "technicians", "technicians.user"})
    List<Job> findDistinctByOrderByScheduledStartAscIdAsc();

    @EntityGraph(attributePaths = {"serviceRequest", "serviceRequest.customer", "installation", "technicians", "technicians.user"})
    List<Job> findDistinctByScheduledStartGreaterThanEqualOrderByScheduledStartAscIdAsc(Instant from);

    @EntityGraph(attributePaths = {"serviceRequest", "serviceRequest.customer", "installation", "technicians", "technicians.user"})
    List<Job> findDistinctByScheduledEndLessThanEqualOrderByScheduledStartAscIdAsc(Instant to);

    @EntityGraph(attributePaths = {"serviceRequest", "serviceRequest.customer", "installation", "technicians", "technicians.user"})
    List<Job> findDistinctByScheduledStartGreaterThanEqualAndScheduledEndLessThanEqualOrderByScheduledStartAscIdAsc(Instant from, Instant to);

    @Override
    @EntityGraph(attributePaths = {"serviceRequest", "serviceRequest.customer", "installation", "technicians", "technicians.user"})
    Optional<Job> findById(Long id);

    @EntityGraph(attributePaths = {"serviceRequest", "serviceRequest.customer", "installation", "technicians", "technicians.user"})
    List<Job> findDistinctByTechniciansUserIdOrderByScheduledStartAscIdAsc(Long userId);

    @EntityGraph(attributePaths = {"serviceRequest", "serviceRequest.customer", "installation", "technicians", "technicians.user"})
    Optional<Job> findByServiceRequestId(Long serviceRequestId);

    boolean existsByServiceRequestId(Long serviceRequestId);
}
