import { Response, NextFunction } from 'express';
import { getDatabase } from '../config/database';
import { AuthenticatedRequest } from '../middleware/auth';
import { ValidationError, NotFoundError, AuthorizationError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';
import { socketService } from '../services/socketService';

interface VehicleData {
  vehicleId: string;
  name: string;
  registrationNumber: string;
  vehicleType: 'truck' | 'van' | 'motorcycle';
  fuelCapacity: number;
  assignedDriverId?: number;
  gpsDeviceId?: string;
}

interface LocationUpdate {
  latitude: number;
  longitude: number;
  speed?: number;
  heading?: number;
  altitude?: number;
  accuracy?: number;
  timestamp?: string;
}

export class VehicleController {
  private get db() {
    return getDatabase();
  }

  getVehicles = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const offset = (page - 1) * limit;
      const status = req.query.status as string;
      const driverId = req.query.driverId as string;

      let whereClause = 'WHERE v.status != "retired"';
      const params: any[] = [];

      // Filter by status if provided
      if (status) {
        whereClause += ' AND v.status = ?';
        params.push(status);
      }

      // Filter by driver if provided
      if (driverId) {
        whereClause += ' AND v.assigned_driver_id = ?';
        params.push(parseInt(driverId));
      }

      // If user is a driver, only show their assigned vehicles
      if (req.user?.role === 'driver') {
        whereClause += ' AND v.assigned_driver_id = ?';
        params.push(req.user.id);
      }

      // Get vehicles with latest status and location
      const query = `
        SELECT 
          v.*,
          u.full_name as driver_name,
          u.email as driver_email,
          u.phone_number as driver_phone,
          vs.status as current_status,
          vs.fuel_level,
          vs.timestamp as status_updated_at,
          gl.latitude,
          gl.longitude,
          gl.speed,
          gl.heading,
          gl.timestamp as last_location_update
        FROM vehicles v
        LEFT JOIN users u ON v.assigned_driver_id = u.id
        LEFT JOIN (
          SELECT vehicle_id, status, fuel_level, timestamp,
                 ROW_NUMBER() OVER (PARTITION BY vehicle_id ORDER BY timestamp DESC) as rn
          FROM vehicle_status_updates
        ) vs ON v.id = vs.vehicle_id AND vs.rn = 1
        LEFT JOIN (
          SELECT vehicle_id, latitude, longitude, speed, heading, timestamp,
                 ROW_NUMBER() OVER (PARTITION BY vehicle_id ORDER BY timestamp DESC) as rn
          FROM gps_locations
        ) gl ON v.id = gl.vehicle_id AND gl.rn = 1
        ${whereClause}
        ORDER BY v.created_at DESC
        LIMIT ? OFFSET ?
      `;

      const [vehicles] = await this.db.execute(query, [...params, limit, offset]);

      // Get total count
      const countQuery = `SELECT COUNT(*) as total FROM vehicles v ${whereClause}`;
      const [countResult] = await this.db.execute(countQuery, params);
      const total = (countResult as any[])[0].total;

      res.json({
        success: true,
        vehicles,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      next(error);
    }
  };

  getVehicle = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const vehicleId = parseInt(req.params.id);

      const query = `
        SELECT 
          v.*,
          u.full_name as driver_name,
          u.email as driver_email,
          u.phone_number as driver_phone,
          vs.status as current_status,
          vs.fuel_level,
          vs.odometer_reading,
          vs.notes as status_notes,
          vs.timestamp as status_updated_at,
          gl.latitude,
          gl.longitude,
          gl.speed,
          gl.heading,
          gl.altitude,
          gl.accuracy,
          gl.timestamp as last_location_update
        FROM vehicles v
        LEFT JOIN users u ON v.assigned_driver_id = u.id
        LEFT JOIN (
          SELECT vehicle_id, status, fuel_level, odometer_reading, notes, timestamp,
                 ROW_NUMBER() OVER (PARTITION BY vehicle_id ORDER BY timestamp DESC) as rn
          FROM vehicle_status_updates
        ) vs ON v.id = vs.vehicle_id AND vs.rn = 1
        LEFT JOIN (
          SELECT vehicle_id, latitude, longitude, speed, heading, altitude, accuracy, timestamp,
                 ROW_NUMBER() OVER (PARTITION BY vehicle_id ORDER BY timestamp DESC) as rn
          FROM gps_locations
        ) gl ON v.id = gl.vehicle_id AND gl.rn = 1
        WHERE v.id = ?
      `;

      const [vehicles] = await this.db.execute(query, [vehicleId]);
      const vehicle = (vehicles as any[])[0];

      if (!vehicle) {
        throw new NotFoundError('Vehicle not found');
      }

      // Check if driver can only access their own vehicle
      if (req.user?.role === 'driver' && vehicle.assigned_driver_id !== req.user.id) {
        throw new AuthorizationError('Access denied to this vehicle');
      }

      res.json({
        success: true,
        vehicle
      });
    } catch (error) {
      next(error);
    }
  };

  createVehicle = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const vehicleData: VehicleData = req.body;

      // Check if vehicle ID or registration number already exists
      const [existing] = await this.db.execute(
        'SELECT id FROM vehicles WHERE vehicle_id = ? OR registration_number = ?',
        [vehicleData.vehicleId, vehicleData.registrationNumber]
      );

      if ((existing as any[]).length > 0) {
        throw new ValidationError('Vehicle ID or registration number already exists');
      }

      // Validate assigned driver if provided
      if (vehicleData.assignedDriverId) {
        const [drivers] = await this.db.execute(
          'SELECT id FROM users WHERE id = ? AND role = "driver" AND is_active = TRUE',
          [vehicleData.assignedDriverId]
        );

        if ((drivers as any[]).length === 0) {
          throw new ValidationError('Invalid driver assignment');
        }
      }

      // Insert new vehicle
      const [result] = await this.db.execute(
        `INSERT INTO vehicles (vehicle_id, name, registration_number, vehicle_type, 
                              fuel_capacity, assigned_driver_id, gps_device_id) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          vehicleData.vehicleId,
          vehicleData.name,
          vehicleData.registrationNumber,
          vehicleData.vehicleType,
          vehicleData.fuelCapacity,
          vehicleData.assignedDriverId || null,
          vehicleData.gpsDeviceId || null
        ]
      );

      const newVehicleId = (result as any).insertId;

      logger.info('Vehicle created', {
        vehicleId: newVehicleId,
        vehicleCode: vehicleData.vehicleId,
        createdBy: req.user?.id
      });

      res.status(201).json({
        success: true,
        message: 'Vehicle created successfully',
        vehicleId: newVehicleId
      });
    } catch (error) {
      next(error);
    }
  };

  updateVehicle = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const vehicleId = parseInt(req.params.id);
      const vehicleData: VehicleData = req.body;

      // Check if vehicle exists
      const [existing] = await this.db.execute(
        'SELECT id FROM vehicles WHERE id = ?',
        [vehicleId]
      );

      if ((existing as any[]).length === 0) {
        throw new NotFoundError('Vehicle not found');
      }

      // Check for duplicate vehicle ID or registration (excluding current vehicle)
      const [duplicates] = await this.db.execute(
        'SELECT id FROM vehicles WHERE (vehicle_id = ? OR registration_number = ?) AND id != ?',
        [vehicleData.vehicleId, vehicleData.registrationNumber, vehicleId]
      );

      if ((duplicates as any[]).length > 0) {
        throw new ValidationError('Vehicle ID or registration number already exists');
      }

      // Validate assigned driver if provided
      if (vehicleData.assignedDriverId) {
        const [drivers] = await this.db.execute(
          'SELECT id FROM users WHERE id = ? AND role = "driver" AND is_active = TRUE',
          [vehicleData.assignedDriverId]
        );

        if ((drivers as any[]).length === 0) {
          throw new ValidationError('Invalid driver assignment');
        }
      }

      // Update vehicle
      await this.db.execute(
        `UPDATE vehicles SET 
         vehicle_id = ?, name = ?, registration_number = ?, vehicle_type = ?,
         fuel_capacity = ?, assigned_driver_id = ?, gps_device_id = ?,
         updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [
          vehicleData.vehicleId,
          vehicleData.name,
          vehicleData.registrationNumber,
          vehicleData.vehicleType,
          vehicleData.fuelCapacity,
          vehicleData.assignedDriverId || null,
          vehicleData.gpsDeviceId || null,
          vehicleId
        ]
      );

      logger.info('Vehicle updated', {
        vehicleId,
        updatedBy: req.user?.id
      });

      res.json({
        success: true,
        message: 'Vehicle updated successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  deleteVehicle = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const vehicleId = parseInt(req.params.id);

      // Check if vehicle exists
      const [existing] = await this.db.execute(
        'SELECT id, vehicle_id FROM vehicles WHERE id = ?',
        [vehicleId]
      );

      if ((existing as any[]).length === 0) {
        throw new NotFoundError('Vehicle not found');
      }

      // Soft delete by setting status to retired
      await this.db.execute(
        'UPDATE vehicles SET status = "retired", updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [vehicleId]
      );

      logger.info('Vehicle deleted', {
        vehicleId,
        deletedBy: req.user?.id
      });

      res.json({
        success: true,
        message: 'Vehicle deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  updateLocation = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const vehicleId = parseInt(req.params.id);
      const locationData: LocationUpdate = req.body;

      // Check if vehicle exists and user has access
      const [vehicles] = await this.db.execute(
        'SELECT id, vehicle_id, assigned_driver_id FROM vehicles WHERE id = ? AND status = "active"',
        [vehicleId]
      );

      const vehicle = (vehicles as any[])[0];
      if (!vehicle) {
        throw new NotFoundError('Vehicle not found or inactive');
      }

      // Drivers can only update their own vehicle's location
      if (req.user?.role === 'driver' && vehicle.assigned_driver_id !== req.user.id) {
        throw new AuthorizationError('Access denied to this vehicle');
      }

      const timestamp = locationData.timestamp ? new Date(locationData.timestamp) : new Date();

      // Insert GPS location
      await this.db.execute(
        `INSERT INTO gps_locations (vehicle_id, latitude, longitude, speed, heading, altitude, accuracy, timestamp)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          vehicleId,
          locationData.latitude,
          locationData.longitude,
          locationData.speed || 0,
          locationData.heading || 0,
          locationData.altitude || null,
          locationData.accuracy || null,
          timestamp
        ]
      );

      // Broadcast location update via WebSocket
      const locationUpdate = {
        vehicleId: vehicle.vehicle_id,
        location: {
          latitude: locationData.latitude,
          longitude: locationData.longitude,
          speed: locationData.speed || 0,
          heading: locationData.heading || 0,
          timestamp: timestamp.toISOString()
        }
      };

      socketService.emitToFleetManagers('vehicle_location_update', locationUpdate);

      logger.info('Vehicle location updated', {
        vehicleId,
        latitude: locationData.latitude,
        longitude: locationData.longitude,
        updatedBy: req.user?.id
      });

      res.json({
        success: true,
        message: 'Location updated successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  getLocationHistory = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const vehicleId = parseInt(req.params.id);
      const startDate = req.query.startDate as string;
      const endDate = req.query.endDate as string;
      const limit = parseInt(req.query.limit as string) || 100;

      // Check vehicle access
      const [vehicles] = await this.db.execute(
        'SELECT id, assigned_driver_id FROM vehicles WHERE id = ?',
        [vehicleId]
      );

      const vehicle = (vehicles as any[])[0];
      if (!vehicle) {
        throw new NotFoundError('Vehicle not found');
      }

      if (req.user?.role === 'driver' && vehicle.assigned_driver_id !== req.user.id) {
        throw new AuthorizationError('Access denied to this vehicle');
      }

      let query = `
        SELECT latitude, longitude, speed, heading, altitude, accuracy, timestamp
        FROM gps_locations
        WHERE vehicle_id = ?
      `;
      const params: any[] = [vehicleId];

      if (startDate) {
        query += ' AND timestamp >= ?';
        params.push(startDate);
      }

      if (endDate) {
        query += ' AND timestamp <= ?';
        params.push(endDate);
      }

      query += ' ORDER BY timestamp DESC LIMIT ?';
      params.push(limit);

      const [locations] = await this.db.execute(query, params);

      res.json({
        success: true,
        locations,
        vehicleId
      });
    } catch (error) {
      next(error);
    }
  };

  getRouteAnalysis = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const vehicleId = parseInt(req.params.id);
      const startDate = req.query.startDate as string || new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const endDate = req.query.endDate as string || new Date().toISOString();

      // Check vehicle access
      const [vehicles] = await this.db.execute(
        'SELECT id, vehicle_id, name, vehicle_type, assigned_driver_id FROM vehicles WHERE id = ?',
        [vehicleId]
      );

      const vehicle = (vehicles as any[])[0];
      if (!vehicle) {
        throw new NotFoundError('Vehicle not found');
      }

      if (req.user?.role === 'driver' && vehicle.assigned_driver_id !== req.user.id) {
        throw new AuthorizationError('Access denied to this vehicle');
      }

      // Get route data for analysis
      const [locations] = await this.db.execute(
        `SELECT latitude, longitude, speed, heading, timestamp
         FROM gps_locations
         WHERE vehicle_id = ? AND timestamp BETWEEN ? AND ?
         ORDER BY timestamp ASC`,
        [vehicleId, startDate, endDate]
      );

      // Calculate route metrics
      const routePoints = locations as any[];
      let totalDistance = 0;
      let totalTime = 0;
      let speedSum = 0;
      let speedCount = 0;
      let lowSpeedTime = 0;
      let highSpeedTime = 0;

      for (let i = 1; i < routePoints.length; i++) {
        const prev = routePoints[i - 1];
        const curr = routePoints[i];
        
        // Calculate distance
        const distance = this.calculateDistance(
          prev.latitude, prev.longitude,
          curr.latitude, curr.longitude
        );
        totalDistance += distance;

        // Calculate time difference
        const timeDiff = (new Date(curr.timestamp).getTime() - new Date(prev.timestamp).getTime()) / 1000 / 60;
        totalTime += timeDiff;

        // Analyze speeds
        if (curr.speed !== undefined && curr.speed !== null) {
          speedSum += curr.speed;
          speedCount++;
          
          if (curr.speed < 20) {
            lowSpeedTime += timeDiff;
          } else if (curr.speed > 80) {
            highSpeedTime += timeDiff;
          }
        }
      }

      const averageSpeed = speedCount > 0 ? speedSum / speedCount : 0;
      const fuelEfficiency = this.calculateFuelEfficiency(averageSpeed, vehicle.vehicle_type);

      // Generate optimization suggestions
      const suggestions = this.generateOptimizationSuggestions({
        totalDistance,
        totalTime,
        averageSpeed,
        lowSpeedTime,
        highSpeedTime,
        vehicleType: vehicle.vehicle_type
      });

      res.json({
        success: true,
        analysis: {
          vehicleId: vehicle.vehicle_id,
          vehicleName: vehicle.name,
          totalDistance: Math.round(totalDistance * 100) / 100,
          totalTime: Math.round(totalTime),
          averageSpeed: Math.round(averageSpeed * 100) / 100,
          fuelEfficiency: Math.round(fuelEfficiency),
          trafficDelays: Math.round(lowSpeedTime),
          speedingTime: Math.round(highSpeedTime),
          routePoints: routePoints.length,
          suggestions
        }
      });
    } catch (error) {
      next(error);
    }
  };

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private calculateFuelEfficiency(averageSpeed: number, vehicleType: string): number {
    let baseEfficiency = 100;
    
    // Adjust based on vehicle type
    if (vehicleType === 'truck') {
      baseEfficiency = 85;
    } else if (vehicleType === 'van') {
      baseEfficiency = 90;
    } else if (vehicleType === 'motorcycle') {
      baseEfficiency = 95;
    }

    // Adjust based on speed
    if (averageSpeed < 30) {
      return baseEfficiency * 0.7; // City driving
    } else if (averageSpeed > 80) {
      return baseEfficiency * 0.8; // High-speed driving
    } else if (averageSpeed >= 60 && averageSpeed <= 70) {
      return baseEfficiency * 0.95; // Optimal range
    }

    return baseEfficiency * 0.85;
  }

  private generateOptimizationSuggestions(metrics: any): any[] {
    const suggestions = [];

    // Traffic avoidance
    if (metrics.trafficDelays > 30) {
      suggestions.push({
        type: 'traffic_avoidance',
        title: 'Avoid Peak Traffic Hours',
        description: `Route experienced ${metrics.trafficDelays} minutes of traffic delays. Consider scheduling during off-peak hours.`,
        estimatedSavings: {
          time: Math.round(metrics.trafficDelays * 0.6),
          fuel: 15
        },
        priority: 'high'
      });
    }

    // Speed optimization
    if (metrics.averageSpeed > 80) {
      suggestions.push({
        type: 'fuel_efficiency',
        title: 'Optimize Driving Speed',
        description: `Average speed of ${Math.round(metrics.averageSpeed)} km/h exceeds optimal range. Maintain 60-70 km/h for better fuel efficiency.`,
        estimatedSavings: {
          fuel: 20
        },
        priority: 'medium'
      });
    }

    // Long distance maintenance
    if (metrics.totalDistance > 200) {
      suggestions.push({
        type: 'maintenance',
        title: 'Schedule Preventive Maintenance',
        description: `Long route of ${Math.round(metrics.totalDistance)} km detected. Consider maintenance check to prevent issues.`,
        estimatedSavings: {},
        priority: 'low'
      });
    }

    return suggestions;
  }

  updateStatus = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const vehicleId = parseInt(req.params.id);
      const { status, fuelLevel, odometerReading, notes } = req.body;

      // Validate status
      const validStatuses = ['idle', 'en-route', 'delivered', 'maintenance', 'delayed', 'emergency'];
      if (!validStatuses.includes(status)) {
        throw new ValidationError('Invalid status value');
      }

      // Check vehicle access
      const [vehicles] = await this.db.execute(
        'SELECT id, assigned_driver_id FROM vehicles WHERE id = ? AND status = "active"',
        [vehicleId]
      );

      const vehicle = (vehicles as any[])[0];
      if (!vehicle) {
        throw new NotFoundError('Vehicle not found or inactive');
      }

      if (req.user?.role === 'driver' && vehicle.assigned_driver_id !== req.user.id) {
        throw new AuthorizationError('Access denied to this vehicle');
      }

      // Insert status update
      await this.db.execute(
        `INSERT INTO vehicle_status_updates (vehicle_id, status, fuel_level, odometer_reading, updated_by, notes)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [vehicleId, status, fuelLevel || null, odometerReading || null, req.user?.id, notes || null]
      );

      // Broadcast status update via WebSocket
      const statusUpdate = {
        vehicleId,
        status,
        fuelLevel,
        timestamp: new Date().toISOString(),
        updatedBy: req.user?.fullName
      };

      socketService.emitToFleetManagers('vehicle_status_update', statusUpdate);

      // Check for alerts
      if (fuelLevel && fuelLevel < 25) {
        // Create low fuel alert
        await this.db.execute(
          `INSERT INTO fleet_alerts (alert_type, vehicle_id, severity, title, message)
           VALUES ('fuel', ?, 'high', 'Low Fuel Alert', 'Vehicle fuel level is below 25%')`,
          [vehicleId]
        );

        socketService.emitToFleetManagers('fleet_alert', {
          type: 'fuel',
          vehicleId,
          severity: 'high',
          message: 'Vehicle fuel level is below 25%'
        });
      }

      logger.info('Vehicle status updated', {
        vehicleId,
        status,
        fuelLevel,
        updatedBy: req.user?.id
      });

      res.json({
        success: true,
        message: 'Status updated successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  getVehicleAlerts = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const vehicleId = parseInt(req.params.id);

      // Check vehicle access
      const [vehicles] = await this.db.execute(
        'SELECT id, assigned_driver_id FROM vehicles WHERE id = ?',
        [vehicleId]
      );

      const vehicle = (vehicles as any[])[0];
      if (!vehicle) {
        throw new NotFoundError('Vehicle not found');
      }

      if (req.user?.role === 'driver' && vehicle.assigned_driver_id !== req.user.id) {
        throw new AuthorizationError('Access denied to this vehicle');
      }

      const [alerts] = await this.db.execute(
        `SELECT id, alert_type, severity, title, message, acknowledged, created_at
         FROM fleet_alerts
         WHERE vehicle_id = ?
         ORDER BY created_at DESC
         LIMIT 50`,
        [vehicleId]
      );

      res.json({
        success: true,
        alerts
      });
    } catch (error) {
      next(error);
    }
  };
}