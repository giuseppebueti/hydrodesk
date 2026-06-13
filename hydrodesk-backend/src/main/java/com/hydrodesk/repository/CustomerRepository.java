package com.hydrodesk.repository;

import com.hydrodesk.entity.Customer;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CustomerRepository extends JpaRepository<Customer, Long> {

    @EntityGraph(attributePaths = "installations")
    Optional<Customer> findWithInstallationsById(Long id);

    Page<Customer> findAllByOrderByUpdatedAtDescIdDesc(Pageable pageable);

    @Query("""
            select c from Customer c
            where lower(coalesce(c.fullName, '')) like lower(concat('%', :q, '%'))
               or lower(coalesce(c.companyName, '')) like lower(concat('%', :q, '%'))
               or lower(coalesce(c.phone, '')) like lower(concat('%', :q, '%'))
               or lower(coalesce(c.email, '')) like lower(concat('%', :q, '%'))
               or lower(coalesce(c.taxCode, '')) like lower(concat('%', :q, '%'))
               or lower(coalesce(c.vatNumber, '')) like lower(concat('%', :q, '%'))
            order by c.updatedAt desc nulls last, c.id desc
            """)
    Page<Customer> searchByQuery(@Param("q") String query, Pageable pageable);

    List<Customer> findTop5ByPhoneAndIdNot(String phone, Long id);

    List<Customer> findTop5ByTaxCodeAndIdNot(String taxCode, Long id);

    List<Customer> findTop5ByVatNumberAndIdNot(String vatNumber, Long id);
}
