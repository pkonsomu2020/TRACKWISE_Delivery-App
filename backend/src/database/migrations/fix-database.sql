-- Fix for TrackWise Database Setup
-- Run this if you encountered SQL syntax errors

-- Drop tables if they exist (in correct order due to foreign keys)
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS fleet_alerts;
DROP TABLE IF EXISTS deliveries;
DROP TABLE IF EXISTS vehicle_status_updates;
DROP TABLE IF EXISTS gps_locations;
DROP TABLE IF EXISTS vehicles;
DROP TABLE IF EXISTS password_reset_tokens;
DROP TABLE IF EXISTS users;

-- Create users table
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone_number VARCHAR(20),
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'manager', 'driver') NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  email_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  last_login TIMESTAMP NULL,
  failed_login_attempts INT DEFAULT 0,
  account_locked_until TIMESTAMP NULL,
  
  INDEX idx_email (email),
  INDEX idx_role (role),
  INDEX idx_active (is_active)
);

-- Create password reset tokens table
CREATE TABLE password_reset_tokens (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  token VARCHAR(255) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_token (token),
  INDEX idx_expires (expires_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Create vehicles table
CREATE TABLE vehicles (
  id INT PRIMARY KEY AUTO_INCREMENT,
  vehicle_id VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  registration_number VARCHAR(50) UNIQUE NOT NULL,
  vehicle_type ENUM('truck', 'van', 'motorcycle') NOT NULL,
  fuel_capacity DECIMAL(8,2) NOT NULL,
  assigned_driver_id INT,
  gps_device_id VARCHAR(100),
  status ENUM('active', 'maintenance', 'retired') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_vehicle_id (vehicle_id),
  INDEX idx_status (status),
  INDEX idx_driver (assigned_driver_id),
  FOREIGN KEY (assigned_driver_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Create GPS locations table
CREATE TABLE gps_locations (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  vehicle_id INT NOT NULL,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  speed DECIMAL(5,2) DEFAULT 0,
  heading DECIMAL(5,2) DEFAULT 0,
  altitude DECIMAL(8,2),
  accuracy DECIMAL(5,2),
  timestamp TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_vehicle_timestamp (vehicle_id, timestamp),
  INDEX idx_timestamp (timestamp),
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
);

-- Create vehicle status updates table
CREATE TABLE vehicle_status_updates (
  id INT PRIMARY KEY AUTO_INCREMENT,
  vehicle_id INT NOT NULL,
  status ENUM('idle', 'en-route', 'delivered', 'maintenance', 'delayed', 'emergency') NOT NULL,
  fuel_level DECIMAL(5,2),
  odometer_reading DECIMAL(10,2),
  updated_by INT,
  notes TEXT,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_vehicle_status (vehicle_id, status),
  INDEX idx_timestamp (timestamp),
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Create deliveries table
CREATE TABLE deliveries (
  id INT PRIMARY KEY AUTO_INCREMENT,
  delivery_id VARCHAR(50) UNIQUE NOT NULL,
  vehicle_id INT NOT NULL,
  driver_id INT NOT NULL,
  customer_name VARCHAR(255) NOT NULL,
  customer_phone VARCHAR(20),
  delivery_address TEXT NOT NULL,
  delivery_latitude DECIMAL(10, 8),
  delivery_longitude DECIMAL(11, 8),
  scheduled_time TIMESTAMP NOT NULL,
  actual_delivery_time TIMESTAMP NULL,
  status ENUM('assigned', 'in_progress', 'completed', 'cancelled', 'delayed') DEFAULT 'assigned',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_delivery_id (delivery_id),
  INDEX idx_vehicle (vehicle_id),
  INDEX idx_driver (driver_id),
  INDEX idx_status (status),
  INDEX idx_scheduled_time (scheduled_time),
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
  FOREIGN KEY (driver_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Create fleet alerts table
CREATE TABLE fleet_alerts (
  id INT PRIMARY KEY AUTO_INCREMENT,
  alert_type ENUM('maintenance', 'delay', 'emergency', 'fuel', 'speed', 'route_deviation') NOT NULL,
  vehicle_id INT,
  user_id INT,
  severity ENUM('low', 'medium', 'high', 'critical') NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  acknowledged BOOLEAN DEFAULT FALSE,
  acknowledged_by INT,
  acknowledged_at TIMESTAMP NULL,
  resolved BOOLEAN DEFAULT FALSE,
  resolved_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_type_severity (alert_type, severity),
  INDEX idx_vehicle (vehicle_id),
  INDEX idx_acknowledged (acknowledged),
  INDEX idx_created (created_at),
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (acknowledged_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Create audit logs table
CREATE TABLE audit_logs (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id INT,
  action VARCHAR(100) NOT NULL,
  resource_type VARCHAR(50),
  resource_id VARCHAR(50),
  ip_address VARCHAR(45),
  user_agent TEXT,
  details JSON,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_action (user_id, action),
  INDEX idx_timestamp (timestamp),
  INDEX idx_resource (resource_type, resource_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Insert sample data
-- Default admin user (password: Admin123!)
INSERT INTO users (full_name, email, password_hash, role, email_verified) VALUES 
('System Administrator', 'admin@trackwise.com', '$2b$12$H16lcjzPkCQ.aOnLPljqoezOIvii7oYqG6SbA90tBLLW3pB8UDdXO', 'admin', TRUE);

-- Sample manager (password: Manager123!)
INSERT INTO users (full_name, email, password_hash, role, email_verified) VALUES 
('John Kamau', 'manager@trackwise.com', '$2b$12$.72aYE/FVfvpx5Y/lTVgoOxF4ZHUoK/NurXqmKg/0r2t/ZIZctyaq', 'manager', TRUE);

-- Sample drivers (password: Driver123!)
INSERT INTO users (full_name, email, phone_number, password_hash, role, email_verified) VALUES 
('Mary Wanjiku', 'mary.driver@trackwise.com', '+254712345678', '$2b$12$QbgSav4UURuew7dMy.YZ3eNK0jwRLcNlUBTjZGKpW7GOvOdIwOo8y', 'driver', TRUE),
('Peter Otieno', 'peter.driver@trackwise.com', '+254723456789', '$2b$12$QbgSav4UURuew7dMy.YZ3eNK0jwRLcNlUBTjZGKpW7GOvOdIwOo8y', 'driver', TRUE),
('Sarah Njeri', 'sarah.driver@trackwise.com', '+254734567890', '$2b$12$QbgSav4UURuew7dMy.YZ3eNK0jwRLcNlUBTjZGKpW7GOvOdIwOo8y', 'driver', TRUE);

-- Sample vehicles
INSERT INTO vehicles (vehicle_id, name, registration_number, vehicle_type, fuel_capacity, assigned_driver_id, gps_device_id) VALUES 
('TRK001', 'Truck-001', 'KCA 001A', 'truck', 80.00, 3, 'GPS001'),
('VAN002', 'Van-002', 'KCB 002B', 'van', 60.00, 4, 'GPS002'),
('TRK003', 'Truck-003', 'KCC 003C', 'truck', 80.00, 5, 'GPS003'),
('VAN004', 'Van-004', 'KCD 004D', 'van', 60.00, NULL, 'GPS004'),
('TRK005', 'Truck-005', 'KCE 005E', 'truck', 80.00, NULL, 'GPS005');

-- Sample GPS locations
INSERT INTO gps_locations (vehicle_id, latitude, longitude, speed, heading, timestamp) VALUES 
(1, -1.2921, 36.8219, 45.5, 90.0, NOW() - INTERVAL 2 MINUTE),
(2, -1.3197, 36.8078, 0.0, 180.0, NOW() - INTERVAL 5 MINUTE),
(3, -1.2864, 36.8172, 0.0, 0.0, NOW() - INTERVAL 60 MINUTE),
(4, -1.2921, 36.8219, 0.0, 0.0, NOW() - INTERVAL 180 MINUTE),
(5, -1.3521, 36.9062, 15.0, 45.0, NOW() - INTERVAL 10 MINUTE);

-- Sample vehicle status
INSERT INTO vehicle_status_updates (vehicle_id, status, fuel_level, updated_by) VALUES 
(1, 'en-route', 85.0, 3),
(2, 'delivered', 67.0, 4),
(3, 'idle', 92.0, 5),
(4, 'maintenance', 45.0, 1),
(5, 'delayed', 73.0, 1);

-- Sample deliveries
INSERT INTO deliveries (delivery_id, vehicle_id, driver_id, customer_name, customer_phone, delivery_address, delivery_latitude, delivery_longitude, scheduled_time, status) VALUES 
('DEL001', 1, 3, 'Acme Industries', '+254701234567', 'Westlands, Nairobi', -1.2630, 36.8063, NOW() + INTERVAL 2 HOUR, 'in_progress'),
('DEL002', 2, 4, 'Karen Supermarket', '+254702345678', 'Karen Shopping Center', -1.3197, 36.7078, NOW() - INTERVAL 1 HOUR, 'completed'),
('DEL003', 5, 1, 'Thika Industries', '+254703456789', 'Thika Industrial Area', -1.0332, 37.0690, NOW() + INTERVAL 4 HOUR, 'assigned');

-- Sample alerts
INSERT INTO fleet_alerts (alert_type, vehicle_id, severity, title, message) VALUES 
('maintenance', 4, 'medium', 'Scheduled Maintenance Due', 'Van-004 is due for scheduled maintenance in 2 days'),
('fuel', 4, 'high', 'Low Fuel Alert', 'Van-004 fuel level is below 50%'),
('delay', 5, 'medium', 'Delivery Delay', 'Truck-005 is running 30 minutes behind schedule due to traffic');

SELECT 'Database setup completed successfully!' as status;