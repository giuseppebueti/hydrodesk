CREATE TABLE customers (
    id BIGSERIAL PRIMARY KEY,
    type VARCHAR(40) NOT NULL DEFAULT 'RESIDENTIAL',
    full_name VARCHAR(180),
    company_name VARCHAR(180),
    tax_code VARCHAR(40),
    vat_number VARCHAR(40),
    phone VARCHAR(60) NOT NULL,
    whatsapp_phone VARCHAR(60),
    email VARCHAR(180),
    address VARCHAR(500),
    notes VARCHAR(2000),
    status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    CONSTRAINT ck_customers_name CHECK (
        NULLIF(TRIM(COALESCE(full_name, '')), '') IS NOT NULL
        OR NULLIF(TRIM(COALESCE(company_name, '')), '') IS NOT NULL
    )
);

CREATE INDEX idx_customers_phone ON customers(phone);
CREATE INDEX idx_customers_tax_code ON customers(tax_code);
CREATE INDEX idx_customers_vat_number ON customers(vat_number);
CREATE INDEX idx_customers_name ON customers(full_name, company_name);

CREATE TABLE installations (
    id BIGSERIAL PRIMARY KEY,
    customer_id BIGINT NOT NULL,
    type VARCHAR(40) NOT NULL DEFAULT 'OTHER',
    brand VARCHAR(120),
    model VARCHAR(120),
    serial_number VARCHAR(120),
    install_date DATE,
    next_service_date DATE,
    location VARCHAR(500),
    notes VARCHAR(2000),
    status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    CONSTRAINT fk_installations_customer FOREIGN KEY (customer_id) REFERENCES customers(id)
);

CREATE INDEX idx_installations_customer_id ON installations(customer_id);
CREATE INDEX idx_installations_next_service_date ON installations(next_service_date);
