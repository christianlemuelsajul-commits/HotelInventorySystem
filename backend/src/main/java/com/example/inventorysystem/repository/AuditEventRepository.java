package com.example.inventorysystem.repository;

import com.example.inventorysystem.entity.AuditEvent;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;

public interface AuditEventRepository extends JpaRepository<AuditEvent, Long> {
    @Query("""
            SELECT e FROM AuditEvent e
            WHERE (:action IS NULL OR e.action = :action)
              AND (:actorKeyword IS NULL OR LOWER(e.actor) LIKE LOWER(CONCAT('%', :actorKeyword, '%')))
              AND (:detailsKeyword IS NULL OR LOWER(e.details) LIKE LOWER(CONCAT('%', :detailsKeyword, '%')))
              AND (:fromTime IS NULL OR e.createdAt >= :fromTime)
              AND (:toTime IS NULL OR e.createdAt <= :toTime)
            """)
    Page<AuditEvent> findFiltered(
            @Param("action") String action,
            @Param("actorKeyword") String actorKeyword,
            @Param("detailsKeyword") String detailsKeyword,
            @Param("fromTime") Instant fromTime,
            @Param("toTime") Instant toTime,
            Pageable pageable
    );
}
