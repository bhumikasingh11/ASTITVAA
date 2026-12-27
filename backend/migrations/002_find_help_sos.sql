-- =====================================================================
-- ASTITVA v2.1 — Find Help India-Wide Directory & Private SOS Tables
-- Standard MySQL 8.0 compatible. Safe & additive — never drops data.
-- app/services/migrations.py applies missing columns automatically on startup.
-- =====================================================================

-- Run each ALTER TABLE only if the column does not already exist in support_resources:
ALTER TABLE support_resources
  ADD COLUMN subcategory VARCHAR(100) NULL,
  ADD COLUMN district VARCHAR(100) NULL,
  ADD COLUMN locality VARCHAR(150) NULL,
  ADD COLUMN opening_hours VARCHAR(150) NULL,
  ADD COLUMN source_name VARCHAR(160) NULL,
  ADD COLUMN problem_tags VARCHAR(300) NULL,
  ADD COLUMN latitude DOUBLE NULL,
  ADD COLUMN longitude DOUBLE NULL,
  ADD COLUMN coordinate_source VARCHAR(60) NULL,
  ADD COLUMN verification_status VARCHAR(20) NOT NULL DEFAULT 'pending';

CREATE TABLE IF NOT EXISTS emergency_contacts (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  relationship VARCHAR(60) NULL,
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  INDEX idx_emergency_contacts_user_id (user_id),
  CONSTRAINT fk_emergency_contacts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sos_alerts (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  message TEXT NOT NULL,
  latitude DOUBLE NULL,
  longitude DOUBLE NULL,
  location_timestamp DATETIME NULL,
  channel VARCHAR(30) NOT NULL DEFAULT 'internal_log',
  external_dispatch_status VARCHAR(40) NOT NULL DEFAULT 'not_sent_to_authorities',
  created_at DATETIME NOT NULL,
  INDEX idx_sos_alerts_user_id (user_id),
  CONSTRAINT fk_sos_alerts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
