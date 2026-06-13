INSERT INTO installations (
    customer_id, type, brand, model, serial_number, install_date, next_service_date,
    location, notes, status, created_at, updated_at
)
SELECT c.id, data.type, data.brand, data.model, data.serial_number, data.install_date::date,
       data.next_service_date::date, data.location, data.notes, 'ACTIVE', now(), now()
FROM customers c
JOIN (
    VALUES
        ('+39021234567', 'HEATING', 'Vaillant', 'ecoTEC plus', 'VR-2024-001', '2021-11-12', '2026-11-12', 'Basement utility room', 'Condensing boiler with annual maintenance.'),
        ('+39021234567', 'PLUMBING', 'Grohe', 'SmartControl', 'GR-7731', '2023-04-18', '2026-04-18', 'Main bathroom', 'Thermostatic shower mixer.'),
        ('+39049876543', 'COOLING', 'Daikin', 'Sky Air Alpha', 'DK-8820-PD', '2022-06-02', '2026-06-02', 'Office roof', 'Commercial HVAC split system.'),
        ('+39061230001', 'WATER_HEATER', 'Ariston', 'Velis Evo', 'AR-4409-RM', '2020-09-30', '2026-09-30', 'Laundry room', 'Electric water heater.')
) AS data(phone, type, brand, model, serial_number, install_date, next_service_date, location, notes)
ON c.phone = data.phone
WHERE NOT EXISTS (
    SELECT 1
    FROM installations i
    WHERE i.customer_id = c.id
      AND i.serial_number = data.serial_number
);
