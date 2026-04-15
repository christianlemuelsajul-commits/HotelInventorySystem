package com.example.inventorysystem.dto;

import jakarta.validation.constraints.NotBlank;

public record ExportAuditRequest(
        @NotBlank(message = "Report name is required")
        String reportName,
        @NotBlank(message = "Format is required")
        String format,
        String filterSummary,
        Integer rowCount,
        String requestId,
        String fileChecksum,
        Long durationMs
) {
}
