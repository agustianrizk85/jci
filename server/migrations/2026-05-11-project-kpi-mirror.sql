-- =====================================================================
-- Migration: 2026-05-11 — Project mirror of KPI features
-- Adds:
--   1. projects.googleDriveLink + projects.lpjLink + projects.financeLink
--   2. tasks.projectId  CHAR(36) NULL  (proper FK to projects.id)
--   3. projectAssignees table (mirror of taskAssignees)
--   4. projectContacts table  (mirror of taskContacts)
--   5. Backfill: tasks.projectId from existing projectName string match
-- =====================================================================

-- 1. Project link columns (Drive link + completion paperwork links)
ALTER TABLE projects
  ADD COLUMN googleDriveLink VARCHAR(500) NULL AFTER status,
  ADD COLUMN lpjLink         VARCHAR(500) NULL AFTER googleDriveLink,
  ADD COLUMN financeLink     VARCHAR(500) NULL AFTER lpjLink;

-- 2. tasks.projectId — proper hierarchy FK alongside legacy projectName string
ALTER TABLE tasks
  ADD COLUMN projectId CHAR(36) NULL AFTER projectName,
  ADD KEY tasks_project_id_index (projectId);

-- 3. Project assignees (drives per-role point distribution on project complete)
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

-- 4. Project collaboration contacts (mirror of taskContacts)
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

-- 5. Backfill tasks.projectId from existing projectName matches
UPDATE tasks t
JOIN projects p ON p.name = t.projectName
SET t.projectId = p.id
WHERE t.projectId IS NULL;
