import express from 'express';
import { RealtimeController } from '../controllers/realtimeController';
import { authenticateToken, requireAnyRole, requireManagerOrAdmin } from '../middleware/auth';

const router = express.Router();
const realtimeController = new RealtimeController();

// All routes require authentication
router.use(authenticateToken);

// GET /api/realtime/stats - Get real-time statistics
router.get('/stats', requireAnyRole, realtimeController.getRealtimeStats);

// GET /api/realtime/alerts - Get recent alerts
router.get('/alerts', requireAnyRole, realtimeController.getRecentAlerts);

// POST /api/realtime/alerts/:id/acknowledge - Acknowledge alert
router.post('/alerts/:id/acknowledge', requireManagerOrAdmin, realtimeController.acknowledgeAlert);

// GET /api/realtime/vehicles/active - Get currently active vehicles
router.get('/vehicles/active', requireAnyRole, realtimeController.getActiveVehicles);

// GET /api/realtime/tracking-sessions - Get active tracking sessions
router.get('/tracking-sessions', requireAnyRole, realtimeController.getTrackingSessions);

// POST /api/realtime/geofences - Create geofence
router.post('/geofences', requireManagerOrAdmin, realtimeController.createGeofence);

// GET /api/realtime/geofences - Get geofences
router.get('/geofences', requireAnyRole, realtimeController.getGeofences);

// GET /api/realtime/driver-behavior/:driverId - Get driver behavior analytics
router.get('/driver-behavior/:driverId', requireAnyRole, realtimeController.getDriverBehavior);

// GET /api/realtime/fuel-analytics/:vehicleId - Get fuel consumption analytics
router.get('/fuel-analytics/:vehicleId', requireAnyRole, realtimeController.getFuelAnalytics);

// POST /api/realtime/traccar/sync - Sync with Traccar server
router.post('/traccar/sync', requireManagerOrAdmin, realtimeController.syncWithTraccar);

// GET /api/realtime/traccar/status - Get Traccar connection status
router.get('/traccar/status', requireManagerOrAdmin, realtimeController.getTraccarStatus);

export default router;