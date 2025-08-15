-- Insert default admin user
-- Password: Admin123!
INSERT INTO users (full_name, email, password_hash, role, email_verified) VALUES 
('System Administrator', 'admin@trackwise.com', '$2b$12$H16lcjzPkCQ.aOnLPljqoezOIvii7oYqG6SbA90tBLLW3pB8UDdXO', 'admin', TRUE);

-- Insert sample manager
-- Password: Manager123!
INSERT INTO users (full_name, email, password_hash, role, email_verified) VALUES 
('John Kamau', 'manager@trackwise.com', '$2b$12$.72aYE/FVfvpx5Y/lTVgoOxF4ZHUoK/NurXqmKg/0r2t/ZIZctyaq', 'manager', TRUE);

-- Insert sample drivers
-- Password: Driver123!
INSERT INTO users (full_name, email, phone_number, password_hash, role, email_verified) VALUES 
('Mary Wanjiku', 'mary.driver@trackwise.com', '+254712345678', '$2b$12$QbgSav4UURuew7dMy.YZ3eNK0jwRLcNlUBTjZGKpW7GOvOdIwOo8y', 'driver', TRUE),
('Peter Otieno', 'peter.driver@trackwise.com', '+254723456789', '$2b$12$QbgSav4UURuew7dMy.YZ3eNK0jwRLcNlUBTjZGKpW7GOvOdIwOo8y', 'driver', TRUE),
('Sarah Njeri', 'sarah.driver@trackwise.com', '+254734567890', '$2b$12$QbgSav4UURuew7dMy.YZ3eNK0jwRLcNlUBTjZGKpW7GOvOdIwOo8y', 'driver', TRUE);

-- Insert sample vehicles
INSERT INTO vehicles (vehicle_id, name, registration_number, vehicle_type, fuel_capacity, assigned_driver_id, gps_device_id) VALUES 
('TRK001', 'Truck-001', 'KCA 001A', 'truck', 80.00, 3, 'GPS001'),
('VAN002', 'Van-002', 'KCB 002B', 'van', 60.00, 4, 'GPS002'),
('TRK003', 'Truck-003', 'KCC 003C', 'truck', 80.00, 5, 'GPS003'),
('VAN004', 'Van-004', 'KCD 004D', 'van', 60.00, NULL, 'GPS004'),
('TRK005', 'Truck-005', 'KCE 005E', 'truck', 80.00, NULL, 'GPS005');

-- Insert sample GPS locations (current positions)
INSERT INTO gps_locations (vehicle_id, latitude, longitude, speed, heading, timestamp) VALUES 
(1, -1.2921, 36.8219, 45.5, 90.0, NOW() - INTERVAL 2 MINUTE),
(2, -1.3197, 36.8078, 0.0, 180.0, NOW() - INTERVAL 5 MINUTE),
(3, -1.2864, 36.8172, 0.0, 0.0, NOW() - INTERVAL 60 MINUTE),
(4, -1.2921, 36.8219, 0.0, 0.0, NOW() - INTERVAL 180 MINUTE),
(5, -1.3521, 36.9062, 15.0, 45.0, NOW() - INTERVAL 10 MINUTE);

-- Insert sample vehicle status updates
INSERT INTO vehicle_status_updates (vehicle_id, status, fuel_level, updated_by) VALUES 
(1, 'en-route', 85.0, 3),
(2, 'delivered', 67.0, 4),
(3, 'idle', 92.0, 5),
(4, 'maintenance', 45.0, 1),
(5, 'delayed', 73.0, 1);

-- Insert sample deliveries
INSERT INTO deliveries (delivery_id, vehicle_id, driver_id, customer_name, customer_phone, delivery_address, delivery_latitude, delivery_longitude, scheduled_time, status, notes) VALUES 
('DEL001', 1, 3, 'Acme Industries', '+254701234567', 'Westlands, Nairobi', -1.2630, 36.8063, NOW() + INTERVAL 2 HOUR, 'in_progress', 'Fragile items - handle with care'),
('DEL002', 2, 4, 'Karen Supermarket', '+254702345678', 'Karen Shopping Center', -1.3197, 36.7078, NOW() - INTERVAL 1 HOUR, 'completed', NULL),
('DEL003', 1, 3, 'Thika Industries', '+254703456789', 'Thika Industrial Area', -1.0332, 37.0690, NOW() + INTERVAL 4 HOUR, 'assigned', 'Large delivery - use loading dock'),
('DEL004', 1, 3, 'Eastleigh Mall', '+254704567890', 'Eastleigh Shopping Mall', -1.2833, 36.8500, NOW() + INTERVAL 6 HOUR, 'assigned', 'Contact security at gate'),
('DEL005', 2, 4, 'Kilimani Offices', '+254705678901', 'Kilimani Business District', -1.2833, 36.7833, NOW() + INTERVAL 1 HOUR, 'assigned', NULL),
('DEL006', 3, 5, 'Ngong Road Plaza', '+254706789012', 'Ngong Road Shopping Plaza', -1.3167, 36.7833, NOW() + INTERVAL 3 HOUR, 'assigned', 'Parking available at rear entrance');

-- Insert sample alerts
INSERT INTO fleet_alerts (alert_type, vehicle_id, severity, title, message) VALUES 
('maintenance', 4, 'medium', 'Scheduled Maintenance Due', 'Van-004 is due for scheduled maintenance in 2 days'),
('fuel', 4, 'high', 'Low Fuel Alert', 'Van-004 fuel level is below 50%'),
('delay', 5, 'medium', 'Delivery Delay', 'Truck-005 is running 30 minutes behind schedule due to traffic');