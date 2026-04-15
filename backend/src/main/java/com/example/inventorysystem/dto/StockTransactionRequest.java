package com.example.inventorysystem.dto;

import com.example.inventorysystem.entity.StockTransactionType;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record StockTransactionRequest(
        @NotNull(message = "Item id is required")
        Long itemId,
        @NotNull(message = "Transaction type is required")
        StockTransactionType type,
        @NotNull(message = "Quantity is required")
        @Min(value = 1, message = "Quantity must be at least 1")
        Integer quantity,
        @Size(max = 300, message = "Note cannot exceed 300 characters")
        String note,
        @Size(max = 120, message = "Reference cannot exceed 120 characters")
        String reference,
        Long toLocationId
) {
}
