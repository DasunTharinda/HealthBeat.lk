USE healthbeat;

ALTER TABLE users
ADD COLUMN otp_attempts TINYINT UNSIGNED
NOT NULL DEFAULT 0
AFTER otp_expires_at;