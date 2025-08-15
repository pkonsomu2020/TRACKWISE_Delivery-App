import cron from 'node-cron';
import type { ScheduledTask } from 'node-cron';
import { getDatabase } from '../config/database';
import { reportGenerationService } from './reportGenerationService';
import { emailService } from './emailService';
import { logger } from '../utils/logger';

interface ScheduledReportJob {
  id: number;
  name: string;
  type: string;
  format: string;
  schedule_config: any;
  report_config: any;
  recipients: string[];
  cronExpression: string;
  task?: ScheduledTask;
}

export class ReportSchedulerService {
  private db: any = null;
  private scheduledJobs = new Map<number, ScheduledReportJob>();

  private getDB() {
    if (!this.db) {
      this.db = getDatabase();
    }
    return this.db;
  }

  /**
   * Initialize the scheduler and load existing schedules
   */
  async initialize(): Promise<void> {
    try {
      logger.info('Initializing report scheduler service...');
      await this.loadScheduledReports();
      logger.info('Report scheduler service initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize report scheduler service:', error);
      throw error;
    }
  }

  /**
   * Load all active scheduled reports from database
   */
  private async loadScheduledReports(): Promise<void> {
    try {
      const [schedules] = await this.getDB().execute(`
        SELECT * FROM scheduled_reports 
        WHERE is_active = TRUE AND next_run_at > NOW()
        ORDER BY next_run_at ASC
      `);

      for (const schedule of schedules as any[]) {
        await this.scheduleReport(schedule);
      }

      logger.info(`Loaded ${(schedules as any[]).length} scheduled reports`);
    } catch (error) {
      logger.error('Error loading scheduled reports:', error);
      throw error;
    }
  }

  /**
   * Schedule a new report
   */
  async scheduleReport(schedule: any): Promise<void> {
    try {
      const cronExpression = this.generateCronExpression(
        schedule.type,
        schedule.schedule_config
      );

      const job: ScheduledReportJob = {
        id: schedule.id,
        name: schedule.name,
        type: schedule.type,
        format: schedule.format,
        schedule_config: JSON.parse(schedule.schedule_config),
        report_config: JSON.parse(schedule.report_config),
        recipients: schedule.recipients ? JSON.parse(schedule.recipients) : [],
        cronExpression
      };

      // Create cron task
      job.task = cron.schedule(cronExpression, async () => {
        await this.executeScheduledReport(job);
      }, {
        timezone: 'UTC'
      });

      this.scheduledJobs.set(schedule.id, job);

      logger.info('Scheduled report created', {
        id: schedule.id,
        name: schedule.name,
        cronExpression,
        nextRun: schedule.next_run_at
      });
    } catch (error) {
      logger.error('Error scheduling report:', error);
      throw error;
    }
  }

  /**
   * Execute a scheduled report
   */
  private async executeScheduledReport(job: ScheduledReportJob): Promise<void> {
    try {
      logger.info('Executing scheduled report', { id: job.id, name: job.name });

      // Update last run time
      await this.getDB().execute(
        'UPDATE scheduled_reports SET last_run_at = NOW() WHERE id = ?',
        [job.id]
      );

      // Generate date range based on report type
      const dateRange = this.generateDateRange(job.type);

      // Prepare report configuration
      const reportConfig = {
        type: job.type as any,
        format: job.format as any,
        sections: job.report_config.sections || [],
        filters: {
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
          ...job.report_config.filters
        },
        branding: job.report_config.branding
      };

      // Generate the report
      const generatedReport = await reportGenerationService.generateReport(reportConfig);

      // Send email if recipients are specified
      if (job.recipients && job.recipients.length > 0) {
        await emailService.sendReport(
          job.recipients,
          generatedReport.filename,
          generatedReport.filepath,
          job.type,
          'Automated System'
        );

        logger.info('Scheduled report emailed successfully', {
          reportId: generatedReport.filename,
          recipients: job.recipients
        });
      }

      // Calculate and update next run time
      const nextRunTime = this.calculateNextRunTime(job.type, job.schedule_config);
      await this.getDB().execute(
        'UPDATE scheduled_reports SET next_run_at = ? WHERE id = ?',
        [nextRunTime, job.id]
      );

      logger.info('Scheduled report executed successfully', {
        id: job.id,
        reportId: generatedReport.filename,
        nextRun: nextRunTime
      });
    } catch (error) {
      logger.error('Error executing scheduled report:', error);
      
      // Update error status in database
      await this.getDB().execute(
        'UPDATE scheduled_reports SET last_run_at = NOW() WHERE id = ?',
        [job.id]
      );
    }
  }

  /**
   * Remove a scheduled report
   */
  async removeScheduledReport(scheduleId: number): Promise<void> {
    const job = this.scheduledJobs.get(scheduleId);
    if (job && job.task) {
      job.task.stop();
      job.task.destroy();
    }
    this.scheduledJobs.delete(scheduleId);
    
    logger.info('Scheduled report removed', { id: scheduleId });
  }

  /**
   * Update a scheduled report
   */
  async updateScheduledReport(scheduleId: number, updatedSchedule: any): Promise<void> {
    // Remove existing schedule
    await this.removeScheduledReport(scheduleId);
    
    // Add updated schedule
    await this.scheduleReport(updatedSchedule);
  }

  /**
   * Generate cron expression from schedule configuration
   */
  private generateCronExpression(type: string, config: any): string {
    const hour = config.hour || 6;
    const minute = config.minute || 0;

    switch (type) {
      case 'daily':
        return `${minute} ${hour} * * *`; // Every day at specified time
      
      case 'weekly':
        const dayOfWeek = config.dayOfWeek || 1; // Default to Monday
        return `${minute} ${hour} * * ${dayOfWeek}`; // Every week on specified day
      
      case 'monthly':
        const dayOfMonth = config.dayOfMonth || 1; // Default to 1st of month
        return `${minute} ${hour} ${dayOfMonth} * *`; // Every month on specified day
      
      default:
        return `${minute} ${hour} * * *`; // Default to daily
    }
  }

  /**
   * Generate date range for report based on type
   */
  private generateDateRange(type: string): { startDate: Date; endDate: Date } {
    const now = new Date();
    const endDate = new Date(now);
    let startDate: Date;

    switch (type) {
      case 'daily':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000); // Yesterday
        break;
      
      case 'weekly':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); // Last 7 days
        break;
      
      case 'monthly':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); // Last 30 days
        break;
      
      default:
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000); // Default to daily
    }

    return { startDate, endDate };
  }

  /**
   * Calculate next run time
   */
  private calculateNextRunTime(type: string, scheduleConfig: any): string {
    const now = new Date();
    const nextRun = new Date(now);

    switch (type) {
      case 'daily':
        nextRun.setDate(now.getDate() + 1);
        nextRun.setHours(scheduleConfig.hour || 6, scheduleConfig.minute || 0, 0, 0);
        break;
      
      case 'weekly':
        const daysUntilNext = (7 + (scheduleConfig.dayOfWeek || 1) - now.getDay()) % 7;
        nextRun.setDate(now.getDate() + (daysUntilNext || 7));
        nextRun.setHours(scheduleConfig.hour || 6, scheduleConfig.minute || 0, 0, 0);
        break;
      
      case 'monthly':
        nextRun.setMonth(now.getMonth() + 1, scheduleConfig.dayOfMonth || 1);
        nextRun.setHours(scheduleConfig.hour || 6, scheduleConfig.minute || 0, 0, 0);
        break;
      
      default:
        nextRun.setDate(now.getDate() + 1);
    }

    return nextRun.toISOString();
  }

  /**
   * Get status of all scheduled reports
   */
  getScheduledReportsStatus(): Array<{
    id: number;
    name: string;
    type: string;
    cronExpression: string;
    isRunning: boolean;
    nextRun?: Date;
  }> {
    return Array.from(this.scheduledJobs.values()).map(job => ({
      id: job.id,
      name: job.name,
      type: job.type,
      cronExpression: job.cronExpression,
      isRunning: job.task ? true : false,
      nextRun: undefined // node-cron doesn't expose nextDate in this version
    }));
  }

  /**
   * Stop all scheduled reports
   */
  async stopAll(): Promise<void> {
    for (const job of this.scheduledJobs.values()) {
      if (job.task) {
        job.task.stop();
        job.task.destroy();
      }
    }
    this.scheduledJobs.clear();
    logger.info('All scheduled reports stopped');
  }
}

// Export singleton instance
export const reportSchedulerService = new ReportSchedulerService();