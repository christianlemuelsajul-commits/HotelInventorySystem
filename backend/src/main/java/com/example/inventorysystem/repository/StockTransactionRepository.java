package com.example.inventorysystem.repository;

import com.example.inventorysystem.entity.StockTransaction;
import com.example.inventorysystem.entity.StockTransactionType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;

public interface StockTransactionRepository extends JpaRepository<StockTransaction, Long> {
    List<StockTransaction> findByItemIdOrderByPerformedAtDesc(Long itemId);

    List<StockTransaction> findByPerformedAtBetweenOrderByPerformedAtDesc(Instant from, Instant to);

    Page<StockTransaction> findByItemIdOrderByPerformedAtDesc(Long itemId, Pageable pageable);

    Page<StockTransaction> findByPerformedAtBetweenOrderByPerformedAtDesc(Instant from, Instant to, Pageable pageable);

    Page<StockTransaction> findByPerformedAtBetweenAndTypeOrderByPerformedAtDesc(
            Instant from,
            Instant to,
            StockTransactionType type,
            Pageable pageable
    );

    long deleteByItemId(Long itemId);
}
