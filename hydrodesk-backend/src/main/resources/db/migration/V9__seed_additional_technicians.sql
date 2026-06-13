INSERT INTO users (username, password_hash, display_name, email, active, created_at, updated_at)
SELECT 'tech_junior_1', '$2a$10$BfIOAiBPWg7FB/6LmWs7DOi784WZs6648.ANtCv04T4LZaLD9ug4S', 'Tech Junior 1', 'tech.junior1@hydrodesk.local', TRUE, now(), now()
WHERE NOT EXISTS (SELECT 1 FROM users WHERE username = 'tech_junior_1');

INSERT INTO users (username, password_hash, display_name, email, active, created_at, updated_at)
SELECT 'tech_junior_2', '$2a$10$BfIOAiBPWg7FB/6LmWs7DOi784WZs6648.ANtCv04T4LZaLD9ug4S', 'Tech Junior 2', 'tech.junior2@hydrodesk.local', TRUE, now(), now()
WHERE NOT EXISTS (SELECT 1 FROM users WHERE username = 'tech_junior_2');

INSERT INTO users (username, password_hash, display_name, email, active, created_at, updated_at)
SELECT 'tech_senior_1', '$2a$10$BfIOAiBPWg7FB/6LmWs7DOi784WZs6648.ANtCv04T4LZaLD9ug4S', 'Tech Senior 1', 'tech.senior1@hydrodesk.local', TRUE, now(), now()
WHERE NOT EXISTS (SELECT 1 FROM users WHERE username = 'tech_senior_1');

INSERT INTO users (username, password_hash, display_name, email, active, created_at, updated_at)
SELECT 'tech_senior_2', '$2a$10$BfIOAiBPWg7FB/6LmWs7DOi784WZs6648.ANtCv04T4LZaLD9ug4S', 'Tech Senior 2', 'tech.senior2@hydrodesk.local', TRUE, now(), now()
WHERE NOT EXISTS (SELECT 1 FROM users WHERE username = 'tech_senior_2');

INSERT INTO users (username, password_hash, display_name, email, active, created_at, updated_at)
SELECT 'tech_expert_1', '$2a$10$BfIOAiBPWg7FB/6LmWs7DOi784WZs6648.ANtCv04T4LZaLD9ug4S', 'Tech Expert 1', 'tech.expert1@hydrodesk.local', TRUE, now(), now()
WHERE NOT EXISTS (SELECT 1 FROM users WHERE username = 'tech_expert_1');

INSERT INTO users (username, password_hash, display_name, email, active, created_at, updated_at)
SELECT 'tech_expert_2', '$2a$10$BfIOAiBPWg7FB/6LmWs7DOi784WZs6648.ANtCv04T4LZaLD9ug4S', 'Tech Expert 2', 'tech.expert2@hydrodesk.local', TRUE, now(), now()
WHERE NOT EXISTS (SELECT 1 FROM users WHERE username = 'tech_expert_2');

INSERT INTO users (username, password_hash, display_name, email, active, created_at, updated_at)
SELECT 'tech_principal_1', '$2a$10$BfIOAiBPWg7FB/6LmWs7DOi784WZs6648.ANtCv04T4LZaLD9ug4S', 'Tech Principal 1', 'tech.principal1@hydrodesk.local', TRUE, now(), now()
WHERE NOT EXISTS (SELECT 1 FROM users WHERE username = 'tech_principal_1');

INSERT INTO users (username, password_hash, display_name, email, active, created_at, updated_at)
SELECT 'tech_principal_2', '$2a$10$BfIOAiBPWg7FB/6LmWs7DOi784WZs6648.ANtCv04T4LZaLD9ug4S', 'Tech Principal 2', 'tech.principal2@hydrodesk.local', TRUE, now(), now()
WHERE NOT EXISTS (SELECT 1 FROM users WHERE username = 'tech_principal_2');

INSERT INTO user_roles (user_id, role)
SELECT id, 'TECHNICIAN'
FROM users
WHERE username IN (
    'tech_junior_1', 'tech_junior_2',
    'tech_senior_1', 'tech_senior_2',
    'tech_expert_1', 'tech_expert_2',
    'tech_principal_1', 'tech_principal_2'
)
AND NOT EXISTS (
    SELECT 1 FROM user_roles ur
    WHERE ur.user_id = users.id
      AND ur.role = 'TECHNICIAN'
);

INSERT INTO technician_profiles (user_id, skills, service_areas, daily_capacity, seniority, active, created_at, updated_at)
SELECT u.id, 'General plumbing and HVAC', 'Padova', 8,
       CASE
           WHEN u.username LIKE 'tech_junior_%' THEN 'JUNIOR'
           WHEN u.username LIKE 'tech_senior_%' THEN 'SENIOR'
           WHEN u.username LIKE 'tech_expert_%' THEN 'EXPERT'
           ELSE 'PRINCIPAL'
       END,
       TRUE, now(), now()
FROM users u
WHERE u.username IN (
    'tech_junior_1', 'tech_junior_2',
    'tech_senior_1', 'tech_senior_2',
    'tech_expert_1', 'tech_expert_2',
    'tech_principal_1', 'tech_principal_2'
)
AND NOT EXISTS (SELECT 1 FROM technician_profiles tp WHERE tp.user_id = u.id);
