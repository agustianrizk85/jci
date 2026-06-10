CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) PRIMARY KEY,
  tokenIdentifier VARCHAR(255) NOT NULL,
  name VARCHAR(255) NULL,
  email VARCHAR(255) NULL,
  role ENUM('Admin', 'User') NOT NULL DEFAULT 'User',
  division VARCHAR(255) NOT NULL,
  avatarStorageId VARCHAR(255) NULL,
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY users_token_identifier_unique (tokenIdentifier),
  KEY users_email_index (email),
  KEY users_division_index (division),
  KEY users_role_index (role)
);

CREATE TABLE IF NOT EXISTS projects (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  ownerName VARCHAR(255) NOT NULL,
  division VARCHAR(255) NOT NULL,
  startDate DATE NOT NULL,
  endDate DATE NOT NULL,
  status ENUM('planned', 'in_progress', 'completed', 'cancelled') NOT NULL,
  googleDriveLink VARCHAR(500) NULL,
  lpjLink VARCHAR(500) NULL,
  financeLink VARCHAR(500) NULL,
  points INT NOT NULL DEFAULT 1,
  periodId CHAR(36) NULL,
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY projects_division_index (division),
  KEY projects_status_index (status),
  KEY projects_owner_name_index (ownerName),
  KEY projects_period_id_index (periodId)
);

CREATE TABLE IF NOT EXISTS tasks (
  id CHAR(36) PRIMARY KEY,
  taskCode VARCHAR(100) NOT NULL,
  title VARCHAR(255) NOT NULL,
  projectName VARCHAR(255) NULL,
  projectId CHAR(36) NULL,
  division VARCHAR(255) NOT NULL,
  status ENUM('complete', 'in_progress', 'pending', 'cancelled') NOT NULL,
  priority ENUM('high', 'medium', 'low') NOT NULL,
  points INT NOT NULL DEFAULT 1,
  deadline DATE NOT NULL,
  picName VARCHAR(255) NOT NULL,
  budget DECIMAL(15, 2) NOT NULL DEFAULT 0,
  budgetRealization DECIMAL(15, 2) NOT NULL DEFAULT 0,
  note TEXT NULL,
  googleDriveLink VARCHAR(500) NULL,
  lpjLink VARCHAR(500) NULL,
  financeLink VARCHAR(500) NULL,
  attendeeCount INT NULL,
  lpjSubmitted BOOLEAN NOT NULL DEFAULT FALSE,
  lpjSubmittedDate DATE NULL,
  periodId CHAR(36) NULL,
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY tasks_task_code_unique (taskCode),
  KEY tasks_pic_name_index (picName),
  KEY tasks_status_index (status),
  KEY tasks_division_index (division),
  KEY tasks_priority_index (priority),
  KEY tasks_period_id_index (periodId),
  KEY tasks_project_id_index (projectId)
);

CREATE TABLE IF NOT EXISTS comments (
  id CHAR(36) PRIMARY KEY,
  taskId CHAR(36) NOT NULL,
  authorName VARCHAR(255) NOT NULL,
  authorTokenIdentifier VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY comments_task_id_index (taskId),
  CONSTRAINT comments_task_fk FOREIGN KEY (taskId) REFERENCES tasks(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS activityLogs (
  id CHAR(36) PRIMARY KEY,
  taskId CHAR(36) NOT NULL,
  actorName VARCHAR(255) NOT NULL,
  action VARCHAR(255) NOT NULL,
  detail TEXT NULL,
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY activity_logs_task_id_index (taskId),
  CONSTRAINT activity_logs_task_fk FOREIGN KEY (taskId) REFERENCES tasks(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS divisions (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY divisions_name_unique (name)
);

CREATE TABLE IF NOT EXISTS surveys (
  id CHAR(36) PRIMARY KEY,
  projectName VARCHAR(255) NOT NULL,
  respondentName VARCHAR(255) NOT NULL,
  overallRating INT NOT NULL,
  feedback TEXT NULL,
  submittedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY surveys_project_name_index (projectName)
);

CREATE TABLE IF NOT EXISTS newsletters (
  id CHAR(36) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT NULL,
  coverImageId VARCHAR(255) NULL,
  pageImageIds JSON NULL,
  content LONGTEXT NULL,
  generatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status ENUM('draft', 'published', 'sent') NOT NULL DEFAULT 'draft',
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS anonymousFeedback (
  id CHAR(36) PRIMARY KEY,
  fromUserId CHAR(36) NOT NULL,
  toUserId CHAR(36) NOT NULL,
  message TEXT NOT NULL,
  reply TEXT NULL,
  repliedAt TIMESTAMP NULL,
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY anonymous_feedback_to_user_index (toUserId),
  KEY anonymous_feedback_from_user_index (fromUserId),
  CONSTRAINT anonymous_feedback_from_user_fk FOREIGN KEY (fromUserId) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT anonymous_feedback_to_user_fk FOREIGN KEY (toUserId) REFERENCES users(id) ON DELETE CASCADE
);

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

CREATE TABLE IF NOT EXISTS lpjReports (
  id CHAR(36) PRIMARY KEY,
  taskId CHAR(36) NOT NULL,
  eventDate DATE NOT NULL,
  eventLocation VARCHAR(255) NULL,
  description TEXT NOT NULL,
  budgetPlan DECIMAL(15, 2) NOT NULL DEFAULT 0,
  budgetActual DECIMAL(15, 2) NOT NULL DEFAULT 0,
  attendeeCount INT NOT NULL DEFAULT 0,
  supportingImageIds JSON NULL,
  status ENUM('draft', 'submitted', 'approved', 'rejected') NOT NULL DEFAULT 'draft',
  submittedBy VARCHAR(255) NULL,
  submittedById CHAR(36) NULL,
  submittedAt TIMESTAMP NULL,
  reviewedBy VARCHAR(255) NULL,
  reviewedAt TIMESTAMP NULL,
  reviewNote TEXT NULL,
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY lpj_reports_task_id_index (taskId),
  KEY lpj_reports_status_index (status),
  KEY lpj_reports_submitted_by_id_index (submittedById),
  CONSTRAINT lpj_reports_task_fk FOREIGN KEY (taskId) REFERENCES tasks(id) ON DELETE CASCADE
);
