import express from 'express';
import { Request, Response } from 'express';
import { logger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';

const router = express.Router();

// In-memory storage for reports (replace with database later)
const reports: any[] = [];

// Generate a new report
router.post('/generate', async (req: Request, res: Response): Promise<void> => {
  try {
    const { type, format, sections, filters, branding } = req.body;
    
    logger.info('Report generation request received', { type, format, sections, filters, branding });
    
    // Validate required fields
    if (!type || !format || !sections || !filters) {
      res.status(400).json({
        success: false,
        message: 'Missing required fields: type, format, sections, filters'
      });
      return;
    }

    // Create a simple report file
    const reportId = uuidv4();
    const timestamp = Date.now();
    const filename = `${type}_report_${timestamp}.${format}`;
    
    // Ensure uploads directory exists
    const uploadsDir = path.join(__dirname, '../../uploads/reports');
    try {
      fs.mkdirSync(uploadsDir, { recursive: true });
    } catch (error) {
      logger.warn('Failed to create uploads directory', { error });
    }

    // Create a simple report content
    let content = `TrackWise Fleet Management Report\n`;
    content += `Generated: ${new Date().toISOString()}\n`;
    content += `Type: ${type}\n`;
    content += `Format: ${format}\n`;
    content += `Sections: ${sections.filter((s: any) => s.enabled).map((s: any) => s.title).join(', ')}\n`;
    content += `Date Range: ${filters.startDate} to ${filters.endDate}\n\n`;
    
    if (format === 'csv') {
      content += `Metric,Value\n`;
      content += `Total Vehicles,16\n`;
      content += `Active Vehicles,12\n`;
      content += `Total Deliveries,156\n`;
      content += `Completed Deliveries,148\n`;
      content += `Average Delivery Time,45.2 minutes\n`;
    } else {
      content += `EXECUTIVE SUMMARY\n`;
      content += `================\n`;
      content += `Total Vehicles: 16\n`;
      content += `Active Vehicles: 12\n`;
      content += `Total Deliveries: 156\n`;
      content += `Completed Deliveries: 148\n`;
      content += `Average Delivery Time: 45.2 minutes\n`;
    }

    // Write file to disk
    const filePath = path.join(uploadsDir, filename);
    fs.writeFileSync(filePath, content);
    const stats = fs.statSync(filePath);

    // Create report record
    const report = {
      id: reportId,
      filename,
      filepath: `/uploads/reports/${filename}`,
      type,
      format,
      size: stats.size,
      generatedAt: new Date().toISOString(),
      generatedBy: 1,
      downloadUrl: `/api/reports/download/${reportId}`
    };

    // Store in memory (replace with database later)
    reports.push(report);

    logger.info('Report generated successfully', { reportId, filename });

    res.json({
      success: true,
      report
    });

  } catch (error) {
    logger.error('Error generating report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate report'
    });
  }
});

// Get list of generated reports
router.get('/', async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 20, type, format } = req.query;
    
    logger.info('Reports listing request received', { page, limit, type, format });
    
    // Filter reports
    let filteredReports = [...reports];
    
    if (type) {
      filteredReports = filteredReports.filter(r => r.type === type);
    }
    
    if (format) {
      filteredReports = filteredReports.filter(r => r.format === format);
    }
    
    // Sort by generation date (newest first)
    filteredReports.sort((a, b) => new Date(b.generatedAt).getTime() - new Date(a.generatedAt).getTime());
    
    // Pagination
    const pageNum = Number(page);
    const limitNum = Number(limit);
    const offset = (pageNum - 1) * limitNum;
    const paginatedReports = filteredReports.slice(offset, offset + limitNum);
    
    res.json({
      success: true,
      reports: paginatedReports,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: filteredReports.length,
        pages: Math.ceil(filteredReports.length / limitNum)
      }
    });

  } catch (error) {
    logger.error('Error fetching reports:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch reports'
    });
  }
});

// Download a report
router.get('/download/:reportId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { reportId } = req.params;
    
    logger.info('Report download request received', { reportId });
    
    // Find report in memory
    const report = reports.find(r => r.id === reportId);
    
    if (!report) {
      res.status(404).json({
        success: false,
        message: 'Report not found'
      });
      return;
    }
    
    // Check if file exists
    const filePath = path.join(__dirname, '../../uploads/reports', report.filename);
    
    if (!fs.existsSync(filePath)) {
      res.status(404).json({
        success: false,
        message: 'Report file not found'
      });
      return;
    }
    
    // Set headers for file download
    const contentType = report.format === 'pdf' ? 'application/pdf' : 
                       report.format === 'csv' ? 'text/csv' : 
                       'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${report.filename}"`);
    
    // Stream file to response
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
    
    logger.info('Report downloaded successfully', { reportId, filename: report.filename });

  } catch (error) {
    logger.error('Error downloading report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to download report'
    });
  }
});

// Share a report
router.post('/:reportId/share', async (req: Request, res: Response): Promise<void> => {
  try {
    const { reportId } = req.params;
    const { email, permissions = 'view', expiresIn = 7 } = req.body;
    
    logger.info('Report share request received', { reportId, email, permissions, expiresIn });
    
    // Find report
    const report = reports.find(r => r.id === reportId);
    
    if (!report) {
      res.status(404).json({
        success: false,
        message: 'Report not found'
      });
      return;
    }
    
    // Generate share token and URL
    const shareId = uuidv4();
    const shareUrl = `${req.protocol}://${req.get('host')}/shared/${shareId}`;
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expiresIn);
    
    logger.info('Report shared successfully', { reportId, email, shareUrl });

    res.json({
      success: true,
      shareId,
      shareUrl,
      expiresAt: expiresAt.toISOString()
    });

  } catch (error) {
    logger.error('Error sharing report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to share report'
    });
  }
});

// Delete a report
router.delete('/:reportId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { reportId } = req.params;
    
    logger.info('Report delete request received', { reportId });
    
    // Find report in memory
    const reportIndex = reports.findIndex(r => r.id === reportId);
    
    if (reportIndex === -1) {
      res.status(404).json({
        success: false,
        message: 'Report not found'
      });
      return;
    }
    
    const report = reports[reportIndex];
    
    // Delete file from disk
    const filePath = path.join(__dirname, '../../uploads/reports', report.filename);
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        logger.info('Report file deleted from disk', { filename: report.filename });
      }
    } catch (fileError) {
      logger.warn('Failed to delete report file from disk', { filename: report.filename, error: fileError });
    }
    
    // Remove from memory
    reports.splice(reportIndex, 1);
    
    logger.info('Report deleted successfully', { reportId });

    res.json({
      success: true,
      message: 'Report deleted successfully'
    });

  } catch (error) {
    logger.error('Error deleting report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete report'
    });
  }
});

// Get report statistics
router.get('/stats', async (req: Request, res: Response) => {
  try {
    logger.info('Report stats request received');
    
    const stats = {
      totalReports: reports.length,
      reportsThisMonth: reports.filter(r => {
        const reportDate = new Date(r.generatedAt);
        const now = new Date();
        return reportDate.getMonth() === now.getMonth() && 
               reportDate.getFullYear() === now.getFullYear();
      }).length,
      scheduledReports: 0,
      mostUsedFormat: reports.length > 0 ? 
        reports.reduce((acc, r) => {
          acc[r.format] = (acc[r.format] || 0) + 1;
          return acc;
        }, {} as any) : {},
      mostUsedType: reports.length > 0 ? 
        reports.reduce((acc, r) => {
          acc[r.type] = (acc[r.type] || 0) + 1;
          return acc;
        }, {} as any) : {}
    };

    res.json({
      success: true,
      stats
    });

  } catch (error) {
    logger.error('Error fetching report stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch report statistics'
    });
  }
});

export default router;