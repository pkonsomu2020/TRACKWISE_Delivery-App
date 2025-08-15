-- Create generated reports table
CREATE TABLE IF NOT EXISTS generated_reports (
  id VARCHAR(36) PRIMARY KEY,
  filename VARCHAR(255) NOT NULL,
  filepath VARCHAR(500) NOT NULL,
  type ENUM('daily', 'weekly', 'monthly', 'custom') NOT NULL,
  format ENUM('pdf', 'excel', 'csv') NOT NULL,
  size BIGINT NOT NULL,
  generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  generated_by INT NOT NULL,
  config JSON,
  status ENUM('pending', 'generating', 'completed', 'failed') DEFAULT 'pending',
  error_message TEXT,
  download_count INT DEFAULT 0,
  expires_at TIMESTAMP NULL,
  
  INDEX idx_generated_by (generated_by),
  INDEX idx_type (type),
  INDEX idx_status (status),
  INDEX idx_generated_at (generated_at),
  INDEX idx_expires_at (expires_at),
  
  FOREIGN KEY (generated_by) REFERENCES users(id) ON DELETE CASCADE
);

-- Create scheduled reports table
CREATE TABLE IF NOT EXISTS scheduled_reports (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  type ENUM('daily', 'weekly', 'monthly') NOT NULL,
  format ENUM('pdf', 'excel', 'csv') NOT NULL,
  schedule_config JSON NOT NULL,
  report_config JSON NOT NULL,
  recipients JSON,
  created_by INT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  last_run_at TIMESTAMP NULL,
  next_run_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_created_by (created_by),
  INDEX idx_type (type),
  INDEX idx_is_active (is_active),
  INDEX idx_next_run_at (next_run_at),
  
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
);

-- Create report templates table
CREATE TABLE IF NOT EXISTS report_templates (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  type ENUM('daily', 'weekly', 'monthly', 'custom') NOT NULL,
  sections JSON NOT NULL,
  branding JSON,
  is_default BOOLEAN DEFAULT FALSE,
  created_by INT NOT NULL,
  is_public BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_created_by (created_by),
  INDEX idx_type (type),
  INDEX idx_is_default (is_default),
  INDEX idx_is_public (is_public),
  
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
);

-- Create report sharing table
CREATE TABLE IF NOT EXISTS report_shares (
  id INT PRIMARY KEY AUTO_INCREMENT,
  report_id VARCHAR(36) NOT NULL,
  shared_by INT NOT NULL,
  shared_with INT,
  share_token VARCHAR(64) UNIQUE,
  email VARCHAR(255),
  permissions ENUM('view', 'download') DEFAULT 'view',
  expires_at TIMESTAMP NULL,
  accessed_at TIMESTAMP NULL,
  access_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_report_id (report_id),
  INDEX idx_shared_by (shared_by),
  INDEX idx_shared_with (shared_with),
  INDEX idx_share_token (share_token),
  INDEX idx_expires_at (expires_at),
  
  FOREIGN KEY (report_id) REFERENCES generated_reports(id) ON DELETE CASCADE,
  FOREIGN KEY (shared_by) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (shared_with) REFERENCES users(id) ON DELETE CASCADE
);