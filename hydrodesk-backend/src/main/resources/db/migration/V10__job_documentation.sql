CREATE TABLE attachments (
    id BIGSERIAL PRIMARY KEY,
    job_id BIGINT NOT NULL,
    installation_id BIGINT,
    type VARCHAR(40) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    content_type VARCHAR(120) NOT NULL,
    size_bytes BIGINT NOT NULL,
    storage_key VARCHAR(500) NOT NULL,
    uploaded_by BIGINT NOT NULL,
    uploaded_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    CONSTRAINT fk_attachments_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
    CONSTRAINT fk_attachments_installation FOREIGN KEY (installation_id) REFERENCES installations(id),
    CONSTRAINT fk_attachments_uploaded_by FOREIGN KEY (uploaded_by) REFERENCES users(id)
);

CREATE INDEX idx_attachments_job_id ON attachments(job_id);
CREATE INDEX idx_attachments_installation_id ON attachments(installation_id);

CREATE TABLE signatures (
    id BIGSERIAL PRIMARY KEY,
    job_id BIGINT NOT NULL UNIQUE,
    signer_name VARCHAR(160) NOT NULL,
    captured_at TIMESTAMPTZ NOT NULL,
    storage_key VARCHAR(500) NOT NULL,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    CONSTRAINT fk_signatures_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
);

CREATE INDEX idx_signatures_job_captured_at ON signatures(job_id, captured_at DESC);
