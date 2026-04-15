package com.example.inventorysystem.dto;

import com.example.inventorysystem.entity.StockTransactionType;
import java.time.Instant;

public record StockTransactionDto(
        Long id,
        Long itemId,
        String itemSku,
        StockTransactionType type,
        Integer quantity,
        String note,
        String reference,
        Long fromLocationId,
        String fromLocationName,
        Long toLocationId,
        String toLocationName,
        Instant performedAt
) {
}
