-- =====================================================================
-- ASTITVA v2.0 — Safe, Backward-Compatible MySQL Migration (001)
-- Never drops or truncates existing user data.
-- Run manually on production MySQL before deploying (or let startup
-- run_safe_migrations() apply missing additive columns automatically).
-- =====================================================================

-- 1. Add role column to users (default 'user')
-- Note: Standard MySQL 8.0 does not support ADD COLUMN IF NOT EXISTS.
-- The app startup helper (app/services/migrations.py) checks columns safely
-- before altering. Only run these ALTER statements if the column does not exist.
ALTER TABLE users
  ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'user';

-- 2. Extend saathi_requests for pathways, multi-turn history & drafts
ALTER TABLE saathi_requests
  ADD COLUMN pathway VARCHAR(30) NULL DEFAULT 'unsure',
  ADD COLUMN target_language VARCHAR(20) NULL DEFAULT 'en',
  ADD COLUMN conversation_history JSON NULL,
  ADD COLUMN complaint_draft JSON NULL,
  ADD COLUMN updated_at DATETIME NULL;

-- 3. New tables (created safely if absent)
CREATE TABLE IF NOT EXISTS case_counters (
  year INT NOT NULL PRIMARY KEY,
  last_number INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cases (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  case_code VARCHAR(32) NOT NULL UNIQUE,
  user_id VARCHAR(36) NOT NULL,
  saathi_request_id VARCHAR(36) NULL,
  idempotency_key VARCHAR(64) NULL UNIQUE,
  content_hash VARCHAR(64) NULL,
  pathway VARCHAR(30) NOT NULL DEFAULT 'unsure',
  category VARCHAR(120) NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  draft_text TEXT NULL,
  original_transcript TEXT NULL,
  original_language VARCHAR(20) NULL DEFAULT 'en',
  incident_date VARCHAR(60) NULL,
  location_text VARCHAR(255) NULL,
  respondent_name VARCHAR(160) NULL,
  amount_disputed VARCHAR(80) NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'draft',
  priority VARCHAR(20) NOT NULL DEFAULT 'normal',
  created_at DATETIME NOT NULL,
  submitted_at DATETIME NULL,
  updated_at DATETIME NOT NULL,
  INDEX idx_cases_user_id (user_id),
  INDEX idx_cases_status (status),
  INDEX idx_cases_content_hash (content_hash),
  CONSTRAINT fk_cases_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_cases_saathi FOREIGN KEY (saathi_request_id) REFERENCES saathi_requests(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS case_evidence (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  case_id VARCHAR(36) NOT NULL,
  user_id VARCHAR(36) NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  stored_path VARCHAR(500) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size INT NOT NULL,
  sha256_hash VARCHAR(64) NOT NULL,
  caption VARCHAR(255) NULL,
  uploaded_at DATETIME NOT NULL,
  INDEX idx_case_evidence_case_id (case_id),
  CONSTRAINT fk_evidence_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  CONSTRAINT fk_evidence_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS case_updates (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  case_id VARCHAR(36) NOT NULL,
  author_id VARCHAR(36) NULL,
  author_role VARCHAR(20) NOT NULL DEFAULT 'user',
  update_type VARCHAR(30) NOT NULL,
  old_status VARCHAR(30) NULL,
  new_status VARCHAR(30) NULL,
  message TEXT NOT NULL,
  is_internal TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  INDEX idx_case_updates_case_id (case_id),
  CONSTRAINT fk_updates_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  CONSTRAINT fk_updates_author FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS support_resources (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  category VARCHAR(50) NOT NULL,
  state VARCHAR(100) NULL,
  city VARCHAR(100) NULL,
  coverage VARCHAR(20) NOT NULL DEFAULT 'national',
  contact_phone VARCHAR(60) NULL,
  contact_email VARCHAR(150) NULL,
  address VARCHAR(300) NULL,
  description TEXT NOT NULL,
  official_source_url VARCHAR(500) NOT NULL,
  is_verified TINYINT(1) NOT NULL DEFAULT 0,
  verification_note VARCHAR(300) NULL,
  last_verified_date DATE NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_by VARCHAR(36) NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  INDEX idx_resources_category (category),
  INDEX idx_resources_state (state),
  INDEX idx_resources_city (city),
  CONSTRAINT fk_resources_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  actor_id VARCHAR(36) NULL,
  actor_email VARCHAR(150) NULL,
  action VARCHAR(80) NOT NULL,
  target_type VARCHAR(50) NOT NULL,
  target_id VARCHAR(64) NOT NULL,
  details JSON NULL,
  created_at DATETIME NOT NULL,
  INDEX idx_audit_action (action),
  INDEX idx_audit_target (target_id),
  INDEX idx_audit_created (created_at),
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
