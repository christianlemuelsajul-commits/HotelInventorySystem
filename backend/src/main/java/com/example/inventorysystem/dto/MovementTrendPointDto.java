package com.example.inventorysystem.dto;

import java.time.LocalDate;

public record MovementTrendPointDto(
        LocalDate date,
        long stockInQuantity,
        long stockOutQuantity,
        long adjustmentQuantity
) {
}
