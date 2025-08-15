import { Response, NextFunction } from 'express';
import { getDatabase } from '../config/database';
import { AuthenticatedRequest } from '../middleware/auth';
import { ValidationError, NotFoundError, AuthorizationError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';
import { socketService } from '../services/socketService';

interface DeliveryData {
  deliveryId: string;
  vehicleId: number;
  driverId: number;
  customerName: string;
  customerPhone?: string;
  deliveryAddress: string;
  deliveryLatitude?: number;
  deliveryLongitude?: number;
  scheduledTime: string;
  notes?: string;
}

export class DeliveryController {
  private get db() {
    return getDatabase();
  }

  // Get all deliveries (admin/manager only)
  getDeliveries = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = (page - 1) * limit;
      const status = req.query.status as string;
      const driverId = req.query.driverId as string;

      let whereClause = 'WHERE 1=1';
      const params: any[] = [];

      if (status) {
        whereClause += ' AND d.status = ?';
        params.push(status);
      }

      if (driverId) {
        whereClause += ' AND d.driver_id = ?';
        params.push(parseInt(driverId));
      }

      const query = `
        SELECT 
          d.*,
          v.name as vehicle_name,
          v.registration_number,
          u.full_name as driver_name,
          u.phone_number as driver_phone
        FROM deliveries d
        LEFT JOIN vehicles v ON d.vehicle_id = v.id
        LEFT JOIN users u ON d.driver_id = u.id
        ${whereClause}
        ORDER BY d.scheduled_time ASC
        LIMIT ? OFFSET ?
      `;

      const [deliveries] = await this.db.execute(query, [...params, limit, offset]);

      // Get total count
      const countQuery = `SELECT COUNT(*) as total FROM deliveries d ${whereClause}`;
      const [countResult] = await this.db.execute(countQuery, params);
      const total = (countResult as any[])[0].total;

      res.json({
        success: true,
        deliveries,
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

  // Get deliveries for a specific driver
  getDriverDeliveries = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const driverId = parseInt(req.params.driverId);
      const date = req.query.date as string || new Date().toISOString().split('T')[0];

      // Check authorization - drivers can only see their own deliveries
      if (req.user?.role === 'driver' && req.user.id !== driverId) {
        throw new AuthorizationError('Access denied to other driver\'s deliveries');
      }

      const query = `
        SELECT 
          d.*,
          v.name as vehicle_name,
          v.registration_number
        FROM deliveries d
        LEFT JOIN vehicles v ON d.vehicle_id = v.id
        WHERE d.driver_id = ? 
        AND DATE(d.scheduled_time) = ?
        ORDER BY d.scheduled_time ASC
      `;

      const [deliveries] = await this.db.execute(query, [driverId, date]);

      res.json({
        success: true,
        deliveries
      });
    } catch (error) {
      next(error);
    }
  };

  // Create new delivery (admin/manager only)
  createDelivery = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const deliveryData: DeliveryData = req.body;

      // Validate vehicle exists and is active
      const [vehicles] = await this.db.execute(
        'SELECT id FROM vehicles WHERE id = ? AND status = "active"',
        [deliveryData.vehicleId]
      );

      if ((vehicles as any[]).length === 0) {
        throw new ValidationError('Invalid or inactive vehicle');
      }

      // Validate driver exists and is active
      const [drivers] = await this.db.execute(
        'SELECT id FROM users WHERE id = ? AND role = "driver" AND is_active = TRUE',
        [deliveryData.driverId]
      );

      if ((drivers as any[]).length === 0) {
        throw new ValidationError('Invalid or inactive driver');
      }

      // Check if delivery ID already exists
      const [existing] = await this.db.execute(
        'SELECT id FROM deliveries WHERE delivery_id = ?',
        [deliveryData.deliveryId]
      );

      if ((existing as any[]).length > 0) {
        throw new ValidationError('Delivery ID already exists');
      }

      // Insert new delivery
      const [result] = await this.db.execute(
        `INSERT INTO deliveries (
          delivery_id, vehicle_id, driver_id, customer_name, customer_phone,
          delivery_address, delivery_latitude, delivery_longitude, 
          scheduled_time, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          deliveryData.deliveryId,
          deliveryData.vehicleId,
          deliveryData.driverId,
          deliveryData.customerName,
          deliveryData.customerPhone || null,
          deliveryData.deliveryAddress,
          deliveryData.deliveryLatitude || null,
          deliveryData.deliveryLongitude || null,
          deliveryData.scheduledTime,
          deliveryData.notes || null
        ]
      );

      const newDeliveryId = (result as any).insertId;

      // Notify driver about new delivery
      socketService.emitToDriver(deliveryData.driverId, 'new_delivery', {
        deliveryId: deliveryData.deliveryId,
        customerName: deliveryData.customerName,
        scheduledTime: deliveryData.scheduledTime
      });

      logger.info('Delivery created', {
        deliveryId: newDeliveryId,
        deliveryCode: deliveryData.deliveryId,
        driverId: deliveryData.driverId,
        createdBy: req.user?.id
      });

      res.status(201).json({
        success: true,
        message: 'Delivery created successfully',
        deliveryId: newDeliveryId
      });
    } catch (error) {
      next(error);
    }
  };

  // Update delivery status
  updateDeliveryStatus = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const deliveryId = parseInt(req.params.id);
      const { status, notes } = req.body;

      const validStatuses = ['assigned', 'in_progress', 'completed', 'cancelled', 'delayed'];
      if (!validStatuses.includes(status)) {
        throw new ValidationError('Invalid status value');
      }

      // Get delivery details
      const [deliveries] = await this.db.execute(
        'SELECT id, driver_id, status as current_status, delivery_id FROM deliveries WHERE id = ?',
        [deliveryId]
      );

      const delivery = (deliveries as any[])[0];
      if (!delivery) {
        throw new NotFoundError('Delivery not found');
      }

      // Check authorization - drivers can only update their own deliveries
      if (req.user?.role === 'driver' && req.user.id !== delivery.driver_id) {
        throw new AuthorizationError('Access denied to this delivery');
      }

      // Update delivery status
      const updateFields = ['status = ?'];
      const updateParams = [status];

      if (notes) {
        updateFields.push('notes = ?');
        updateParams.push(notes);
      }

      // Set completion time if completed
      if (status === 'completed') {
        updateFields.push('actual_delivery_time = NOW()');
      }

      updateFields.push('updated_at = NOW()');
      updateParams.push(deliveryId);

      await this.db.execute(
        `UPDATE deliveries SET ${updateFields.join(', ')} WHERE id = ?`,
        updateParams
      );

      // Broadcast status update
      socketService.emitToFleetManagers('delivery_status_update', {
        deliveryId: delivery.delivery_id,
        status,
        updatedBy: req.user?.fullName,
        timestamp: new Date().toISOString()
      });

      logger.info('Delivery status updated', {
        deliveryId,
        deliveryCode: delivery.delivery_id,
        oldStatus: delivery.current_status,
        newStatus: status,
        updatedBy: req.user?.id
      });

      res.json({
        success: true,
        message: 'Delivery status updated successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  // Get delivery details
  getDelivery = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const deliveryId = parseInt(req.params.id);

      const query = `
        SELECT 
          d.*,
          v.name as vehicle_name,
          v.registration_number,
          u.full_name as driver_name,
          u.phone_number as driver_phone,
          u.email as driver_email
        FROM deliveries d
        LEFT JOIN vehicles v ON d.vehicle_id = v.id
        LEFT JOIN users u ON d.driver_id = u.id
        WHERE d.id = ?
      `;

      const [deliveries] = await this.db.execute(query, [deliveryId]);
      const delivery = (deliveries as any[])[0];

      if (!delivery) {
        throw new NotFoundError('Delivery not found');
      }

      // Check authorization - drivers can only see their own deliveries
      if (req.user?.role === 'driver' && req.user.id !== delivery.driver_id) {
        throw new AuthorizationError('Access denied to this delivery');
      }

      res.json({
        success: true,
        delivery
      });
    } catch (error) {
      next(error);
    }
  };

  // Delete delivery (admin/manager only)
  deleteDelivery = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const deliveryId = parseInt(req.params.id);

      // Check if delivery exists
      const [existing] = await this.db.execute(
        'SELECT id, delivery_id, status FROM deliveries WHERE id = ?',
        [deliveryId]
      );

      const delivery = (existing as any[])[0];
      if (!delivery) {
        throw new NotFoundError('Delivery not found');
      }

      // Don't allow deletion of completed deliveries
      if (delivery.status === 'completed') {
        throw new ValidationError('Cannot delete completed deliveries');
      }

      // Soft delete by setting status to cancelled
      await this.db.execute(
        'UPDATE deliveries SET status = "cancelled", updated_at = NOW() WHERE id = ?',
        [deliveryId]
      );

      logger.info('Delivery cancelled', {
        deliveryId,
        deliveryCode: delivery.delivery_id,
        deletedBy: req.user?.id
      });

      res.json({
        success: true,
        message: 'Delivery cancelled successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  // Get delivery statistics
  getDeliveryStats = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const driverId = req.query.driverId as string;
      const startDate = req.query.startDate as string || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const endDate = req.query.endDate as string || new Date().toISOString();

      let whereClause = 'WHERE scheduled_time BETWEEN ? AND ?';
      const params = [startDate, endDate];

      if (driverId) {
        whereClause += ' AND driver_id = ?';
        params.push(driverId);
      }

      // Check authorization for driver role
      if (req.user?.role === 'driver') {
        if (driverId && parseInt(driverId) !== req.user.id) {
          throw new AuthorizationError('Access denied to other driver\'s statistics');
        }
        whereClause += driverId ? '' : ' AND driver_id = ?';
        if (!driverId) params.push(req.user.id.toString());
      }

      const [stats] = await this.db.execute(`
        SELECT 
          COUNT(*) as total_deliveries,
          SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_deliveries,
          SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_deliveries,
          SUM(CASE WHEN status = 'delayed' THEN 1 ELSE 0 END) as delayed_deliveries,
          SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_deliveries,
          AVG(CASE 
            WHEN status = 'completed' AND actual_delivery_time IS NOT NULL 
            THEN TIMESTAMPDIFF(MINUTE, scheduled_time, actual_delivery_time) 
            ELSE NULL 
          END) as avg_delivery_time_minutes
        FROM deliveries 
        ${whereClause}
      `, params);

      const statistics = (stats as any[])[0];
      const completionRate = statistics.total_deliveries > 0 
        ? (statistics.completed_deliveries / statistics.total_deliveries * 100).toFixed(1)
        : '0';

      res.json({
        success: true,
        statistics: {
          ...statistics,
          completion_rate: parseFloat(completionRate),
          avg_delivery_time_minutes: statistics.avg_delivery_time_minutes ? 
            Math.round(statistics.avg_delivery_time_minutes) : null
        }
      });
    } catch (error) {
      next(error);
    }
  };
}