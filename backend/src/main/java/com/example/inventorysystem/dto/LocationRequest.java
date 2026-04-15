package com.example.inventorysystem.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LocationRequest(
        @NotBlank(message = "Location name is required")
        @Size(max = 120, message = "Location name cannot exceed 120 characters")
        String name
) {
}

