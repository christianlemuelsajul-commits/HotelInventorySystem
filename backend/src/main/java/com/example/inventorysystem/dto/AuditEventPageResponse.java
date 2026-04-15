package com.example.inventorysystem.dto;

import java.util.List;

public record AuditEventPageResponse(
        List<AuditEventDto> items,
        int page,
        int size,
        long totalElements,
        int totalPages
) {
}
