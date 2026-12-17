-- HealthBeat.lk
-- Phase 3.2: Report Upload and OCR
-- Migration 005
-- Legacy database schema alignment
-- No clinical data is seeded.
-- Run only on the inspected legacy schema
-- with empty report_values.

USE healthbeat;

-- 1. Add composite unique key to lab_reports

ALTER TABLE lab_reports
ADD CONSTRAINT uq_lab_reports_id_type
UNIQUE (report_id, report_type);


-- 2. Add composite unique key to lab_parameters

ALTER TABLE lab_parameters
ADD CONSTRAINT uq_lab_parameters_id_type
UNIQUE (param_id, report_type);


-- 3. Add missing report_type column

ALTER TABLE report_values
ADD COLUMN report_type ENUM('FBC', 'FBS')
COLLATE utf8mb4_unicode_ci
NOT NULL AFTER param_id;


-- 4. Add composite foreign keys

ALTER TABLE report_values
ADD CONSTRAINT fk_report_values_report_type
FOREIGN KEY (report_id, report_type)
REFERENCES lab_reports (report_id, report_type)
ON DELETE CASCADE,

ADD CONSTRAINT fk_report_values_parameter_type
FOREIGN KEY (param_id, report_type)
REFERENCES lab_parameters (param_id, report_type);


-- 5. Remove redundant legacy foreign keys

ALTER TABLE report_values
DROP FOREIGN KEY report_values_ibfk_1,
DROP FOREIGN KEY report_values_ibfk_2;


-- End of Migration 005