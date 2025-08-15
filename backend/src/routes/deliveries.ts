import express from 'express';
import { DeliveryController } from '../controllers/deliveryController';
import { DeliveryCompletionController } from '../controllers/deliveryCompletionController';
import { authenticateToken, requireManagerOrAdmin, requireAnyRole } from '../middleware/auth';
import { validate, deliverySchema, deliveryStatusSchema } from '../middleware/validation';

const router = express.Router();
const deliveryController = new DeliveryController();
const deliveryCompletionController = new DeliveryCompletionController();

// All routes require authentication
router.use(authenticateToken);

// GET /api/deliveries - Get all deliveries (admin/manager only)
router.get('/', requireManagerOrAdmin, deliveryController.getDeliveries);

// GET /api/deliveries/driver/:driverId - Get deliveries for specific driver
router.get('/driver/:driverId', requireAnyRole, deliveryController.getDriverDeliveries);

// GET /api/deliveries/stats - Get delivery statistics
router.get('/stats', requireAnyRole, deliveryController.getDeliveryStats);

// GET /api/deliveries/:id - Get specific delivery
router.get('/:id', requireAnyRole, deliveryController.getDelivery);

// POST /api/deliveries - Create new delivery (admin/manager only)
router.post('/', requireManagerOrAdmin, validate(deliverySchema), deliveryController.createDelivery);

// POST /api/deliveries/:id/status - Update delivery status
router.post('/:id/status', requireAnyRole, validate(deliveryStatusSchema), deliveryController.updateDeliveryStatus);

// DELETE /api/deliveries/:id - Delete delivery (admin/manager only)
router.delete('/:id', requireManagerOrAdmin, deliveryController.deleteDelivery);

// POST /api/deliveries/:id/complete - Complete delivery with photos and signature
router.post('/:id/complete', requireAnyRole, deliveryCompletionController.completeDelivery);

// GET /api/deliveries/:id/completion - Get delivery completion details
router.get('/:id/completion', requireAnyRole, deliveryCompletionController.getDeliveryCompletion);

// GET /api/deliveries/:id/photos/:photoName - Serve delivery photos
router.get('/:id/photos/:photoName', requireAnyRole, deliveryCompletionController.getDeliveryPhotos);

export default router;