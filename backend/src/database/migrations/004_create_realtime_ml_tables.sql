-- Enhanced GPS locations table for real-time tracking
-- Note: These columns may already exist, so we'll handle errors gracefully

-- Create real-time tracking sessions table
CREATE TABLE IF NOT EXISTS tracking_sessions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  vehicle_id INT NOT NULL,
  session_start TIMESTAMP NOT NULL,
  session_end TIMESTAMP NULL,
  total_distance DECIMAL(10,2) DEFAULT 0,
  total_fuel_consumed DECIMAL(8,2) DEFAULT 0,
  average_speed DECIMAL(5,2) DEFAULT 0,
  max_speed DECIMAL(5,2) DEFAULT 0,
  idle_time INT DEFAULT 0,
  driving_time INT DEFAULT 0,
  status ENUM('active', 'completed', 'interrupted') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_vehicle_session (vehicle_id, session_start),
  INDEX idx_status (status),
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
);

-- Create route optimizations table for ML
CREATE TABLE IF NOT EXISTS route_optimizations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  vehicle_id INT NOT NULL,
  delivery_id INT,
  original_route JSON,
  optimized_route JSON,
  original_distance DECIMAL(10,2),
  optimized_distance DECIMAL(10,2),
  original_duration INT,
  optimized_duration INT,
  fuel_savings DECIMAL(8,2),
  time_savings INT,
  optimization_algorithm VARCHAR(50),
  confidence_score DECIMAL(3,2),
  status ENUM('suggested', 'accepted', 'rejected', 'completed') DEFAULT 'suggested',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_vehicle_date (vehicle_id, created_at),
  INDEX idx_status (status),
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
  FOREIGN KEY (delivery_id) REFERENCES deliveries(id) ON DELETE SET NULL
);

-- Create ML predictions table
CREATE TABLE IF NOT EXISTS ml_predictions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  prediction_type ENUM('delivery_time', 'fuel_consumption', 'maintenance', 'driver_behavior', 'route_optimization') NOT NULL,
  vehicle_id INT,
  delivery_id INT,
  prediction_value DECIMAL(10,2) NOT NULL,
  confidence_score DECIMAL(3,2) NOT NULL,
  actual_value DECIMAL(10,2),
  accuracy_score DECIMAL(3,2),
  model_version VARCHAR(20),
  features_used JSON,
  prediction_date TIMESTAMP NOT NULL,
  actual_date TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_type_vehicle (prediction_type, vehicle_id),
  INDEX idx_prediction_date (prediction_date),
  INDEX idx_accuracy (accuracy_score),
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
  FOREIGN KEY (delivery_id) REFERENCES deliveries(id) ON DELETE SET NULL
);

-- Create driver behavior analytics table
CREATE TABLE IF NOT EXISTS driver_behavior_events (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  vehicle_id INT NOT NULL,
  driver_id INT,
  event_type ENUM('harsh_braking', 'rapid_acceleration', 'sharp_turn', 'speeding', 'long_idle', 'fuel_waste') NOT NULL,
  severity ENUM('low', 'medium', 'high', 'critical') NOT NULL,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  speed_before DECIMAL(5,2),
  speed_after DECIMAL(5,2),
  acceleration DECIMAL(5,2),
  event_duration INT,
  fuel_impact DECIMAL(6,2),
  safety_score_impact DECIMAL(3,2),
  timestamp TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_vehicle_type (vehicle_id, event_type),
  INDEX idx_driver_timestamp (driver_id, timestamp),
  INDEX idx_severity (severity),
  INDEX idx_timestamp (timestamp),
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
  FOREIGN KEY (driver_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Create fuel consumption analytics table
CREATE TABLE IF NOT EXISTS fuel_consumption_logs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  vehicle_id INT NOT NULL,
  tracking_session_id INT,
  fuel_start DECIMAL(8,2),
  fuel_end DECIMAL(8,2),
  fuel_consumed DECIMAL(8,2),
  distance_traveled DECIMAL(10,2),
  fuel_efficiency DECIMAL(6,2),
  driving_conditions JSON,
  weather_conditions JSON,
  route_type ENUM('city', 'highway', 'mixed') DEFAULT 'mixed',
  traffic_density ENUM('light', 'moderate', 'heavy') DEFAULT 'moderate',
  timestamp TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_vehicle_timestamp (vehicle_id, timestamp),
  INDEX idx_efficiency (fuel_efficiency),
  INDEX idx_session (tracking_session_id),
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
  FOREIGN KEY (tracking_session_id) REFERENCES tracking_sessions(id) ON DELETE SET NULL
);

-- Create real-time alerts table
CREATE TABLE IF NOT EXISTS realtime_alerts (
  id INT PRIMARY KEY AUTO_INCREMENT,
  alert_type ENUM('gps_lost', 'speed_violation', 'geofence_exit', 'geofence_enter', 'engine_fault', 'low_battery', 'panic_button', 'route_deviation', 'fuel_theft', 'maintenance_due') NOT NULL,
  vehicle_id INT,
  driver_id INT,
  severity ENUM('info', 'warning', 'critical', 'emergency') NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  location_lat DECIMAL(10, 8),
  location_lng DECIMAL(11, 8),
  additional_data JSON,
  auto_resolved BOOLEAN DEFAULT FALSE,
  resolved_at TIMESTAMP NULL,
  resolved_by INT,
  resolution_notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_type_severity (alert_type, severity),
  INDEX idx_vehicle_created (vehicle_id, created_at),
  INDEX idx_resolved (auto_resolved, resolved_at),
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
  FOREIGN KEY (driver_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (resolved_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Create geofences table for smart alerts
CREATE TABLE IF NOT EXISTS geofences (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  fence_type ENUM('circular', 'polygon') NOT NULL,
  center_lat DECIMAL(10, 8),
  center_lng DECIMAL(11, 8),
  radius DECIMAL(10,2),
  polygon_coordinates JSON,
  fence_action ENUM('enter', 'exit', 'both') DEFAULT 'both',
  is_active BOOLEAN DEFAULT TRUE,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_active (is_active),
  INDEX idx_type (fence_type),
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Create vehicle geofence assignments
CREATE TABLE IF NOT EXISTS vehicle_geofences (
  id INT PRIMARY KEY AUTO_INCREMENT,
  vehicle_id INT NOT NULL,
  geofence_id INT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE KEY unique_vehicle_geofence (vehicle_id, geofence_id),
  INDEX idx_vehicle (vehicle_id),
  INDEX idx_geofence (geofence_id),
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
  FOREIGN KEY (geofence_id) REFERENCES geofences(id) ON DELETE CASCADE
);