package com.hydrodesk.audit;

import com.hydrodesk.entity.AuditEvent;
import com.hydrodesk.repository.AuditEventRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

class AuditServiceTest {

    private final AuditEventRepository repository = mock(AuditEventRepository.class);
    private final AuditService service = new AuditService(repository);

    @Test
    void persistsTransitionAuditState() {
        service.record("JOB_STATUS_CHANGED", "Job", 77L, 2L, "SCHEDULED", "IN_PROGRESS");

        ArgumentCaptor<AuditEvent> captor = ArgumentCaptor.forClass(AuditEvent.class);
        verify(repository).save(captor.capture());
        AuditEvent saved = captor.getValue();
        assertThat(saved.getAction()).isEqualTo("JOB_STATUS_CHANGED");
        assertThat(saved.getEntityType()).isEqualTo("Job");
        assertThat(saved.getEntityId()).isEqualTo(77L);
        assertThat(saved.getActorUserId()).isEqualTo(2L);
        assertThat(saved.getBeforeState()).isEqualTo("SCHEDULED");
        assertThat(saved.getAfterState()).isEqualTo("IN_PROGRESS");
    }
}
