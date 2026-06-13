ALTER TABLE technician_profiles
    ADD COLUMN IF NOT EXISTS daily_cost NUMERIC(12, 2) NOT NULL DEFAULT 0;

UPDATE technician_profiles tp
SET daily_cost = CASE
        WHEN u.username = 'technician' THEN 260.00
        WHEN u.username LIKE 'tech_junior_%' THEN 190.00
        WHEN u.username LIKE 'tech_senior_%' THEN 260.00
        WHEN u.username LIKE 'tech_expert_%' THEN 330.00
        WHEN u.username LIKE 'tech_principal_%' THEN 420.00
        ELSE COALESCE(NULLIF(tp.daily_cost, 0), 240.00)
    END,
    updated_at = now()
FROM users u
WHERE u.id = tp.user_id;
