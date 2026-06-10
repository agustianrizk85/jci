SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS `lpjReports`;
DROP TABLE IF EXISTS `anonymousFeedback`;
DROP TABLE IF EXISTS `newsletters`;
DROP TABLE IF EXISTS `surveys`;
DROP TABLE IF EXISTS `activityLogs`;
DROP TABLE IF EXISTS `comments`;
DROP TABLE IF EXISTS `tasks`;
DROP TABLE IF EXISTS `projects`;
DROP TABLE IF EXISTS `divisions`;
DROP TABLE IF EXISTS `users`;
SET FOREIGN_KEY_CHECKS = 1;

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
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY projects_division_index (division),
  KEY projects_status_index (status),
  KEY projects_owner_name_index (ownerName)
);

CREATE TABLE IF NOT EXISTS tasks (
  id CHAR(36) PRIMARY KEY,
  taskCode VARCHAR(100) NOT NULL,
  title VARCHAR(255) NOT NULL,
  projectName VARCHAR(255) NULL,
  division VARCHAR(255) NOT NULL,
  status ENUM('complete', 'in_progress', 'pending', 'cancelled') NOT NULL,
  priority ENUM('high', 'medium', 'low') NOT NULL,
  deadline DATE NOT NULL,
  picName VARCHAR(255) NOT NULL,
  budget DECIMAL(15, 2) NOT NULL DEFAULT 0,
  budgetRealization DECIMAL(15, 2) NOT NULL DEFAULT 0,
  note TEXT NULL,
  attendeeCount INT NULL,
  lpjSubmitted BOOLEAN NOT NULL DEFAULT FALSE,
  lpjSubmittedDate DATE NULL,
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY tasks_task_code_unique (taskCode),
  KEY tasks_pic_name_index (picName),
  KEY tasks_status_index (status),
  KEY tasks_division_index (division),
  KEY tasks_priority_index (priority)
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
  submittedAt TIMESTAMP NULL,
  reviewedBy VARCHAR(255) NULL,
  reviewedAt TIMESTAMP NULL,
  reviewNote TEXT NULL,
  createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY lpj_reports_task_id_index (taskId),
  KEY lpj_reports_status_index (status),
  CONSTRAINT lpj_reports_task_fk FOREIGN KEY (taskId) REFERENCES tasks(id) ON DELETE CASCADE
);

SET FOREIGN_KEY_CHECKS = 0;
INSERT INTO `users` (`id`, `tokenIdentifier`, `name`, `email`, `role`, `division`, `avatarStorageId`, `createdAt`) VALUES
  ('j57017hysdhqd98d2ztztbwk3x85d8en', 'https://hercules.app|usr_01KPX9VETWW4V69RMDMSTEF1CK', 'Daniel Setiawan', 'danielsetiawan22@gmail.com', 'User', 'Member', NULL, '2026-04-23 13:53:18'),
  ('j5706ssqjengjkshp6ayb2jg8x8365pv', 'https://hercules.app|usr_01KNS3TDD7CMCC7N8ZSTE7JXCC', 'Veren Angelia', 'verenangelia22@gmail.com', 'Admin', 'EVP Internal', NULL, '2026-03-19 10:19:04'),
  ('j571r2vgh7mtv3f3jc5cqd518184v7r7', 'https://hercules.app|usr_01KKWVMFAB8F1M5W0DMN819YHE', 'Hashinah English', 'hashinahenglish@gmail.com', 'User', 'Unassigned', NULL, '2026-04-14 00:32:26'),
  ('j5728w3g1n5wyktpctret9wkpd855g96', 'https://hercules.app|usr_01KPHW87XS452ZCZTB4N1ZXXEP', 'Irfan Sidik', 'irfansidik@gmail.com', 'User', 'Member', NULL, '2026-04-19 03:23:59'),
  ('j572vmnk5g955k7myexnna6bg985d11f', 'https://hercules.app|usr_01KPX9ZHVDKMKNFAJZB2T6EQ2C', 'Dirga', 'dirgaauliaa@gmail.com', 'User', 'Member', NULL, '2026-04-23 13:55:34'),
  ('j572yfsekbvye6q8nbrcmdynf583jstb', 'https://hercules.app|usr_01KMHDXNVZ1YFRDDDRA0A4C5KX', 'Yuliana Zahara', 'yulianazahara87@gmail.com', 'Admin', 'Dir. Recruitment', NULL, '2026-03-25 02:42:07'),
  ('j57359zagjgjetcy7170yxak9985rj2n', 'https://hercules.app|usr_01KQBGW0ECJ120183KRAXNFVKX', '', 'leapnleap@gmail.com', 'User', 'Unassigned', NULL, '2026-04-29 02:25:18'),
  ('j573pebs0ww6e9sgfqp2whq12n84re10', 'https://hercules.app|usr_01KP38NPYV1HDTWQ08S9EX801V', ' YOGI KURNIAWAN', 'yogikurniawan.konsultan@gmail.com', 'User', 'Member', NULL, '2026-04-13 11:12:25'),
  ('j574d4msqrhh8z9sx2dxdqb4wh837z4p', 'pending:agungsaputramuhammad@gmail.com', 'Agung', 'agungsaputramuhammad@gmail.com', 'User', 'VP External', NULL, '2026-03-19 10:19:04'),
  ('j5752mmdhyfaze2039hjq1ntsn8366yv', 'https://hercules.app|usr_01KQBG9ZV1DKV1MGF9TPCXCT09', 'Audry Y', 'iamodree@gmail.com', 'Admin', 'EVP External', NULL, '2026-03-19 10:19:04'),
  ('j575fegk7dxc0npr745yzfv13183q75w', 'https://hercules.app|usr_01KMPA68X8VQXD4HMQA4VKV9NC', 'ric kun', 'swordbishamonten@gmail.com', 'User', 'Unassigned', NULL, '2026-03-27 00:13:07'),
  ('j576d3zntewckemx56ne08bgqn837y77', 'https://hercules.app|usr_01KMQ2JEG5T4E6E0J3WFBKV5YB', 'Patrick Christianto Kurniawan', 'patrick.christianto@gmail.com', 'User', 'GLC', NULL, '2026-03-19 10:19:04'),
  ('j577bp963v563gmd0ckaryfcjx836fzw', 'https://hercules.app|usr_01KKW5QZ52F3SXXXK8W5C3AHWT', 'hisyam ramdhani', 'hisyamramdhaniamarmaruf@gmail.com', 'Admin', 'President', NULL, '2026-03-19 10:19:04'),
  ('j577qvy8rpd0y1s9bq0qk2q0gh837dsc', 'https://hercules.app|usr_01KMSJ8E490RPMKT0WYXYZNSDA', 'satria ramadhan', 'satriaramadhan22@gmail.com', 'User', 'Local Treasure', NULL, '2026-03-19 10:19:04'),
  ('j577ty27wswj499vaeyps3emqs83j86y', 'https://hercules.app|usr_01KMJ8P96SR8TCZK0KCJ2S2MZE', 'Fareta Angelica', 'faretaangelica25@gmail.com', 'User', 'Member', NULL, '2026-03-25 10:29:58'),
  ('j5780cpfmwhh8jkqndtehw7hz585d1qq', 'https://hercules.app|usr_01KPX9YCS0Y1TF0N1FAYBY4DB1', 'Hezekiah Sirait', 'hezekiahmhs3@gmail.com', 'User', 'Member', NULL, '2026-04-23 13:54:55'),
  ('j579svnsnydhfn5gfw35eay9r983j8gj', 'https://hercules.app|usr_01KMJ192P3DSX9KZYPBTYDCE60', 'Bayu Ridzki Riadi Sadono', 'bayuridzki@gmail.com', 'Admin', 'Local Executive Director', NULL, '2026-03-25 08:20:24'),
  ('j579yw9d5pqeawsd0x20dr5ptd863sxa', 'pending:alexsebastianem21@gmail.com', 'Pangeran Alex Sebastian', 'alexsebastianem21@gmail.com', 'User', 'NVP', NULL, '2026-05-04 06:08:27'),
  ('j57asjjcb3v2k6s7tyyemz9t298378r8', 'pending:williamggui@gmail.com', 'William Gui', 'williamggui@gmail.com', 'User', 'Immediate Past President', NULL, '2026-03-19 10:19:04'),
  ('j57bz5mc89xs87cxckda9a14xs837tj6', 'pending:saladin.soegomo@gmail.com', 'Saladin', 'saladin.soegomo@gmail.com', 'User', 'VP Internal', NULL, '2026-03-19 10:19:04'),
  ('j57cszj1f7r2mpxdpf8cvgye3n8361nd', 'https://hercules.app|usr_01KN24TN5WH29H7T0T3G0T3WW7', 'Devia', 'devianayuningtyas@gmail.com', 'Admin', 'Secretary General', NULL, '2026-03-19 10:19:04'),
  ('j57e7gbkms0zy72atk2jwgd9yn836tzw', 'https://hercules.app|usr_01KKXFMWNQM81JVJPNHBBHFVTC', 'JCI Ramdhani', 'jciramdhani@gmail.com', 'User', 'Member', NULL, '2026-03-19 13:38:19'),
  ('j57ebbfx0h7xafcfdakyykpp55836cp8', 'pending:muliyadimuhammad@gmail.com', 'Muliyadi', 'muliyadimuhammad@gmail.com', 'User', 'VP External', NULL, '2026-03-19 10:19:04'),
  ('j57fqf76znxmragny99evff14s83qzy8', 'https://hercules.app|usr_01KMPAYKAGWXPJQ5JNVM2MACCW', 'alim rahmat', 'alimrahmatrido@gmail.com', 'User', 'NVP', NULL, '2026-03-27 00:26:24');

INSERT INTO `divisions` (`id`, `name`, `createdAt`) VALUES
  ('k17081b3cmzpv7z0v7krge6qgd836fy6', 'Local Treasure', '2026-03-19 12:00:27'),
  ('k170vgrzbjgfvjwx2wjk6y1fnx83k11j', 'Local Executive Director', '2026-03-25 08:21:51'),
  ('k174c6rg0n9fn956v2m3wdvxan83jgkk', 'Unassigned', '2026-03-25 11:39:20'),
  ('k174v1kzryaw5jzfatxzd5qjwd8361fz', 'GLC', '2026-03-19 12:00:27'),
  ('k175ksgbtjwdj6s9wnwk4drr3h85eyrs', 'NVP', '2026-04-24 00:52:47'),
  ('k177femm4fby5x9mks6ceacqah837y79', 'President', '2026-03-19 12:00:27'),
  ('k1781kyq20zjw7kz56ddhyc0yn837chz', 'Immediate Past President', '2026-03-19 13:06:30'),
  ('k17b5w4bc7n6mp4rkk8ztvvfmh8369re', 'EVP External', '2026-03-19 12:00:27'),
  ('k17b6x7cyfsaef6h21961njj1h8362xt', 'EVP Internal', '2026-03-19 12:00:27'),
  ('k17betn3wx65vf8x4aha3d1sjn836zjx', 'VP Internal', '2026-03-19 12:00:27'),
  ('k17bhrczf0381y56zhz9hkfrf1837353', 'VP External', '2026-03-19 12:00:27'),
  ('k17dd9gr3j07nftc0btpvehsen837tgx', 'Member', '2026-03-19 13:39:44'),
  ('k17eycyrmepxq2v0pg8jwcpn7s83kdt1', 'Dir. Recruitment', '2026-03-25 02:42:47'),
  ('k17fphpt681s2p7kdj6pmry16s836mmq', 'Secretary General', '2026-03-19 12:00:27');

INSERT INTO `projects` (`id`, `name`, `ownerName`, `division`, `startDate`, `endDate`, `status`, `createdAt`) VALUES
  ('j970bvbd7qsf3hb8p1b4e5q7jx83kxqd', 'Sosialisasi Senator', 'hisyam ramdhani', 'President', '2026-01-01', '2026-12-31', 'in_progress', '2026-03-25 08:40:22'),
  ('j9718cwx81ae5jw00nxd3atpsd83jaq6', 'Meeting', 'Devia', 'Secretary General', '2026-01-01', '2026-12-31', 'in_progress', '2026-03-25 18:28:14'),
  ('j975s4etqttry7s6y4jy825b35862sbk', 'Financial Literacy', 'Audry Y', 'EVP External', '2026-04-01', '2026-06-30', 'in_progress', '2026-05-04 15:31:43'),
  ('j976mnv8z45v0v45scp7ma28w183ky22', 'Training', 'Veren', 'EVP Internal', '2026-01-01', '2026-12-31', 'in_progress', '2026-03-25 18:26:25'),
  ('j976xta3d3gz7cwbz93xh23fns83jez1', 'Business Matching', 'Agung', 'EVP External', '2026-03-01', '2026-05-31', 'in_progress', '2026-03-25 10:08:53'),
  ('j977r9xdym51t2t6nse898ak5d83kmym', 'Cocktail Talk', 'Veren', 'EVP Internal', '2026-03-31', '2026-05-31', 'in_progress', '2026-03-25 10:12:15'),
  ('j977zmxb4wsdxxgb6x31h5j52s84rdtq', 'Networking', 'Audrey', 'EVP External', '2026-01-01', '2026-12-31', 'in_progress', '2026-04-13 09:02:21'),
  ('j97891arg7jzt98f5pa0r8x30h837wj4', 'Super Padel', 'Agung', 'VP Internal', '2026-01-21', '2026-01-21', 'completed', '2026-03-19 10:19:18'),
  ('j97bb2e60e2v7jsd1ps0ctsqvd84hw8a', 'Senat Golf', 'satria ramadhan', 'Local Treasure', '2026-03-01', '2027-04-30', 'in_progress', '2026-04-09 01:26:41'),
  ('j97c7yjp85hckrkxyxx7pedwan84s455', 'Silaturahmi', 'Veren Angelia', 'EVP Internal', '2026-01-01', '2026-12-31', 'in_progress', '2026-04-13 12:39:11'),
  ('j97cjh86ncwzhqw71zk0wbrcfd83jy2m', 'JCI Junior Club', 'hisyam ramdhani', 'President', '2026-02-01', '2026-11-30', 'in_progress', '2026-03-25 10:17:48'),
  ('j97emecagfr3p2v8wqwj3m12ax83jzxe', 'Audiensi', 'hisyam ramdhani', 'President', '2026-01-01', '2026-12-31', 'in_progress', '2026-03-25 18:32:09'),
  ('j97ev6hx46apnh9rqtk1g7xbfh8361gq', 'Inauguration JCI Jakarta x Femme', 'Muliyadi', 'VP External', '2026-01-31', '2026-01-31', 'completed', '2026-03-19 10:19:18'),
  ('j97f9w1apzycvckah5504marfn83j3j5', 'Buka Puasa Bersama', 'Veren', 'EVP Internal', '2026-03-05', '2026-03-05', 'completed', '2026-03-25 09:49:32'),
  ('j97fea1rps6nrhn3z1m93qxn2n83k8pm', 'Surplus Run', 'Agung', 'EVP External', '2026-03-01', '2026-11-30', 'in_progress', '2026-03-25 10:11:44');

INSERT INTO `tasks` (`id`, `taskCode`, `title`, `projectName`, `division`, `status`, `priority`, `deadline`, `picName`, `budget`, `budgetRealization`, `note`, `attendeeCount`, `lpjSubmitted`, `lpjSubmittedDate`, `createdAt`) VALUES
  ('jh7040q285v11zyhykvr8ypskx83jjfs', 'rgpc3ser', 'Silaturahmi PLP JCI Jakarta', 'Buka Puasa Bersama', 'President', 'complete', 'medium', '2026-03-17', 'hisyam ramdhani', 0, 0, NULL, NULL, 0, NULL, '2026-03-25 10:15:27'),
  ('jh70a98t5w9z41sya1mp75bbsn862eac', 'cqh2nl27', 'Meeting Business Matching dengan SBF & UOB', 'Business Matching', 'Member', 'complete', 'high', '2026-05-04', 'Irfan Sidik', 0, 0, NULL, 9, 0, NULL, '2026-05-04 05:55:21'),
  ('jh70mndaggkyz7rjwxy9az1ncn84hq4k', 'wts5q0xv', 'Company visit', 'Senat Golf', 'Local Treasure', 'complete', 'high', '2026-03-31', 'satria ramadhan', 0, 0, NULL, NULL, 0, NULL, '2026-04-09 02:18:31'),
  ('jh71ea4cs7se1d441s3y9apx65837x64', 'T-001', 'Leadership Training', 'Training', 'EVP Internal', 'complete', 'high', '2026-01-11', 'Veren', 11000000, 11000000, '21 peserta', 21, 1, '2026-03-25', '2026-03-19 10:19:48'),
  ('jh71ekmzwrhnt2t0dkt295cjk9836qzz', 'T-008', 'Audiensi ke Rektor Univ. Esa Unggul', 'JCI Junior Club', 'President', 'complete', 'medium', '2026-02-05', 'hisyam ramdhani', 0, 0, '4 peserta', 4, 1, '2026-03-25', '2026-03-19 10:19:48'),
  ('jh71qa9eh4t7x8yedzntxpj81n836ekh', 'T-006', 'Audiensi ke Gubernur', 'Audiensi', 'Local Treasure', 'complete', 'high', '2026-01-29', 'Satria', 1, 1, '6 peserta', 6, 1, '2026-03-25', '2026-03-19 10:19:48'),
  ('jh71t44p8rdscg5d34yqe73mkh8361d3', '8b5ef35a', 'Monthly Meeting', 'Meeting', 'Secretary General', 'complete', 'high', '2026-02-26', 'Devia', 0, 0, '26 Feb 2026 19.00-20.30 WIB. Agenda: 1. Dues, 2. Buka Puasa, 3. SOP On Boarding, 4. Financial Literacy', NULL, 1, '2026-03-25', '2026-03-19 10:19:48'),
  ('jh71vagazsx2mf5yy4wnks9nns85mh6r', 'x2sjf62k', 'Meeting Business Matching with SBF & UOB', 'Business Matching', 'Member', 'complete', 'high', '2026-04-16', 'Irfan Sidik', 0, 0, NULL, NULL, 0, NULL, '2026-04-27 08:40:38'),
  ('jh71yvagr39rsxxkfptksbh1f984dn33', 'r7r2fjn0', 'JCI Damai & Chinese Entrepreneurs - Factory Visit & Business Network at LGLC Patrick', 'Business Matching', 'VP External', 'complete', 'medium', '2026-03-09', 'Patrick Christianto Kurniawan', 0, 0, NULL, NULL, 0, NULL, '2026-04-07 02:04:55'),
  ('jh728wchb1vzefe6j3hwxt91nh84gr7a', 'ybtxhlqg', 'Meeting COC Aspac Senat Golf 2027', 'Aspac Senat Golf 2027', 'President', 'complete', 'high', '2026-04-07', 'hisyam ramdhani', 0, 0, 'Meeting di kota kasablanca office 88 dihadiri oleh LP ramdhani, IPP Gui, PLP Satria, VP Saladin, VP Muliyadi, LED Bayu, CP Redha, NVP Alex, Dir Yuliana', 9, 0, NULL, '2026-04-09 01:39:22'),
  ('jh72dw72yn8zxtdjc0s37bkeg98377zc', '1ea544a7', 'Meeting Excom (2)', 'Meeting', 'President', 'complete', 'high', '2026-02-27', 'Ramdhani', 0, 0, 'Diskusi mengenai VP Muliyadi', NULL, 1, '2026-03-25', '2026-03-19 10:19:48'),
  ('jh72ty4ekd63vnk73pjmgzd6vx85mb7p', 'dn78wmn6', 'Meeting Business Matching With SBF & UOB', NULL, 'Member', 'complete', 'high', '2026-04-24', 'Irfan Sidik', 0, 0, NULL, NULL, 0, NULL, '2026-04-27 12:16:08'),
  ('jh73dxbzwr8x2jhwz1q44nkzex84gsqx', 'sxnczphk', 'Tournament Golf', 'Senat Golf', 'Local Treasure', 'complete', 'high', '2026-03-30', 'satria ramadhan', 0, 0, NULL, NULL, 0, NULL, '2026-04-09 02:14:12'),
  ('jh73p4zmdz902pfmwyj3wpw3x583kk6y', 'nr4e3reb', 'Audiensi dengan School of Tecnopreneur Nusantara', 'JCI Junior Club', 'President', 'complete', 'medium', '2026-02-19', 'hisyam ramdhani', 0, 0, NULL, NULL, 0, NULL, '2026-03-25 10:22:00'),
  ('jh749yq7nr1erjpsagj7qqhkad861kae', '9rjq9ewb', 'February Monthly Meeting', 'Meeting', 'Secretary General', 'complete', 'high', '2026-02-26', 'Devia', 0, 0, 'Online Meeting', NULL, 0, NULL, '2026-05-03 05:24:53'),
  ('jh74fvk9tw7jrmtjj2eeapkq6h83knme', '4uihimyn', 'Sosialisasi Senator ke PLP Hasan', 'Sosialisasi Senator', 'President', 'complete', 'medium', '2026-02-25', 'hisyam ramdhani', 0, 0, 'dihadiri oleh LP Ramdhani, LED Bayu, PLP Hasan', 3, 1, '2026-03-25', '2026-03-25 08:43:47'),
  ('jh74j8gesm1rww5bnkjc08x0xx836pex', '359531a8', 'sosialisasi senator (PLP Hasan)', NULL, 'President', 'complete', 'medium', '2026-02-25', 'Ramdhani', 0, 0, NULL, NULL, 1, '2026-02-26', '2026-03-19 10:19:48'),
  ('jh74tv68j8hffqr2zgtt7yftj984hr4s', 'rjyt14xx', 'Visit HQ', 'Senat Golf', 'Dir. Recruitment', 'complete', 'high', '2026-03-30', 'Yuliana Zahara', 0, 0, NULL, NULL, 0, NULL, '2026-04-09 02:17:15'),
  ('jh758m2tm10f8mzqqx2krxft9h84x5t1', 'qkzmnnq9', 'Hosting JCI Malaysia & JCI Singapore Member', 'Networking', 'Immediate Past President', 'complete', 'high', '2026-04-14', 'William Gui', 0, 0, NULL, 10, 0, NULL, '2026-04-15 12:07:30'),
  ('jh75gxmp97k1taqgvgyjtfzqw1861e2m', 'rvkloyhu', 'January Monthly Meeting', 'Meeting', 'Secretary General', 'complete', 'high', '2026-01-22', 'Devia', 0, 0, NULL, NULL, 0, NULL, '2026-05-03 05:27:36'),
  ('jh76g97p1khj8fvzmxd7apyph1860542', '7clcptm4', 'April Monthly Meeting', 'Meeting', 'Secretary General', 'complete', 'high', '2026-04-23', 'Devia', 0, 0, NULL, NULL, 0, NULL, '2026-05-03 05:12:33'),
  ('jh77bektg0q3tzcjxykwz2g2ts837kxn', 'T-003', 'Super Padel', 'Super Padel', 'VP External', 'complete', 'low', '2026-01-21', 'Agung', 4228000, 4228000, '14 peserta', 14, 1, '2026-01-22', '2026-03-19 10:19:48'),
  ('jh77mxk72jfs6gfnxjvjh5ag4x83j5bt', 'nfvn41xa', 'Buka Puasa Bersama', 'Buka Puasa Bersama', 'EVP Internal', 'complete', 'high', '2026-03-05', 'Veren', 3500240, 1922500, NULL, 20, 1, '2026-03-25', '2026-03-25 10:02:20'),
  ('jh77pfjbg8htr7fp9rtrm8scgd84hgav', 'kw48ayu9', 'Ghatering with sister chapter Sungai Petani', 'Senat Golf', 'Local Treasure', 'complete', 'high', '2026-03-29', 'satria ramadhan', 0, 0, NULL, NULL, 0, NULL, '2026-04-09 02:19:49'),
  ('jh77r043r7gk7e4zjp1afpm61n837et5', 'T-005', 'Training Discover and Explore', 'Training', 'EVP Internal', 'complete', 'high', '2026-01-24', 'Saladin', 3000000, 3000000, '31 peserta', 31, 1, '2026-03-25', '2026-03-19 10:19:48'),
  ('jh783cbxtd22v0t87bjthr0xe183yrtx', 'm7hkv030', 'Re-Submit Draft MOU JJC Esa Unggul', 'JCI Junior Club', 'Local Executive Director', 'complete', 'medium', '2026-03-06', 'Bayu Ridzki Riadi Sadono', 0, 0, NULL, NULL, 0, NULL, '2026-03-31 04:45:09'),
  ('jh794a8k0d5g04k3rdwkjz9ba983jtxa', 'mbcpb77a', 'Fortune Indonesia Summit 2026 x JCI Jakarta', 'Business Matching', 'EVP External', 'complete', 'high', '2026-02-12', 'Audrey', 0, 0, NULL, 20, 0, NULL, '2026-03-25 10:25:30'),
  ('jh79qyja08gtg6wneywg8vbc2s837rq6', 'T-004', 'Monthly Meeting', 'Meeting', 'SG', 'complete', 'medium', '2026-01-22', 'Devia', 700000, 700000, '11 peserta', 11, 1, '2026-03-25', '2026-03-19 10:19:48'),
  ('jh7a2hbmpjqjy1mqqsnnxkdg5d83678q', 'b4362f40', 'Meeting Excom (1)', 'Meeting', 'Secretary General', 'complete', 'high', '2026-02-26', 'Devia', 0, 0, 'EXCOM ONLINE MEETING. Agenda: Senate Golf KL, ASPAC, Merchandise, MoU Esa Unggul, JCI Femme Collab', NULL, 1, '2026-03-25', '2026-03-19 10:19:48'),
  ('jh7a3am1j95faqp5qzx4241vfh84hywr', 'ryq7plr2', 'Meeting Senate Golf in KL', 'Aspac Senat Golf 2027', 'Local Treasure', 'complete', 'high', '2026-03-29', 'satria ramadhan', 0, 0, 'dihadiri oleh IPP Gui, PLP Satria, LP Ramdhani, Dir. Yuliana, VP Saladin, NVP Alex', 6, 0, NULL, '2026-04-09 01:35:57'),
  ('jh7b6a9enhxf7xrsa7wkcrasa584ge6w', 'fh8q5688', 'Host VIP Lunch', 'Senat Golf', 'Dir. Recruitment', 'complete', 'high', '2026-03-29', 'Yuliana Zahara', 0, 0, NULL, NULL, 0, NULL, '2026-04-09 02:15:28'),
  ('jh7bm45zedhp0j2j3ccyrxjbdd83j448', 'pa7wphyw', 'Business Matching Meeting JCI Jakarta with SBF', 'Business Matching', 'EVP External', 'complete', 'high', '2026-03-13', 'Agung', 0, 0, NULL, NULL, 0, NULL, '2026-03-25 10:10:40'),
  ('jh7c0qdfdzbdaeafe0dcyd59gh861enj', 'nff0rubo', 'Meeting with SBF & UOB', 'Business Matching', 'Member', 'complete', 'high', '2026-04-30', 'Irfan Sidik', 0, 0, NULL, NULL, 0, NULL, '2026-05-03 05:08:02'),
  ('jh7c5ex9pd84tvj29m8qh4vz6x837anf', 'T-007', 'Inauguration JCI Jakarta x Femme', 'Inauguration JCI Jakarta x Femme', 'EVP External', 'complete', 'high', '2026-01-31', 'Muliyadi', 26773300, 26773300, '110 peserta', 110, 1, '2026-02-01', '2026-03-19 10:19:48'),
  ('jh7cgqbmw6sweme36jv01mz8jd84sfj2', '3gxrhflc', 'Padel JCI Jakarta di Solo', 'Networking', 'EVP External', 'complete', 'medium', '2026-04-12', 'Audrey', 0, 0, NULL, NULL, 0, NULL, '2026-04-13 09:07:20'),
  ('jh7cmbmednxg7k7z2ch39kx9ad8620vg', 'kuxghy3y', 'Menghadiri Inagurasi Sister Chapter Sungai Petani', 'Networking', 'NVP', 'complete', 'high', '2026-05-02', 'Pangeran Alex Sebastian', 0, 0, NULL, NULL, 0, NULL, '2026-05-04 06:10:47'),
  ('jh7cx5kaj5q7hjfs39mm0r3qdh836wjp', 'T-010', 'Audiensi dengan School of Technopreneur', 'School of Technopreneur Nusantara', 'President', 'complete', 'low', '2026-02-19', 'Ramdhani', 0, 0, NULL, NULL, 1, '2026-02-20', '2026-03-19 10:19:48'),
  ('jh7df0xzwq6sgtrp003zsvnz7d84rk9p', 'hb6urqe4', 'Halal bi halal JCI Jakarta', 'Silaturahmi', 'Member', 'complete', 'high', '2026-04-10', ' YOGI KURNIAWAN', 5501430, 5500000, NULL, NULL, 1, '2026-04-13', '2026-04-13 12:41:51'),
  ('jh7dh7pn4ychbvj1b8594nndsh84s4pn', '81ixc9lp', 'Menghadiri WFA di Solo', 'Networking', 'EVP External', 'complete', 'high', '2026-04-12', 'Audrey', 0, 0, NULL, NULL, 0, NULL, '2026-04-13 09:04:28'),
  ('jh7e1q4543w1zq04evxrts38hh83j6fx', 'wk1qt3a0', 'Buka Bersama Sandiaga Uno', 'Buka Puasa Bersama', 'EVP External', 'complete', 'medium', '2026-03-13', 'Agung', 0, 0, NULL, NULL, 0, NULL, '2026-03-25 10:14:42'),
  ('jh7e56pb5sjd4vkz22kcy6jszx84g2am', 'n9ayabq1', 'Welcoming Dinner', 'Senat Golf', 'Local Treasure', 'complete', 'high', '2026-03-29', 'satria ramadhan', 0, 0, NULL, NULL, 0, NULL, '2026-04-09 02:12:41'),
  ('jh7ethmv5k9t1080dr9k76atzd83y0b0', '0jjsqzr7', 'Hosting IPP Anton (JCI SJP)', 'Inauguration JCI Jakarta x Femme', 'Member', 'complete', 'high', '2026-01-29', 'Fareta Angelica', 0, 0, NULL, NULL, 0, NULL, '2026-03-31 04:56:49'),
  ('jh7fbaz92tey5ay8beaav8m7x983zcb4', 'dcjda718', 'Drafting MOU JJC Esa Unggul', 'JCI Junior Club', 'Local Executive Director', 'complete', 'medium', '2026-02-10', 'Bayu Ridzki Riadi Sadono', 0, 0, NULL, NULL, 0, NULL, '2026-03-31 04:42:17'),
  ('jh7fefb48wwdmnsnryh97qgvcd836ep3', 'T-009', 'Fortune Indonesia Summit', 'Fortune Indonesia Summit', 'EVP External', 'complete', 'low', '2026-02-12', 'Audrey', 0, 0, '14 peserta', 14, 1, '2026-02-13', '2026-03-19 10:19:48'),
  ('jh7fggn0xjqjhr1s5qvfsftgrh84g8mp', 'r4au489a', 'Aspac Academy', 'Training', 'President', 'complete', 'high', '2026-03-29', 'hisyam ramdhani', 0, 0, NULL, 1, 0, NULL, '2026-04-09 01:29:29'),
  ('jh7fhjkcrf3bwe6pav9xkxx5ph836ep4', 'T-002', 'January Board Meeting', 'Meeting', 'SG', 'complete', 'medium', '2026-01-10', 'Devia', 1, 1, '10 peserta', 10, 1, '2026-03-25', '2026-03-19 10:19:48');


INSERT INTO `activityLogs` (`id`, `taskId`, `actorName`, `action`, `detail`, `createdAt`) VALUES
  ('js700t6fr47n3jsnegwdssk34h84hjcs', 'jh74tv68j8hffqr2zgtt7yftj984hr4s', 'Bayu Ridzki Riadi Sadono', 'updated', 'Division: Local Treasure → Dir. Recruitment, PIC: satria ramadhan → Yuliana Zahara', '2026-04-09 09:26:45'),
  ('js701eqw8xfk5anfx2phbsh7h583k53f', 'jh71t44p8rdscg5d34yqe73mkh8361d3', 'hisyam ramdhani', 'updated', 'lpjSubmittedDate: 2026-02-27T00:00:00.000Z → 2026-03-25T18:29:17.736Z, Project: — → Meeting', '2026-03-25 18:29:17'),
  ('js703g1zfm50n2qrsg635qcm1184w62y', 'jh758m2tm10f8mzqqx2krxft9h84x5t1', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "Hosting JCI Malaysia & JCI Singapore Member"', '2026-04-15 12:07:30'),
  ('js708dcqhxkatsymj3rvr0zy1586127c', 'jh75gxmp97k1taqgvgyjtfzqw1861e2m', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "January Monthly Meeting"', '2026-05-03 05:27:36'),
  ('js70actm63c2zz596z3qvctm2s84gz0d', 'jh728wchb1vzefe6j3hwxt91nh84gr7a', 'Bayu Ridzki Riadi Sadono', 'updated', 'Notes: Meeting di kota kasablanca office 88 dihadiri oleh LP ramdhani, IPP Gui, PLP Satria, VP Saladin, VP Muliyadi, LED Bayu, CP Redha, NEVP Alex, Dir Yuliana → Meeting di kota kasablanca office 88 dihadiri oleh LP ramdhani, IPP Gui, PLP Satria, VP Saladin, VP Muliyadi, LED Bayu, CP Redha, NVP Alex, Dir Yuliana', '2026-04-09 12:48:17'),
  ('js70f4prm8pnchazm4xdyge9j986094g', 'jh76g97p1khj8fvzmxd7apyph1860542', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "April Monthly Meeting"', '2026-05-03 05:12:33'),
  ('js70j2qs81agbf1rrx5ndwt7nx860zvj', 'jh72ty4ekd63vnk73pjmgzd6vx85mb7p', 'Bayu Ridzki Riadi Sadono', 'updated', 'Deadline: 2026-04-23T00:00:00.000Z → 2026-04-24T00:00:00.000Z', '2026-05-03 05:09:46'),
  ('js70s88d18n6py5xp3cbq70m1s83kz1g', 'jh794a8k0d5g04k3rdwkjz9ba983jtxa', 'hisyam ramdhani', 'created', 'Created task "Fortune Indonesia Summit 2026 x JCI Jakarta"', '2026-03-25 10:25:30'),
  ('js713wzryps970xnh3ehyhfet184cvwr', 'jh71yvagr39rsxxkfptksbh1f984dn33', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "JCI Damai & Chinese Entrepreneurs - Factory Visit & Business Network at LGLC Patrick"', '2026-04-07 02:04:55'),
  ('js71btpt2kbhc0k029d7497smh862w31', 'jh70a98t5w9z41sya1mp75bbsn862eac', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "Meeting Business Matching dengan SBF & UOB"', '2026-05-04 05:55:21'),
  ('js71gkckzt78yj4f5cmfcwx7qx83yzvw', 'jh7fbaz92tey5ay8beaav8m7x983zcb4', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "Drafting MOU JJC Esa Unggul"', '2026-03-31 04:42:17'),
  ('js7395ygk416ge06eezkwmb4en83krwg', 'jh7bm45zedhp0j2j3ccyrxjbdd83j448', 'hisyam ramdhani', 'created', 'Created task "Business Matching Meeting JCI Jakarta with SBF"', '2026-03-25 10:10:40'),
  ('js73jrhbfr88yth64yrxda7w3n84gqnh', 'jh728wchb1vzefe6j3hwxt91nh84gr7a', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "Meeting COC Aspac Senat Golf 2027"', '2026-04-09 01:39:22'),
  ('js73sz7b81khpwq1gbe1xb5tyh85n74m', 'jh71vagazsx2mf5yy4wnks9nns85mh6r', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "Meeting Business Matching with SBF & UOB"', '2026-04-27 08:40:38'),
  ('js73x1pzxvqwxcbsh8xzncchys84htt1', 'jh73dxbzwr8x2jhwz1q44nkzex84gsqx', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "Tournament Golf"', '2026-04-09 02:14:12'),
  ('js74nvne27xbj4s8ttd5rqvcp984hagn', 'jh77pfjbg8htr7fp9rtrm8scgd84hgav', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "Ghatering with sister chapter Sungai Petani"', '2026-04-09 02:19:49'),
  ('js757m4wwa8tf8a934xn17agqx83k04w', 'jh79qyja08gtg6wneywg8vbc2s837rq6', 'hisyam ramdhani', 'updated', 'lpjSubmittedDate: 2026-01-23T00:00:00.000Z → 2026-03-25T18:28:54.869Z, Project: Monthly Meeting → Meeting', '2026-03-25 18:28:55'),
  ('js75mmypzbznej96y188kfz99x83jvw9', 'jh71qa9eh4t7x8yedzntxpj81n836ekh', 'hisyam ramdhani', 'updated', 'lpjSubmittedDate: 2026-01-30T00:00:00.000Z → 2026-03-25T18:32:31.365Z, Project: Audiensi ke Gubernur → Audiensi', '2026-03-25 18:32:31'),
  ('js76d75ys9kdy5kge7fesr09as84gjwx', 'jh7b6a9enhxf7xrsa7wkcrasa584ge6w', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "Host VIP Lunch"', '2026-04-09 02:15:28'),
  ('js76kyt3hhsg78m8gqhdmxkay584rscd', 'jh7dh7pn4ychbvj1b8594nndsh84s4pn', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "Menghadiri WFA di Solo"', '2026-04-13 09:04:28'),
  ('js76xvy45h06k150fhxcq7kg4x85n7gq', 'jh72ty4ekd63vnk73pjmgzd6vx85mb7p', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "Meeting Business Matching With SBF & UOB"', '2026-04-27 12:16:08'),
  ('js7772te5fk7fbmdn1z944gpq983j5qz', 'jh73p4zmdz902pfmwyj3wpw3x583kk6y', 'hisyam ramdhani', 'created', 'Created task "Audiensi dengan School of Tecnopreneur Nusantara"', '2026-03-25 10:22:00'),
  ('js77kbhj90n7hvsn3d3w9qztr184h8qz', 'jh70mndaggkyz7rjwxy9az1ncn84hq4k', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "Company visit"', '2026-04-09 02:18:31'),
  ('js79xw57je2y8qaebq1y2dxvs98403bb', 'jh794a8k0d5g04k3rdwkjz9ba983jtxa', 'Bayu Ridzki Riadi Sadono', 'updated', 'Attendees: — → 20', '2026-04-01 12:21:40'),
  ('js7abh954a08wps6h576ev556s84ggb1', 'jh7b6a9enhxf7xrsa7wkcrasa584ge6w', 'Bayu Ridzki Riadi Sadono', 'updated', 'Division: Local Treasure → Dir. Recruitment, PIC: satria ramadhan → Yuliana Zahara', '2026-04-09 09:26:25'),
  ('js7adr31mjfmppg2xp1vpyc6bd83kgyx', 'jh71ekmzwrhnt2t0dkt295cjk9836qzz', 'hisyam ramdhani', 'updated', 'lpjSubmittedDate: 2026-02-06T00:00:00.000Z → 2026-03-25T10:20:27.668Z, PIC: Ramdhani → hisyam ramdhani, Project: Audiensi ke Rektor Univ. Esa Unggul → JCI Junior Club', '2026-03-25 10:18:49'),
  ('js7b1z7v9xv7ds09knxga34y1h83j3s2', 'jh72dw72yn8zxtdjc0s37bkeg98377zc', 'hisyam ramdhani', 'updated', 'lpjSubmittedDate: 2026-02-28T00:00:00.000Z → 2026-03-25T18:29:45.434Z, Project: — → Meeting', '2026-03-25 18:29:45'),
  ('js7b5bm5mgmt0hw2gn2xk9zcgh862tkb', 'jh7cmbmednxg7k7z2ch39kx9ad8620vg', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "Menghadiri Inagurasi Sister Chapter Sungai Petani"', '2026-05-04 06:10:47'),
  ('js7b6hwdx63jz681yvmxmr9cys84gy44', 'jh7e56pb5sjd4vkz22kcy6jszx84g2am', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "Welcoming Dinner"', '2026-04-09 02:12:41'),
  ('js7bfebh3kzvngst86fpfa19gn83zgtt', 'jh783cbxtd22v0t87bjthr0xe183yrtx', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "Re-Submit Draft MOU JJC Esa Unggul"', '2026-03-31 04:45:09'),
  ('js7bgfqvqgaskgrtk7dr9yg4s184gwj8', 'jh74tv68j8hffqr2zgtt7yftj984hr4s', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "Visit HQ"', '2026-04-09 02:17:15'),
  ('js7bqcp57v4a9bkgjtpadfr8hs861jxs', 'jh749yq7nr1erjpsagj7qqhkad861kae', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "February Monthly Meeting"', '2026-05-03 05:24:53'),
  ('js7bqmkwn6wgvd0bjan9navcvd83ywg4', 'jh7ethmv5k9t1080dr9k76atzd83y0b0', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "Hosting IPP Anton (JCI SJP)"', '2026-03-31 04:56:49'),
  ('js7bsw6xq81h7exkedc65rjgan84hxvx', 'jh7a3am1j95faqp5qzx4241vfh84hywr', 'Bayu Ridzki Riadi Sadono', 'updated', 'Notes: dihadiri oleh IPP Gui, PLP Satria, LP Ramdhani, Dir. Yuliana, VP Saladin, NEVP Alex → dihadiri oleh IPP Gui, PLP Satria, LP Ramdhani, Dir. Yuliana, VP Saladin, NVP Alex', '2026-04-09 12:48:38'),
  ('js7c6gb13pehtgmfyxb70p3kys84r2xt', 'jh7df0xzwq6sgtrp003zsvnz7d84rk9p', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "Halal bi halal JCI Jakarta"', '2026-04-13 12:41:51'),
  ('js7ctvj06j75s9dqdj4zbyf6jx83kgmd', 'jh7040q285v11zyhykvr8ypskx83jjfs', 'hisyam ramdhani', 'created', 'Created task "Silaturahmi PLP JCI Jakarta"', '2026-03-25 10:15:27'),
  ('js7cwvdzm3d84h5h29xe74w52x83kxm7', 'jh71ea4cs7se1d441s3y9apx65837x64', 'hisyam ramdhani', 'updated', 'lpjSubmittedDate: 2026-01-12T00:00:00.000Z → 2026-03-25T18:27:04.285Z, Project: Ledership training → Training', '2026-03-25 18:27:04'),
  ('js7cycb22eqk5sam1mnmw1z6ax84sp9h', 'jh7cgqbmw6sweme36jv01mz8jd84sfj2', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "Padel JCI Jakarta di Solo"', '2026-04-13 09:07:20'),
  ('js7dfqebge184xxbg0bw66hqnh83kv53', 'jh77mxk72jfs6gfnxjvjh5ag4x83j5bt', 'hisyam ramdhani', 'created', 'Created task "Buka Puasa Bersama"', '2026-03-25 10:02:20'),
  ('js7e96jrjs0cxx922c3cstqn1n83kkzw', 'jh7e1q4543w1zq04evxrts38hh83j6fx', 'hisyam ramdhani', 'created', 'Created task "Buka Bersama Sandiaga Uno"', '2026-03-25 10:14:42'),
  ('js7efye7zcsqxvd5j9gc3e1x2184g6cs', 'jh7a3am1j95faqp5qzx4241vfh84hywr', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "Meeting Senate Golf in KL"', '2026-04-09 01:35:57'),
  ('js7enkxbmpyhsmczhyqsqk61zd83j85m', 'jh7a2hbmpjqjy1mqqsnnxkdg5d83678q', 'hisyam ramdhani', 'updated', 'lpjSubmittedDate: 2026-02-27T00:00:00.000Z → 2026-03-25T18:29:33.165Z, Project: — → Meeting', '2026-03-25 18:29:33'),
  ('js7epssm51my4bmm9azeaexcth84hqrg', 'jh7fggn0xjqjhr1s5qvfsftgrh84g8mp', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "Aspac Academy"', '2026-04-09 01:29:29'),
  ('js7eseysj56gys6wjd516x9kz1861mcw', 'jh7c0qdfdzbdaeafe0dcyd59gh861enj', 'Bayu Ridzki Riadi Sadono', 'updated', 'Priority: low → high', '2026-05-03 05:08:23'),
  ('js7ev14anxsjmdb7wahee9zrs183k8jm', 'jh77r043r7gk7e4zjp1afpm61n837et5', 'hisyam ramdhani', 'updated', 'lpjSubmittedDate: 2026-01-25T00:00:00.000Z → 2026-03-25T18:30:57.869Z, Project: Training Discover and Explore → Training', '2026-03-25 18:30:58'),
  ('js7f0wvfy0zbe1zvcaj8rpmgrd83jscf', 'jh7fhjkcrf3bwe6pav9xkxx5ph836ep4', 'hisyam ramdhani', 'updated', 'lpjSubmittedDate: 2026-01-11T00:00:00.000Z → 2026-03-25T18:28:40.042Z, Project: January Board Meeting → Meeting', '2026-03-25 18:28:40'),
  ('js7f82n1mdfrhcgkavz574jda9860ph8', 'jh7c0qdfdzbdaeafe0dcyd59gh861enj', 'Bayu Ridzki Riadi Sadono', 'created', 'Created task "Meeting with SBF & UOB"', '2026-05-03 05:08:02'),
  ('js7ftzqn8r0vy8tbzc39w3n68h83kt2v', 'jh74fvk9tw7jrmtjj2eeapkq6h83knme', 'hisyam ramdhani', 'created', 'Created task "Sosialisasi Senator ke PLP Hasan"', '2026-03-25 08:43:47');

INSERT INTO `surveys` (`id`, `projectName`, `respondentName`, `overallRating`, `feedback`, `submittedAt`, `createdAt`) VALUES
  ('jd71h27w55fqkh5bg61tzzvyjd836cv1', 'January Board Meeting', 'hisyam ramdhani', 5, 'Udah ok cuma belum kondusif', '2026-03-19 12:47:40', '2026-03-19 12:47:40');

INSERT INTO `newsletters` (`id`, `title`, `description`, `coverImageId`, `pageImageIds`, `content`, `generatedAt`, `status`, `createdAt`) VALUES
  ('jn79e1677ef6y0efe4a6m72079836sag', 'January Board Meeting', NULL, NULL, NULL, 'January Board Meeting is ...', '2026-03-19 13:16:51', 'sent', '2026-03-19 13:16:51');

INSERT INTO `anonymousFeedback` (`id`, `fromUserId`, `toUserId`, `message`, `reply`, `repliedAt`, `createdAt`) VALUES
  ('k97f3cf635zzkzktwfc37vhegs85sda5', 'j5752mmdhyfaze2039hjq1ntsn8366yv', 'j577bp963v563gmd0ckaryfcjx836fzw', 'Overall performance is good although sometimes you lack in communicating clearly.', 'Thanks for feedback i''ll try to fix it', '2026-04-29 02:51:12', '2026-04-29 02:18:48');

INSERT INTO `lpjReports` (`id`, `taskId`, `eventDate`, `eventLocation`, `description`, `budgetPlan`, `budgetActual`, `attendeeCount`, `supportingImageIds`, `status`, `submittedBy`, `submittedAt`, `reviewedBy`, `reviewedAt`, `reviewNote`, `createdAt`) VALUES
  ('k57dqy2s6bb6hknvnkkh7kcgbd84r1gg', 'jh7df0xzwq6sgtrp003zsvnz7d84rk9p', '2026-04-10', 'Moritz Hotel Gandaria', 'saran agar perlu diperhatikan lagi agar tidak ada tim fotografer dari luar jci yang masuk kedalam venue yang merupakan acara private', 5501430, 5500000, 0, '["kg20h7pn4e8dz6j19jkpra9mnd84s2rg"]', 'submitted', 'Bayu Ridzki Riadi Sadono', '2026-04-13 12:46:45', NULL, NULL, NULL, '2026-04-13 12:46:45');

SET FOREIGN_KEY_CHECKS = 1;
