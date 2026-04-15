package com.example.inventorysystem.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "Username is required")
        @Size(min = 3, max = 80, message = "Username must be 3-80 characters")
        String username,
        @NotBlank(message = "Password is required")
        @Size(min = 6, max = 120, message = "Password must be 6-120 characters")
        String password
) {
}
