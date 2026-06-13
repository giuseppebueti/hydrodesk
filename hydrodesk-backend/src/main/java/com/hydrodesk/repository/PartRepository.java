package com.hydrodesk.repository;

import com.hydrodesk.entity.Part;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface PartRepository extends JpaRepository<Part, Long> {

    Optional<Part> findBySkuIgnoreCase(String sku);

    Page<Part> findByActiveTrueOrderByNameAsc(Pageable pageable);

    Page<Part> findByActiveTrueAndNameContainingIgnoreCaseOrActiveTrueAndSkuContainingIgnoreCaseOrderByNameAsc(
            String name,
            String sku,
            Pageable pageable
    );

    @Query("""
            select p from Part p
            where p.active = true and p.stockQuantity <= p.minStockThreshold
            order by p.name asc
            """)
    List<Part> findLowStock();
}
