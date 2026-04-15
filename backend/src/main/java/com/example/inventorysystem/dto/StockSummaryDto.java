package com.example.inventorysystem.dto;

import java.math.BigDecimal;

public record StockSummaryDto(
        long totalItems,
        long lowStockItems,
        long totalQuantityOnHand,
        BigDecimal totalInventoryValue
) {
}
