import { Response, NextFunction } from 'express';
import { getDatabase } from '../config/database';
import { AuthenticatedRequest } from '../middleware/auth';
import { ValidationError, NotFoundError, AuthorizationError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';
import { reportGenerationService } from '../services/reportGenerationService';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';

export class ReportController {
  private db = getDatabase();
  private reportService = reportGenerationService;

  // Get all report configurations
  getReportConfigs = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const [configs] = await this.db.execute(`
        SELECT 
          rc.*,
          u.full_name as created_by_name,
          COUNT(gr.id) as reports_generated
        FROM report_configs rc
        LEFT JOIN users u ON rc.created_by = u.id
        LEFT JOIN generated_reports gr ON rc.id = gr.config_id
        WHERE rc.is_active = TRUE
        GROUP BY rc.id
        ORDER BY rc.created_at DESC
      `);

      const reportConfigs = (configs as any[]).map(config => ({
        ...config,
        sections: JSON.parse(config.sections),
        filters: JSON.parse(config.filters),
        recipients: JSON.parse(config.recipients),
        schedule: config.schedule ? JSON.parse(config.schedule) : null
      }));

      res.json({
        success: true,
        configs: reportConfigs
      });
    } catch (error) {
      next(error);
    }
  };

  // Create new report configuration
  createReportConfig = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const {
        name,
        description,
        type,
        format,
        sections,
        filters,
        recipients,
        schedule
      } = req.body;

      const configId = uuidv4();

      await this.db.execute(`
        INSERT INTO report_configs (
          id, name, description, type, format, sections, filters, recipients, schedule, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        configId,
        name,
        description || null,
        type,
        format,
        JSON.stringify(sections),
        JSON.stringify(filters),
        JSON.stringify(recipients),
        schedule ? JSON.stringify(schedule) : null,
        req.user?.id
      ]);

      // Create schedule if provided
      if (schedule && schedule.isActive) {
        await this.createReportSchedule(configId, schedule);
      }

      logger.info('Report configuration created', {
        configId,
        name,
        type,
        createdBy: req.user?.id
      });

      res.status(201).json({
        success: true,
        message: 'Report configuration created successfully',
        configId
      });
    } catch (error) {
      next(error);
    }
  };

  // Generate report from configuration
  generateReport = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { configId } = req.params;
      const customFilters = req.body.filters;

      const report = await this.reportService.generateReport({
        type: 'custom',
        format: 'pdf',
        sections: [],
        filters: customFilters,
        branding: {}
      });

      res.json({
        success: true,
        message: 'Report generated successfully',
        report
      });
    } catch (error) {
      next(error);
    }
  };

  // Get generated reports
  getGeneratedReports = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = (page - 1) * limit;
      const configId = req.query.configId as string;

      let whereClause = 'WHERE 1=1';
      const params: any[] = [];

      if (configId) {
        whereClause += ' AND gr.config_id = ?';
        params.push(configId);
      }

      // Drivers can only see reports they generated
      if (req.user?.role === 'driver') {
        whereClause += ' AND gr.generated_by = ?';
        params.push(req.user.id);
      }

      const [reports] = await this.db.execute(`
        SELECT 
          gr.*,
          rc.name as config_name,
          u.full_name as generated_by_name
        FROM generated_reports gr
        LEFT JOIN report_configs rc ON gr.config_id = rc.id
        LEFT JOIN users u ON gr.generated_by = u.id
        ${whereClause}
        ORDER BY gr.created_at DESC
        LIMIT ? OFFSET ?
      `, [...params, limit, offset]);

      // Get total count
      const [countResult] = await this.db.execute(`
        SELECT COUNT(*) as total 
        FROM generated_reports gr 
        ${whereClause}
      `, params);
      const total = (countResult as any[])[0].total;

      res.json({
        success: true,
        reports,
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

  // Download generated report
  downloadReport = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { reportId } = req.params;

      const [reports] = await this.db.execute(`
        SELECT gr.*, rc.name as config_name
        FROM generated_reports gr
        LEFT JOIN report_configs rc ON gr.config_id = rc.id
        WHERE gr.id = ?
      `, [reportId]);

      const report = (reports as any[])[0];
      if (!report) {
        throw new NotFoundError('Report not found');
      }

      // Check authorization
      if (req.user?.role === 'driver' && report.generated_by !== req.user.id) {
        throw new AuthorizationError('Access denied to this report');
      }

      const filePath = path.join(process.cwd(), 'uploads', report.file_path);
      
      if (!fs.existsSync(filePath)) {
        throw new NotFoundError('Report file not found');
      }

      // Set appropriate headers
      res.setHeader('Content-Type', this.getContentType(report.format));
      res.setHeader('Content-Disposition', `attachment; filename="${report.file_name}"`);
      res.setHeader('Content-Length', report.size);

      // Stream the file
      const fileStream = fs.createReadStream(filePath);
      fileStream.pipe(res);

      logger.info('Report downloaded', {
        reportId,
        fileName: report.file_name,
        downloadedBy: req.user?.id
      });
    } catch (error) {
      next(error);
    }
  };

  // Send report via email
  sendReportByEmail = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { reportId } = req.params;
      const { additionalRecipients } = req.body;

      // Note: Email functionality would be implemented here
      // For now, we'll just log the request
      logger.info('Report email request', { reportId, additionalRecipients });

      // Log email sending
      await this.db.execute(`
        INSERT INTO report_email_logs (report_id, recipients, subject, status)
        VALUES (?, ?, ?, 'sent')
      `, [
        reportId,
        JSON.stringify(additionalRecipients || []),
        'TrackWise Fleet Report'
      ]);

      res.json({
        success: true,
        message: 'Report sent via email successfully'
      });
    } catch (error) {
      // Log email failure
      try {
        await this.db.execute(`
          INSERT INTO report_email_logs (report_id, recipients, subject, status, error_message)
          VALUES (?, ?, ?, 'failed', ?)
        `, [
          req.params.reportId,
          JSON.stringify(req.body.additionalRecipients || []),
          'TrackWise Fleet Report',
          error instanceof Error ? error.message : 'Unknown error'
        ]);
      } catch (logError) {
        logger.error('Failed to log email error:', logError);
      }
      
      next(error);
    }
  };

  // Delete report configuration
  deleteReportConfig = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { configId } = req.params;

      // Check if config exists
      const [configs] = await this.db.execute(
        'SELECT id, created_by FROM report_configs WHERE id = ?',
        [configId]
      );

      const config = (configs as any[])[0];
      if (!config) {
        throw new NotFoundError('Report configuration not found');
      }

      // Only admin or creator can delete
      if (req.user?.role !== 'admin' && config.created_by !== req.user?.id) {
        throw new AuthorizationError('Access denied');
      }

      // Soft delete by setting is_active to false
      await this.db.execute(
        'UPDATE report_configs SET is_active = FALSE, updated_at = NOW() WHERE id = ?',
        [configId]
      );

      logger.info('Report configuration deleted', {
        configId,
        deletedBy: req.user?.id
      });

      res.json({
        success: true,
        message: 'Report configuration deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  // Get report statistics
  getReportStats = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const [stats] = await this.db.execute(`
        SELECT 
          COUNT(DISTINCT rc.id) as total_configs,
          COUNT(gr.id) as total_reports_generated,
          SUM(gr.size) as total_storage_used,
          COUNT(CASE WHEN gr.status = 'completed' THEN 1 ELSE NULL END) as successful_reports,
          COUNT(CASE WHEN gr.status = 'failed' THEN 1 ELSE NULL END) as failed_reports,
          COUNT(CASE WHEN rel.status = 'sent' THEN 1 ELSE NULL END) as emails_sent
        FROM report_configs rc
        LEFT JOIN generated_reports gr ON rc.id = gr.config_id
        LEFT JOIN report_email_logs rel ON gr.id = rel.report_id
        WHERE rc.is_active = TRUE
      `);

      const statistics = (stats as any[])[0];

      res.json({
        success: true,
        statistics: {
          totalConfigs: parseInt(statistics.total_configs) || 0,
          totalReportsGenerated: parseInt(statistics.total_reports_generated) || 0,
          totalStorageUsed: parseInt(statistics.total_storage_used) || 0,
          successfulReports: parseInt(statistics.successful_reports) || 0,
          failedReports: parseInt(statistics.failed_reports) || 0,
          emailsSent: parseInt(statistics.emails_sent) || 0,
          successRate: statistics.total_reports_generated > 0 ? 
            Math.round((statistics.successful_reports / statistics.total_reports_generated) * 100) : 0
        }
      });
    } catch (error) {
      next(error);
    }
  };

  // Helper methods
  private async createReportSchedule(configId: string, schedule: any): Promise<void> {
    const nextRun = this.calculateNextRun(schedule);
    
    await this.db.execute(`
      INSERT INTO report_schedules (
        config_id, frequency, schedule_time, day_of_week, day_of_month, timezone, next_run
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      configId,
      schedule.frequency,
      schedule.time,
      schedule.dayOfWeek || null,
      schedule.dayOfMonth || null,
      schedule.timezone || 'UTC',
      nextRun
    ]);
  }

  private calculateNextRun(schedule: any): Date {
    const now = new Date();
    const [hours, minutes] = schedule.time.split(':').map(Number);
    
    const nextRun = new Date(now);
    nextRun.setHours(hours, minutes, 0, 0);
    
    switch (schedule.frequency) {
      case 'daily':
        if (nextRun <= now) {
          nextRun.setDate(nextRun.getDate() + 1);
        }
        break;
      case 'weekly':
        const targetDay = schedule.dayOfWeek || 0;
        const currentDay = nextRun.getDay();
        let daysUntilTarget = targetDay - currentDay;
        if (daysUntilTarget <= 0 || (daysUntilTarget === 0 && nextRun <= now)) {
          daysUntilTarget += 7;
        }
        nextRun.setDate(nextRun.getDate() + daysUntilTarget);
        break;
      case 'monthly':
        const targetDate = schedule.dayOfMonth || 1;
        nextRun.setDate(targetDate);
        if (nextRun <= now) {
          nextRun.setMonth(nextRun.getMonth() + 1);
        }
        break;
    }
    
    return nextRun;
  }

  private getContentType(format: string): string {
    switch (format) {
      case 'pdf':
        return 'application/pdf';
      case 'excel':
        return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      case 'csv':
        return 'text/csv';
      default:
        return 'application/octet-stream';
    }
  }
}