import { Response, NextFunction } from 'express';
import { getDatabase } from '../config/database';
import { AuthenticatedRequest } from '../middleware/auth';
import { ValidationError, NotFoundError, AuthorizationError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';
import { realtimeService } from '../services/realtimeService';
import { traccarService } from '../services/traccarService';

export class RealtimeController {
  private get db() {
    return getDatabase();
  }

  getRealtimeStats = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const stats = await realtimeService.getRealtimeStats();
      
      // Get additional stats from database
      const [alertStats] = await this.db.execute(`
        SELECT 
          COUNT(*) as total_alerts,
          COUNT(CASE WHEN severity = 'critical' THEN 1 END) as critical_alerts,
          COUNT(CASE WHEN auto_resolved = FALSE AND resolved_at IS NULL THEN 1 END) as unresolved_alerts
        FROM realtime_alerts 
        WHERE created_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)
      `);

      const [behaviorStats] = await this.db.execute(`
        SELECT 
          COUNT(*) as total_events,
          COUNT(CASE WHEN severity = 'high' THEN 1 END) as high_severity_events,
          event_type,
          COUNT(*) as event_count
        FROM driver_behavior_events 
        WHERE timestamp > DATE_SUB(NOW(), INTERVAL 24 HOUR)
        GROUP BY event_type
        ORDER BY event_count DESC
        LIMIT 5
      `);

      res.json({
        success: true,
        stats: {
          ...stats,
          alerts: (alertStats as any[])[0],
          driverBehavior: behaviorStats,
          traccarConnected: traccarService.isConnectionHealthy(),
          realtimeProcessing: realtimeService.getIsRunning()
        }
      });
    } catch (error) {
      next(error);
    }
  };

  getRecentAlerts = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const severity = req.query.severity as string;

      let whereClause = 'WHERE ra.created_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)';
      const params: any[] = [];

      if (severity) {
        whereClause += ' AND ra.severity = ?';
        params.push(severity);
      }

      // Drivers can only see alerts for their vehicles
      if (req.user?.role === 'driver') {
        whereClause += ' AND v.assigned_driver_id = ?';
        params.push(req.user.id);
      }

      const [alerts] = await this.db.execute(`
        SELECT 
          ra.*,
          v.vehicle_id,
          v.name as vehicle_name,
          u.full_name as acknowledged_by_name
        FROM realtime_alerts ra
        LEFT JOIN vehicles v ON ra.vehicle_id = v.id
        LEFT JOIN users u ON ra.resolved_by = u.id
        ${whereClause}
        ORDER BY ra.created_at DESC
        LIMIT ?
      `, [...params, limit]);

      res.json({
        success: true,
        alerts
      });
    } catch (error) {
      next(error);
    }
  };

  acknowledgeAlert = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const alertId = parseInt(req.params.id);
      const { notes } = req.body;

      // Check if alert exists
      const [alerts] = await this.db.execute(
        'SELECT id FROM realtime_alerts WHERE id = ?',
        [alertId]
      );

      if ((alerts as any[]).length === 0) {
        throw new NotFoundError('Alert not found');
      }

      // Acknowledge alert
      await this.db.execute(
        'UPDATE realtime_alerts SET auto_resolved = TRUE, resolved_at = NOW(), resolved_by = ?, resolution_notes = ? WHERE id = ?',
        [req.user?.id, notes || null, alertId]
      );

      logger.info('Alert acknowledged', {
        alertId,
        acknowledgedBy: req.user?.id
      });

      res.json({
        success: true,
        message: 'Alert acknowledged successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  getActiveVehicles = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const [vehicles] = await this.db.execute(`
        SELECT 
          v.id,
          v.vehicle_id,
          v.name,
          v.vehicle_type,
          u.full_name as driver_name,
          gl.latitude,
          gl.longitude,
          gl.speed,
          gl.heading,
          gl.timestamp as last_update,
          gl.battery_level,
          gl.engine_status,
          vs.status,
          vs.fuel_level
        FROM vehicles v
        LEFT JOIN users u ON v.assigned_driver_id = u.id
        LEFT JOIN (
          SELECT vehicle_id, latitude, longitude, speed, heading, timestamp, battery_level, engine_status,
                 ROW_NUMBER() OVER (PARTITION BY vehicle_id ORDER BY timestamp DESC) as rn
          FROM gps_locations
          WHERE timestamp > DATE_SUB(NOW(), INTERVAL 10 MINUTE)
        ) gl ON v.id = gl.vehicle_id AND gl.rn = 1
        LEFT JOIN (
          SELECT vehicle_id, status, fuel_level,
                 ROW_NUMBER() OVER (PARTITION BY vehicle_id ORDER BY timestamp DESC) as rn
          FROM vehicle_status_updates
        ) vs ON v.id = vs.vehicle_id AND vs.rn = 1
        WHERE v.status = 'active'
        AND gl.latitude IS NOT NULL
        ORDER BY gl.timestamp DESC
      `);

      res.json({
        success: true,
        vehicles
      });
    } catch (error) {
      next(error);
    }
  };

  getTrackingSessions = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const [sessions] = await this.db.execute(`
        SELECT 
          ts.*,
          v.vehicle_id,
          v.name as vehicle_name,
          u.full_name as driver_name
        FROM tracking_sessions ts
        JOIN vehicles v ON ts.vehicle_id = v.id
        LEFT JOIN users u ON v.assigned_driver_id = u.id
        WHERE ts.status = 'active'
        ORDER BY ts.session_start DESC
      `);

      res.json({
        success: true,
        sessions
      });
    } catch (error) {
      next(error);
    }
  };

  createGeofence = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { name, description, centerLat, centerLng, radius, vehicleIds } = req.body;

      // Create geofence in database
      const [result] = await this.db.execute(`
        INSERT INTO geofences (name, description, fence_type, center_lat, center_lng, radius, created_by)
        VALUES (?, ?, 'circular', ?, ?, ?, ?)
      `, [name, description, centerLat, centerLng, radius, req.user?.id]);

      const geofenceId = (result as any).insertId;

      // Assign to vehicles
      if (vehicleIds && vehicleIds.length > 0) {
        for (const vehicleId of vehicleIds) {
          await this.db.execute(
            'INSERT INTO vehicle_geofences (vehicle_id, geofence_id) VALUES (?, ?)',
            [vehicleId, geofenceId]
          );
        }
      }

      // Create geofence in Traccar
      try {
        await traccarService.createGeofence(name, centerLat, centerLng, radius);
      } catch (error) {
        logger.warn('Failed to create geofence in Traccar:', error);
      }

      logger.info('Geofence created', {
        geofenceId,
        name,
        createdBy: req.user?.id
      });

      res.status(201).json({
        success: true,
        message: 'Geofence created successfully',
        geofenceId
      });
    } catch (error) {
      next(error);
    }
  };

  getGeofences = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const [geofences] = await this.db.execute(`
        SELECT 
          g.*,
          u.full_name as created_by_name,
          COUNT(vg.vehicle_id) as assigned_vehicles
        FROM geofences g
        LEFT JOIN users u ON g.created_by = u.id
        LEFT JOIN vehicle_geofences vg ON g.id = vg.geofence_id AND vg.is_active = TRUE
        WHERE g.is_active = TRUE
        GROUP BY g.id
        ORDER BY g.created_at DESC
      `);

      res.json({
        success: true,
        geofences
      });
    } catch (error) {
      next(error);
    }
  };

  getDriverBehavior = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const driverId = parseInt(req.params.driverId);
      const days = parseInt(req.query.days as string) || 7;

      // Check access permissions
      if (req.user?.role === 'driver' && req.user.id !== driverId) {
        throw new AuthorizationError('Access denied to this driver data');
      }

      const [behaviorEvents] = await this.db.execute(`
        SELECT 
          event_type,
          severity,
          COUNT(*) as event_count,
          AVG(acceleration) as avg_acceleration,
          MAX(speed_before) as max_speed,
          DATE(timestamp) as event_date
        FROM driver_behavior_events
        WHERE driver_id = ?
        AND timestamp > DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY event_type, severity, DATE(timestamp)
        ORDER BY timestamp DESC
      `, [driverId, days]);

      const [summary] = await this.db.execute(`
        SELECT 
          COUNT(*) as total_events,
          COUNT(CASE WHEN severity = 'high' THEN 1 END) as high_severity_events,
          AVG(CASE WHEN event_type = 'harsh_braking' THEN ABS(acceleration) END) as avg_braking_force,
          AVG(CASE WHEN event_type = 'rapid_acceleration' THEN acceleration END) as avg_acceleration_force
        FROM driver_behavior_events
        WHERE driver_id = ?
        AND timestamp > DATE_SUB(NOW(), INTERVAL ? DAY)
      `, [driverId, days]);

      res.json({
        success: true,
        driverId,
        period: `${days} days`,
        summary: (summary as any[])[0],
        events: behaviorEvents
      });
    } catch (error) {
      next(error);
    }
  };

  getFuelAnalytics = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const vehicleId = parseInt(req.params.vehicleId);
      const days = parseInt(req.query.days as string) || 7;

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

      const [fuelData] = await this.db.execute(`
        SELECT 
          DATE(timestamp) as date,
          SUM(fuel_consumed) as daily_consumption,
          SUM(distance_traveled) as daily_distance,
          AVG(fuel_efficiency) as avg_efficiency,
          COUNT(*) as trip_count
        FROM fuel_consumption_logs
        WHERE vehicle_id = ?
        AND timestamp > DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY DATE(timestamp)
        ORDER BY date DESC
      `, [vehicleId, days]);

      const [summary] = await this.db.execute(`
        SELECT 
          SUM(fuel_consumed) as total_fuel,
          SUM(distance_traveled) as total_distance,
          AVG(fuel_efficiency) as avg_efficiency,
          COUNT(*) as total_trips
        FROM fuel_consumption_logs
        WHERE vehicle_id = ?
        AND timestamp > DATE_SUB(NOW(), INTERVAL ? DAY)
      `, [vehicleId, days]);

      res.json({
        success: true,
        vehicleId,
        period: `${days} days`,
        summary: (summary as any[])[0],
        dailyData: fuelData
      });
    } catch (error) {
      next(error);
    }
  };

  syncWithTraccar = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      await traccarService.syncDevicesWithVehicles();
      
      logger.info('Traccar sync completed', {
        initiatedBy: req.user?.id
      });

      res.json({
        success: true,
        message: 'Traccar synchronization completed'
      });
    } catch (error) {
      next(error);
    }
  };

  getTraccarStatus = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const isHealthy = traccarService.isConnectionHealthy();
      let serverInfo = null;

      if (isHealthy) {
        try {
          serverInfo = await traccarService.getServerInfo();
        } catch (error) {
          logger.warn('Failed to get Traccar server info:', error);
        }
      }

      res.json({
        success: true,
        status: {
          connected: isHealthy,
          serverInfo,
          realtimeProcessing: realtimeService.getIsRunning()
        }
      });
    } catch (error) {
      next(error);
    }
  };
}