CREATE TABLE notification_logs (
    id BIGSERIAL PRIMARY KEY,
    job_id BIGINT,
    customer_id BIGINT,
    channel VARCHAR(40) NOT NULL,
    event_type VARCHAR(60) NOT NULL,
    recipient_phone VARCHAR(60) NOT NULL,
    payload_summary VARCHAR(1000),
    provider VARCHAR(80) NOT NULL,
    provider_message_id VARCHAR(160),
    status VARCHAR(40) NOT NULL,
    attempt_count INT NOT NULL DEFAULT 0,
    last_attempt_at TIMESTAMPTZ,
    error_message VARCHAR(1000),
    message_body VARCHAR(2000) NOT NULL,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    CONSTRAINT fk_notification_logs_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE SET NULL,
    CONSTRAINT fk_notification_logs_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
    CONSTRAINT chk_notification_logs_attempt_count CHECK (attempt_count >= 0)
);

CREATE INDEX idx_notification_logs_status_attempt ON notification_logs(status, last_attempt_at DESC, id DESC);
CREATE INDEX idx_notification_logs_job_id ON notification_logs(job_id);
CREATE INDEX idx_notification_logs_customer_id ON notification_logs(customer_id);
