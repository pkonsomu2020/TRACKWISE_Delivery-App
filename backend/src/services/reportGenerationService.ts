import { getDatabase } from '../config/database';
import { logger } from '../utils/logger';
import * as fs from 'fs';
import * as path from 'path';
import { promisify } from 'util';

const writeFile = promisify(fs.writeFile);
const mkdir = promisify(fs.mkdir);

export interface ReportData {
  summary: any;
  kpis: any;
  charts: any;
  tables: any;
  insights: any;
  recommendations: any;
}

export interface ReportConfig {
  type: 'daily' | 'weekly' | 'monthly' | 'custom';
  format: 'pdf' | 'excel' | 'csv';
  sections: ReportSection[];
  filters: ReportFilters;
  branding?: ReportBranding;
}

export interface ReportSection {
  type: 'summary' | 'kpis' | 'charts' | 'tables' | 'insights' | 'recommendations';
  title: string;
  enabled: boolean;
  config?: any;
}

export interface ReportFilters {
  startDate: string;
  endDate: string;
  vehicleIds?: number[];
  driverIds?: number[];
  includeCharts?: boolean;
}

export interface ReportBranding {
  companyName?: string;
  logo?: string;
  colors?: {
    primary: string;
    secondary: string;
  };
}

class ReportGenerationService {
  private reportsDir = path.join(__dirname, '../../uploads/reports');

  constructor() {
    this.ensureReportsDirectory();
  }

  private async ensureReportsDirectory() {
    try {
      await mkdir(this.reportsDir, { recursive: true });
    } catch (error) {
      logger.error('Error creating reports directory:', error);
    }
  }

  /**
   * Generate report data from database
   */
  async generateReportData(config: ReportConfig): Promise<ReportData> {
    const db = getDatabase();
    const { filters } = config;
    
    const data: ReportData = {
      summary: {},
      kpis: {},
      charts: {},
      tables: {},
      insights: {},
      recommendations: {}
    };

    try {
      // Generate summary data
      if (config.sections.find(s => s.type === 'summary' && s.enabled)) {
        data.summary = await this.generateSummaryData(filters);
      }

      // Generate KPIs data
      if (config.sections.find(s => s.type === 'kpis' && s.enabled)) {
        data.kpis = await this.generateKPIsData(filters);
      }

      // Generate charts data
      if (config.sections.find(s => s.type === 'charts' && s.enabled)) {
        data.charts = await this.generateChartsData(filters);
      }

      // Generate tables data
      if (config.sections.find(s => s.type === 'tables' && s.enabled)) {
        data.tables = await this.generateTablesData(filters);
      }

      // Generate insights data
      if (config.sections.find(s => s.type === 'insights' && s.enabled)) {
        data.insights = await this.generateInsightsData(filters);
      }

      // Generate recommendations data
      if (config.sections.find(s => s.type === 'recommendations' && s.enabled)) {
        data.recommendations = await this.generateRecommendationsData(filters);
      }

      return data;
    } catch (error) {
      logger.error('Error generating report data:', error);
      throw error;
    }
  }

  /**
   * Generate summary data
   */
  private async generateSummaryData(filters: ReportFilters) {
    const db = getDatabase();
    
    const summaryQuery = `
      SELECT 
        COUNT(DISTINCT v.id) as totalVehicles,
        COUNT(DISTINCT CASE WHEN v.status = 'active' THEN v.id END) as activeVehicles,
        COUNT(DISTINCT d.id) as totalDrivers,
        SUM(CASE WHEN dc.status = 'completed' THEN 1 ELSE 0 END) as completedDeliveries,
        SUM(CASE WHEN dc.status = 'pending' THEN 1 ELSE 0 END) as pendingDeliveries,
        AVG(CASE WHEN dc.status = 'completed' THEN TIMESTAMPDIFF(MINUTE, dc.created_at, dc.completed_at) END) as avgDeliveryTime,
        SUM(CASE WHEN dc.status = 'completed' THEN dc.distance END) as totalDistance
      FROM vehicles v
      LEFT JOIN drivers d ON v.driver_id = d.id
      LEFT JOIN delivery_completions dc ON v.id = dc.vehicle_id
      WHERE dc.created_at BETWEEN ? AND ?
    `;

    const [summaryResult] = await db.execute(summaryQuery, [filters.startDate, filters.endDate]);
    return (summaryResult as any[])[0];
  }

  /**
   * Generate KPIs data
   */
  private async generateKPIsData(filters: ReportFilters) {
    const db = getDatabase();
    
    const kpisQuery = `
      SELECT 
        'On-Time Delivery Rate' as metric,
        ROUND(
          (SUM(CASE WHEN dc.status = 'completed' AND dc.completed_at <= dc.estimated_delivery_time THEN 1 ELSE 0 END) * 100.0) / 
          SUM(CASE WHEN dc.status = 'completed' THEN 1 ELSE 0 END), 2
        ) as value,
        '%' as unit
      FROM delivery_completions dc
      WHERE dc.created_at BETWEEN ? AND ?
      
      UNION ALL
      
      SELECT 
        'Average Fuel Efficiency' as metric,
        ROUND(AVG(v.fuel_efficiency), 2) as value,
        'L/100km' as unit
      FROM vehicles v
      JOIN gps_locations gl ON v.id = gl.vehicle_id
      WHERE gl.timestamp BETWEEN ? AND ?
      
      UNION ALL
      
      SELECT 
        'Driver Safety Score' as metric,
        ROUND(AVG(d.safety_score), 1) as value,
        '/100' as unit
      FROM drivers d
      JOIN delivery_completions dc ON d.id = dc.driver_id
      WHERE dc.created_at BETWEEN ? AND ?
      
      UNION ALL
      
      SELECT 
        'Vehicle Utilization Rate' as metric,
        ROUND(
          (SUM(CASE WHEN v.status = 'active' THEN 1 ELSE 0 END) * 100.0) / 
          COUNT(v.id), 2
        ) as value,
        '%' as unit
      FROM vehicles v
    `;

    const [kpisResult] = await db.execute(kpisQuery, [
      filters.startDate, filters.endDate,
      filters.startDate, filters.endDate,
      filters.startDate, filters.endDate
    ]);
    
    return kpisResult;
  }

  /**
   * Generate charts data
   */
  private async generateChartsData(filters: ReportFilters) {
    const db = getDatabase();
    
    // Daily delivery trends
    const dailyTrendsQuery = `
      SELECT 
        DATE(dc.created_at) as date,
        COUNT(*) as deliveries,
        AVG(TIMESTAMPDIFF(MINUTE, dc.created_at, dc.completed_at)) as avgTime
      FROM delivery_completions dc
      WHERE dc.created_at BETWEEN ? AND ?
      GROUP BY DATE(dc.created_at)
      ORDER BY date
    `;

    // Vehicle performance comparison
    const vehiclePerformanceQuery = `
      SELECT 
        v.name as vehicle,
        COUNT(dc.id) as deliveries,
        AVG(dc.distance) as avgDistance,
        AVG(TIMESTAMPDIFF(MINUTE, dc.created_at, dc.completed_at)) as avgTime
      FROM vehicles v
      LEFT JOIN delivery_completions dc ON v.id = dc.vehicle_id
      WHERE dc.created_at BETWEEN ? AND ?
      GROUP BY v.id, v.name
      ORDER BY deliveries DESC
      LIMIT 10
    `;

    const [dailyTrends] = await db.execute(dailyTrendsQuery, [filters.startDate, filters.endDate]);
    const [vehiclePerformance] = await db.execute(vehiclePerformanceQuery, [filters.startDate, filters.endDate]);

    return {
      dailyTrends,
      vehiclePerformance
    };
  }

  /**
   * Generate tables data
   */
  private async generateTablesData(filters: ReportFilters) {
    const db = getDatabase();
    
    // Recent deliveries
    const recentDeliveriesQuery = `
      SELECT 
        dc.id,
        v.name as vehicle,
        d.name as driver,
        dc.status,
        dc.created_at,
        dc.completed_at,
        dc.distance,
        TIMESTAMPDIFF(MINUTE, dc.created_at, dc.completed_at) as deliveryTime
      FROM delivery_completions dc
      JOIN vehicles v ON dc.vehicle_id = v.id
      LEFT JOIN drivers d ON v.driver_id = d.id
      WHERE dc.created_at BETWEEN ? AND ?
      ORDER BY dc.created_at DESC
      LIMIT 50
    `;

    // Vehicle status summary
    const vehicleStatusQuery = `
      SELECT 
        v.name,
        v.status,
        d.name as driver,
        v.fuel_level,
        v.last_maintenance_date,
        v.next_maintenance_date
      FROM vehicles v
      LEFT JOIN drivers d ON v.driver_id = d.id
      ORDER BY v.status, v.name
    `;

    const [recentDeliveries] = await db.execute(recentDeliveriesQuery, [filters.startDate, filters.endDate]);
    const [vehicleStatus] = await db.execute(vehicleStatusQuery);

    return {
      recentDeliveries,
      vehicleStatus
    };
  }

  /**
   * Generate insights data
   */
  private async generateInsightsData(filters: ReportFilters) {
    const db = getDatabase();
    
    // Performance insights
    const insightsQuery = `
      SELECT 
        'Performance' as category,
        'Top performing vehicle this period' as insight,
        v.name as detail,
        'positive' as sentiment
      FROM vehicles v
      JOIN delivery_completions dc ON v.id = dc.vehicle_id
      WHERE dc.created_at BETWEEN ? AND ?
      GROUP BY v.id, v.name
      ORDER BY COUNT(dc.id) DESC
      LIMIT 1
      
      UNION ALL
      
      SELECT 
        'Efficiency' as category,
        'Average delivery time improved by' as insight,
        CONCAT(ROUND(AVG(TIMESTAMPDIFF(MINUTE, dc.created_at, dc.completed_at)), 1), ' minutes') as detail,
        'positive' as sentiment
      FROM delivery_completions dc
      WHERE dc.created_at BETWEEN ? AND ?
      
      UNION ALL
      
      SELECT 
        'Maintenance' as category,
        'Vehicles requiring maintenance' as insight,
        CONCAT(COUNT(*), ' vehicles') as detail,
        'warning' as sentiment
      FROM vehicles v
      WHERE v.next_maintenance_date <= DATE_ADD(NOW(), INTERVAL 7 DAY)
    `;

    const [insights] = await db.execute(insightsQuery, [
      filters.startDate, filters.endDate,
      filters.startDate, filters.endDate
    ]);

    return insights;
  }

  /**
   * Generate recommendations data
   */
  private async generateRecommendationsData(filters: ReportFilters) {
    const recommendations = [
      {
        category: 'Route Optimization',
        recommendation: 'Implement dynamic routing based on real-time traffic data',
        impact: 'High',
        effort: 'Medium'
      },
      {
        category: 'Driver Training',
        recommendation: 'Provide additional training for drivers with low safety scores',
        impact: 'High',
        effort: 'Low'
      },
      {
        category: 'Maintenance',
        recommendation: 'Schedule preventive maintenance for vehicles approaching service dates',
        impact: 'Medium',
        effort: 'Low'
      },
      {
        category: 'Fuel Efficiency',
        recommendation: 'Monitor and optimize fuel consumption patterns',
        impact: 'Medium',
        effort: 'Medium'
      }
    ];

    return recommendations;
  }

  /**
   * Generate PDF report
   */
  async generatePDFReport(data: ReportData, config: ReportConfig): Promise<string> {
    const filename = `report_${Date.now()}.pdf`;
    const filepath = path.join(this.reportsDir, filename);

    // For now, create a simple text-based PDF representation
    // In a real implementation, you would use a library like PDFKit or jsPDF
    const pdfContent = this.generatePDFContent(data, config);
    
    await writeFile(filepath, pdfContent);
    
    return filename;
  }

  /**
   * Generate Excel report
   */
  async generateExcelReport(data: ReportData, config: ReportConfig): Promise<string> {
    const filename = `report_${Date.now()}.xlsx`;
    const filepath = path.join(this.reportsDir, filename);

    // For now, create a simple CSV representation
    // In a real implementation, you would use a library like ExcelJS
    const csvContent = this.generateCSVContent(data, config);
    
    await writeFile(filepath, csvContent);
    
    return filename;
  }

  /**
   * Generate CSV report
   */
  async generateCSVReport(data: ReportData, config: ReportConfig): Promise<string> {
    const filename = `report_${Date.now()}.csv`;
    const filepath = path.join(this.reportsDir, filename);

    const csvContent = this.generateCSVContent(data, config);
    
    await writeFile(filepath, csvContent);
    
    return filename;
  }

  /**
   * Generate PDF content (placeholder)
   */
  private generatePDFContent(data: ReportData, config: ReportConfig): string {
    let content = `TrackWise Fleet Management Report\n`;
    content += `Generated: ${new Date().toLocaleString()}\n`;
    content += `Type: ${config.type}\n\n`;

    if (data.summary) {
      content += `EXECUTIVE SUMMARY\n`;
      content += `================\n`;
      content += `Total Vehicles: ${data.summary.totalVehicles || 0}\n`;
      content += `Active Vehicles: ${data.summary.activeVehicles || 0}\n`;
      content += `Completed Deliveries: ${data.summary.completedDeliveries || 0}\n`;
      content += `Total Distance: ${data.summary.totalDistance || 0} km\n\n`;
    }

    if (data.kpis) {
      content += `KEY PERFORMANCE INDICATORS\n`;
      content += `========================\n`;
      data.kpis.forEach((kpi: any) => {
        content += `${kpi.metric}: ${kpi.value} ${kpi.unit}\n`;
      });
      content += `\n`;
    }

    if (data.insights) {
      content += `INSIGHTS\n`;
      content += `========\n`;
      data.insights.forEach((insight: any) => {
        content += `${insight.category}: ${insight.insight} ${insight.detail}\n`;
      });
      content += `\n`;
    }

    if (data.recommendations) {
      content += `RECOMMENDATIONS\n`;
      content += `===============\n`;
      data.recommendations.forEach((rec: any) => {
        content += `${rec.category}: ${rec.recommendation} (Impact: ${rec.impact}, Effort: ${rec.effort})\n`;
      });
    }

    return content;
  }

  /**
   * Generate CSV content
   */
  private generateCSVContent(data: ReportData, config: ReportConfig): string {
    let content = `Metric,Value,Unit\n`;
    content += `Report Type,${config.type},\n`;
    content += `Generated Date,${new Date().toLocaleString()},\n\n`;

    if (data.kpis) {
      content += `KPI,Value,Unit\n`;
      data.kpis.forEach((kpi: any) => {
        content += `"${kpi.metric}",${kpi.value},"${kpi.unit}"\n`;
      });
      content += `\n`;
    }

    if (data.tables && data.tables.recentDeliveries) {
      content += `Recent Deliveries\n`;
      content += `ID,Vehicle,Driver,Status,Created,Completed,Distance,DeliveryTime\n`;
      data.tables.recentDeliveries.forEach((delivery: any) => {
        content += `${delivery.id},"${delivery.vehicle}","${delivery.driver || ''}",${delivery.status},${delivery.created_at},${delivery.completed_at || ''},${delivery.distance || 0},${delivery.deliveryTime || 0}\n`;
      });
    }

    return content;
  }

  /**
   * Generate report file
   */
  async generateReport(config: ReportConfig): Promise<{ filename: string; filepath: string; size: number }> {
    try {
      // Generate report data
      const data = await this.generateReportData(config);
      
      let filename: string;
      
      // Generate file based on format
      switch (config.format) {
        case 'pdf':
          filename = await this.generatePDFReport(data, config);
          break;
        case 'excel':
          filename = await this.generateExcelReport(data, config);
          break;
        case 'csv':
          filename = await this.generateCSVReport(data, config);
          break;
        default:
          throw new Error(`Unsupported format: ${config.format}`);
      }

      const filepath = path.join(this.reportsDir, filename);
      const stats = fs.statSync(filepath);
      
      return {
        filename,
        filepath: `/uploads/reports/${filename}`,
        size: stats.size
      };
    } catch (error) {
      logger.error('Error generating report:', error);
      throw error;
    }
  }

  /**
   * Get report file stream
   */
  getReportFileStream(filename: string) {
    const filepath = path.join(this.reportsDir, filename);
    
    if (!fs.existsSync(filepath)) {
      throw new Error('Report file not found');
    }
    
    return fs.createReadStream(filepath);
  }

  /**
   * Delete report file
   */
  async deleteReportFile(filename: string): Promise<void> {
    const filepath = path.join(this.reportsDir, filename);
    
    if (fs.existsSync(filepath)) {
      await promisify(fs.unlink)(filepath);
    }
  }
}

export const reportGenerationService = new ReportGenerationService();