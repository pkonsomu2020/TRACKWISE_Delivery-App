import express from 'express';
import { MetricsController } from '../controllers/metricsController';
import { authenticateToken, requireAnyRole } from '../middleware/auth';

const router = express.Router();
const metricsController = new MetricsController();

// All routes require authentication
router.use(authenticateToken);

// GET /api/metrics/delivery - Get delivery performance metrics
router.get('/delivery', requireAnyRole, metricsController.getDeliveryMetrics);

// GET /api/metrics/fuel - Get fuel efficiency and cost metrics
router.get('/fuel', requireAnyRole, metricsController.getFuelMetrics);

// GET /api/metrics/route - Get route optimization metrics
router.get('/route', requireAnyRole, metricsController.getRouteMetrics);

// GET /api/metrics/drivers - Get driver performance rankings
router.get('/drivers', requireAnyRole, metricsController.getDriverMetrics);

// GET /api/metrics/dashboard - Get comprehensive dashboard metrics
router.get('/dashboard', requireAnyRole, metricsController.getDashboardMetrics);

export default router;