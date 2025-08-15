import { Response, NextFunction } from 'express';
import { getDatabase } from '../config/database';
import { AuthenticatedRequest } from '../middleware/auth';
import { ValidationError, NotFoundError, AuthorizationError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';
import { socketService } from '../services/socketService';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

interface DeliveryCompletionData {
  status: 'completed' | 'failed';
  customerName?: string;
  customerSignature?: string;
  deliveryPhotos: string[];
  notes?: string;
  failureReason?: string;
}

export class DeliveryCompletionController {
  private get db() {
    return getDatabase();
  }

  completeDelivery = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const deliveryId = parseInt(req.params.id);
      const completionData: DeliveryCompletionData = req.body;

      // Get delivery details
      const [deliveries] = await this.db.execute(
        `SELECT d.*, v.name as vehicle_name 
         FROM deliveries d 
         LEFT JOIN vehicles v ON d.vehicle_id = v.id 
         WHERE d.id = ?`,
        [deliveryId]
      );

      const delivery = (deliveries as any[])[0];
      if (!delivery) {
        throw new NotFoundError('Delivery not found');
      }

      // Check authorization - drivers can only complete their own deliveries
      if (req.user?.role === 'driver' && req.user.id !== delivery.driver_id) {
        throw new AuthorizationError('Access denied to this delivery');
      }

      // Validate delivery can be completed
      if (delivery.status === 'completed' || delivery.status === 'cancelled') {
        throw new ValidationError('Delivery has already been completed or cancelled');
      }

      // Create uploads directory if it doesn't exist
      const uploadsDir = path.join(process.cwd(), 'uploads', 'deliveries', deliveryId.toString());
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }

      // Save delivery photos
      const savedPhotoPaths: string[] = [];
      for (let i = 0; i < completionData.deliveryPhotos.length; i++) {
        const photoData = completionData.deliveryPhotos[i];
        if (photoData.startsWith('data:image/')) {
          const base64Data = photoData.replace(/^data:image\/\w+;base64,/, '');
          const buffer = Buffer.from(base64Data, 'base64');
          const filename = `photo_${i + 1}_${uuidv4()}.jpg`;
          const filepath = path.join(uploadsDir, filename);
          
          fs.writeFileSync(filepath, buffer);
          savedPhotoPaths.push(`/uploads/deliveries/${deliveryId}/${filename}`);
        }
      }

      // Save customer signature if provided
      let signaturePath: string | null = null;
      if (completionData.customerSignature && completionData.customerSignature.startsWith('data:image/')) {
        const base64Data = completionData.customerSignature.replace(/^data:image\/\w+;base64,/, '');
        const buffer = Buffer.from(base64Data, 'base64');
        const filename = `signature_${uuidv4()}.png`;
        const filepath = path.join(uploadsDir, filename);
        
        fs.writeFileSync(filepath, buffer);
        signaturePath = `/uploads/deliveries/${deliveryId}/${filename}`;
      }

      // Update delivery in database
      const updateFields = ['status = ?', 'updated_at = NOW()'];
      const updateParams: any[] = [completionData.status];

      if (completionData.status === 'completed') {
        updateFields.push('actual_delivery_time = NOW()');
        
        if (completionData.customerName) {
          updateFields.push('customer_received_by = ?');
          updateParams.push(completionData.customerName);
        }
      }

      if (completionData.notes) {
        updateFields.push('notes = ?');
        updateParams.push(completionData.notes);
      }

      if (completionData.failureReason) {
        updateFields.push('failure_reason = ?');
        updateParams.push(completionData.failureReason);
      }

      updateParams.push(deliveryId);

      await this.db.execute(
        `UPDATE deliveries SET ${updateFields.join(', ')} WHERE id = ?`,
        updateParams
      );

      // Insert delivery completion record
      await this.db.execute(
        `INSERT INTO delivery_completions (
          delivery_id, completed_by, completion_type, customer_name, 
          signature_path, photo_paths, notes, failure_reason, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          deliveryId,
          req.user?.id,
          completionData.status,
          completionData.customerName || null,
          signaturePath,
          JSON.stringify(savedPhotoPaths),
          completionData.notes || null,
          completionData.failureReason || null
        ]
      );

      // Broadcast delivery completion
      const completionEvent = {
        deliveryId: delivery.delivery_id,
        status: completionData.status,
        customerName: completionData.customerName,
        completedBy: req.user?.fullName,
        timestamp: new Date().toISOString(),
        vehicleName: delivery.vehicle_name
      };

      socketService.emitToFleetManagers('delivery_completed', completionEvent);

      // If delivery failed, also send alert
      if (completionData.status === 'failed') {
        socketService.emitToFleetManagers('delivery_failed', {
          ...completionEvent,
          reason: completionData.failureReason
        });
      }

      logger.info('Delivery completed', {
        deliveryId,
        deliveryCode: delivery.delivery_id,
        status: completionData.status,
        completedBy: req.user?.id,
        customerName: completionData.customerName,
        photosCount: savedPhotoPaths.length,
        hasSignature: !!signaturePath
      });

      res.json({
        success: true,
        message: `Delivery ${completionData.status} successfully`,
        completionId: deliveryId,
        photosUploaded: savedPhotoPaths.length,
        signatureCaptured: !!signaturePath
      });
    } catch (error) {
      next(error);
    }
  };

  getDeliveryCompletion = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const deliveryId = parseInt(req.params.id);

      // Get delivery completion details
      const [completions] = await this.db.execute(
        `SELECT 
          dc.*,
          d.delivery_id,
          d.customer_name as original_customer_name,
          u.full_name as completed_by_name
         FROM delivery_completions dc
         LEFT JOIN deliveries d ON dc.delivery_id = d.id
         LEFT JOIN users u ON dc.completed_by = u.id
         WHERE dc.delivery_id = ?
         ORDER BY dc.created_at DESC
         LIMIT 1`,
        [deliveryId]
      );

      const completion = (completions as any[])[0];
      if (!completion) {
        throw new NotFoundError('Delivery completion not found');
      }

      // Parse photo paths
      let photoPaths: string[] = [];
      try {
        photoPaths = JSON.parse(completion.photo_paths || '[]');
      } catch (error) {
        console.error('Error parsing photo paths:', error);
      }

      res.json({
        success: true,
        completion: {
          ...completion,
          photo_paths: photoPaths
        }
      });
    } catch (error) {
      next(error);
    }
  };

  getDeliveryPhotos = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const deliveryId = parseInt(req.params.id);
      const photoName = req.params.photoName;

      // Validate delivery exists and user has access
      const [deliveries] = await this.db.execute(
        'SELECT driver_id FROM deliveries WHERE id = ?',
        [deliveryId]
      );

      const delivery = (deliveries as any[])[0];
      if (!delivery) {
        throw new NotFoundError('Delivery not found');
      }

      // Check authorization
      if (req.user?.role === 'driver' && req.user.id !== delivery.driver_id) {
        throw new AuthorizationError('Access denied to this delivery');
      }

      // Serve the photo file
      const photoPath = path.join(process.cwd(), 'uploads', 'deliveries', deliveryId.toString(), photoName);
      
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
}