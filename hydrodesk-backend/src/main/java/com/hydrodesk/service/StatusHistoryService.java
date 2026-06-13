package com.hydrodesk.service;

import com.hydrodesk.entity.StatusHistory;
import com.hydrodesk.repository.StatusHistoryRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
public class StatusHistoryService {

    private final StatusHistoryRepository repository;

    public StatusHistoryService(StatusHistoryRepository repository) {
        this.repository = repository;
    }

    public void record(String entityType, Long entityId, Enum<?> previousStatus, Enum<?> newStatus) {
        record(entityType, entityId, null, previousStatus, newStatus);
    }

    public void record(String entityType, Long entityId, Long actorUserId, Enum<?> previousStatus, Enum<?> newStatus) {
        if (entityId == null || newStatus == null) {
            return;
        }
        StatusHistory history = new StatusHistory();
        history.setEntityType(entityType);
        history.setEntityId(entityId);
        history.setActorUserId(actorUserId);
        history.setPreviousStatus(previousStatus == null ? null : previousStatus.name());
        history.setNewStatus(newStatus.name());
        history.setChangedAt(Instant.now());
        repository.save(history);
    }
}
