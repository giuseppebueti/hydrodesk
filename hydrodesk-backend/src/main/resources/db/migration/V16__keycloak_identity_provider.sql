ALTER TABLE users ADD COLUMN keycloak_user_id VARCHAR(64);

UPDATE users
SET password_hash = 'KEYCLOAK_MANAGED',
    keycloak_user_id = CASE username
        WHEN 'admin' THEN '15e6e992-f0d5-4d54-b5a9-206cf858c4d8'
        WHEN 'dispatcher' THEN '76fd8d8e-63d0-435f-9444-3bd7f4287f79'
        WHEN 'technician' THEN '4dcb1d99-fb44-4650-8d1f-4be7d46bd7fb'
        WHEN 'accountant' THEN 'd27f0e18-c8db-420d-8e44-6fda0392bef6'
        WHEN 'tech_junior_1' THEN '48f01c53-f2a3-45de-89e8-3973c89c73ff'
        WHEN 'tech_junior_2' THEN '3d8c3ebd-b546-42a0-83cf-c79492556c6c'
        WHEN 'tech_senior_1' THEN '173738ab-5712-4f8e-a17e-7f9320d65084'
        WHEN 'tech_senior_2' THEN '7f9fa6ef-1455-4a8d-9b2f-68518f13a302'
        WHEN 'tech_expert_1' THEN '81283d9d-ddfe-4a82-a257-fcc7d17c89e5'
        WHEN 'tech_expert_2' THEN 'bc2aeffc-89df-4a18-b557-1808d1d5f81a'
        WHEN 'tech_principal_1' THEN '36f65fbe-e4b6-4a39-ad59-c9fda660ef39'
        WHEN 'tech_principal_2' THEN 'f2dffb8d-fa1a-4c9f-8d73-59f9a4d18e68'
        ELSE keycloak_user_id
    END;

CREATE UNIQUE INDEX ux_users_keycloak_user_id ON users(keycloak_user_id);
