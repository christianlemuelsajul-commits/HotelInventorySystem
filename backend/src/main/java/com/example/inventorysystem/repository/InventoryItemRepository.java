package com.example.inventorysystem.repository;

import com.example.inventorysystem.entity.InventoryItem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;

public interface InventoryItemRepository extends JpaRepository<InventoryItem, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from InventoryItem i where i.id = :id")
    Optional<InventoryItem> findByIdForUpdate(Long id);

    Optional<InventoryItem> findBySku(String sku);

    boolean existsBySku(String sku);

    List<InventoryItem> findByQuantityOnHandLessThanEqual(Integer quantity);

    Page<InventoryItem> findByNameContainingIgnoreCaseOrCategoryContainingIgnoreCase(
            String nameKeyword,
            String categoryKeyword,
            Pageable pageable
    );
}
