package com.example.inventorysystem.repository;

import com.example.inventorysystem.entity.StockBalance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import jakarta.persistence.LockModeType;
import java.util.Optional;

public interface StockBalanceRepository extends JpaRepository<StockBalance, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from StockBalance b where b.item.id = :itemId and b.location.id = :locationId")
    Optional<StockBalance> findByItemIdAndLocationIdForUpdate(Long itemId, Long locationId);
}

