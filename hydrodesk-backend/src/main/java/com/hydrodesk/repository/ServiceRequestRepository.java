package com.hydrodesk.repository;

import com.hydrodesk.entity.ServiceRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ServiceRequestRepository extends JpaRepository<ServiceRequest, Long> {

    @EntityGraph(attributePaths = {"customer", "installation"})
    Page<ServiceRequest> findAllByOrderByCreatedAtDescIdDesc(Pageable pageable);

    @EntityGraph(attributePaths = {"customer", "installation"})
    Page<ServiceRequest> findByCustomerIdOrderByCreatedAtDescIdDesc(Long customerId, Pageable pageable);

    @EntityGraph(attributePaths = {"customer", "installation"})
    Optional<ServiceRequest> findById(Long id);

    @EntityGraph(attributePaths = {"customer", "installation"})
    @Query("""
            select r from ServiceRequest r
            where r.status = :status
              and not exists (
                  select 1 from Job j
                  where j.serviceRequest.id = r.id
              )
            order by r.createdAt asc nulls last, r.id asc
            """)
    List<ServiceRequest> findUnscheduled(@Param("status") com.hydrodesk.entity.DomainEnums.ServiceRequestStatus status);

    @EntityGraph(attributePaths = {"customer", "installation"})
    @Query("""
            select distinct r from ServiceRequest r
            left join Job j on j.serviceRequest.id = r.id
            where (r.status = com.hydrodesk.entity.DomainEnums.ServiceRequestStatus.RECEIVED and j.id is null)
               or (r.status in (com.hydrodesk.entity.DomainEnums.ServiceRequestStatus.QUOTE_ACCEPTED, com.hydrodesk.entity.DomainEnums.ServiceRequestStatus.TO_SCHEDULE)
                   and (j.id is null or j.status = com.hydrodesk.entity.DomainEnums.ServiceRequestStatus.TO_SCHEDULE))
            order by r.createdAt asc nulls last, r.id asc
            """)
    List<ServiceRequest> findReadyForScheduling();
}
