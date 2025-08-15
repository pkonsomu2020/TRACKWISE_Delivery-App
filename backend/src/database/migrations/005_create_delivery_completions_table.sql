-- Create delivery completions table for storing completion details
CREATE TABLE IF NOT EXISTS delivery_completions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  delivery_id INT NOT NULL,
  completed_by INT,
  completion_type ENUM('completed', 'failed') NOT NULL,
  customer_name VARCHAR(255),
  signature_path VARCHAR(500),
  photo_paths JSON,
  notes TEXT,
  failure_reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_delivery (delivery_id),
  INDEX idx_completed_by (completed_by),
  INDEX idx_completion_type (completion_type),
  INDEX idx_created_at (created_at),
  FOREIGN KEY (delivery_id) REFERENCES deliveries(id) ON DELETE CASCADE,
  FOREIGN KEY (completed_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Add additional columns to deliveries table for completion tracking
ALTER TABLE deliveries 
ADD COLUMN customer_received_by VARCHAR(255) AFTER customer_phone,
ADD COLUMN failure_reason TEXT AFTER notes;