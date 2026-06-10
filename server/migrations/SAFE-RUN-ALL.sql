-- =====================================================================
-- SAFE-RUN-ALL.sql — combined idempotent migration
--
-- Bisa di-run berkali-kali tanpa error. Pakai check INFORMATION_SCHEMA
-- sebelum ALTER, jadi kolom/tabel yang sudah ada di-skip otomatis.
--
-- Cara pakai:
--   phpMyAdmin → tab SQL → paste SEMUA isi file ini → Go
--   Aman jalankan di database existing (tidak menghapus data lama).
-- =====================================================================

-- ── Helper: ALTER TABLE yang skip kalau kolom sudah ada ─────────────
DROP PROCEDURE IF EXISTS add_column_if_missing;
DELIMITER $$
CREATE PROCEDURE add_column_if_missing(
  IN tbl VARCHAR(64),
  IN col VARCHAR(64),
  IN col_def TEXT
)
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME   = tbl
      AND COLUMN_NAME  = col
  ) THEN
    SET @sql = CONCAT('ALTER TABLE ', tbl, ' ADD COLUMN ', col, ' ', col_def);
    PREPARE stmt FROM @sql;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END$$
DELIMITER ;

-- ── Helper: ADD INDEX yang skip kalau index sudah ada ──────────────
DROP PROCEDURE IF EXISTS add_index_if_missing;
DELIMITER $$
CREATE PROCEDURE add_index_if_missing(
  IN tbl VARCHAR(64),
  IN idx VARCHAR(64),
  IN cols VARCHAR(255)
)
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME   = tbl
      AND INDEX_NAME   = idx
  ) THEN
    SET @sql = CONCAT('ALTER TABLE ', tbl, ' ADD KEY ', idx, ' (', cols, ')');
    PREPARE stmt FROM @sql;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END$$
DELIMITER ;

-- =====================================================================
-- BAGIAN 1: Migration lama (points + submittedById)
-- =====================================================================

CALL add_column_if_missing('lpjReports', 'submittedById', 'CHAR(36) NULL AFTER submittedBy');
CALL add_index_if_missing('lpjReports', 'lpj_reports_submitted_by_id_index', 'submittedById');

UPDATE lpjReports lr
LEFT JOIN users u ON LOWER(TRIM(u.name)) = LOWER(TRIM(lr.submittedBy))
SET lr.submittedById = u.id
WHERE lr.submittedById IS NULL AND u.id IS NOT NULL;

CALL add_column_if_missing('projects', 'points', 'INT NOT NULL DEFAULT 1 AFTER status');
UPDATE projects SET points = CASE
  WHEN division LIKE 'EVP%'   THEN 2
  WHEN division = 'President' THEN 2
  ELSE 1
END
WHERE points = 1;

CALL add_column_if_missing('tasks', 'points', 'INT NOT NULL DEFAULT 1 AFTER priority');
UPDATE tasks SET points = CASE
  WHEN division LIKE 'EVP%'   THEN 2
  WHEN division = 'President' THEN 2
  ELSE 1
END
WHERE points = 1;

-- =====================================================================
-- BAGIAN 2: KPI features (periods, roleWeights, contacts, assignees, ledger)
-- =====================================================================

CALL add_column_if_missing('tasks', 'googleDriveLink', 'VARCHAR(500) NULL AFTER note');
CALL add_column_if_missing('tasks', 'lpjLink',         'VARCHAR(500) NULL AFTER googleDriveLink');
CALL add_column_if_missing('tasks', 'financeLink',     'VARCHAR(500) NULL AFTER lpjLink');
CALL add_column_if_missing('tasks', 'periodId',        'CHAR(36) NULL AFTER lpjSubmittedDate');
CALL add_index_if_missing ('tasks', 'tasks_period_id_index', 'periodId');

CALL add_column_if_missing('projects', 'periodId', 'CHAR(36) NULL AFTER points');
CALL add_index_if_missing ('projects', 'projects_period_id_index', 'periodId');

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

-- Seed default role weights (skip kalau sudah ada)
INSERT INTO roleWeights (id, role, points, periodId)
SELECT UUID(), 'EVP', 2, NULL
WHERE NOT EXISTS (SELECT 1 FROM roleWeights WHERE role='EVP' AND periodId IS NULL);

INSERT INTO roleWeights (id, role, points, periodId)
SELECT UUID(), 'VP', 1, NULL
WHERE NOT EXISTS (SELECT 1 FROM roleWeights WHERE role='VP' AND periodId IS NULL);

INSERT INTO roleWeights (id, role, points, periodId)
SELECT UUID(), 'PD', 2, NULL
WHERE NOT EXISTS (SELECT 1 FROM roleWeights WHERE role='PD' AND periodId IS NULL);

INSERT INTO roleWeights (id, role, points, periodId)
SELECT UUID(), 'Member', 1, NULL
WHERE NOT EXISTS (SELECT 1 FROM roleWeights WHERE role='Member' AND periodId IS NULL);

-- Seed default period 2026 kalau belum ada
INSERT INTO periods (id, name, year, startDate, endDate, isActive, isArchived)
SELECT UUID(), 'Kepengurusan 2026', 2026, '2026-01-01', '2026-12-31', TRUE, FALSE
WHERE NOT EXISTS (SELECT 1 FROM periods);

-- Backfill periodId di tasks/projects (cuma kalau masih NULL)
UPDATE tasks t JOIN periods p ON p.isActive = TRUE
SET t.periodId = p.id WHERE t.periodId IS NULL;

UPDATE projects pr JOIN periods p ON p.isActive = TRUE
SET pr.periodId = p.id WHERE pr.periodId IS NULL;

-- =====================================================================
-- BAGIAN 3: Project mirror (assignees, contacts, projectId FK di tasks)
-- =====================================================================

CALL add_column_if_missing('projects', 'googleDriveLink', 'VARCHAR(500) NULL AFTER status');
CALL add_column_if_missing('projects', 'lpjLink',         'VARCHAR(500) NULL AFTER googleDriveLink');
CALL add_column_if_missing('projects', 'financeLink',     'VARCHAR(500) NULL AFTER lpjLink');

CALL add_column_if_missing('tasks', 'projectId', 'CHAR(36) NULL AFTER projectName');
CALL add_index_if_missing ('tasks', 'tasks_project_id_index', 'projectId');

CREATE TABLE IF NOT EXISTS projectAssignees (
  id CHAR(36) PRIMARY KEY,
  projectId CHAR(36) NOT NULL,
  userName VARCHAR(255) NOT NULL,
  role VARCHAR(64) NOT NULL,
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY project_assignees_project_id_index (projectId),
  KEY project_assignees_user_name_index (userName),
  CONSTRAINT project_assignees_project_fk FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS projectContacts (
  id CHAR(36) PRIMARY KEY,
  projectId CHAR(36) NOT NULL,
  instansi VARCHAR(255) NOT NULL,
  picName VARCHAR(255) NULL,
  contact VARCHAR(255) NULL,
  keterangan TEXT NULL,
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY project_contacts_project_id_index (projectId),
  CONSTRAINT project_contacts_project_fk FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
);

-- Backfill tasks.projectId dari nama project yang cocok
UPDATE tasks t
JOIN projects p ON p.name = t.projectName
SET t.projectId = p.id
WHERE t.projectId IS NULL;

-- =====================================================================
-- Cleanup helper procedures
-- =====================================================================
DROP PROCEDURE IF EXISTS add_column_if_missing;
DROP PROCEDURE IF EXISTS add_index_if_missing;

-- =====================================================================
-- DONE. Verifikasi opsional:
--   SHOW TABLES LIKE 'periods';
--   SHOW TABLES LIKE 'roleWeights';
--   SHOW TABLES LIKE 'kpiLedger';
--   SELECT * FROM roleWeights;
--   SELECT * FROM periods;
-- =====================================================================
