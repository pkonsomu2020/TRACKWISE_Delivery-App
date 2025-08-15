import express from 'express';
import { Request, Response } from 'express';
import { getDatabase } from '../config/database';
import { logger } from '../utils/logger';

const router = express.Router();

// Get all users
router.get('/', async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 50, role, status } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    
    let query = `
      SELECT 
        u.id,
        u.name,
        u.email,
        u.role,
        u.status,
        u.created_at,
        u.updated_at,
        d.phone,
        d.license_number,
        d.safety_score,
        d.experience_years
      FROM users u
      LEFT JOIN drivers d ON u.id = d.user_id
      WHERE 1=1
    `;
    
    const params: any[] = [];
    
    if (role) {
      query += ' AND u.role = ?';
      params.push(role);
    }
    
    if (status) {
      query += ' AND u.status = ?';
      params.push(status);
    }
    
    query += ' ORDER BY u.created_at DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), offset);
    
    const db = getDatabase();
    const [users] = await db.execute(query, params);
    
    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM users WHERE 1=1';
    const countParams: any[] = [];
    
    if (role) {
      countQuery += ' AND role = ?';
      countParams.push(role);
    }
    
    if (status) {
      countQuery += ' AND status = ?';
      countParams.push(status);
    }
    
    const [countResult] = await db.execute(countQuery, countParams) as any[];
    const total = countResult[0].total;
    
    res.json({
      success: true,
      users,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });

  } catch (error) {
    logger.error('Error fetching users:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users'
    });
  }
});

// Get user by ID
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    
    const query = `
      SELECT 
        u.*,
        d.phone,
        d.license_number,
        d.safety_score,
        d.experience_years
      FROM users u
      LEFT JOIN drivers d ON u.id = d.user_id
      WHERE u.id = ?
    `;
    
    const db = getDatabase();
    const [users] = await db.execute(query, [id]) as any[];
    
    if (users.length === 0) {
      res.status(404).json({
        success: false,
        message: 'User not found'
      });
      return;
    }
    
    res.json({
      success: true,
      user: users[0]
    });

  } catch (error) {
    logger.error('Error fetching user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user'
    });
  }
});

// Get user statistics
router.get('/stats/overview', async (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    
    const statsQuery = `
      SELECT 
        COUNT(*) as totalUsers,
        COUNT(CASE WHEN role = 'admin' THEN 1 END) as adminUsers,
        COUNT(CASE WHEN role = 'manager' THEN 1 END) as managerUsers,
        COUNT(CASE WHEN role = 'driver' THEN 1 END) as driverUsers,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as activeUsers,
        COUNT(CASE WHEN status = 'inactive' THEN 1 END) as inactiveUsers
      FROM users
    `;
    
    const [statsResult] = await db.execute(statsQuery) as any[];
    
    res.json({
      success: true,
      stats: statsResult[0]
    });

  } catch (error) {
    logger.error('Error fetching user stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user statistics'
    });
  }
});

// Get driver performance data
router.get('/:id/performance', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.query;
    
    const db = getDatabase();
    
    // Get delivery performance
    const deliveryQuery = `
      SELECT 
        COUNT(*) as totalDeliveries,
        COUNT(CASE WHEN dc.status = 'completed' THEN 1 END) as completedDeliveries,
        AVG(CASE WHEN dc.status = 'completed' THEN TIMESTAMPDIFF(MINUTE, dc.created_at, dc.completed_at) END) as avgDeliveryTime,
        SUM(CASE WHEN dc.status = 'completed' THEN dc.distance END) as totalDistance
      FROM delivery_completions dc
      JOIN vehicles v ON dc.vehicle_id = v.id
      WHERE v.driver_id = ? AND dc.created_at BETWEEN ? AND ?
    `;
    
    const [deliveryResult] = await db.execute(deliveryQuery, [id, startDate, endDate]) as any[];
    
    // Get driver safety data
    const safetyQuery = `
      SELECT 
        safety_score,
        experience_years,
        license_number
      FROM drivers
      WHERE user_id = ?
    `;
    
    const [safetyResult] = await db.execute(safetyQuery, [id]) as any[];
    
    res.json({
      success: true,
      performance: {
        delivery: deliveryResult[0],
        safety: safetyResult[0] || {}
      }
    });

  } catch (error) {
    logger.error('Error fetching user performance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user performance'
    });
  }
});

// Create new user
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, password, role, phone, license_number } = req.body;
    
    if (!name || !email || !password || !role) {
      res.status(400).json({
        success: false,
        message: 'Name, email, password, and role are required'
      });
      return;
    }
    
    const db = getDatabase();
    
    // Create user
    const userQuery = `
      INSERT INTO users (name, email, password, role, status)
      VALUES (?, ?, ?, ?, 'active')
    `;
    
    const [userResult] = await db.execute(userQuery, [name, email, password, role]) as any[];
    const userId = userResult.insertId;
    
    // If user is a driver, create driver record
    if (role === 'driver' && (phone || license_number)) {
      const driverQuery = `
        INSERT INTO drivers (user_id, phone, license_number, safety_score, experience_years)
        VALUES (?, ?, ?, 100, 0)
      `;
      
      await db.execute(driverQuery, [userId, phone || null, license_number || null]);
    }
    
    res.status(201).json({
      success: true,
      userId,
      message: 'User created successfully'
    });

  } catch (error) {
    logger.error('Error creating user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create user'
    });
  }
});

// Update user
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    const db = getDatabase();
    const fields: string[] = [];
    const values: any[] = [];
    
    Object.keys(updates).forEach(key => {
      if (key !== 'id' && key !== 'phone' && key !== 'license_number') {
        fields.push(`${key} = ?`);
        values.push(updates[key]);
      }
    });
    
    if (fields.length > 0) {
      values.push(id);
      const query = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;
      await db.execute(query, values);
    }
    
    // Update driver info if provided
    if (updates.phone || updates.license_number) {
      const driverFields: string[] = [];
      const driverValues: any[] = [];
      
      if (updates.phone) {
        driverFields.push('phone = ?');
        driverValues.push(updates.phone);
      }
      
      if (updates.license_number) {
        driverFields.push('license_number = ?');
        driverValues.push(updates.license_number);
      }
      
      if (driverFields.length > 0) {
        driverValues.push(id);
        const driverQuery = `UPDATE drivers SET ${driverFields.join(', ')} WHERE user_id = ?`;
        await db.execute(driverQuery, driverValues);
      }
    }
    
    res.json({
      success: true,
      message: 'User updated successfully'
    });

  } catch (error) {
    logger.error('Error updating user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user'
    });
  }
});

// Delete user
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const db = getDatabase();
    await db.execute('DELETE FROM users WHERE id = ?', [id]);
    
    res.json({
      success: true,
      message: 'User deleted successfully'
    });

  } catch (error) {
    logger.error('Error deleting user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete user'
    });
  }
});

export default router;
