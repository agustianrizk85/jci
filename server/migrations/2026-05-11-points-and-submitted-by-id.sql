-- =====================================================================
-- Migration: 2026-05-11
-- Adds:
--   1. lpjReports.submittedById  CHAR(36) NULL  (track LPJ creator by id)
--   2. projects.points           INT NOT NULL DEFAULT 1
--   3. tasks.points              INT NOT NULL DEFAULT 1
--   4. Backfill existing rows: points = 2 for EVP*, 1 elsewhere
--   5. Backfill submittedById from name match
--
-- Run this ONCE on the production database (e.g. via phpMyAdmin or
-- `mysql -u <user> -p <db> < this-file.sql`).
--
-- The migration is idempotent — re-running ADD COLUMN will fail loudly
-- if columns already exist; that's intentional, don't run it twice.
-- =====================================================================

-- 1. lpjReports: ownership tracking column
ALTER TABLE lpjReports
  ADD COLUMN submittedById CHAR(36) NULL AFTER submittedBy,
  ADD KEY lpj_reports_submitted_by_id_index (submittedById);

-- Backfill submittedById by matching submittedBy (name) against users.name.
UPDATE lpjReports lr
LEFT JOIN users u
  ON LOWER(TRIM(u.name)) = LOWER(TRIM(lr.submittedBy))
SET lr.submittedById = u.id
WHERE lr.submittedById IS NULL
  AND u.id IS NOT NULL;

-- 2. projects: points column
ALTER TABLE projects
  ADD COLUMN points INT NOT NULL DEFAULT 1 AFTER status;

UPDATE projects SET points = CASE
  WHEN division LIKE 'EVP%'    THEN 2
  WHEN division = 'President'  THEN 2
  ELSE 1
END;

-- 3. tasks: points column
ALTER TABLE tasks
  ADD COLUMN points INT NOT NULL DEFAULT 1 AFTER priority;

UPDATE tasks SET points = CASE
  WHEN division LIKE 'EVP%'    THEN 2
  WHEN division = 'President'  THEN 2
  ELSE 1
END;

-- 4. Verification queries (run these after to confirm):
-- SELECT division, points, COUNT(*) FROM projects GROUP BY division, points;
-- SELECT division, points, COUNT(*) FROM tasks    GROUP BY division, points;
-- SELECT submittedBy, submittedById FROM lpjReports;
