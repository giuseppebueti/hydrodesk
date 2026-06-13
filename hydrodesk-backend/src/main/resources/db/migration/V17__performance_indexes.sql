CREATE INDEX IF NOT EXISTS idx_customers_search_name_phone
    ON customers (lower(coalesce(full_name, '')), lower(coalesce(company_name, '')), phone);

CREATE INDEX IF NOT EXISTS idx_installations_next_service_status
    ON installations (status, next_service_date, id);

CREATE INDEX IF NOT EXISTS idx_service_requests_customer_created
    ON service_requests (customer_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_service_requests_status_priority
    ON service_requests (status, priority, preferred_appointment_at);

CREATE INDEX IF NOT EXISTS idx_jobs_calendar_range
    ON jobs (scheduled_start, scheduled_end, status, id);

CREATE INDEX IF NOT EXISTS idx_jobs_status_completed
    ON jobs (status, completed_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_job_technicians_technician_job
    ON job_technicians (technician_id, job_id);

CREATE INDEX IF NOT EXISTS idx_audit_events_entity_created
    ON audit_events (entity_type, entity_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_status_history_entity_changed
    ON status_history (entity_type, entity_id, changed_at DESC);

CREATE INDEX IF NOT EXISTS idx_notification_logs_status_attempt
    ON notification_logs (status, last_attempt_at DESC, id DESC);
