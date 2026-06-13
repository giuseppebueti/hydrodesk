ALTER TABLE jobs
    ALTER COLUMN scheduled_start DROP NOT NULL,
    ALTER COLUMN scheduled_end DROP NOT NULL;

CREATE TABLE status_history (
    id BIGSERIAL PRIMARY KEY,
    entity_type VARCHAR(80) NOT NULL,
    entity_id BIGINT NOT NULL,
    previous_status VARCHAR(80),
    new_status VARCHAR(80) NOT NULL,
    actor_user_id BIGINT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_status_history_entity ON status_history(entity_type, entity_id, changed_at DESC);
