import express from 'express';
import { Request, Response } from 'express';
import { getDatabase } from '../config/database';
import { logger } from '../utils/logger';

const router = express.Router();

// Get all vehicles
router.get('/', async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 50, status, type } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    
    const db = getDatabase();
    
    let query = `
      SELECT 
        v.id,
        v.vehicle_id,
        v.name,
        v.registration_number,
        v.vehicle_type,
        v.status,
        v.fuel_capacity,
        v.created_at,
        v.updated_at,
        u.id as driver_id,
        u.full_name as driver_name,
        u.email as driver_email,
        u.phone_number as driver_phone
      FROM vehicles v
      LEFT JOIN users u ON v.assigned_driver_id = u.id
      WHERE 1=1
    `;
    
    const params: any[] = [];
    
    if (status) {
      query += ' AND v.status = ?';
      params.push(status);
    }
    
    if (type) {
      query += ' AND v.vehicle_type = ?';
      params.push(type);
    }
    
    // Use inlined, sanitized integers for LIMIT/OFFSET to avoid stmt_execute errors
    const limitNum = Math.max(1, Number(limit) || 50);
    const offsetNum = Math.max(0, Number(offset) || 0);
    query += ` ORDER BY v.created_at DESC LIMIT ${limitNum} OFFSET ${offsetNum}`;
    
    const [rows] = await db.execute(query, params) as any[];

    // Map DB rows to frontend vehicle shape
    const vehicles = (rows as any[]).map((r) => ({
      id: String(r.id),
      name: r.name,
      driver: r.driver_name || undefined,
      status: r.status === 'active' ? 'idle' : (r.status === 'maintenance' ? 'maintenance' : 'delivered'),
      vehicleType: r.vehicle_type,
      location: { latitude: -1.2921, longitude: 36.8219 }, // Default Nairobi coordinates
      speed: 0,
      heading: 0,
      engineStatus: 'idle',
      lastUpdate: new Date().toISOString()
    }));
    
    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM vehicles WHERE 1=1';
    const countParams: any[] = [];
    
    if (status) {
      countQuery += ' AND status = ?';
      countParams.push(status);
    }
    
    if (type) {
      countQuery += ' AND vehicle_type = ?';
      countParams.push(type);
    }
    
    const [countResult] = await db.execute(countQuery, countParams) as any[];
    const total = (countResult as any[])[0]?.total || 0;
    
    res.json({
      success: true,
      vehicles,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });

  } catch (error) {
    logger.error('Error fetching vehicles:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch vehicles'
    });
  }
});

// Get vehicle by ID
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    
    const query = `
      SELECT 
        v.*,
        u.id as driver_id,
        u.full_name as driver_name,
        u.email as driver_email,
        u.phone_number as driver_phone
      FROM vehicles v
      LEFT JOIN users u ON v.assigned_driver_id = u.id
      WHERE v.id = ?
    `;
    
    const db = getDatabase();
    const [vehicles] = await db.execute(query, [id]) as any[];
    
    if (vehicles.length === 0) {
      res.status(404).json({
        success: false,
        message: 'Vehicle not found'
      });
      return;
    }
    
    res.json({
      success: true,
      vehicle: vehicles[0]
    });

  } catch (error) {
    logger.error('Error fetching vehicle:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch vehicle'
    });
  }
});

// Get vehicle statistics
router.get('/stats/overview', async (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    
    const statsQuery = `
      SELECT 
        COUNT(*) as totalVehicles,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as activeVehicles,
        COUNT(CASE WHEN status = 'maintenance' THEN 1 END) as maintenanceVehicles,
        COUNT(CASE WHEN status = 'inactive' THEN 1 END) as inactiveVehicles,
        AVG(fuel_efficiency) as avgFuelEfficiency,
        COUNT(CASE WHEN next_maintenance_date <= DATE_ADD(NOW(), INTERVAL 7 DAY) THEN 1 END) as maintenanceDue
      FROM vehicles
    `;
    
    const [statsResult] = await db.execute(statsQuery) as any[];
    
    res.json({
      success: true,
      stats: statsResult[0]
    });

  } catch (error) {
    logger.error('Error fetching vehicle stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch vehicle statistics'
    });
  }
});

// Get vehicle performance data
router.get('/:id/performance', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.query;
    
    const db = getDatabase();
    
    // Get delivery performance
    const deliveryQuery = `
      SELECT 
        COUNT(*) as totalDeliveries,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completedDeliveries,
        AVG(CASE WHEN status = 'completed' THEN TIMESTAMPDIFF(MINUTE, created_at, completed_at) END) as avgDeliveryTime,
        SUM(CASE WHEN status = 'completed' THEN distance END) as totalDistance
      FROM delivery_completions
      WHERE vehicle_id = ? AND created_at BETWEEN ? AND ?
    `;
    
    const [deliveryResult] = await db.execute(deliveryQuery, [id, startDate, endDate]) as any[];
    
    // Get GPS tracking data
    const gpsQuery = `
      SELECT 
        COUNT(*) as totalLocations,
        AVG(speed) as avgSpeed,
        MAX(speed) as maxSpeed,
        MIN(speed) as minSpeed
      FROM gps_locations
      WHERE vehicle_id = ? AND timestamp BETWEEN ? AND ?
    `;
    
    const [gpsResult] = await db.execute(gpsQuery, [id, startDate, endDate]) as any[];
    
    res.json({
      success: true,
      performance: {
        delivery: deliveryResult[0],
        gps: gpsResult[0]
      }
    });

  } catch (error) {
    logger.error('Error fetching vehicle performance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch vehicle performance'
    });
  }
});

// Create new vehicle
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, vehicle_type, driver_id, fuel_efficiency } = req.body;
    
    if (!name || !vehicle_type) {
      res.status(400).json({
        success: false,
        message: 'Name and vehicle type are required'
      });
      return;
    }
    
    const db = getDatabase();
    const insertQuery = `
      INSERT INTO vehicles (name, vehicle_type, driver_id, fuel_efficiency, status)
      VALUES (?, ?, ?, ?, 'active')
    `;
    
    const [result] = await db.execute(insertQuery, [name, vehicle_type, driver_id || null, fuel_efficiency || null]) as any[];
    
    res.status(201).json({
      success: true,
      vehicleId: result.insertId,
      message: 'Vehicle created successfully'
    });

  } catch (error) {
    logger.error('Error creating vehicle:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create vehicle'
    });
  }
});

// Update vehicle
router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    const db = getDatabase();
    const fields: string[] = [];
    const values: any[] = [];
    
    Object.keys(updates).forEach(key => {
      if (key !== 'id') {
        fields.push(`${key} = ?`);
        values.push(updates[key]);
      }
    });
    
    if (fields.length === 0) {
      res.status(400).json({
        success: false,
        message: 'No valid fields to update'
      });
      return;
    }
    
    values.push(id);
    
    const query = `UPDATE vehicles SET ${fields.join(', ')} WHERE id = ?`;
    await db.execute(query, values);
    
    res.json({
      success: true,
      message: 'Vehicle updated successfully'
    });

  } catch (error) {
    logger.error('Error updating vehicle:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update vehicle'
    });
  }
});

// Delete vehicle
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const db = getDatabase();
    await db.execute('DELETE FROM vehicles WHERE id = ?', [id]);
    
    res.json({
      success: true,
      message: 'Vehicle deleted successfully'
    });

  } catch (error) {
    logger.error('Error deleting vehicle:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete vehicle'
    });
  }
});

export default router;