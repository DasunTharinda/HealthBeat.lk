-- Local HealthBeat after 005. Back up first. MySQL DDL commits independently.
USE healthbeat;
SET NAMES utf8mb4;
-- Preserve the existing CHECK constraints. Unknown ranges stay NULL.
ALTER TABLE lab_parameters
 MODIFY male_min DECIMAL(8,2) NULL,
 MODIFY male_max DECIMAL(8,2) NULL,
 MODIFY female_min DECIMAL(8,2) NULL,
 MODIFY female_max DECIMAL(8,2) NULL;

-- Keep eight integer places and support four decimal places.
ALTER TABLE report_values
 MODIFY ocr_raw_value DECIMAL(12,4) NULL,
 MODIFY verified_value DECIMAL(12,4) NULL;

-- Repeatable on a partially applied migration. Only add missing columns.
SET @cols = (SELECT GROUP_CONCAT(CONCAT('ADD COLUMN ',d.col,' ',d.spec) SEPARATOR ', ')
 FROM (
 SELECT 'ocr_value_text' col,'VARCHAR(16) NULL' spec
 UNION ALL SELECT 'verified_value_text','VARCHAR(16) NULL'
 UNION ALL SELECT 'ocr_raw_unit','VARCHAR(30) NULL'
 UNION ALL SELECT 'verified_unit','VARCHAR(30) NULL'
 UNION ALL SELECT 'ocr_page','INT UNSIGNED NULL'
 UNION ALL SELECT 'ocr_line','INT UNSIGNED NULL'
 ) d LEFT JOIN information_schema.columns c ON c.table_schema=DATABASE()
 AND c.table_name='report_values' AND c.column_name=d.col WHERE c.column_name IS NULL);
SET @ddl = IFNULL(CONCAT('ALTER TABLE report_values ',@cols),'SELECT 1');
PREPARE hb_stmt FROM @ddl;
EXECUTE hb_stmt;
DEALLOCATE PREPARE hb_stmt;

-- Catalogue units are defaults only. Use report_values.verified_unit for actual readings.
INSERT INTO lab_parameters(report_type,param_code,name_en,name_si,name_ta,unit)
VALUES
('FBC','WBC','White blood cells','සුදු රුධිරාණු','வெள்ளை இரத்த அணுக்கள்','10^9/L'),
('FBC','RBC','Red blood cells','රතු රුධිරාණු','சிவப்பு இரத்த அணுக்கள்','10^12/L'),
('FBC','HGB','Haemoglobin','හිමොග්ලොබින්','ஹீமோகுளோபின்','g/dL'),
('FBC','PLT','Platelets','රුධිර පට්ටිකා','இரத்தத் தட்டுகள்','10^9/L'),
('FBS','FBS','Fasting blood sugar','නිරාහාර රුධිර සීනි','வெறும் வயிற்றில் இரத்தச் சர்க்கரை','mg/dL')
ON DUPLICATE KEY UPDATE param_code=lab_parameters.param_code;
SELECT report_type,param_code,unit FROM lab_parameters ORDER BY param_code;
