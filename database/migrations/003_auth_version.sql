USE healthbeat;

ALTER TABLE users
ADD COLUMN auth_version INT UNSIGNED
NOT NULL DEFAULT 0
AFTER is_2fa_enabled;