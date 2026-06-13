INSERT INTO users (username, password_hash, display_name, email, active)
VALUES
    ('admin', '$2a$10$BfIOAiBPWg7FB/6LmWs7DOi784WZs6648.ANtCv04T4LZaLD9ug4S', 'Administrator', 'admin@hydrodesk.local', TRUE),
    ('dispatcher', '$2a$10$BfIOAiBPWg7FB/6LmWs7DOi784WZs6648.ANtCv04T4LZaLD9ug4S', 'Dispatcher', 'dispatcher@hydrodesk.local', TRUE),
    ('technician', '$2a$10$BfIOAiBPWg7FB/6LmWs7DOi784WZs6648.ANtCv04T4LZaLD9ug4S', 'Technician', 'technician@hydrodesk.local', TRUE),
    ('accountant', '$2a$10$BfIOAiBPWg7FB/6LmWs7DOi784WZs6648.ANtCv04T4LZaLD9ug4S', 'Accountant', 'accountant@hydrodesk.local', TRUE);

INSERT INTO user_roles (user_id, role)
SELECT id, 'ADMINISTRATOR' FROM users WHERE username = 'admin';

INSERT INTO user_roles (user_id, role)
SELECT id, 'DISPATCHER' FROM users WHERE username = 'dispatcher';

INSERT INTO user_roles (user_id, role)
SELECT id, 'TECHNICIAN' FROM users WHERE username = 'technician';

INSERT INTO user_roles (user_id, role)
SELECT id, 'ACCOUNTANT' FROM users WHERE username = 'accountant';
