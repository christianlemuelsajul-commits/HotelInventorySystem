package com.example.inventorysystem.security;

import com.example.inventorysystem.dto.AuditEventDto;
import com.example.inventorysystem.dto.AuditEventPageResponse;
import com.example.inventorysystem.entity.AuditEvent;
import com.example.inventorysystem.repository.AuditEventRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Objects;

@Service
public class AuditLogService {
    private static final Logger AUDIT_LOGGER = LoggerFactory.getLogger("AUDIT");
    private final AuditEventRepository auditEventRepository;

    public AuditLogService(AuditEventRepository auditEventRepository) {
        this.auditEventRepository = auditEventRepository;
    }

    public void log(String action, String details) {
        String actor = "anonymous";
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getName() != null) {
            actor = auth.getName();
        }
        persistEvent(action, actor, details);
    }

    public void logAsActor(String action, String actor, String details) {
        String safeActor = (actor == null || actor.isBlank()) ? "anonymous" : actor.trim();
        persistEvent(action, safeActor, details);
    }

    private void persistEvent(String action, String actor, String details) {
        String safeDetails = Objects.toString(details, "");
        AUDIT_LOGGER.info("action={} actor={} details={}", action, actor, details);
        AuditEvent event = new AuditEvent();
        event.setAction(action);
        event.setActor(actor);
        event.setDetails(safeDetails);
        auditEventRepository.save(event);
    }

    public AuditEventPageResponse getEvents(
            String action,
            String actorKeyword,
            String detailsKeyword,
            String fromDate,
            String toDate,
            String sortBy,
            String sortDir,
            int page,
            int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(size, 1), 200);
        String normalizedAction = (action == null || action.isBlank()) ? null : action.trim();
        String normalizedActorKeyword = (actorKeyword == null || actorKeyword.isBlank()) ? null : actorKeyword.trim();
        String normalizedDetailsKeyword = (detailsKeyword == null || detailsKeyword.isBlank()) ? null : detailsKeyword.trim();
        Instant fromTime = parseFromDate(fromDate);
        Instant toTime = parseToDate(toDate);
        String safeSortBy = "action".equalsIgnoreCase(sortBy) ? "action" : "createdAt";
        Sort.Direction safeSortDir = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;

        Page<AuditEvent> eventsPage = auditEventRepository.findFiltered(
                normalizedAction,
                normalizedActorKeyword,
                normalizedDetailsKeyword,
                fromTime,
                toTime,
                PageRequest.of(safePage, safeSize, Sort.by(safeSortDir, safeSortBy))
        );
        return new AuditEventPageResponse(
                eventsPage.getContent().stream().map(this::toDto).toList(),
                safePage,
                safeSize,
                eventsPage.getTotalElements(),
                eventsPage.getTotalPages()
        );
    }

    private Instant parseFromDate(String date) {
        if (date == null || date.isBlank()) {
            return null;
        }
        return LocalDate.parse(date.trim()).atStartOfDay().toInstant(ZoneOffset.UTC);
    }

    private Instant parseToDate(String date) {
        if (date == null || date.isBlank()) {
            return null;
        }
        return LocalDate.parse(date.trim()).plusDays(1).atStartOfDay().minusNanos(1).toInstant(ZoneOffset.UTC);
    }

    private AuditEventDto toDto(AuditEvent event) {
        return new AuditEventDto(
                event.getId(),
                event.getAction(),
                event.getActor(),
                event.getDetails(),
                event.getCreatedAt()
        );
    }
}
