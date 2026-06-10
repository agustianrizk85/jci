-- =====================================================================
-- Migration: 2026-05-11 — KPI features
-- Adds infrastructure for:
--   1. Google Drive link + mandatory LPJ/Finance links on tasks
--   2. Task ↔ Project hierarchy via periodId for multi-year support
--   3. Configurable role weights per period
--   4. Task-level collaboration contacts (Kontak Instansi)
--   5. Task assignees with role (EVP/VP/PD/Member) for point distribution
--   6. KPI ledger — auto-accumulated points per member per period
-- =====================================================================

-- 1. Add new columns to tasks
ALTER TABLE tasks
  ADD COLUMN googleDriveLink VARCHAR(500) NULL AFTER note,
  ADD COLUMN lpjLink VARCHAR(500) NULL AFTER googleDriveLink,
  ADD COLUMN financeLink VARCHAR(500) NULL AFTER lpjLink,
  ADD COLUMN periodId CHAR(36) NULL AFTER lpjSubmittedDate,
  ADD KEY tasks_period_id_index (periodId);

-- 2. Add periodId to projects
ALTER TABLE projects
  ADD COLUMN periodId CHAR(36) NULL AFTER points,
  ADD KEY projects_period_id_index (periodId);

-- 3. Periods table (annual kepengurusan)
CREATE TABLE IF NOT EXISTS periods (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  year INT NOT NULL,
  startDate DATE NULL,
  endDate DATE NULL,
  isActive BOOLEAN NOT NULL DEFAULT FALSE,
  isArchived BOOLEAN NOT NULL DEFAULT FALSE,
  note TEXT NULL,
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY periods_year_unique (year),
  KEY periods_active_index (isActive),
  KEY periods_archived_index (isArchived)
);

-- 4. Role weights table — configurable point bobot per role, optionally per period
CREATE TABLE IF NOT EXISTS roleWeights (
  id CHAR(36) PRIMARY KEY,
  role VARCHAR(64) NOT NULL,
  points INT NOT NULL DEFAULT 1,
  periodId CHAR(36) NULL,
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY role_weights_role_period_unique (role, periodId),
  KEY role_weights_period_id_index (periodId)
);

-- 5. Task collaboration contacts (Kontak Instansi Terkait)
CREATE TABLE IF NOT EXISTS taskContacts (
  id CHAR(36) PRIMARY KEY,
  taskId CHAR(36) NOT NULL,
  instansi VARCHAR(255) NOT NULL,
  picName VARCHAR(255) NULL,
  contact VARCHAR(255) NULL,
  keterangan TEXT NULL,
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY task_contacts_task_id_index (taskId),
  CONSTRAINT task_contacts_task_fk FOREIGN KEY (taskId) REFERENCES tasks(id) ON DELETE CASCADE
);

-- 6. Task assignees with role (drives per-role point distribution)
CREATE TABLE IF NOT EXISTS taskAssignees (
  id CHAR(36) PRIMARY KEY,
  taskId CHAR(36) NOT NULL,
  userName VARCHAR(255) NOT NULL,
  role VARCHAR(64) NOT NULL,
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY task_assignees_task_id_index (taskId),
  KEY task_assignees_user_name_index (userName),
  CONSTRAINT task_assignees_task_fk FOREIGN KEY (taskId) REFERENCES tasks(id) ON DELETE CASCADE
);

-- 7. KPI ledger — append-only record of points credited
CREATE TABLE IF NOT EXISTS kpiLedger (
  id CHAR(36) PRIMARY KEY,
  userName VARCHAR(255) NOT NULL,
  taskId CHAR(36) NULL,
  projectId CHAR(36) NULL,
  periodId CHAR(36) NULL,
  role VARCHAR(64) NULL,
  points INT NOT NULL DEFAULT 0,
  sourceType VARCHAR(64) NOT NULL,
  note VARCHAR(255) NULL,
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY kpi_ledger_user_name_index (userName),
  KEY kpi_ledger_task_id_index (taskId),
  KEY kpi_ledger_project_id_index (projectId),
  KEY kpi_ledger_period_id_index (periodId)
);

-- 8. Seed default role weights (period-agnostic: periodId NULL)
INSERT INTO roleWeights (id, role, points, periodId) VALUES
  (UUID(), 'EVP',    2, NULL),
  (UUID(), 'VP',     1, NULL),
  (UUID(), 'PD',     2, NULL),
  (UUID(), 'Member', 1, NULL);

-- 9. Seed an active period for the current term (2026) if none exists
INSERT INTO periods (id, name, year, startDate, endDate, isActive, isArchived)
  SELECT UUID(), 'Kepengurusan 2026', 2026, '2026-01-01', '2026-12-31', TRUE, FALSE
  WHERE NOT EXISTS (SELECT 1 FROM periods);

-- 10. Backfill: set periodId on tasks/projects to the active period
UPDATE tasks t
JOIN periods p ON p.isActive = TRUE
SET t.periodId = p.id
WHERE t.periodId IS NULL;

UPDATE projects pr
JOIN periods p ON p.isActive = TRUE
SET pr.periodId = p.id
WHERE pr.periodId IS NULL;
