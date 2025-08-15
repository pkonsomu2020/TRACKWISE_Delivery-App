import { Server } from 'socket.io';
import { getDatabase } from '../config/database';
import { logger } from '../utils/logger';
import { traccarService } from './traccarService';

interface VehicleLocationUpdate {
  vehicleId: string;
  location: {
    latitude: number;
    longitude: number;
    speed: number;
    heading: number;
    timestamp: string;
  };
  status: string;
  fuel?: number;
  batteryLevel?: number;
  engineStatus?: boolean;
}

interface FleetAlert {
  id: string;
  type: string;
  vehicleId: string;
  severity: 'info' | 'warning' | 'critical' | 'emergency';
  title: string;
  message: string;
  location?: {
    latitude: number;
    longitude: number;
  };
  timestamp: string;
}

export class RealtimeService {
  private io: Server | null = null;
  private db: any = null;
  private isRunning = false;

  private getDB() {
    if (!this.db) {
      this.db = getDatabase();
    }
    return this.db;
  }

  setIO(io: Server) {
    this.io = io;
  }

  async startRealtimeProcessing(): Promise<void> {
    if (this.isRunning) {
      logger.warn('Real-time processing already running');
      return;
    }

    try {
      // Start Traccar integration
      await traccarService.startRealtimeTracking();
      
      // Start data processing loops
      this.startLocationProcessing();
      this.startAlertProcessing();
      this.startAnalyticsProcessing();
      
      this.isRunning = true;
      logger.info('Real-time processing started successfully');
    } catch (error) {
      logger.error('Failed to start real-time processing:', error);
      throw error;
    }
  }

  private startLocationProcessing(): void {
    // Process location updates every 2 seconds
    setInterval(async () => {
      try {
        await this.processRecentLocationUpdates();
      } catch (error) {
        logger.error('Location processing error:', error);
      }
    }, 2000);
  }

  private async processRecentLocationUpdates(): Promise<void> {
    try {
      // Get recent GPS locations (last 10 seconds)
      const [locations] = await this.getDB().execute(`
        SELECT 
          v.vehicle_id,
          v.id as vehicle_db_id,
          gl.latitude,
          gl.longitude,
          gl.speed,
          gl.heading,
          gl.timestamp,
          vs.status,
          vs.fuel_level
        FROM gps_locations gl
        JOIN vehicles v ON gl.vehicle_id = v.id
        LEFT JOIN (
          SELECT vehicle_id, status, fuel_level,
                 ROW_NUMBER() OVER (PARTITION BY vehicle_id ORDER BY timestamp DESC) as rn
          FROM vehicle_status_updates
        ) vs ON v.id = vs.vehicle_id AND vs.rn = 1
        WHERE gl.timestamp > DATE_SUB(NOW(), INTERVAL 10 SECOND)
        ORDER BY gl.timestamp DESC
      `);

      const locationUpdates = locations as any[];
      
      for (const location of locationUpdates) {
        const update: VehicleLocationUpdate = {
          vehicleId: location.vehicle_id,
          location: {
            latitude: location.latitude,
            longitude: location.longitude,
            speed: location.speed || 0,
            heading: location.heading || 0,
            timestamp: location.timestamp
          },
          status: location.status || 'unknown',
          fuel: location.fuel_level || 0,
          batteryLevel: undefined, // Not available in current schema
          engineStatus: undefined   // Not available in current schema
        };

        // Broadcast to fleet managers
        this.broadcastToFleetManagers('vehicle_location_update', update);

        // Check for alerts
        await this.checkLocationAlerts(location);
      }
    } catch (error) {
      logger.error('Failed to process location updates:', error);
    }
  }

  private async checkLocationAlerts(location: any): Promise<void> {
    try {
      // Speed violation check
      const speedLimit = 80; // km/h - should be configurable per route
      if (location.speed > speedLimit) {
        await this.createAlert({
          type: 'speed_violation',
          vehicleId: location.vehicle_db_id,
          severity: location.speed > speedLimit * 1.2 ? 'critical' : 'warning',
          title: 'Speed Violation',
          message: `Vehicle ${location.vehicle_id} exceeding speed limit: ${location.speed} km/h`,
          location: {
            latitude: location.latitude,
            longitude: location.longitude
          }
        });
      }

      // Low battery alert - disabled until battery monitoring is implemented
      // if (location.battery_level && location.battery_level < 20) {
      //   await this.createAlert({
      //     type: 'low_battery',
      //     vehicleId: location.vehicle_db_id,
      //     severity: location.battery_level < 10 ? 'critical' : 'warning',
      //     title: 'Low Battery',
      //     message: `Vehicle ${location.vehicle_id} battery level: ${location.battery_level}%`,
      //     location: {
      //       latitude: location.latitude,
      //       longitude: location.longitude
      //     }
      //   });
      // }

      // Fuel theft detection - disabled until fuel monitoring is implemented
      // if (location.fuel_level_raw) {
      //   await this.checkFuelTheft(location);
      // }

    } catch (error) {
      logger.error('Failed to check location alerts:', error);
    }
  }

  private async checkFuelTheft(location: any): Promise<void> {
    // Fuel theft detection disabled until fuel monitoring is implemented
    // This would require fuel level sensors or manual fuel readings
    logger.debug('Fuel theft detection not implemented - requires fuel monitoring sensors');
  }

  private async createAlert(alertData: {
    type: string;
    vehicleId: number;
    severity: 'info' | 'warning' | 'critical' | 'emergency';
    title: string;
    message: string;
    location?: { latitude: number; longitude: number };
  }): Promise<void> {
    try {
      // Insert alert into database
      const [result] = await this.getDB().execute(`
        INSERT INTO realtime_alerts (
          alert_type, vehicle_id, severity, title, message, 
          location_lat, location_lng, additional_data
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        alertData.type,
        alertData.vehicleId,
        alertData.severity,
        alertData.title,
        alertData.message,
        alertData.location?.latitude || null,
        alertData.location?.longitude || null,
        JSON.stringify({ source: 'realtime_processing' })
      ]);

      const alertId = (result as any).insertId;

      // Broadcast alert
      const alert: FleetAlert = {
        id: alertId.toString(),
        type: alertData.type,
        vehicleId: alertData.vehicleId.toString(),
        severity: alertData.severity,
        title: alertData.title,
        message: alertData.message,
        location: alertData.location,
        timestamp: new Date().toISOString()
      };

      this.broadcastToFleetManagers('fleet_alert', alert);
      
      logger.info(`Created alert: ${alertData.title} for vehicle ${alertData.vehicleId}`);
    } catch (error) {
      logger.error('Failed to create alert:', error);
    }
  }

  private startAlertProcessing(): void {
    // Process alerts every 30 seconds
    setInterval(async () => {
      try {
        await this.processUnresolvedAlerts();
      } catch (error) {
        logger.error('Alert processing error:', error);
      }
    }, 30000);
  }

  private async processUnresolvedAlerts(): Promise<void> {
    try {
      // Auto-resolve certain alerts after time periods
      await this.getDB().execute(`
        UPDATE realtime_alerts 
        SET auto_resolved = TRUE, resolved_at = NOW() 
        WHERE alert_type IN ('speed_violation', 'low_battery') 
        AND auto_resolved = FALSE 
        AND created_at < DATE_SUB(NOW(), INTERVAL 5 MINUTE)
      `);

      // Escalate critical alerts that haven't been acknowledged
      const [criticalAlerts] = await this.getDB().execute(`
        SELECT id, alert_type, vehicle_id, title, message, created_at
        FROM realtime_alerts 
        WHERE severity = 'critical' 
        AND auto_resolved = FALSE 
        AND resolved_at IS NULL
        AND created_at < DATE_SUB(NOW(), INTERVAL 10 MINUTE)
      `);

      for (const alert of criticalAlerts as any[]) {
        // Escalate to emergency if not handled
        await this.getDB().execute(
          'UPDATE realtime_alerts SET severity = ? WHERE id = ?',
          ['emergency', alert.id]
        );

        logger.warn(`Escalated alert ${alert.id} to emergency status`);
      }
    } catch (error) {
      logger.error('Failed to process unresolved alerts:', error);
    }
  }

  private startAnalyticsProcessing(): void {
    // Process analytics every 60 seconds
    setInterval(async () => {
      try {
        await this.processDriverBehaviorAnalytics();
        await this.processFuelConsumptionAnalytics();
      } catch (error) {
        logger.error('Analytics processing error:', error);
      }
    }, 60000);
  }

  private async processDriverBehaviorAnalytics(): Promise<void> {
    try {
      // Analyze recent GPS data for driver behavior patterns
      const [recentData] = await this.getDB().execute(`
        SELECT 
          gl.vehicle_id,
          v.assigned_driver_id,
          gl.latitude,
          gl.longitude,
          gl.speed,
          gl.timestamp,
          LAG(gl.speed) OVER (PARTITION BY gl.vehicle_id ORDER BY gl.timestamp) as prev_speed,
          LAG(gl.timestamp) OVER (PARTITION BY gl.vehicle_id ORDER BY gl.timestamp) as prev_timestamp
        FROM gps_locations gl
        JOIN vehicles v ON gl.vehicle_id = v.id
        WHERE gl.timestamp > DATE_SUB(NOW(), INTERVAL 5 MINUTE)
        AND v.assigned_driver_id IS NOT NULL
        ORDER BY gl.vehicle_id, gl.timestamp
      `);

      const behaviorData = recentData as any[];

      for (const data of behaviorData) {
        if (data.prev_speed !== null && data.prev_timestamp) {
          const timeDiff = (new Date(data.timestamp).getTime() - new Date(data.prev_timestamp).getTime()) / 1000;
          const speedDiff = data.speed - data.prev_speed;
          const acceleration = speedDiff / timeDiff;

          // Detect harsh braking (deceleration > 4 m/s²)
          if (acceleration < -4) {
            await this.recordDriverBehaviorEvent({
              vehicleId: data.vehicle_id,
              driverId: data.assigned_driver_id,
              eventType: 'harsh_braking',
              severity: acceleration < -6 ? 'high' : 'medium',
              latitude: data.latitude,
              longitude: data.longitude,
              speedBefore: data.prev_speed,
              speedAfter: data.speed,
              acceleration: acceleration,
              timestamp: data.timestamp
            });
          }

          // Detect rapid acceleration (acceleration > 3 m/s²)
          if (acceleration > 3) {
            await this.recordDriverBehaviorEvent({
              vehicleId: data.vehicle_id,
              driverId: data.assigned_driver_id,
              eventType: 'rapid_acceleration',
              severity: acceleration > 5 ? 'high' : 'medium',
              latitude: data.latitude,
              longitude: data.longitude,
              speedBefore: data.prev_speed,
              speedAfter: data.speed,
              acceleration: acceleration,
              timestamp: data.timestamp
            });
          }
        }
      }
    } catch (error) {
      logger.error('Failed to process driver behavior analytics:', error);
    }
  }

  private async recordDriverBehaviorEvent(event: {
    vehicleId: number;
    driverId: number;
    eventType: string;
    severity: string;
    latitude: number;
    longitude: number;
    speedBefore: number;
    speedAfter: number;
    acceleration: number;
    timestamp: string;
  }): Promise<void> {
    try {
      await this.getDB().execute(`
        INSERT INTO driver_behavior_events (
          vehicle_id, driver_id, event_type, severity, latitude, longitude,
          speed_before, speed_after, acceleration, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        event.vehicleId,
        event.driverId,
        event.eventType,
        event.severity,
        event.latitude,
        event.longitude,
        event.speedBefore,
        event.speedAfter,
        event.acceleration,
        event.timestamp
      ]);

      logger.debug(`Recorded driver behavior event: ${event.eventType} for driver ${event.driverId}`);
    } catch (error) {
      logger.error('Failed to record driver behavior event:', error);
    }
  }

  private async processFuelConsumptionAnalytics(): Promise<void> {
    try {
      // Calculate fuel consumption for recent trips
      // Note: Fuel consumption analytics disabled until fuel monitoring is implemented
      // This would require fuel level sensors or manual fuel readings
      logger.debug('Fuel consumption analytics not implemented - requires fuel monitoring sensors');
      return;
      
      // const [tripData] = await this.getDB().execute(`
      //   SELECT 
      //     ts.id as session_id,
      //     ts.vehicle_id,
      //     ts.session_start,
      //     ts.session_end,
      //     ts.total_distance
      //   FROM tracking_sessions ts
      //   WHERE ts.status = 'completed'
      //   AND ts.session_end > DATE_SUB(NOW(), INTERVAL 1 HOUR)
      //   GROUP BY ts.id
      // `);

      // const trips = tripData as any[];

      // for (const trip of trips) {
      //   const fuelConsumed = trip.fuel_start - trip.fuel_end;
      //   const fuelEfficiency = trip.total_distance / fuelConsumed; // km per liter

      //   if (fuelConsumed > 0 && trip.total_distance > 0) {
      //     await this.getDB().execute(`
      //       INSERT INTO fuel_consumption_logs (
      //         vehicle_id, tracking_session_id, fuel_start, fuel_end,
      //         fuel_consumed, distance_traveled, fuel_efficiency, timestamp
      //       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      //     `, [
      //       trip.vehicle_id,
      //       trip.session_id,
      //       trip.fuel_start,
      //       trip.fuel_end,
      //       fuelConsumed,
      //       trip.total_distance,
      //       fuelEfficiency,
      //       trip.session_end
      //     ]);

      //     logger.debug(`Recorded fuel consumption: ${fuelConsumed}L for ${trip.total_distance}km`);
      //   }
      // }
    } catch (error) {
      logger.error('Failed to process fuel consumption analytics:', error);
    }
  }

  private broadcastToFleetManagers(event: string, data: any): void {
    if (this.io) {
      this.io.to('fleet_managers').emit(event, data);
    }
  }

  async getRealtimeStats(): Promise<any> {
    try {
      const [stats] = await this.getDB().execute(`
        SELECT 
          COUNT(DISTINCT v.id) as total_vehicles,
          COUNT(DISTINCT CASE WHEN gl.timestamp > DATE_SUB(NOW(), INTERVAL 5 MINUTE) THEN v.id END) as active_vehicles,
          COUNT(DISTINCT CASE WHEN ra.severity = 'critical' AND ra.auto_resolved = FALSE THEN ra.id END) as critical_alerts,
          AVG(gl.speed) as avg_speed
        FROM vehicles v
        LEFT JOIN gps_locations gl ON v.id = gl.vehicle_id AND gl.timestamp > DATE_SUB(NOW(), INTERVAL 1 HOUR)
        LEFT JOIN realtime_alerts ra ON v.id = ra.vehicle_id AND ra.created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)
        WHERE v.status = 'active'
      `);

      return (stats as any[])[0];
    } catch (error) {
      logger.error('Failed to get realtime stats:', error);
      return {};
    }
  }

  getIsRunning(): boolean {
    return this.isRunning;
  }
}

export const realtimeService = new RealtimeService();