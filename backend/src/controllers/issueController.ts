import { Response, NextFunction } from 'express';
import { getDatabase } from '../config/database';
import { AuthenticatedRequest } from '../middleware/auth';
import { ValidationError, NotFoundError, AuthorizationError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';
import { socketService } from '../services/socketService';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

interface IssueReportData {
  issueType: 'maintenance' | 'emergency' | 'route_deviation' | 'other';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  location: {
    latitude: number;
    longitude: number;
  };
  photos: string[];
  requiresImmediateResponse: boolean;
  estimatedRepairTime?: string;
  affectsDelivery: boolean;
  vehicleId?: number;
}

export class IssueController {
  private get db() {
    return getDatabase();
  }

  // Create new issue report
  createIssue = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const issueData: IssueReportData = req.body;

      // Validate required fields
      if (!issueData.issueType || !issueData.severity || !issueData.title || !issueData.description) {
        throw new ValidationError('Missing required fields');
      }

      // Get driver's assigned vehicle if not provided
      let vehicleId = issueData.vehicleId;
      if (!vehicleId && req.user?.role === 'driver') {
        const [vehicles] = await this.db.execute(
          'SELECT id FROM vehicles WHERE assigned_driver_id = ? AND status = "active"',
          [req.user.id]
        );
        const vehicle = (vehicles as any[])[0];
        if (vehicle) {
          vehicleId = vehicle.id;
        }
      }

      // Insert issue report
      const [result] = await this.db.execute(
        `INSERT INTO issue_reports (
          reported_by, vehicle_id, issue_type, severity, title, description,
          latitude, longitude, requires_immediate_response, estimated_repair_time,
          affects_delivery, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', NOW())`,
        [
          req.user?.id,
          vehicleId || null,
          issueData.issueType,
          issueData.severity,
          issueData.title,
          issueData.description,
          issueData.location.latitude,
          issueData.location.longitude,
          issueData.requiresImmediateResponse,
          issueData.estimatedRepairTime || null,
          issueData.affectsDelivery
        ]
      );

      const issueId = (result as any).insertId;

      // Save photos if provided
      const savedPhotoPaths: string[] = [];
      if (issueData.photos && issueData.photos.length > 0) {
        const uploadsDir = path.join(process.cwd(), 'uploads', 'issues', issueId.toString());
        if (!fs.existsSync(uploadsDir)) {
          fs.mkdirSync(uploadsDir, { recursive: true });
        }

        for (let i = 0; i < issueData.photos.length; i++) {
          const photoData = issueData.photos[i];
          if (photoData.startsWith('data:image/')) {
            const base64Data = photoData.replace(/^data:image\/\w+;base64,/, '');
            const buffer = Buffer.from(base64Data, 'base64');
            const filename = `photo_${i + 1}_${uuidv4()}.jpg`;
            const filepath = path.join(uploadsDir, filename);
            
            fs.writeFileSync(filepath, buffer);
            savedPhotoPaths.push(`/uploads/issues/${issueId}/${filename}`);
          }
        }

        // Update issue with photo paths
        await this.db.execute(
          'UPDATE issue_reports SET photo_paths = ? WHERE id = ?',
          [JSON.stringify(savedPhotoPaths), issueId]
        );
      }

      // Create fleet alert
      await this.db.execute(
        `INSERT INTO fleet_alerts (
          alert_type, vehicle_id, user_id, severity, title, message, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, NOW())`,
        [
          issueData.issueType,
          vehicleId || null,
          req.user?.id,
          issueData.severity,
          issueData.title,
          `Issue reported: ${issueData.description}`
        ]
      );

      // Broadcast issue to fleet managers
      const issueAlert = {
        issueId,
        issueType: issueData.issueType,
        severity: issueData.severity,
        title: issueData.title,
        description: issueData.description,
        reportedBy: req.user?.fullName,
        vehicleId,
        location: issueData.location,
        requiresImmediateResponse: issueData.requiresImmediateResponse,
        affectsDelivery: issueData.affectsDelivery,
        timestamp: new Date().toISOString()
      };

      socketService.emitToFleetManagers('issue_reported', issueAlert);

      // Send critical/emergency alerts immediately
      if (issueData.severity === 'critical' || issueData.issueType === 'emergency') {
        socketService.emitToFleetManagers('emergency_alert', {
          ...issueAlert,
          message: `URGENT: ${issueData.title} - Immediate attention required`
        });
      }

      logger.info('Issue reported', {
        issueId,
        issueType: issueData.issueType,
        severity: issueData.severity,
        reportedBy: req.user?.id,
        vehicleId,
        requiresImmediateResponse: issueData.requiresImmediateResponse,
        photosCount: savedPhotoPaths.length
      });

      res.status(201).json({
        success: true,
        message: 'Issue reported successfully',
        issueId,
        photosUploaded: savedPhotoPaths.length,
        alertSent: true
      });
    } catch (error) {
      next(error);
    }
  };

  // Get issues (with filtering)
  getIssues = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = (page - 1) * limit;
      const status = req.query.status as string;
      const severity = req.query.severity as string;
      const issueType = req.query.issueType as string;
      const vehicleId = req.query.vehicleId as string;

      let whereClause = 'WHERE 1=1';
      const params: any[] = [];

      // Filter by status
      if (status) {
        whereClause += ' AND ir.status = ?';
        params.push(status);
      }

      // Filter by severity
      if (severity) {
        whereClause += ' AND ir.severity = ?';
        params.push(severity);
      }

      // Filter by issue type
      if (issueType) {
        whereClause += ' AND ir.issue_type = ?';
        params.push(issueType);
      }

      // Filter by vehicle
      if (vehicleId) {
        whereClause += ' AND ir.vehicle_id = ?';
        params.push(parseInt(vehicleId));
      }

      // Drivers can only see their own issues
      if (req.user?.role === 'driver') {
        whereClause += ' AND ir.reported_by = ?';
        params.push(req.user.id);
      }

      const query = `
        SELECT 
          ir.*,
          u.full_name as reported_by_name,
          v.name as vehicle_name,
          v.registration_number,
          resolved_u.full_name as resolved_by_name
        FROM issue_reports ir
        LEFT JOIN users u ON ir.reported_by = u.id
        LEFT JOIN vehicles v ON ir.vehicle_id = v.id
        LEFT JOIN users resolved_u ON ir.resolved_by = resolved_u.id
        ${whereClause}
        ORDER BY 
          CASE ir.severity 
            WHEN 'critical' THEN 1 
            WHEN 'high' THEN 2 
            WHEN 'medium' THEN 3 
            WHEN 'low' THEN 4 
          END,
          ir.created_at DESC
        LIMIT ? OFFSET ?
      `;

      const [issues] = await this.db.execute(query, [...params, limit, offset]);

      // Parse photo paths for each issue
      const issuesWithPhotos = (issues as any[]).map(issue => ({
        ...issue,
        photo_paths: issue.photo_paths ? JSON.parse(issue.photo_paths) : []
      }));

      // Get total count
      const countQuery = `SELECT COUNT(*) as total FROM issue_reports ir ${whereClause}`;
      const [countResult] = await this.db.execute(countQuery, params);
      const total = (countResult as any[])[0].total;

      res.json({
        success: true,
        issues: issuesWithPhotos,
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

  // Get specific issue
  getIssue = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const issueId = parseInt(req.params.id);

      const query = `
        SELECT 
          ir.*,
          u.full_name as reported_by_name,
          u.phone_number as reported_by_phone,
          v.name as vehicle_name,
          v.registration_number,
          resolved_u.full_name as resolved_by_name
        FROM issue_reports ir
        LEFT JOIN users u ON ir.reported_by = u.id
        LEFT JOIN vehicles v ON ir.vehicle_id = v.id
        LEFT JOIN users resolved_u ON ir.resolved_by = resolved_u.id
        WHERE ir.id = ?
      `;

      const [issues] = await this.db.execute(query, [issueId]);
      const issue = (issues as any[])[0];

      if (!issue) {
        throw new NotFoundError('Issue not found');
      }

      // Check authorization - drivers can only see their own issues
      if (req.user?.role === 'driver' && issue.reported_by !== req.user.id) {
        throw new AuthorizationError('Access denied to this issue');
      }

      // Parse photo paths
      issue.photo_paths = issue.photo_paths ? JSON.parse(issue.photo_paths) : [];

      res.json({
        success: true,
        issue
      });
    } catch (error) {
      next(error);
    }
  };

  // Update issue status
  updateIssueStatus = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const issueId = parseInt(req.params.id);
      const { status, resolution, estimatedCompletionTime } = req.body;

      const validStatuses = ['open', 'in_progress', 'resolved', 'closed'];
      if (!validStatuses.includes(status)) {
        throw new ValidationError('Invalid status value');
      }

      // Get issue details
      const [issues] = await this.db.execute(
        'SELECT id, reported_by, status as current_status, title FROM issue_reports WHERE id = ?',
        [issueId]
      );

      const issue = (issues as any[])[0];
      if (!issue) {
        throw new NotFoundError('Issue not found');
      }

      // Update issue
      const updateFields = ['status = ?', 'updated_at = NOW()'];
      const updateParams = [status];

      if (resolution) {
        updateFields.push('resolution = ?');
        updateParams.push(resolution);
      }

      if (estimatedCompletionTime) {
        updateFields.push('estimated_completion_time = ?');
        updateParams.push(estimatedCompletionTime);
      }

      if (status === 'resolved' || status === 'closed') {
        updateFields.push('resolved_by = ?', 'resolved_at = NOW()');
        updateParams.push(req.user?.id);
      }

      updateParams.push(issueId);

      await this.db.execute(
        `UPDATE issue_reports SET ${updateFields.join(', ')} WHERE id = ?`,
        updateParams
      );

      // Notify the reporter about status change
      socketService.emitToDriver(issue.reported_by, 'issue_status_update', {
        issueId,
        title: issue.title,
        oldStatus: issue.current_status,
        newStatus: status,
        resolution,
        updatedBy: req.user?.fullName,
        timestamp: new Date().toISOString()
      });

      logger.info('Issue status updated', {
        issueId,
        oldStatus: issue.current_status,
        newStatus: status,
        updatedBy: req.user?.id
      });

      res.json({
        success: true,
        message: 'Issue status updated successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  // Get issue photos
  getIssuePhoto = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const issueId = parseInt(req.params.id);
      const photoName = req.params.photoName;

      // Validate issue exists and user has access
      const [issues] = await this.db.execute(
        'SELECT reported_by FROM issue_reports WHERE id = ?',
        [issueId]
      );

      const issue = (issues as any[])[0];
      if (!issue) {
        throw new NotFoundError('Issue not found');
      }

      // Check authorization
      if (req.user?.role === 'driver' && req.user.id !== issue.reported_by) {
        throw new AuthorizationError('Access denied to this issue');
      }

      // Serve the photo file
      const photoPath = path.join(process.cwd(), 'uploads', 'issues', issueId.toString(), photoName);
      
      if (!fs.existsSync(photoPath)) {
        throw new NotFoundError('Photo not found');
      }

      // Set appropriate content type
      const ext = path.extname(photoName).toLowerCase();
      const contentType = ext === '.png' ? 'image/png' : 'image/jpeg';
      
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache for 1 year
      
      const fileStream = fs.createReadStream(photoPath);
      fileStream.pipe(res);
    } catch (error) {
      next(error);
    }
  };

  // Get issue statistics
  getIssueStats = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const startDate = req.query.startDate as string || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const endDate = req.query.endDate as string || new Date().toISOString();

      let whereClause = 'WHERE created_at BETWEEN ? AND ?';
      const params = [startDate, endDate];

      // Drivers can only see their own stats
      if (req.user?.role === 'driver') {
        whereClause += ' AND reported_by = ?';
        params.push(req.user.id.toString());
      }

      const [stats] = await this.db.execute(`
        SELECT 
          COUNT(*) as total_issues,
          SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) as open_issues,
          SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_issues,
          SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) as resolved_issues,
          SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) as closed_issues,
          SUM(CASE WHEN severity = 'critical' THEN 1 ELSE 0 END) as critical_issues,
          SUM(CASE WHEN severity = 'high' THEN 1 ELSE 0 END) as high_issues,
          SUM(CASE WHEN issue_type = 'emergency' THEN 1 ELSE 0 END) as emergency_issues,
          SUM(CASE WHEN issue_type = 'maintenance' THEN 1 ELSE 0 END) as maintenance_issues,
          AVG(CASE 
            WHEN status IN ('resolved', 'closed') AND resolved_at IS NOT NULL 
            THEN TIMESTAMPDIFF(HOUR, created_at, resolved_at) 
            ELSE NULL 
          END) as avg_resolution_time_hours
        FROM issue_reports 
        ${whereClause}
      `, params);

      const statistics = (stats as any[])[0];

      res.json({
        success: true,
        statistics: {
          ...statistics,
          avg_resolution_time_hours: statistics.avg_resolution_time_hours ? 
            Math.round(statistics.avg_resolution_time_hours * 10) / 10 : null
        }
      });
    } catch (error) {
      next(error);
    }
  };
}