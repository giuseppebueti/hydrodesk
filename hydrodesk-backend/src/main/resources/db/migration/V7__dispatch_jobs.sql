CREATE TABLE technician_profiles (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    skills VARCHAR(500),
    service_areas VARCHAR(500),
    daily_capacity INT NOT NULL DEFAULT 8,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    CONSTRAINT fk_technician_profiles_user FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX idx_technician_profiles_active ON technician_profiles(active);

CREATE TABLE jobs (
    id BIGSERIAL PRIMARY KEY,
    service_request_id BIGINT NOT NULL,
    installation_id BIGINT,
    technician_id BIGINT,
    scheduled_start TIMESTAMPTZ NOT NULL,
    scheduled_end TIMESTAMPTZ NOT NULL,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    status VARCHAR(40) NOT NULL DEFAULT 'SCHEDULED',
    completion_notes VARCHAR(2000),
    internal_notes VARCHAR(2000),
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    CONSTRAINT fk_jobs_service_request FOREIGN KEY (service_request_id) REFERENCES service_requests(id),
    CONSTRAINT fk_jobs_installation FOREIGN KEY (installation_id) REFERENCES installations(id),
    CONSTRAINT fk_jobs_technician FOREIGN KEY (technician_id) REFERENCES technician_profiles(id)
);

CREATE INDEX idx_jobs_service_request_id ON jobs(service_request_id);
CREATE INDEX idx_jobs_technician_id ON jobs(technician_id);
CREATE INDEX idx_jobs_status ON jobs(status);
CREATE INDEX idx_jobs_scheduled_start ON jobs(scheduled_start);

INSERT INTO technician_profiles (user_id, skills, service_areas, daily_capacity, active, created_at, updated_at)
SELECT u.id, 'General HVAC and plumbing', 'Padova', 8, TRUE, now(), now()
FROM users u
WHERE u.username = 'technician'
  AND NOT EXISTS (SELECT 1 FROM technician_profiles t WHERE t.user_id = u.id);
