-- Bezbedna nadogradnja postojece baze: dodaje samo tabele koje nedostaju (nista se ne brise).
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS beostride CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE beostride;


CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin','runner','volunteer') NOT NULL DEFAULT 'runner',
  phone VARCHAR(40) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role (role)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sessions (
  token_hash CHAR(64) NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  csrf_token CHAR(64) NOT NULL,
  ip VARCHAR(45) NULL,
  user_agent VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NOT NULL,
  PRIMARY KEY (token_hash),
  KEY idx_sessions_user (user_id),
  KEY idx_sessions_expires (expires_at),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket CHAR(64) NOT NULL,
  window_start INT UNSIGNED NOT NULL,
  hits INT UNSIGNED NOT NULL DEFAULT 1,
  PRIMARY KEY (bucket, window_start)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS race_info (
  info_key VARCHAR(60) NOT NULL,
  info_value TEXT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (info_key)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS race_routes (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug VARCHAR(80) NOT NULL,
  name VARCHAR(120) NOT NULL,
  distance_km DECIMAL(6,3) NOT NULL DEFAULT 0,
  geojson LONGTEXT NOT NULL,
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  is_demo TINYINT(1) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_routes_slug (slug),
  CONSTRAINT chk_routes_geojson CHECK (JSON_VALID(geojson))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS race_route_sections (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  route_id INT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  start_km DECIMAL(6,3) NOT NULL,
  end_km DECIMAL(6,3) NOT NULL,
  description VARCHAR(255) NULL,
  sort_order SMALLINT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_sections_route (route_id, sort_order),
  CONSTRAINT fk_sections_route FOREIGN KEY (route_id) REFERENCES race_routes (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS race_categories (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug VARCHAR(60) NOT NULL,
  name VARCHAR(120) NOT NULL,
  distance_km DECIMAL(6,3) NOT NULL,
  description TEXT NULL,
  start_time TIME NULL,
  route_id INT UNSIGNED NULL,
  max_participants INT UNSIGNED NULL,
  sort_order SMALLINT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_slug (slug),
  CONSTRAINT fk_categories_route FOREIGN KEY (route_id) REFERENCES race_routes (id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS race_schedule (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  event_date DATE NOT NULL,
  start_time TIME NOT NULL,
  title VARCHAR(160) NOT NULL,
  place VARCHAR(160) NULL,
  description VARCHAR(255) NULL,
  sort_order SMALLINT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_schedule_when (event_date, start_time)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS race_results (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  edition_year SMALLINT NOT NULL,
  category_id INT UNSIGNED NULL,
  place SMALLINT UNSIGNED NOT NULL,
  runner_name VARCHAR(120) NOT NULL,
  gender ENUM('M','Z') NOT NULL,
  club VARCHAR(120) NULL,
  finish_time_sec INT UNSIGNED NOT NULL,
  is_demo TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_results_edition (edition_year, category_id, gender, place),
  CONSTRAINT fk_results_category FOREIGN KEY (category_id) REFERENCES race_categories (id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sponsors (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  tier ENUM('main','partner','media') NOT NULL DEFAULT 'partner',
  url VARCHAR(255) NULL,
  logo_url VARCHAR(255) NULL,
  sort_order SMALLINT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS runners (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  bib_number SMALLINT UNSIGNED NULL,
  category_id INT UNSIGNED NULL,
  club VARCHAR(120) NULL,
  gender ENUM('M','Z') NULL,
  birth_year SMALLINT NULL,
  city VARCHAR(80) NULL,
  emergency_contact VARCHAR(160) NULL,
  status ENUM('registered','confirmed','started','finished','dnf') NOT NULL DEFAULT 'registered',
  best_pace_sec SMALLINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_runners_user (user_id),
  UNIQUE KEY uq_runners_bib (bib_number),
  KEY idx_runners_category (category_id),
  CONSTRAINT fk_runners_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_runners_category FOREIGN KEY (category_id) REFERENCES race_categories (id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS volunteers (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  section_id INT UNSIGNED NULL,
  phone VARCHAR(40) NULL,
  notes VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_volunteers_user (user_id),
  KEY idx_volunteers_section (section_id),
  CONSTRAINT fk_volunteers_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_volunteers_section FOREIGN KEY (section_id) REFERENCES race_route_sections (id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS positions (
  user_id INT UNSIGNED NOT NULL,
  role ENUM('runner','volunteer','admin') NOT NULL,
  latitude DOUBLE NOT NULL,
  longitude DOUBLE NOT NULL,
  accuracy FLOAT NULL,
  altitude FLOAT NULL,
  speed FLOAT NULL,
  heading FLOAT NULL,
  distance_from_route_m FLOAT NULL,
  route_km FLOAT NULL,
  recorded_at DATETIME(3) NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  KEY idx_positions_recorded (recorded_at),
  CONSTRAINT fk_positions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS position_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  latitude DOUBLE NOT NULL,
  longitude DOUBLE NOT NULL,
  accuracy FLOAT NULL,
  altitude FLOAT NULL,
  speed FLOAT NULL,
  heading FLOAT NULL,
  distance_from_route_m FLOAT NULL,
  recorded_at DATETIME(3) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_history_user_time (user_id, recorded_at),
  CONSTRAINT fk_history_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS emergencies (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  reporter_id INT UNSIGNED NULL,
  type VARCHAR(80) NOT NULL,
  note VARCHAR(500) NULL,
  latitude DOUBLE NULL,
  longitude DOUBLE NULL,
  status ENUM('sent','claimed','closed') NOT NULL DEFAULT 'sent',
  assigned_to INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  closed_at DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_emergencies_status (status, created_at),
  KEY idx_emergencies_reporter (reporter_id),
  CONSTRAINT fk_emergencies_reporter FOREIGN KEY (reporter_id) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT fk_emergencies_assigned FOREIGN KEY (assigned_to) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS emergency_history (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  emergency_id INT UNSIGNED NOT NULL,
  actor_id INT UNSIGNED NULL,
  action VARCHAR(40) NOT NULL,
  from_status VARCHAR(20) NULL,
  to_status VARCHAR(20) NULL,
  note VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_ehistory_emergency (emergency_id, created_at),
  CONSTRAINT fk_ehistory_emergency FOREIGN KEY (emergency_id) REFERENCES emergencies (id) ON DELETE CASCADE,
  CONSTRAINT fk_ehistory_actor FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS geofence_alerts (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  route_id INT UNSIGNED NOT NULL,
  status ENUM('open','acknowledged','resolved') NOT NULL DEFAULT 'open',
  distance_m FLOAT NOT NULL,
  max_distance_m FLOAT NOT NULL,
  threshold_m FLOAT NOT NULL,
  latitude DOUBLE NOT NULL,
  longitude DOUBLE NOT NULL,
  started_at DATETIME(3) NOT NULL,
  resolved_at DATETIME(3) NULL,
  acknowledged_by INT UNSIGNED NULL,
  acknowledged_at DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_geofence_status (status, started_at),
  KEY idx_geofence_user (user_id, status),
  CONSTRAINT fk_geofence_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_geofence_route FOREIGN KEY (route_id) REFERENCES race_routes (id) ON DELETE CASCADE,
  CONSTRAINT fk_geofence_ack FOREIGN KEY (acknowledged_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS posts (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug VARCHAR(160) NOT NULL,
  title VARCHAR(200) NOT NULL,
  excerpt VARCHAR(400) NULL,
  body MEDIUMTEXT NOT NULL,
  cover_image VARCHAR(255) NULL,
  author_id INT UNSIGNED NULL,
  status ENUM('draft','published') NOT NULL DEFAULT 'draft',
  published_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_posts_slug (slug),
  KEY idx_posts_status (status, published_at),
  CONSTRAINT fk_posts_author FOREIGN KEY (author_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS contact_messages (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  topic VARCHAR(40) NOT NULL,
  message TEXT NOT NULL,
  ip_hash CHAR(64) NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_contact_read (is_read, created_at)
) ENGINE=InnoDB;

SET FOREIGN_KEY_CHECKS = 1;
