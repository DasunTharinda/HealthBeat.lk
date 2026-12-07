-- HealthBeat.lk SRS v1.1: eight-table foundation. No clinical data is seeded.
CREATE DATABASE IF NOT EXISTS healthbeat CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE healthbeat;
CREATE TABLE IF NOT EXISTS users (
 user_id INT AUTO_INCREMENT PRIMARY KEY, full_name VARCHAR(100) NOT NULL, email VARCHAR(100) NOT NULL UNIQUE,
 password_hash VARCHAR(255) NOT NULL, dob DATE NULL, gender ENUM('Male','Female','Other') NOT NULL,
 preferred_lang ENUM('en','si','ta') NOT NULL DEFAULT 'en', role ENUM('patient','clinical_reviewer','admin') NOT NULL DEFAULT 'patient',
 is_email_verified BOOLEAN NOT NULL DEFAULT FALSE, is_2fa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
 -- Store an HMAC digest, not the six-digit plaintext OTP; application logic arrives in Phase 2.
 otp_code VARCHAR(64) NULL, otp_expires_at DATETIME NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS lab_reports (
 report_id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, report_type ENUM('FBC','FBS') NOT NULL,
 file_path VARCHAR(255) NULL, report_date DATE NULL, upload_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 verification_status ENUM('Pending','Verified') NOT NULL DEFAULT 'Pending', verified_at DATETIME NULL,
 UNIQUE(report_id,report_type),
 FOREIGN KEY(user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS lab_parameters (
 param_id INT AUTO_INCREMENT PRIMARY KEY, report_type ENUM('FBC','FBS') NOT NULL, param_code VARCHAR(20) NOT NULL UNIQUE,
 name_en VARCHAR(100) NOT NULL, name_si VARCHAR(100) NOT NULL, name_ta VARCHAR(100) NOT NULL, unit VARCHAR(30) NOT NULL,
 male_min DECIMAL(8,2) NOT NULL, male_max DECIMAL(8,2) NOT NULL, female_min DECIMAL(8,2) NOT NULL, female_max DECIMAL(8,2) NOT NULL,
 UNIQUE(param_id,report_type),
 CHECK(male_min <= male_max), CHECK(female_min <= female_max)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS report_values (
 value_id INT AUTO_INCREMENT PRIMARY KEY, report_id INT NOT NULL, param_id INT NOT NULL,
 report_type ENUM('FBC','FBS') NOT NULL,
 ocr_raw_value DECIMAL(10,2) NULL,
 -- Pending readings cannot yet have verified values or a clinical classification.
 verified_value DECIMAL(10,2) NULL, status_level ENUM('Low','Normal','High') NULL,
 FOREIGN KEY(report_id,report_type) REFERENCES lab_reports(report_id,report_type) ON DELETE CASCADE,
 FOREIGN KEY(param_id,report_type) REFERENCES lab_parameters(param_id,report_type),
 UNIQUE(report_id,param_id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS parameter_explanations (
 explanation_id INT AUTO_INCREMENT PRIMARY KEY, param_id INT NOT NULL, status_level ENUM('Low','Normal','High') NOT NULL,
 explanation_en TEXT NOT NULL, explanation_si TEXT NOT NULL, explanation_ta TEXT NOT NULL,
 validated_by VARCHAR(100) NULL, validation_status ENUM('Draft','Validated') NOT NULL DEFAULT 'Draft', validated_at DATETIME NULL,
 FOREIGN KEY(param_id) REFERENCES lab_parameters(param_id), UNIQUE(param_id,status_level),
 CHECK(validation_status='Draft' OR (validated_by IS NOT NULL AND validated_at IS NOT NULL))
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS meal_plans (
 plan_id INT AUTO_INCREMENT PRIMARY KEY, condition_type ENUM('High_Blood_Sugar','High_Cholesterol','Both') NOT NULL,
 title_en VARCHAR(150) NOT NULL, title_si VARCHAR(150) NOT NULL, title_ta VARCHAR(150) NOT NULL,
 summary_en TEXT NOT NULL, summary_si TEXT NOT NULL, summary_ta TEXT NOT NULL,
 validated_by VARCHAR(100) NULL, validation_status ENUM('Draft','Validated') NOT NULL DEFAULT 'Draft', validated_at DATETIME NULL,
 CHECK(validation_status='Draft' OR (validated_by IS NOT NULL AND validated_at IS NOT NULL))
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS meal_items (
 item_id INT AUTO_INCREMENT PRIMARY KEY, plan_id INT NOT NULL,
 meal_slot ENUM('Breakfast','Mid_Morning','Lunch','Evening_Snack','Dinner','General_Tip') NOT NULL,
 guidance_type ENUM('Recommended','Limit','Avoid') NOT NULL,
 food_desc_en TEXT NOT NULL, food_desc_si TEXT NOT NULL, food_desc_ta TEXT NOT NULL,
 portion_note_en VARCHAR(150) NULL, portion_note_si VARCHAR(150) NULL, portion_note_ta VARCHAR(150) NULL,
 FOREIGN KEY(plan_id) REFERENCES meal_plans(plan_id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS user_saved_meal_plans (
 saved_id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, plan_id INT NOT NULL, saved_at DATETIME DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(user_id) REFERENCES users(user_id) ON DELETE CASCADE,
 FOREIGN KEY(plan_id) REFERENCES meal_plans(plan_id) ON DELETE CASCADE, UNIQUE(user_id,plan_id)
) ENGINE=InnoDB;
