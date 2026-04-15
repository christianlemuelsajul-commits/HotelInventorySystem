package com.example.inventorysystem.dto;

import com.example.inventorysystem.entity.Department;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record InventoryItemRequest(
        @NotBlank(message = "SKU is required")
        @Size(max = 50, message = "SKU cannot exceed 50 characters")
        String sku,
        @NotBlank(message = "Name is required")
        @Size(max = 200, message = "Name cannot exceed 200 characters")
        String name,
        @Size(max = 500, message = "Description cannot exceed 500 characters")
        String description,
        @Size(max = 500, message = "Image URL cannot exceed 500 characters")
        String imageUrl,
        @Size(max = 100, message = "Category cannot exceed 100 characters")
        String category,
        @NotNull(message = "Department is required")
        Department department,
        @Size(max = 120, message = "Supplier cannot exceed 120 characters")
        String supplier,
        @Size(max = 40, message = "Unit cannot exceed 40 characters")
        String unit,
        @NotNull(message = "Quantity on hand is required")
        @Min(value = 0, message = "Quantity on hand cannot be negative")
        Integer quantityOnHand,
        @NotNull(message = "Reorder level is required")
        @Min(value = 0, message = "Reorder level cannot be negative")
        Integer reorderLevel,
        @NotNull(message = "Unit price is required")
        @DecimalMin(value = "0.00", message = "Unit price cannot be negative")
        BigDecimal unitPrice
) {
}
