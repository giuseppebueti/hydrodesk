package com.hydrodesk.audit;

import com.hydrodesk.entity.AuditEvent;
import com.hydrodesk.repository.AuditEventRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class AuditService {
    private static final Logger LOGGER = LoggerFactory.getLogger(AuditService.class);

    private final AuditEventRepository repository;

    public AuditService(AuditEventRepository repository) {
        this.repository = repository;
    }

    public void record(String action, String entityType, Object entityId) {
        Long normalizedEntityId = entityId instanceof Number n ? n.longValue() : null;
        if (normalizedEntityId == null) {
            LOGGER.warn("audit skipped for non numeric entityId action={} entityType={} entityId={}", action, entityType, entityId);
            return;
        }
        persist(action, entityType, normalizedEntityId, null, null, null);
        LOGGER.info("audit action={} entityType={} entityId={}", action, entityType, entityId);
    }

    public void record(
            String action,
            String entityType,
            Long entityId,
            Long actorUserId,
            String beforeState,
            String afterState
    ) {
        persist(action, entityType, entityId, actorUserId, beforeState, afterState);
        LOGGER.info(
                "audit action={} entityType={} entityId={} actorUserId={} before={} after={}",
                action,
                entityType,
                entityId,
                actorUserId,
                beforeState,
                afterState
        );
    }

    private void persist(
            String action,
            String entityType,
            Long entityId,
            Long actorUserId,
            String beforeState,
            String afterState
    ) {
        AuditEvent event = new AuditEvent();
        event.setAction(action);
        event.setEntityType(entityType);
        event.setEntityId(entityId);
        event.setActorUserId(actorUserId);
        event.setBeforeState(beforeState);
        event.setAfterState(afterState);
        repository.save(event);
    }
}
