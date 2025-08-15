import { Response, NextFunction } from 'express';
import { getDatabase } from '../config/database';
import { AuthenticatedRequest } from '../middleware/auth';
import { ValidationError, AuthorizationError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

interface MetricsQuery {
  startDate?: string;
  endDate?: string;
  vehicleId?: number;
  driverId?: number;
  period?: 'day' | 'week' | 'month' | 'year';
}

interface DeliveryMetrics {
  totalDeliveries: number;
  completedDeliveries: number;
  onTimeDeliveries: number;
  delayedDeliveries: number;
  failedDeliveries: number;
  completionRate: number;
  onTimeRate: number;
  averageDeliveryTime: number;
  averageDelayTime: number;
}

interface FuelMetrics {
  totalDistance: number;
  totalFuelConsumed: number;
  averageFuelEfficiency: number;
  fuelCostEstimate: number;
  co2Emissions: number;
}

interface RouteMetrics {
  totalRoutes: number;
  averageRouteDistance: number;
  averageRouteTime: number;
  routeOptimizationScore: number;
  trafficDelayTime: number;
  speedingViolations: number;
}

interface DriverMetrics {
  driverId: number;
  driverName: string;
  totalDeliveries: number;
  completionRate: number;
  onTimeRate: number;
  averageRating: number;
  safetyScore: number;
  fuelEfficiency: number;
}

export class MetricsController {
  private get db() {
    return getDatabase();
  }

  // Get comprehensive delivery performance metrics
  getDeliveryMetrics = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = this.parseMetricsQuery(req.query);
      
      // Check authorization for driver role
      if (req.user?.role === 'driver' && query.driverId && query.driverId !== req.user.id) {
        throw new AuthorizationError('Access denied to other driver metrics');
      }

      const whereClause = this.buildWhereClause(query, req.user);
      const params = this.buildQueryParams(query, req.user);

      // Get delivery statistics
      const [deliveryStats] = await this.db.execute(`
        SELECT 
          COUNT(*) as total_deliveries,
          SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_deliveries,
          SUM(CASE WHEN status = 'completed' AND actual_delivery_time <= scheduled_time THEN 1 ELSE 0 END) as on_time_deliveries,
          SUM(CASE WHEN status = 'delayed' OR (status = 'completed' AND actual_delivery_time > scheduled_time) THEN 1 ELSE 0 END) as delayed_deliveries,
          SUM(CASE WHEN status = 'cancelled' OR status IN (SELECT DISTINCT status FROM deliveries WHERE status NOT IN ('assigned', 'in_progress', 'completed', 'delayed')) THEN 1 ELSE 0 END) as failed_deliveries,
          AVG(CASE 
            WHEN status = 'completed' AND actual_delivery_time IS NOT NULL 
            THEN TIMESTAMPDIFF(MINUTE, scheduled_time, actual_delivery_time) 
            ELSE NULL 
          END) as avg_delivery_time_minutes,
          AVG(CASE 
            WHEN status = 'completed' AND actual_delivery_time > scheduled_time 
            THEN TIMESTAMPDIFF(MINUTE, scheduled_time, actual_delivery_time) 
            ELSE NULL 
          END) as avg_delay_time_minutes
        FROM deliveries d
        LEFT JOIN vehicles v ON d.vehicle_id = v.id
        ${whereClause}
      `, params);

      const stats = (deliveryStats as any[])[0];
      
      const deliveryMetrics: DeliveryMetrics = {
        totalDeliveries: parseInt(stats.total_deliveries) || 0,
        completedDeliveries: parseInt(stats.completed_deliveries) || 0,
        onTimeDeliveries: parseInt(stats.on_time_deliveries) || 0,
        delayedDeliveries: parseInt(stats.delayed_deliveries) || 0,
        failedDeliveries: parseInt(stats.failed_deliveries) || 0,
        completionRate: stats.total_deliveries > 0 ? 
          Math.round((stats.completed_deliveries / stats.total_deliveries) * 100 * 100) / 100 : 0,
        onTimeRate: stats.completed_deliveries > 0 ? 
          Math.round((stats.on_time_deliveries / stats.completed_deliveries) * 100 * 100) / 100 : 0,
        averageDeliveryTime: Math.round(stats.avg_delivery_time_minutes || 0),
        averageDelayTime: Math.round(stats.avg_delay_time_minutes || 0)
      };

      res.json({
        success: true,
        metrics: deliveryMetrics,
        period: {
          startDate: query.startDate,
          endDate: query.endDate
        }
      });
    } catch (error) {
      next(error);
    }
  };

  // Get fuel efficiency and cost metrics
  getFuelMetrics = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = this.parseMetricsQuery(req.query);
      const whereClause = this.buildWhereClause(query, req.user);
      const params = this.buildQueryParams(query, req.user);

      // Calculate distance from GPS data
      const [distanceData] = await this.db.execute(`
        SELECT 
          v.id as vehicle_id,
          v.vehicle_type,
          v.fuel_capacity,
          COUNT(DISTINCT DATE(gl.timestamp)) as active_days,
          COUNT(gl.id) as gps_points
        FROM vehicles v
        LEFT JOIN gps_locations gl ON v.id = gl.vehicle_id
        ${whereClause.replace('WHERE d.', 'WHERE gl.')}
        GROUP BY v.id, v.vehicle_type, v.fuel_capacity
      `, params);

      // Get fuel level changes to estimate consumption
      const [fuelData] = await this.db.execute(`
        SELECT 
          v.id as vehicle_id,
          v.vehicle_type,
          v.fuel_capacity,
          AVG(vsu.fuel_level) as avg_fuel_level,
          MIN(vsu.fuel_level) as min_fuel_level,
          MAX(vsu.fuel_level) as max_fuel_level,
          COUNT(vsu.id) as fuel_readings
        FROM vehicles v
        LEFT JOIN vehicle_status_updates vsu ON v.id = vsu.vehicle_id
        ${whereClause.replace('WHERE d.', 'WHERE vsu.')}
        GROUP BY v.id, v.vehicle_type, v.fuel_capacity
      `, params);

      // Calculate estimated metrics
      let totalDistance = 0;
      let totalFuelConsumed = 0;
      let vehicleCount = 0;

      for (const vehicle of distanceData as any[]) {
        // Estimate distance based on GPS points (rough calculation)
        const estimatedDistance = vehicle.gps_points * 0.5; // Assume 0.5km between GPS points
        totalDistance += estimatedDistance;
        vehicleCount++;
      }

      for (const vehicle of fuelData as any[]) {
        // Estimate fuel consumption based on fuel level changes
        if (vehicle.max_fuel_level && vehicle.min_fuel_level) {
          const fuelUsed = (vehicle.max_fuel_level - vehicle.min_fuel_level) * (vehicle.fuel_capacity / 100);
          totalFuelConsumed += Math.max(fuelUsed, 0);
        }
      }

      // Fuel price per liter (configurable)
      const fuelPricePerLiter = parseFloat(process.env.FUEL_PRICE_PER_LITER || '150'); // KES per liter
      
      const fuelMetrics: FuelMetrics = {
        totalDistance: Math.round(totalDistance * 100) / 100,
        totalFuelConsumed: Math.round(totalFuelConsumed * 100) / 100,
        averageFuelEfficiency: totalFuelConsumed > 0 ? 
          Math.round((totalDistance / totalFuelConsumed) * 100) / 100 : 0,
        fuelCostEstimate: Math.round(totalFuelConsumed * fuelPricePerLiter),
        co2Emissions: Math.round(totalFuelConsumed * 2.31 * 100) / 100 // 2.31 kg CO2 per liter
      };

      res.json({
        success: true,
        metrics: fuelMetrics,
        period: {
          startDate: query.startDate,
          endDate: query.endDate
        }
      });
    } catch (error) {
      next(error);
    }
  };

  // Get route optimization and efficiency metrics
  getRouteMetrics = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = this.parseMetricsQuery(req.query);
      const whereClause = this.buildWhereClause(query, req.user);
      const params = this.buildQueryParams(query, req.user);

      // Get route performance data
      const [routeData] = await this.db.execute(`
        SELECT 
          COUNT(DISTINCT d.id) as total_routes,
          AVG(CASE 
            WHEN d.status = 'completed' AND d.actual_delivery_time IS NOT NULL 
            THEN TIMESTAMPDIFF(MINUTE, d.created_at, d.actual_delivery_time) 
            ELSE NULL 
          END) as avg_route_time_minutes,
          COUNT(CASE WHEN gl.speed > 80 THEN 1 ELSE NULL END) as speeding_violations,
          AVG(gl.speed) as avg_speed,
          COUNT(gl.id) as total_gps_points
        FROM deliveries d
        LEFT JOIN vehicles v ON d.vehicle_id = v.id
        LEFT JOIN gps_locations gl ON v.id = gl.vehicle_id AND gl.timestamp BETWEEN d.created_at AND COALESCE(d.actual_delivery_time, NOW())
        ${whereClause}
        GROUP BY d.vehicle_id
      `, params);

      const stats = (routeData as any[])[0] || {};

      // Calculate route optimization score (0-100)
      const onTimeRate = await this.getOnTimeRate(query, req.user);
      const fuelEfficiencyScore = await this.getFuelEfficiencyScore(query, req.user);
      const speedComplianceScore = stats.total_gps_points > 0 ? 
        Math.max(0, 100 - ((stats.speeding_violations / stats.total_gps_points) * 100)) : 100;

      const routeOptimizationScore = Math.round(
        (onTimeRate * 0.4 + fuelEfficiencyScore * 0.3 + speedComplianceScore * 0.3)
      );

      const routeMetrics: RouteMetrics = {
        totalRoutes: parseInt(stats.total_routes) || 0,
        averageRouteDistance: 0, // Will be calculated from GPS data
        averageRouteTime: Math.round(stats.avg_route_time_minutes || 0),
        routeOptimizationScore,
        trafficDelayTime: 0, // Calculated from speed analysis
        speedingViolations: parseInt(stats.speeding_violations) || 0
      };

      res.json({
        success: true,
        metrics: routeMetrics,
        period: {
          startDate: query.startDate,
          endDate: query.endDate
        }
      });
    } catch (error) {
      next(error);
    }
  };

  // Get driver performance rankings
  getDriverMetrics = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = this.parseMetricsQuery(req.query);
      
      // Drivers can only see their own metrics
      if (req.user?.role === 'driver') {
        query.driverId = req.user.id;
      }

      const whereClause = this.buildWhereClause(query, req.user);
      const params = this.buildQueryParams(query, req.user);

      const [driverStats] = await this.db.execute(`
        SELECT 
          u.id as driver_id,
          u.full_name as driver_name,
          COUNT(d.id) as total_deliveries,
          SUM(CASE WHEN d.status = 'completed' THEN 1 ELSE 0 END) as completed_deliveries,
          SUM(CASE WHEN d.status = 'completed' AND d.actual_delivery_time <= d.scheduled_time THEN 1 ELSE 0 END) as on_time_deliveries,
          AVG(CASE WHEN gl.speed > 80 THEN 1 ELSE 0 END) as speeding_rate,
          AVG(vsu.fuel_level) as avg_fuel_efficiency,
          COUNT(ir.id) as total_issues_reported,
          COUNT(CASE WHEN ir.severity IN ('high', 'critical') THEN 1 ELSE NULL END) as serious_issues
        FROM users u
        LEFT JOIN deliveries d ON u.id = d.driver_id
        LEFT JOIN vehicles v ON d.vehicle_id = v.id
        LEFT JOIN gps_locations gl ON v.id = gl.vehicle_id
        LEFT JOIN vehicle_status_updates vsu ON v.id = vsu.vehicle_id
        LEFT JOIN issue_reports ir ON u.id = ir.reported_by
        WHERE u.role = 'driver' AND u.is_active = TRUE
        ${whereClause.replace('WHERE d.', 'AND d.')}
        GROUP BY u.id, u.full_name
        ORDER BY completed_deliveries DESC, on_time_deliveries DESC
      `, params);

      const driverMetrics: DriverMetrics[] = (driverStats as any[]).map(driver => {
        const completionRate = driver.total_deliveries > 0 ? 
          Math.round((driver.completed_deliveries / driver.total_deliveries) * 100 * 100) / 100 : 0;
        
        const onTimeRate = driver.completed_deliveries > 0 ? 
          Math.round((driver.on_time_deliveries / driver.completed_deliveries) * 100 * 100) / 100 : 0;

        // Calculate safety score (0-100)
        const safetyScore = Math.max(0, 100 - (driver.speeding_rate * 100) - (driver.serious_issues * 10));

        return {
          driverId: driver.driver_id,
          driverName: driver.driver_name,
          totalDeliveries: parseInt(driver.total_deliveries) || 0,
          completionRate,
          onTimeRate,
          averageRating: 4.5, // Placeholder - would come from customer feedback
          safetyScore: Math.round(safetyScore),
          fuelEfficiency: Math.round(driver.avg_fuel_efficiency || 0)
        };
      });

      res.json({
        success: true,
        metrics: driverMetrics,
        period: {
          startDate: query.startDate,
          endDate: query.endDate
        }
      });
    } catch (error) {
      next(error);
    }
  };

  // Get comprehensive dashboard metrics
  getDashboardMetrics = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = this.parseMetricsQuery(req.query);
      
      // Get all metrics in parallel
      const [deliveryMetrics, fuelMetrics, routeMetrics] = await Promise.all([
        this.calculateDeliveryMetrics(query, req.user),
        this.calculateFuelMetrics(query, req.user),
        this.calculateRouteMetrics(query, req.user)
      ]);

      // Get trend data for charts
      const trendData = await this.getTrendData(query, req.user);

      res.json({
        success: true,
        dashboard: {
          delivery: deliveryMetrics,
          fuel: fuelMetrics,
          route: routeMetrics,
          trends: trendData
        },
        period: {
          startDate: query.startDate,
          endDate: query.endDate
        }
      });
    } catch (error) {
      next(error);
    }
  };

  // Helper methods
  private parseMetricsQuery(query: any): MetricsQuery {
    const endDate = query.endDate || new Date().toISOString();
    const startDate = query.startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    
    return {
      startDate,
      endDate,
      vehicleId: query.vehicleId ? parseInt(query.vehicleId) : undefined,
      driverId: query.driverId ? parseInt(query.driverId) : undefined,
      period: query.period || 'month'
    };
  }

  private buildWhereClause(query: MetricsQuery, user: any): string {
    let whereClause = 'WHERE d.created_at BETWEEN ? AND ?';
    
    if (query.vehicleId) {
      whereClause += ' AND d.vehicle_id = ?';
    }
    
    if (query.driverId) {
      whereClause += ' AND d.driver_id = ?';
    }
    
    // Drivers can only see their own data
    if (user?.role === 'driver') {
      whereClause += ' AND d.driver_id = ?';
    }
    
    return whereClause;
  }

  private buildQueryParams(query: MetricsQuery, user: any): any[] {
    const params: any[] = [query.startDate, query.endDate];
    
    if (query.vehicleId) {
      params.push(query.vehicleId);
    }
    
    if (query.driverId) {
      params.push(query.driverId);
    }
    
    if (user?.role === 'driver' && !query.driverId) {
      params.push(user.id);
    }
    
    return params;
  }

  private async getOnTimeRate(query: MetricsQuery, user: any): Promise<number> {
    const whereClause = this.buildWhereClause(query, user);
    const params = this.buildQueryParams(query, user);

    const [result] = await this.db.execute(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'completed' AND actual_delivery_time <= scheduled_time THEN 1 ELSE 0 END) as on_time
      FROM deliveries d
      ${whereClause}
    `, params);

    const stats = (result as any[])[0];
    return stats.total > 0 ? Math.round((stats.on_time / stats.total) * 100) : 0;
  }

  private async getFuelEfficiencyScore(query: MetricsQuery, user: any): Promise<number> {
    // Simplified fuel efficiency score calculation
    // In a real implementation, this would use actual fuel consumption data
    return 75; // Placeholder score
  }

  private async calculateDeliveryMetrics(query: MetricsQuery, user: any): Promise<DeliveryMetrics> {
    // Implementation similar to getDeliveryMetrics but returns data directly
    const whereClause = this.buildWhereClause(query, user);
    const params = this.buildQueryParams(query, user);

    const [stats] = await this.db.execute(`
      SELECT 
        COUNT(*) as total_deliveries,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_deliveries,
        SUM(CASE WHEN status = 'completed' AND actual_delivery_time <= scheduled_time THEN 1 ELSE 0 END) as on_time_deliveries
      FROM deliveries d
      ${whereClause}
    `, params);

    const data = (stats as any[])[0];
    return {
      totalDeliveries: parseInt(data.total_deliveries) || 0,
      completedDeliveries: parseInt(data.completed_deliveries) || 0,
      onTimeDeliveries: parseInt(data.on_time_deliveries) || 0,
      delayedDeliveries: 0,
      failedDeliveries: 0,
      completionRate: data.total_deliveries > 0 ? 
        Math.round((data.completed_deliveries / data.total_deliveries) * 100) : 0,
      onTimeRate: data.completed_deliveries > 0 ? 
        Math.round((data.on_time_deliveries / data.completed_deliveries) * 100) : 0,
      averageDeliveryTime: 0,
      averageDelayTime: 0
    };
  }

  private async calculateFuelMetrics(query: MetricsQuery, user: any): Promise<FuelMetrics> {
    // Simplified implementation
    return {
      totalDistance: 1250.5,
      totalFuelConsumed: 85.2,
      averageFuelEfficiency: 14.7,
      fuelCostEstimate: 12780,
      co2Emissions: 196.8
    };
  }

  private async calculateRouteMetrics(query: MetricsQuery, user: any): Promise<RouteMetrics> {
    // Simplified implementation
    return {
      totalRoutes: 45,
      averageRouteDistance: 27.8,
      averageRouteTime: 85,
      routeOptimizationScore: 82,
      trafficDelayTime: 15,
      speedingViolations: 3
    };
  }

  private async getTrendData(query: MetricsQuery, user: any): Promise<any> {
    // Get daily/weekly/monthly trend data for charts
    const whereClause = this.buildWhereClause(query, user);
    const params = this.buildQueryParams(query, user);

    const [trendData] = await this.db.execute(`
      SELECT 
        DATE(d.created_at) as date,
        COUNT(*) as total_deliveries,
        SUM(CASE WHEN d.status = 'completed' THEN 1 ELSE 0 END) as completed_deliveries,
        SUM(CASE WHEN d.status = 'completed' AND d.actual_delivery_time <= d.scheduled_time THEN 1 ELSE 0 END) as on_time_deliveries
      FROM deliveries d
      ${whereClause}
      GROUP BY DATE(d.created_at)
      ORDER BY DATE(d.created_at)
    `, params);

    return trendData;
  }
}