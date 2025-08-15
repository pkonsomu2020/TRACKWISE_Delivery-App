// src/services/performanceMonitoringService.ts
import { getDatabase } from '../config/database';
import { socketService } from './socketService';
import { logger } from '../utils/logger';

interface PerformanceAlert {
  type: 'delivery_delay' | 'fuel_low' | 'efficiency_drop' | 'target_missed';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  data: any;
  timestamp: string;
}

interface PerformanceThreshold {
  metric: string;
  threshold: number;
  operator: 'gt' | 'lt' | 'eq';
  alertLevel: 'warning' | 'critical';
}

export class PerformanceMonitoringService {
  private monitoringInterval: NodeJS.Timeout | null = null;
  private isMonitoring = false;

  // Default performance thresholds
  private thresholds: PerformanceThreshold[] = [
    { metric: 'on_time_rate', threshold: 85, operator: 'lt', alertLevel: 'warning' },
    { metric: 'on_time_rate', threshold: 70, operator: 'lt', alertLevel: 'critical' },
    { metric: 'completion_rate', threshold: 90, operator: 'lt', alertLevel: 'warning' },
    { metric: 'completion_rate', threshold: 80, operator: 'lt', alertLevel: 'critical' },
    { metric: 'fuel_level', threshold: 25, operator: 'lt', alertLevel: 'warning' },
    { metric: 'fuel_level', threshold: 15, operator: 'lt', alertLevel: 'critical' },
    { metric: 'average_delay', threshold: 30, operator: 'gt', alertLevel: 'warning' },
    { metric: 'average_delay', threshold: 60, operator: 'gt', alertLevel: 'critical' }
  ];

  /**
   * Get the database pool safely
   */
  private getDb() {
    return getDatabase();
  }

  /**
   * Start performance monitoring
   */
  startMonitoring(intervalMinutes: number = 5): void {
    if (this.isMonitoring) {
      logger.warn('Performance monitoring is already running');
      return;
    }

    this.isMonitoring = true;
    logger.info('Starting performance monitoring', { intervalMinutes });

    // Run initial check
    this.performMonitoringCheck();

    // Set up recurring monitoring
    this.monitoringInterval = setInterval(() => {
      this.performMonitoringCheck();
    }, intervalMinutes * 60 * 1000);
  }

  /**
   * Stop performance monitoring
   */
  stopMonitoring(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
    this.isMonitoring = false;
    logger.info('Performance monitoring stopped');
  }

  /**
   * Perform comprehensive monitoring check
   */
  private async performMonitoringCheck(): Promise<void> {
    try {
      logger.debug('Performing performance monitoring check');

      const [
        deliveryPerformance,
        fuelLevels,
        delayAnalysis,
        issueAnalysis
      ] = await Promise.all([
        this.checkDeliveryPerformance(),
        this.checkFuelLevels(),
        this.checkDelayPatterns(),
        this.checkIssuePatterns()
      ]);

      // Process alerts
      const alerts: PerformanceAlert[] = [
        ...deliveryPerformance,
        ...fuelLevels,
        ...delayAnalysis,
        ...issueAnalysis
      ];

      // Send alerts to fleet managers
      if (alerts.length > 0) {
        this.sendPerformanceAlerts(alerts);
      }

      // Update performance dashboard
      this.updatePerformanceDashboard();

    } catch (error) {
      logger.error('Error in performance monitoring check:', error);
    }
  }

  /**
   * Check delivery performance metrics
   */
  private async checkDeliveryPerformance(): Promise<PerformanceAlert[]> {
    const db = this.getDb();
    const alerts: PerformanceAlert[] = [];
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    try {
      const [performanceData] = await db.execute(`
        SELECT 
          COUNT(d.id) as total_deliveries,
          SUM(CASE WHEN d.status = 'completed' THEN 1 ELSE 0 END) as completed_deliveries,
          SUM(CASE WHEN d.status = 'completed' AND d.actual_delivery_time <= d.scheduled_time THEN 1 ELSE 0 END) as on_time_deliveries,
          AVG(CASE 
            WHEN d.status = 'completed' AND d.actual_delivery_time > d.scheduled_time 
            THEN TIMESTAMPDIFF(MINUTE, d.scheduled_time, d.actual_delivery_time) 
            ELSE NULL 
          END) as avg_delay_minutes
        FROM deliveries d
        WHERE d.created_at >= ?
      `, [oneDayAgo.toISOString()]);

      const perf = (performanceData as any[])[0];
      
      if (perf.total_deliveries > 0) {
        const completionRate = (perf.completed_deliveries / perf.total_deliveries) * 100;
        const onTimeRate = perf.completed_deliveries > 0 ? 
          (perf.on_time_deliveries / perf.completed_deliveries) * 100 : 0;

        // Check completion rate thresholds
        this.thresholds
          .filter(t => t.metric === 'completion_rate')
          .forEach(threshold => {
            if (this.checkThreshold(completionRate, threshold)) {
              alerts.push({
                type: 'target_missed',
                severity: threshold.alertLevel === 'critical' ? 'critical' : 'medium',
                message: `Delivery completion rate (${completionRate.toFixed(1)}%) is below target (${threshold.threshold}%)`,
                data: { completionRate, threshold: threshold.threshold },
                timestamp: now.toISOString()
              });
            }
          });

        // Check on-time rate thresholds
        this.thresholds
          .filter(t => t.metric === 'on_time_rate')
          .forEach(threshold => {
            if (this.checkThreshold(onTimeRate, threshold)) {
              alerts.push({
                type: 'target_missed',
                severity: threshold.alertLevel === 'critical' ? 'critical' : 'medium',
                message: `On-time delivery rate (${onTimeRate.toFixed(1)}%) is below target (${threshold.threshold}%)`,
                data: { onTimeRate, threshold: threshold.threshold },
                timestamp: now.toISOString()
              });
            }
          });

        // Check average delay
        if (perf.avg_delay_minutes) {
          this.thresholds
            .filter(t => t.metric === 'average_delay')
            .forEach(threshold => {
              if (this.checkThreshold(perf.avg_delay_minutes, threshold)) {
                alerts.push({
                  type: 'delivery_delay',
                  severity: threshold.alertLevel === 'critical' ? 'high' : 'medium',
                  message: `Average delivery delay (${Math.round(perf.avg_delay_minutes)} minutes) exceeds threshold (${threshold.threshold} minutes)`,
                  data: { averageDelay: perf.avg_delay_minutes, threshold: threshold.threshold },
                  timestamp: now.toISOString()
                });
              }
            });
        }
      }
    } catch (error) {
      logger.error('Error checking delivery performance:', error);
    }

    return alerts;
  }

  /**
   * Check fuel levels across fleet
   */
  private async checkFuelLevels(): Promise<PerformanceAlert[]> {
    const db = this.getDb();
    const alerts: PerformanceAlert[] = [];

    try {
      const [fuelData] = await db.execute(`
        SELECT 
          v.id,
          v.name,
          v.registration_number,
          vsu.fuel_level,
          vsu.timestamp,
          u.full_name as driver_name
        FROM vehicles v
        LEFT JOIN (
          SELECT vehicle_id, fuel_level, timestamp,
                 ROW_NUMBER() OVER (PARTITION BY vehicle_id ORDER BY timestamp DESC) as rn
          FROM vehicle_status_updates
          WHERE fuel_level IS NOT NULL
        ) vsu ON v.id = vsu.vehicle_id AND vsu.rn = 1
        LEFT JOIN users u ON v.assigned_driver_id = u.id
        WHERE v.status = 'active' AND vsu.fuel_level IS NOT NULL
      `);

      const vehicles = fuelData as any[];
      
      vehicles.forEach(vehicle => {
        this.thresholds
          .filter(t => t.metric === 'fuel_level')
          .forEach(threshold => {
            if (this.checkThreshold(vehicle.fuel_level, threshold)) {
              alerts.push({
                type: 'fuel_low',
                severity: threshold.alertLevel === 'critical' ? 'critical' : 'medium',
                message: `${vehicle.name} (${vehicle.registration_number}) has low fuel: ${vehicle.fuel_level}%`,
                data: { 
                  vehicleId: vehicle.id,
                  vehicleName: vehicle.name,
                  fuelLevel: vehicle.fuel_level,
                  driverName: vehicle.driver_name,
                  threshold: threshold.threshold
                },
                timestamp: new Date().toISOString()
              });
            }
          });
      });
    } catch (error) {
      logger.error('Error checking fuel levels:', error);
    }

    return alerts;
  }

  /**
   * Check delay patterns
   */
  private async checkDelayPatterns(): Promise<PerformanceAlert[]> {
    const db = this.getDb();
    const alerts: PerformanceAlert[] = [];
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    try {
      const [delayedDeliveries] = await db.execute(`
        SELECT 
          d.id,
          d.delivery_id,
          d.customer_name,
          d.scheduled_time,
          v.name as vehicle_name,
          u.full_name as driver_name,
          TIMESTAMPDIFF(MINUTE, d.scheduled_time, NOW()) as delay_minutes
        FROM deliveries d
        LEFT JOIN vehicles v ON d.vehicle_id = v.id
        LEFT JOIN users u ON d.driver_id = u.id
        WHERE d.status IN ('assigned', 'in_progress') 
        AND d.scheduled_time < NOW()
        AND d.scheduled_time >= ?
      `, [oneHourAgo.toISOString()]);

      const delayed = delayedDeliveries as any[];
      
      delayed.forEach(delivery => {
        if (delivery.delay_minutes > 30) {
          alerts.push({
            type: 'delivery_delay',
            severity: delivery.delay_minutes > 60 ? 'high' : 'medium',
            message: `Delivery ${delivery.delivery_id} is ${delivery.delay_minutes} minutes overdue`,
            data: {
              deliveryId: delivery.delivery_id,
              customerName: delivery.customer_name,
              delayMinutes: delivery.delay_minutes,
              vehicleName: delivery.vehicle_name,
              driverName: delivery.driver_name
            },
            timestamp: now.toISOString()
          });
        }
      });
    } catch (error) {
      logger.error('Error checking delay patterns:', error);
    }

    return alerts;
  }

  /**
   * Check issue patterns
   */
  private async checkIssuePatterns(): Promise<PerformanceAlert[]> {
    const db = this.getDb();
    const alerts: PerformanceAlert[] = [];
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    try {
      const [criticalIssues] = await db.execute(`
        SELECT 
          ir.id,
          ir.title,
          ir.issue_type,
          ir.severity,
          v.name as vehicle_name,
          u.full_name as reporter_name
        FROM issue_reports ir
        LEFT JOIN vehicles v ON ir.vehicle_id = v.id
        LEFT JOIN users u ON ir.reported_by = u.id
        WHERE ir.created_at >= ? 
        AND ir.severity IN ('high', 'critical')
        AND ir.status = 'open'
      `, [oneHourAgo.toISOString()]);

      const issues = criticalIssues as any[];
      
      issues.forEach(issue => {
        alerts.push({
          type: 'efficiency_drop',
          severity: issue.severity === 'critical' ? 'critical' : 'high',
          message: `Critical issue reported: ${issue.title}`,
          data: {
            issueId: issue.id,
            issueType: issue.issue_type,
            vehicleName: issue.vehicle_name,
            reporterName: issue.reporter_name
          },
          timestamp: now.toISOString()
        });
      });
    } catch (error) {
      logger.error('Error checking issue patterns:', error);
    }

    return alerts;
  }

  /**
   * Send performance alerts to fleet managers
   */
  private sendPerformanceAlerts(alerts: PerformanceAlert[]): void {
    try {
      const criticalAlerts = alerts.filter(a => a.severity === 'critical');
      const highAlerts = alerts.filter(a => a.severity === 'high');
      const mediumAlerts = alerts.filter(a => a.severity === 'medium');

      if (criticalAlerts.length > 0) {
        socketService.emitToFleetManagers('critical_performance_alert', {
          alerts: criticalAlerts,
          count: criticalAlerts.length,
          timestamp: new Date().toISOString()
        });
      }

      if (alerts.length > 0) {
        socketService.emitToFleetManagers('performance_alert_summary', {
          summary: {
            critical: criticalAlerts.length,
            high: highAlerts.length,
            medium: mediumAlerts.length,
            total: alerts.length
          },
          alerts: alerts.slice(0, 10),
          timestamp: new Date().toISOString()
        });
      }

      logger.info('Performance alerts sent', { 
        critical: criticalAlerts.length,
        high: highAlerts.length,
        medium: mediumAlerts.length,
        total: alerts.length
      });
    } catch (error) {
      logger.error('Error sending performance alerts:', error);
    }
  }

  /**
   * Update performance dashboard
   */
  private async updatePerformanceDashboard(): Promise<void> {
    const db = this.getDb();
    try {
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      const [snapshot] = await db.execute(`
        SELECT 
          COUNT(d.id) as total_deliveries,
          SUM(CASE WHEN d.status = 'completed' THEN 1 ELSE 0 END) as completed_deliveries,
          SUM(CASE WHEN d.status = 'completed' AND d.actual_delivery_time <= d.scheduled_time THEN 1 ELSE 0 END) as on_time_deliveries,
          COUNT(CASE WHEN d.status IN ('assigned', 'in_progress') AND d.scheduled_time < NOW() THEN 1 ELSE NULL END) as overdue_deliveries,
          COUNT(DISTINCT d.vehicle_id) as active_vehicles,
          COUNT(DISTINCT d.driver_id) as active_drivers
        FROM deliveries d
        WHERE d.created_at >= ?
      `, [oneDayAgo.toISOString()]);

      const data = (snapshot as any[])[0];
      
      const dashboardUpdate = {
        timestamp: now.toISOString(),
        metrics: {
          totalDeliveries: parseInt(data.total_deliveries) || 0,
          completedDeliveries: parseInt(data.completed_deliveries) || 0,
          onTimeDeliveries: parseInt(data.on_time_deliveries) || 0,
          overdueDeliveries: parseInt(data.overdue_deliveries) || 0,
          activeVehicles: parseInt(data.active_vehicles) || 0,
          activeDrivers: parseInt(data.active_drivers) || 0,
          completionRate: data.total_deliveries > 0 ? 
            Math.round((data.completed_deliveries / data.total_deliveries) * 100) : 0,
          onTimeRate: data.completed_deliveries > 0 ? 
            Math.round((data.on_time_deliveries / data.completed_deliveries) * 100) : 0
        }
      };

      socketService.emitToFleetManagers('performance_dashboard_update', dashboardUpdate);

    } catch (error) {
      logger.error('Error updating performance dashboard:', error);
    }
  }

  /**
   * Check if a value meets the threshold criteria
   */
  private checkThreshold(value: number, threshold: PerformanceThreshold): boolean {
    switch (threshold.operator) {
      case 'gt': return value > threshold.threshold;
      case 'lt': return value < threshold.threshold;
      case 'eq': return value === threshold.threshold;
      default: return false;
    }
  }

  /**
   * Update performance thresholds
   */
  updateThresholds(newThresholds: PerformanceThreshold[]): void {
    this.thresholds = newThresholds;
    logger.info('Performance thresholds updated', { count: newThresholds.length });
  }

  /**
   * Get current performance thresholds
   */
  getThresholds(): PerformanceThreshold[] {
    return [...this.thresholds];
  }

  /**
   * Get monitoring status
   */
  getMonitoringStatus(): { isMonitoring: boolean; thresholds: number } {
    return {
      isMonitoring: this.isMonitoring,
      thresholds: this.thresholds.length
    };
  }
}

// Export singleton instance
export const performanceMonitoringService = new PerformanceMonitoringService();