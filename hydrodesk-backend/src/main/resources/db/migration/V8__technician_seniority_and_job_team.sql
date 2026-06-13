ALTER TABLE technician_profiles
    ADD COLUMN seniority VARCHAR(40) NOT NULL DEFAULT 'JUNIOR';

CREATE TABLE job_technicians (
    job_id BIGINT NOT NULL,
    technician_id BIGINT NOT NULL,
    CONSTRAINT pk_job_technicians PRIMARY KEY (job_id, technician_id),
    CONSTRAINT fk_job_technicians_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
    CONSTRAINT fk_job_technicians_technician FOREIGN KEY (technician_id) REFERENCES technician_profiles(id)
);

INSERT INTO job_technicians (job_id, technician_id)
SELECT id, technician_id
FROM jobs
WHERE technician_id IS NOT NULL;

ALTER TABLE jobs DROP CONSTRAINT fk_jobs_technician;
DROP INDEX IF EXISTS idx_jobs_technician_id;
ALTER TABLE jobs DROP COLUMN technician_id;

CREATE INDEX idx_job_technicians_technician_id ON job_technicians(technician_id);
