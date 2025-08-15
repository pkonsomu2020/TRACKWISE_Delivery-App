-- Create vehicles table
CREATE TABLE IF NOT EXISTS vehicles (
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

-- Create GPS locations table (high-volume data)
CREATE TABLE IF NOT EXISTS gps_locations (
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
  
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
  INDEX idx_vehicle_timestamp (vehicle_id, timestamp),
  INDEX idx_timestamp (timestamp)
);

-- Create vehicle status updates table
CREATE TABLE IF NOT EXISTS vehicle_status_updates (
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
CREATE TABLE IF NOT EXISTS deliveries (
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