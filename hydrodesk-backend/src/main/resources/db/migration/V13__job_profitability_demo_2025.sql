ALTER TABLE jobs
    ADD COLUMN IF NOT EXISTS quoted_amount NUMERIC(12, 2),
    ADD COLUMN IF NOT EXISTS labor_cost_amount NUMERIC(12, 2);

CREATE TABLE IF NOT EXISTS job_material_returns (
    id BIGSERIAL PRIMARY KEY,
    job_material_id BIGINT NOT NULL,
    quantity INT NOT NULL,
    returned_at TIMESTAMPTZ NOT NULL,
    created_by BIGINT NOT NULL,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    CONSTRAINT fk_job_material_returns_material FOREIGN KEY (job_material_id) REFERENCES job_materials(id) ON DELETE CASCADE,
    CONSTRAINT fk_job_material_returns_created_by FOREIGN KEY (created_by) REFERENCES users(id),
    CONSTRAINT chk_job_material_returns_quantity_positive CHECK (quantity > 0)
);

CREATE INDEX IF NOT EXISTS idx_job_material_returns_material_id ON job_material_returns(job_material_id);

INSERT INTO parts (sku, name, description, stock_quantity, min_stock_threshold, unit_cost, active, created_at, updated_at)
VALUES
    ('COPPER-15', 'Copper pipe 15mm', 'Rigid copper pipe for plumbing repairs', 160, 20, 6.20, TRUE, now(), now()),
    ('PUMP-HEAT-01', 'Heating circulation pump', 'Standard high-efficiency circulation pump', 42, 6, 118.00, TRUE, now(), now()),
    ('THERMOSTAT-STD', 'Smart thermostat', 'Programmable room thermostat', 55, 8, 49.00, TRUE, now(), now()),
    ('CONDENSATE-KIT', 'Condensate drain kit', 'HVAC condensate drain fittings', 90, 12, 22.50, TRUE, now(), now())
ON CONFLICT (sku) DO UPDATE SET
    stock_quantity = EXCLUDED.stock_quantity,
    unit_cost = EXCLUDED.unit_cost,
    active = TRUE,
    updated_at = now();

WITH monthly_work AS (
    SELECT gs AS seq,
           ((gs - 1) / 2 + 1) AS month_no,
           CASE WHEN gs % 5 = 0 THEN 'REPAIR'
                WHEN gs % 4 = 0 THEN 'INSTALLATION'
                WHEN gs % 3 = 0 THEN 'EMERGENCY'
                ELSE 'MAINTENANCE'
           END AS request_type,
           CASE WHEN gs % 3 = 0 THEN 'EMERGENCY'
                WHEN gs % 4 = 0 THEN 'HIGH'
                ELSE 'NORMAL'
           END AS priority,
           CASE WHEN gs % 2 = 0 THEN 'PHONE' ELSE 'WHATSAPP' END AS channel,
           make_timestamptz(2025, ((gs - 1) / 2 + 1), CASE WHEN gs % 2 = 1 THEN 8 ELSE 22 END, 8, 30, 0, 'UTC') AS call_at,
           make_timestamptz(2025, ((gs - 1) / 2 + 1), CASE WHEN gs % 2 = 1 THEN 10 ELSE 24 END, 9, 0, 0, 'UTC') AS scheduled_start,
           make_timestamptz(2025, ((gs - 1) / 2 + 1), CASE WHEN gs % 2 = 1 THEN 10 ELSE 24 END, 16, 30, 0, 'UTC') AS scheduled_end,
           CASE
               WHEN gs IN (3, 7, 12, 15, 20, 23) THEN 620 + (gs * 18)
               ELSE 980 + (gs * 24)
           END::NUMERIC(12, 2) AS quoted_amount,
           CASE
               WHEN gs IN (3, 7, 12, 15, 20, 23) THEN 390 + (gs * 14)
               ELSE 330 + (gs * 11)
           END::NUMERIC(12, 2) AS labor_cost_amount
    FROM generate_series(1, 24) gs
),
selected_installations AS (
    SELECT i.id, i.customer_id, i.location, c.address, row_number() OVER (ORDER BY i.id) AS rn
    FROM installations i
    JOIN customers c ON c.id = i.customer_id
),
created_requests AS (
    INSERT INTO service_requests (
        customer_id, installation_id, location, type, description, priority, source_channel,
        preferred_appointment_at, status, created_at, updated_at
    )
    SELECT i.customer_id,
           i.id,
           COALESCE(i.location, c.address, 'Sede cliente'),
           mw.request_type,
           'Scenario 2025 #' || mw.seq || ': chiamata ricevuta, sopralluogo effettuato, preventivo accettato.',
           mw.priority,
           mw.channel,
           mw.scheduled_start,
           'SCHEDULED',
           mw.call_at,
           mw.scheduled_start - interval '1 day'
    FROM monthly_work mw
    JOIN selected_installations i ON i.rn = ((mw.seq - 1) % (SELECT count(*) FROM selected_installations)) + 1
    JOIN customers c ON c.id = i.customer_id
    WHERE NOT EXISTS (
        SELECT 1 FROM service_requests sr
        WHERE sr.description = 'Scenario 2025 #' || mw.seq || ': chiamata ricevuta, sopralluogo effettuato, preventivo accettato.'
    )
    RETURNING id, installation_id, description
),
request_map AS (
    SELECT sr.id,
           sr.installation_id,
           CAST(substring(sr.description from 'Scenario 2025 #([0-9]+)') AS INT) AS seq
    FROM service_requests sr
    WHERE sr.description LIKE 'Scenario 2025 #%'
),
created_jobs AS (
    INSERT INTO jobs (
        service_request_id, installation_id, scheduled_start, scheduled_end, started_at, completed_at,
        status, completion_notes, internal_notes, quoted_amount, labor_cost_amount, created_at, updated_at
    )
    SELECT rm.id,
           rm.installation_id,
           mw.scheduled_start,
           mw.scheduled_end,
           mw.scheduled_start,
           mw.scheduled_end,
           'COMPLETED',
           'Intervento eseguito e collaudato. Materiali non utilizzati restituiti a magazzino.',
           'Sopralluogo eseguito il giorno successivo alla chiamata; preventivo accettato prima della pianificazione.',
           mw.quoted_amount,
           mw.labor_cost_amount,
           mw.scheduled_start - interval '1 day',
           mw.scheduled_end
    FROM request_map rm
    JOIN monthly_work mw ON mw.seq = rm.seq
    WHERE NOT EXISTS (SELECT 1 FROM jobs j WHERE j.service_request_id = rm.id)
    RETURNING id, service_request_id
),
job_map AS (
    SELECT j.id, CAST(substring(sr.description from 'Scenario 2025 #([0-9]+)') AS INT) AS seq
    FROM jobs j
    JOIN service_requests sr ON sr.id = j.service_request_id
    WHERE sr.description LIKE 'Scenario 2025 #%'
),
tech_rank AS (
    SELECT tp.id, row_number() OVER (ORDER BY tp.seniority DESC, tp.id) AS rn
    FROM technician_profiles tp
    WHERE tp.active = TRUE
),
team_rows AS (
    SELECT jm.id AS job_id, tr.id AS technician_id
    FROM job_map jm
    JOIN tech_rank tr ON tr.rn IN (((jm.seq - 1) % 8) + 1, (jm.seq % 8) + 1)
)
INSERT INTO job_technicians (job_id, technician_id)
SELECT job_id, technician_id
FROM team_rows
ON CONFLICT DO NOTHING;

WITH monthly_work AS (
    SELECT gs AS seq,
           ((gs - 1) / 2 + 1) AS month_no,
           make_timestamptz(2025, ((gs - 1) / 2 + 1), CASE WHEN gs % 2 = 1 THEN 10 ELSE 24 END, 9, 0, 0, 'UTC') AS scheduled_start,
           make_timestamptz(2025, ((gs - 1) / 2 + 1), CASE WHEN gs % 2 = 1 THEN 10 ELSE 24 END, 16, 30, 0, 'UTC') AS scheduled_end,
           CASE
               WHEN gs IN (3, 7, 12, 15, 20, 23) THEN 620 + (gs * 18)
               ELSE 980 + (gs * 24)
           END::NUMERIC(12, 2) AS quoted_amount,
           CASE
               WHEN gs IN (3, 7, 12, 15, 20, 23) THEN 390 + (gs * 14)
               ELSE 330 + (gs * 11)
           END::NUMERIC(12, 2) AS labor_cost_amount
    FROM generate_series(1, 24) gs
),
request_map AS (
    SELECT sr.id,
           sr.installation_id,
           CAST(substring(sr.description from 'Scenario 2025 #([0-9]+)') AS INT) AS seq
    FROM service_requests sr
    WHERE sr.description LIKE 'Scenario 2025 #%'
)
INSERT INTO jobs (
    service_request_id, installation_id, scheduled_start, scheduled_end, started_at, completed_at,
    status, completion_notes, internal_notes, quoted_amount, labor_cost_amount, created_at, updated_at
)
SELECT rm.id,
       rm.installation_id,
       mw.scheduled_start,
       mw.scheduled_end,
       mw.scheduled_start,
       mw.scheduled_end,
       'COMPLETED',
       'Intervento eseguito e collaudato. Materiali non utilizzati restituiti a magazzino.',
       'Sopralluogo eseguito il giorno successivo alla chiamata; preventivo accettato prima della pianificazione.',
       mw.quoted_amount,
       mw.labor_cost_amount,
       mw.scheduled_start - interval '1 day',
       mw.scheduled_end
FROM request_map rm
JOIN monthly_work mw ON mw.seq = rm.seq
WHERE NOT EXISTS (SELECT 1 FROM jobs j WHERE j.service_request_id = rm.id);

WITH job_map AS (
    SELECT j.id, CAST(substring(sr.description from 'Scenario 2025 #([0-9]+)') AS INT) AS seq
    FROM jobs j
    JOIN service_requests sr ON sr.id = j.service_request_id
    WHERE sr.description LIKE 'Scenario 2025 #%'
),
tech_rank AS (
    SELECT tp.id, row_number() OVER (ORDER BY tp.seniority DESC, tp.id) AS rn
    FROM technician_profiles tp
    WHERE tp.active = TRUE
),
team_rows AS (
    SELECT jm.id AS job_id, tr.id AS technician_id
    FROM job_map jm
    JOIN tech_rank tr ON tr.rn IN (((jm.seq - 1) % 8) + 1, (jm.seq % 8) + 1)
)
INSERT INTO job_technicians (job_id, technician_id)
SELECT job_id, technician_id
FROM team_rows
ON CONFLICT DO NOTHING;

WITH job_map AS (
    SELECT j.id, j.scheduled_start, CAST(substring(sr.description from 'Scenario 2025 #([0-9]+)') AS INT) AS seq
    FROM jobs j
    JOIN service_requests sr ON sr.id = j.service_request_id
    WHERE sr.description LIKE 'Scenario 2025 #%'
),
material_rows AS (
    SELECT jm.id AS job_id,
           p.id AS part_id,
           p.unit_cost,
           CASE
               WHEN p.sku = 'PUMP-HEAT-01' THEN CASE WHEN jm.seq IN (3, 7, 12, 15, 20, 23) THEN 4 ELSE 1 END
               WHEN p.sku = 'COPPER-15' THEN 8 + (jm.seq % 5)
               WHEN p.sku = 'THERMOSTAT-STD' THEN CASE WHEN jm.seq % 4 = 0 THEN 2 ELSE 1 END
               ELSE 3 + (jm.seq % 3)
           END AS quantity,
           jm.scheduled_start + interval '2 hours' AS used_at,
           u.id AS created_by
    FROM job_map jm
    JOIN parts p ON p.sku IN ('PUMP-HEAT-01', 'COPPER-15', 'THERMOSTAT-STD', 'CONDENSATE-KIT')
    JOIN users u ON u.username = 'technician'
)
INSERT INTO job_materials (job_id, part_id, quantity, unit_cost_snapshot, created_by, used_at, created_at, updated_at)
SELECT job_id, part_id, quantity, unit_cost, created_by, used_at, used_at, used_at
FROM material_rows mr
WHERE NOT EXISTS (
    SELECT 1 FROM job_materials existing
    WHERE existing.job_id = mr.job_id
      AND existing.part_id = mr.part_id
      AND existing.used_at = mr.used_at
);

WITH returned_rows AS (
    SELECT jm.id AS job_material_id,
           CASE WHEN p.sku = 'COPPER-15' THEN 2
                WHEN p.sku = 'CONDENSATE-KIT' THEN 1
                ELSE 0
           END AS returned_quantity,
           jm.used_at + interval '5 hours' AS returned_at,
           jm.created_by
    FROM job_materials jm
    JOIN jobs j ON j.id = jm.job_id
    JOIN service_requests sr ON sr.id = j.service_request_id
    JOIN parts p ON p.id = jm.part_id
    WHERE sr.description LIKE 'Scenario 2025 #%'
)
INSERT INTO job_material_returns (job_material_id, quantity, returned_at, created_by, created_at, updated_at)
SELECT job_material_id, returned_quantity, returned_at, created_by, returned_at, returned_at
FROM returned_rows rr
WHERE rr.returned_quantity > 0
  AND NOT EXISTS (
      SELECT 1 FROM job_material_returns existing
      WHERE existing.job_material_id = rr.job_material_id
  );

UPDATE parts p
SET stock_quantity = GREATEST(0, p.stock_quantity - movement.used_total + movement.returned_total),
    updated_at = now()
FROM (
    SELECT jm.part_id,
           COALESCE(sum(jm.quantity), 0)::INT AS used_total,
           COALESCE(sum(jmr.quantity), 0)::INT AS returned_total
    FROM job_materials jm
    LEFT JOIN job_material_returns jmr ON jmr.job_material_id = jm.id
    JOIN jobs j ON j.id = jm.job_id
    JOIN service_requests sr ON sr.id = j.service_request_id
    WHERE sr.description LIKE 'Scenario 2025 #%'
    GROUP BY jm.part_id
) movement
WHERE p.id = movement.part_id;
