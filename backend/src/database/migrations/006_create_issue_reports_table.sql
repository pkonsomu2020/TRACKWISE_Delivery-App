-- Create issue reports table
CREATE TABLE IF NOT EXISTS issue_reports (
  id INT PRIMARY KEY AUTO_INCREMENT,
  reported_by INT NOT NULL,
  vehicle_id INT,
  issue_type ENUM('maintenance', 'emergency', 'route_deviation', 'other') NOT NULL,
  severity ENUM('low', 'medium', 'high', 'critical') NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  photo_paths JSON,
  requires_immediate_response BOOLEAN DEFAULT FALSE,
  estimated_repair_time VARCHAR(100),
  affects_delivery BOOLEAN DEFAULT FALSE,
  status ENUM('open', 'in_progress', 'resolved', 'closed') DEFAULT 'open',
  resolution TEXT,
  estimated_completion_time VARCHAR(100),
  resolved_by INT,
  resolved_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_reported_by (reported_by),
  INDEX idx_vehicle (vehicle_id),
  INDEX idx_issue_type (issue_type),
  INDEX idx_severity (severity),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at),
  INDEX idx_requires_immediate (requires_immediate_response),
  INDEX idx_affects_delivery (affects_delivery),
  
  FOREIGN KEY (reported_by) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL,
  FOREIGN KEY (resolved_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Create issue comments table for communication
CREATE TABLE IF NOT EXISTS issue_comments (
  id INT PRIMARY KEY AUTO_INCREMENT,
  issue_id INT NOT NULL,
  user_id INT NOT NULL,
  comment TEXT NOT NULL,
  is_internal BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_issue (issue_id),
  INDEX idx_user (user_id),
  INDEX idx_created_at (created_at),
  
  FOREIGN KEY (issue_id) REFERENCES issue_reports(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Create issue assignments table for tracking who's working on what
CREATE TABLE IF NOT EXISTS issue_assignments (
  id INT PRIMARY KEY AUTO_INCREMENT,
  issue_id INT NOT NULL,
  assigned_to INT NOT NULL,
  assigned_by INT NOT NULL,
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  unassigned_at TIMESTAMP NULL,
  is_active BOOLEAN DEFAULT TRUE,
  
  INDEX idx_issue (issue_id),
  INDEX idx_assigned_to (assigned_to),
  INDEX idx_assigned_by (assigned_by),
  INDEX idx_active (is_active),
  
  FOREIGN KEY (issue_id) REFERENCES issue_reports(id) ON DELETE CASCADE,
  FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE CASCADE
);