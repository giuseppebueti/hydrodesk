CREATE TABLE service_requests (
    id BIGSERIAL PRIMARY KEY,
    customer_id BIGINT NOT NULL,
    installation_id BIGINT,
    location VARCHAR(500) NOT NULL,
    type VARCHAR(40) NOT NULL,
    description VARCHAR(2000) NOT NULL,
    priority VARCHAR(40) NOT NULL DEFAULT 'NORMAL',
    source_channel VARCHAR(40) NOT NULL,
    preferred_appointment_at TIMESTAMPTZ,
    status VARCHAR(40) NOT NULL DEFAULT 'RECEIVED',
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    CONSTRAINT fk_service_requests_customer FOREIGN KEY (customer_id) REFERENCES customers(id),
    CONSTRAINT fk_service_requests_installation FOREIGN KEY (installation_id) REFERENCES installations(id)
);

CREATE INDEX idx_service_requests_customer_id ON service_requests(customer_id);
CREATE INDEX idx_service_requests_installation_id ON service_requests(installation_id);
CREATE INDEX idx_service_requests_status ON service_requests(status);
CREATE INDEX idx_service_requests_priority ON service_requests(priority);
CREATE INDEX idx_service_requests_created_at ON service_requests(created_at);
