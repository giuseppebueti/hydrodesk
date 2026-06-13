package com.hydrodesk.repository;

import com.hydrodesk.entity.TechnicianProfile;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface TechnicianProfileRepository extends JpaRepository<TechnicianProfile, Long> {

    @Override
    @EntityGraph(attributePaths = "user")
    List<TechnicianProfile> findAll();

    @Override
    @EntityGraph(attributePaths = "user")
    java.util.Optional<TechnicianProfile> findById(Long id);

    @EntityGraph(attributePaths = "user")
    @Query("""
            select t from TechnicianProfile t
            where t.active = true and t.user.active = true
            order by t.id asc
            """)
    List<TechnicianProfile> findActive();

    @EntityGraph(attributePaths = "user")
    Optional<TechnicianProfile> findByUserId(Long userId);
}
