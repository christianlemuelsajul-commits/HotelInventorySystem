package com.example.inventorysystem.dto;

import com.example.inventorysystem.entity.Department;

import java.math.BigDecimal;
import java.time.Instant;

public record InventoryItemDto(
        Long id,
        String sku,
        String name,
        String description,
        String imageUrl,
        String category,
        Department department,
        String supplier,
        String unit,
        Integer quantityOnHand,
        Integer reorderLevel,
        BigDecimal unitPrice,
        Instant createdAt,
        Instant updatedAt
) {
}
