CREATE TABLE parts (
    id BIGSERIAL PRIMARY KEY,
    sku VARCHAR(80) NOT NULL UNIQUE,
    name VARCHAR(180) NOT NULL,
    description VARCHAR(500),
    stock_quantity INT NOT NULL DEFAULT 0,
    min_stock_threshold INT NOT NULL DEFAULT 0,
    unit_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    CONSTRAINT chk_parts_stock_non_negative CHECK (stock_quantity >= 0),
    CONSTRAINT chk_parts_min_stock_non_negative CHECK (min_stock_threshold >= 0),
    CONSTRAINT chk_parts_unit_cost_non_negative CHECK (unit_cost >= 0)
);

CREATE INDEX idx_parts_active_name ON parts(active, name);
CREATE INDEX idx_parts_stock_threshold ON parts(stock_quantity, min_stock_threshold);

CREATE TABLE job_materials (
    id BIGSERIAL PRIMARY KEY,
    job_id BIGINT NOT NULL,
    part_id BIGINT NOT NULL,
    quantity INT NOT NULL,
    unit_cost_snapshot NUMERIC(12, 2) NOT NULL,
    created_by BIGINT NOT NULL,
    used_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    CONSTRAINT fk_job_materials_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
    CONSTRAINT fk_job_materials_part FOREIGN KEY (part_id) REFERENCES parts(id),
    CONSTRAINT fk_job_materials_created_by FOREIGN KEY (created_by) REFERENCES users(id),
    CONSTRAINT chk_job_materials_quantity_positive CHECK (quantity > 0)
);

CREATE INDEX idx_job_materials_job_id ON job_materials(job_id);
CREATE INDEX idx_job_materials_part_id ON job_materials(part_id);

INSERT INTO parts (sku, name, description, stock_quantity, min_stock_threshold, unit_cost, active, created_at, updated_at)
VALUES
    ('VALVE-001', 'Shutoff valve 1/2', 'Standard brass shutoff valve', 18, 5, 8.50, TRUE, now(), now()),
    ('FILTER-STD', 'HVAC standard filter', 'Common replacement HVAC filter', 4, 6, 12.00, TRUE, now(), now()),
    ('SEAL-KIT', 'Pump seal kit', 'Seal kit for circulation pumps', 10, 3, 15.75, TRUE, now(), now())
ON CONFLICT (sku) DO NOTHING;
