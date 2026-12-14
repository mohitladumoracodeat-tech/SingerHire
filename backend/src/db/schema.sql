CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(191) NOT NULL,
  mobile VARCHAR(20) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user', 'singer', 'admin') NOT NULL DEFAULT 'user',
  city VARCHAR(100) NOT NULL,
  account_status ENUM('Active', 'Inactive', 'Suspended') NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_mobile (mobile),
  INDEX idx_users_role (role),
  INDEX idx_users_status (account_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS singer_profiles (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  stage_name VARCHAR(120) NOT NULL,
  primary_genre VARCHAR(80) NOT NULL,
  additional_genres JSON NULL,
  languages JSON NOT NULL,
  performance_type VARCHAR(50) NOT NULL DEFAULT 'Solo',
  experience_years INT UNSIGNED NOT NULL DEFAULT 0,
  bio TEXT NULL,
  location VARCHAR(150) NULL,
  social_link VARCHAR(255) NULL,
  event_types JSON NULL,
  starting_price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  pricing_unit VARCHAR(40) NOT NULL DEFAULT 'Per Event',
  service_description TEXT NULL,
  approval_status ENUM('Draft', 'Pending Review', 'Approved', 'Changes Requested', 'Rejected', 'Suspended') NOT NULL DEFAULT 'Pending Review',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_singer_user_id (user_id),
  INDEX idx_singer_approval_status (approval_status),
  CONSTRAINT fk_singer_profiles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS revoked_tokens (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  jti VARCHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_revoked_jti (jti),
  INDEX idx_revoked_expires_at (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
