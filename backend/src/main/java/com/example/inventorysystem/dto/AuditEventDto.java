package com.example.inventorysystem.dto;

import java.time.Instant;

public record AuditEventDto(
        Long id,
        String action,
        String actor,
        String details,
        Instant createdAt
) {
}
