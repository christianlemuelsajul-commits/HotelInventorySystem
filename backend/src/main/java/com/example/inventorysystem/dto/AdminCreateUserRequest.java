package com.example.inventorysystem.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AdminCreateUserRequest(
        @NotBlank(message = "Username is required")
        @Size(min = 3, max = 80, message = "Username must be 3-80 characters")
        String username,
        @NotBlank(message = "Password is required")
        @Size(min = 6, max = 120, message = "Password must be 6-120 characters")
        String password,
        @Pattern(
                regexp = "ROLE_USER|ROLE_ADMIN",
                message = "Role must be ROLE_USER or ROLE_ADMIN"
        )
        String role
) {
}
