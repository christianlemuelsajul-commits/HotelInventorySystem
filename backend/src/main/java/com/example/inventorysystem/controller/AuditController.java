package com.example.inventorysystem.controller;

import com.example.inventorysystem.dto.AuditEventPageResponse;
import com.example.inventorysystem.dto.ExportAuditRequest;
import com.example.inventorysystem.security.AuditLogService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/audit")
@CrossOrigin(originPatterns = "http://localhost:*", allowCredentials = "true")
public class AuditController {
    private final AuditLogService auditLogService;

    public AuditController(AuditLogService auditLogService) {
        this.auditLogService = auditLogService;
    }

    @PostMapping("/exports")
    @PreAuthorize("hasAnyRole('USER','ADMIN')")
    public void recordExport(@Valid @RequestBody ExportAuditRequest request, HttpServletRequest httpRequest) {
        String clientIp = resolveClientIp(httpRequest);
        String userAgent = normalizeUserAgent(httpRequest.getHeader("User-Agent"));
        String details = "report=" + request.reportName().trim()
                + " format=" + request.format().trim().toUpperCase()
                + " rows=" + (request.rowCount() == null ? 0 : Math.max(0, request.rowCount()))
                + " requestId=" + normalizeToken(request.requestId())
                + " durationMs=" + (request.durationMs() == null ? 0L : Math.max(0L, request.durationMs()))
                + " filters=" + normalizeText(request.filterSummary())
                + " checksum=" + normalizeToken(request.fileChecksum())
                + " clientIp=" + clientIp
                + " userAgent=" + userAgent;
        auditLogService.log(
                "REPORT_EXPORT_" + request.format().trim().toUpperCase(),
                truncate(details, 600)
        );
    }

    @GetMapping("/events")
    @PreAuthorize("hasRole('ADMIN')")
    public AuditEventPageResponse getEvents(
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String actor,
            @RequestParam(required = false) String details,
            @RequestParam(required = false) String fromDate,
            @RequestParam(required = false) String toDate,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return auditLogService.getEvents(action, actor, details, fromDate, toDate, sortBy, sortDir, page, size);
    }

    private String resolveClientIp(HttpServletRequest request) {
        String forwardedFor = request.getHeader("X-Forwarded-For");
        if (forwardedFor == null || forwardedFor.isBlank()) {
            return request.getRemoteAddr();
        }
        return forwardedFor.split(",")[0].trim();
    }

    private String normalizeUserAgent(String raw) {
        if (raw == null || raw.isBlank()) {
            return "unknown";
        }
        return raw.trim().replaceAll("\\s+", "_");
    }

    private String normalizeText(String value) {
        if (value == null || value.isBlank()) {
            return "-";
        }
        return value.trim().replaceAll("\\s+", "_");
    }

    private String normalizeToken(String value) {
        if (value == null || value.isBlank()) {
            return "-";
        }
        return value.trim();
    }

    private String truncate(String value, int max) {
        if (value.length() <= max) {
            return value;
        }
        return value.substring(0, Math.max(0, max - 3)) + "...";
    }
}
