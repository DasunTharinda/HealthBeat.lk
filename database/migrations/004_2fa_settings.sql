USE healthbeat;

ALTER TABLE users

ADD COLUMN settings_otp_hash VARCHAR(64)
NULL,

ADD COLUMN settings_otp_expires_at DATETIME
NULL,

ADD COLUMN settings_otp_attempts TINYINT UNSIGNED
NOT NULL DEFAULT 0,

ADD COLUMN settings_otp_target TINYINT(1)
NULL;