import { getDatabase } from '../config/database';

interface PerformanceKPI {
  name: string;
  value: number;
  unit: string;
  trend: 'up' | 'down' | 'stable';
  trendPercentage: number;
  target?: number;
  status: 'excellent' | 'good' | 'warning' | 'critical';
}

interface TimeSeriesData {
  date: string;
  value: number;
  label?: string;
}

interface AnalyticsReport {
  kpis: PerformanceKPI[];
  timeSeries: {
    deliveries: TimeSeriesData[];
    fuelEfficiency: TimeSeriesData[];
    onTimeRate: TimeSeriesData[];
    costs: TimeSeriesData[];
  };
  insights: string[];
  recommendations: string[];
}

export class AnalyticsService {
  private get db() {
    return getDatabase();
  }

  /**
   * Generate comprehensive analytics report
   */
  async generateAnalyticsReport(
    startDate: string,
    endDate: string,
    filters: {
      vehicleId?: number;
      driverId?: number;
      vehicleType?: string;
    } = {}
  ): Promise<AnalyticsReport> {
    const [kpis, timeSeries, insights, recommendations] = await Promise.all([
      this.calculateKPIs(startDate, endDate, filters),
      this.generateTimeSeriesData(startDate, endDate, filters),
      this.generateInsights(startDate, endDate, filters),
      this.generateRecommendations(startDate, endDate, filters)
    ]);

    return {
      kpis,
      timeSeries,
      insights,
      recommendations
    };
  }

  /**
   * Calculate Key Performance Indicators
   */
  private async calculateKPIs(
    startDate: string,
    endDate: string,
    filters: any
  ): Promise<PerformanceKPI[]> {
    const whereClause = this.buildFilterClause(filters);
    const params = [startDate, endDate, ...this.buildFilterParams(filters)];

    // Get current period data
    const [currentData] = await this.db.execute(`
      SELECT 
        COUNT(d.id) as total_deliveries,
        SUM(CASE WHEN d.status = 'completed' THEN 1 ELSE 0 END) as completed_deliveries,
        SUM(CASE WHEN d.status = 'completed' AND d.actual_delivery_time <= d.scheduled_time THEN 1 ELSE 0 END) as on_time_deliveries,
        AVG(CASE 
          WHEN d.status = 'completed' AND d.actual_delivery_time IS NOT NULL 
          THEN TIMESTAMPDIFF(MINUTE, d.scheduled_time, d.actual_delivery_time) 
          ELSE NULL 
        END) as avg_delivery_time,
        AVG(vsu.fuel_level) as avg_fuel_level,
        COUNT(DISTINCT d.driver_id) as active_drivers,
        COUNT(DISTINCT d.vehicle_id) as active_vehicles,
        COUNT(ir.id) as total_issues
      FROM deliveries d
      LEFT JOIN vehicles v ON d.vehicle_id = v.id
      LEFT JOIN vehicle_status_updates vsu ON v.id = vsu.vehicle_id AND vsu.timestamp BETWEEN ? AND ?
      LEFT JOIN issue_reports ir ON d.driver_id = ir.reported_by AND ir.created_at BETWEEN ? AND ?
      WHERE d.created_at BETWEEN ? AND ?
      ${whereClause}
    `, [startDate, endDate, startDate, endDate, startDate, endDate, ...this.buildFilterParams(filters)]);

    // Get previous period data for trend calculation
    const previousStartDate = new Date(new Date(startDate).getTime() - (new Date(endDate).getTime() - new Date(startDate).getTime()));
    const [previousData] = await this.db.execute(`
      SELECT 
        COUNT(d.id) as total_deliveries,
        SUM(CASE WHEN d.status = 'completed' THEN 1 ELSE 0 END) as completed_deliveries,
        SUM(CASE WHEN d.status = 'completed' AND d.actual_delivery_time <= d.scheduled_time THEN 1 ELSE 0 END) as on_time_deliveries,
        AVG(vsu.fuel_level) as avg_fuel_level
      FROM deliveries d
      LEFT JOIN vehicles v ON d.vehicle_id = v.id
      LEFT JOIN vehicle_status_updates vsu ON v.id = vsu.vehicle_id AND vsu.timestamp BETWEEN ? AND ?
      WHERE d.created_at BETWEEN ? AND ?
      ${whereClause}
    `, [previousStartDate.toISOString(), startDate, previousStartDate.toISOString(), startDate, ...this.buildFilterParams(filters)]);

    const current = (currentData as any[])[0];
    const previous = (previousData as any[])[0];

    const kpis: PerformanceKPI[] = [
      {
        name: 'Total Deliveries',
        value: parseInt(current.total_deliveries) || 0,
        unit: 'deliveries',
        trend: this.calculateTrend(current.total_deliveries, previous.total_deliveries),
        trendPercentage: this.calculateTrendPercentage(current.total_deliveries, previous.total_deliveries),
        target: 100,
        status: this.getKPIStatus(current.total_deliveries, 100)
      },
      {
        name: 'Completion Rate',
        value: current.total_deliveries > 0 ? 
          Math.round((current.completed_deliveries / current.total_deliveries) * 100 * 100) / 100 : 0,
        unit: '%',
        trend: this.calculateTrend(
          current.total_deliveries > 0 ? current.completed_deliveries / current.total_deliveries : 0,
          previous.total_deliveries > 0 ? previous.completed_deliveries / previous.total_deliveries : 0
        ),
        trendPercentage: this.calculateTrendPercentage(
          current.total_deliveries > 0 ? current.completed_deliveries / current.total_deliveries : 0,
          previous.total_deliveries > 0 ? previous.completed_deliveries / previous.total_deliveries : 0
        ),
        target: 95,
        status: this.getKPIStatus(
          current.total_deliveries > 0 ? (current.completed_deliveries / current.total_deliveries) * 100 : 0,
          95
        )
      },
      {
        name: 'On-Time Rate',
        value: current.completed_deliveries > 0 ? 
          Math.round((current.on_time_deliveries / current.completed_deliveries) * 100 * 100) / 100 : 0,
        unit: '%',
        trend: this.calculateTrend(
          current.completed_deliveries > 0 ? current.on_time_deliveries / current.completed_deliveries : 0,
          previous.completed_deliveries > 0 ? previous.on_time_deliveries / previous.completed_deliveries : 0
        ),
        trendPercentage: this.calculateTrendPercentage(
          current.completed_deliveries > 0 ? current.on_time_deliveries / current.completed_deliveries : 0,
          previous.completed_deliveries > 0 ? previous.on_time_deliveries / previous.completed_deliveries : 0
        ),
        target: 90,
        status: this.getKPIStatus(
          current.completed_deliveries > 0 ? (current.on_time_deliveries / current.completed_deliveries) * 100 : 0,
          90
        )
      },
      {
        name: 'Average Fuel Level',
        value: Math.round(current.avg_fuel_level || 0),
        unit: '%',
        trend: this.calculateTrend(current.avg_fuel_level, previous.avg_fuel_level),
        trendPercentage: this.calculateTrendPercentage(current.avg_fuel_level, previous.avg_fuel_level),
        target: 60,
        status: this.getKPIStatus(current.avg_fuel_level || 0, 60)
      },
      {
        name: 'Active Vehicles',
        value: parseInt(current.active_vehicles) || 0,
        unit: 'vehicles',
        trend: 'stable',
        trendPercentage: 0,
        status: 'good'
      },
      {
        name: 'Issues Reported',
        value: parseInt(current.total_issues) || 0,
        unit: 'issues',
        trend: this.calculateTrend(current.total_issues, 0), // Lower is better
        trendPercentage: 0,
        status: current.total_issues > 10 ? 'warning' : current.total_issues > 20 ? 'critical' : 'good'
      }
    ];

    return kpis;
  }

  /**
   * Generate time series data for charts
   */
  private async generateTimeSeriesData(
    startDate: string,
    endDate: string,
    filters: any
  ): Promise<any> {
    const whereClause = this.buildFilterClause(filters);
    const params = [startDate, endDate, ...this.buildFilterParams(filters)];

    // Daily delivery data
    const [deliveryData] = await this.db.execute(`
      SELECT 
        DATE(d.created_at) as date,
        COUNT(d.id) as total_deliveries,
        SUM(CASE WHEN d.status = 'completed' THEN 1 ELSE 0 END) as completed_deliveries,
        SUM(CASE WHEN d.status = 'completed' AND d.actual_delivery_time <= d.scheduled_time THEN 1 ELSE 0 END) as on_time_deliveries
      FROM deliveries d
      LEFT JOIN vehicles v ON d.vehicle_id = v.id
      WHERE d.created_at BETWEEN ? AND ?
      ${whereClause}
      GROUP BY DATE(d.created_at)
      ORDER BY DATE(d.created_at)
    `, params);

    // Daily fuel efficiency data
    const [fuelData] = await this.db.execute(`
      SELECT 
        DATE(vsu.timestamp) as date,
        AVG(vsu.fuel_level) as avg_fuel_level,
        COUNT(vsu.id) as readings
      FROM vehicle_status_updates vsu
      LEFT JOIN vehicles v ON vsu.vehicle_id = v.id
      WHERE vsu.timestamp BETWEEN ? AND ?
      ${whereClause.replace('d.', 'vsu.')}
      GROUP BY DATE(vsu.timestamp)
      ORDER BY DATE(vsu.timestamp)
    `, params);

    return {
      deliveries: (deliveryData as any[]).map(row => ({
        date: row.date,
        value: parseInt(row.total_deliveries),
        label: `${row.total_deliveries} deliveries`
      })),
      fuelEfficiency: (fuelData as any[]).map(row => ({
        date: row.date,
        value: Math.round(row.avg_fuel_level || 0),
        label: `${Math.round(row.avg_fuel_level || 0)}% avg fuel`
      })),
      onTimeRate: (deliveryData as any[]).map(row => ({
        date: row.date,
        value: row.completed_deliveries > 0 ? 
          Math.round((row.on_time_deliveries / row.completed_deliveries) * 100) : 0,
        label: `${row.completed_deliveries > 0 ? 
          Math.round((row.on_time_deliveries / row.completed_deliveries) * 100) : 0}% on-time`
      })),
      costs: [] // Placeholder for cost data
    };
  }

  /**
   * Generate insights based on data analysis
   */
  private async generateInsights(
    startDate: string,
    endDate: string,
    filters: any
  ): Promise<string[]> {
    const insights: string[] = [];
    const whereClause = this.buildFilterClause(filters);
    const params = [startDate, endDate, ...this.buildFilterParams(filters)];

    // Analyze delivery patterns
    const [deliveryPatterns] = await this.db.execute(`
      SELECT 
        HOUR(d.scheduled_time) as hour,
        COUNT(d.id) as deliveries,
        AVG(CASE WHEN d.status = 'completed' AND d.actual_delivery_time <= d.scheduled_time THEN 1 ELSE 0 END) as on_time_rate
      FROM deliveries d
      LEFT JOIN vehicles v ON d.vehicle_id = v.id
      WHERE d.created_at BETWEEN ? AND ?
      ${whereClause}
      GROUP BY HOUR(d.scheduled_time)
      ORDER BY deliveries DESC
    `, params);

    const patterns = deliveryPatterns as any[];
    if (patterns.length > 0) {
      const peakHour = patterns[0];
      insights.push(`Peak delivery hour is ${peakHour.hour}:00 with ${peakHour.deliveries} deliveries`);
      
      if (peakHour.on_time_rate < 0.8) {
        insights.push(`On-time performance drops to ${Math.round(peakHour.on_time_rate * 100)}% during peak hours`);
      }
    }

    // Analyze fuel efficiency
    const [fuelAnalysis] = await this.db.execute(`
      SELECT 
        v.vehicle_type,
        AVG(vsu.fuel_level) as avg_fuel_level,
        COUNT(DISTINCT v.id) as vehicle_count
      FROM vehicles v
      LEFT JOIN vehicle_status_updates vsu ON v.id = vsu.vehicle_id
      WHERE vsu.timestamp BETWEEN ? AND ?
      ${whereClause.replace('d.', 'vsu.')}
      GROUP BY v.vehicle_type
    `, params);

    const fuelData = fuelAnalysis as any[];
    if (fuelData.length > 0) {
      const leastEfficient = fuelData.reduce((min, curr) => 
        curr.avg_fuel_level < min.avg_fuel_level ? curr : min
      );
      insights.push(`${leastEfficient.vehicle_type}s have the lowest average fuel level at ${Math.round(leastEfficient.avg_fuel_level)}%`);
    }

    // Analyze issue patterns
    const [issueAnalysis] = await this.db.execute(`
      SELECT 
        ir.issue_type,
        COUNT(ir.id) as issue_count,
        AVG(CASE WHEN ir.resolved_at IS NOT NULL 
          THEN TIMESTAMPDIFF(HOUR, ir.created_at, ir.resolved_at) 
          ELSE NULL END) as avg_resolution_time
      FROM issue_reports ir
      WHERE ir.created_at BETWEEN ? AND ?
      GROUP BY ir.issue_type
      ORDER BY issue_count DESC
    `, [startDate, endDate]);

    const issues = issueAnalysis as any[];
    if (issues.length > 0) {
      const topIssue = issues[0];
      insights.push(`Most common issue type is ${topIssue.issue_type} with ${topIssue.issue_count} reports`);
      
      if (topIssue.avg_resolution_time > 24) {
        insights.push(`${topIssue.issue_type} issues take an average of ${Math.round(topIssue.avg_resolution_time)} hours to resolve`);
      }
    }

    return insights;
  }

  /**
   * Generate actionable recommendations
   */
  private async generateRecommendations(
    startDate: string,
    endDate: string,
    filters: any
  ): Promise<string[]> {
    const recommendations: string[] = [];
    const whereClause = this.buildFilterClause(filters);
    const params = [startDate, endDate, ...this.buildFilterParams(filters)];

    // Analyze performance and suggest improvements
    const [performanceData] = await this.db.execute(`
      SELECT 
        COUNT(d.id) as total_deliveries,
        SUM(CASE WHEN d.status = 'completed' THEN 1 ELSE 0 END) as completed_deliveries,
        SUM(CASE WHEN d.status = 'completed' AND d.actual_delivery_time <= d.scheduled_time THEN 1 ELSE 0 END) as on_time_deliveries,
        COUNT(CASE WHEN d.status = 'delayed' THEN 1 ELSE NULL END) as delayed_deliveries
      FROM deliveries d
      LEFT JOIN vehicles v ON d.vehicle_id = v.id
      WHERE d.created_at BETWEEN ? AND ?
      ${whereClause}
    `, params);

    const perf = (performanceData as any[])[0];
    const completionRate = perf.total_deliveries > 0 ? perf.completed_deliveries / perf.total_deliveries : 0;
    const onTimeRate = perf.completed_deliveries > 0 ? perf.on_time_deliveries / perf.completed_deliveries : 0;

    if (completionRate < 0.9) {
      recommendations.push('Consider reviewing driver training programs to improve delivery completion rates');
    }

    if (onTimeRate < 0.85) {
      recommendations.push('Implement route optimization to improve on-time delivery performance');
      recommendations.push('Consider adjusting delivery time estimates based on historical data');
    }

    if (perf.delayed_deliveries > perf.total_deliveries * 0.15) {
      recommendations.push('Investigate common causes of delays and implement preventive measures');
    }

    // Fuel efficiency recommendations
    const [fuelData] = await this.db.execute(`
      SELECT AVG(vsu.fuel_level) as avg_fuel_level
      FROM vehicle_status_updates vsu
      LEFT JOIN vehicles v ON vsu.vehicle_id = v.id
      WHERE vsu.timestamp BETWEEN ? AND ?
      ${whereClause.replace('d.', 'vsu.')}
    `, params);

    const avgFuel = (fuelData as any[])[0]?.avg_fuel_level || 0;
    if (avgFuel < 50) {
      recommendations.push('Implement fuel monitoring alerts to prevent vehicles running low on fuel');
    }

    // Maintenance recommendations
    const [maintenanceData] = await this.db.execute(`
      SELECT COUNT(ir.id) as maintenance_issues
      FROM issue_reports ir
      WHERE ir.created_at BETWEEN ? AND ? AND ir.issue_type = 'maintenance'
    `, [startDate, endDate]);

    const maintenanceIssues = (maintenanceData as any[])[0]?.maintenance_issues || 0;
    if (maintenanceIssues > 5) {
      recommendations.push('Consider implementing preventive maintenance schedules to reduce breakdowns');
    }

    return recommendations;
  }

  // Helper methods
  private buildFilterClause(filters: any): string {
    let clause = '';
    
    if (filters.vehicleId) {
      clause += ' AND v.id = ?';
    }
    
    if (filters.driverId) {
      clause += ' AND d.driver_id = ?';
    }
    
    if (filters.vehicleType) {
      clause += ' AND v.vehicle_type = ?';
    }
    
    return clause;
  }

  private buildFilterParams(filters: any): any[] {
    const params = [];
    
    if (filters.vehicleId) {
      params.push(filters.vehicleId);
    }
    
    if (filters.driverId) {
      params.push(filters.driverId);
    }
    
    if (filters.vehicleType) {
      params.push(filters.vehicleType);
    }
    
    return params;
  }

  private calculateTrend(current: number, previous: number): 'up' | 'down' | 'stable' {
    if (!previous || previous === 0) return 'stable';
    
    const change = ((current - previous) / previous) * 100;
    
    if (Math.abs(change) < 5) return 'stable';
    return change > 0 ? 'up' : 'down';
  }

  private calculateTrendPercentage(current: number, previous: number): number {
    if (!previous || previous === 0) return 0;
    
    return Math.round(((current - previous) / previous) * 100 * 100) / 100;
  }

  private getKPIStatus(value: number, target: number): 'excellent' | 'good' | 'warning' | 'critical' {
    const percentage = (value / target) * 100;
    
    if (percentage >= 100) return 'excellent';
    if (percentage >= 85) return 'good';
    if (percentage >= 70) return 'warning';
    return 'critical';
  }
}