import express from 'express';
import { Request, Response } from 'express';
import { getDatabase } from '../config/database';
import { logger } from '../utils/logger';
import axios from 'axios';

const router = express.Router();

// Get system settings
router.get('/', async (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const query = 'SELECT * FROM system_settings ORDER BY category, setting_key';
    const [settings] = await db.execute(query) as any[];
    
    // Organize settings by category
    const organizedSettings = settings.reduce((acc: any, setting: any) => {
      if (!acc[setting.category]) {
        acc[setting.category] = {};
      }
      
      let value = setting.setting_value;
      try {
        // Try to parse JSON values
        value = JSON.parse(value);
      } catch {
        // Keep as string if not JSON
      }
      
      acc[setting.category][setting.setting_key] = value;
      return acc;
    }, {});

    // Provide default settings if none exist
    const defaultSettings = {
      company: {
        name: 'TrackWise Fleet Management',
        address: 'Nairobi, Kenya',
        phone: '+254 700 000 000',
        email: 'info@trackwise.com',
        website: 'https://trackwise.com'
      },
      tracking: {
        updateInterval: 5000,
        gpsAccuracy: 'high',
        enableGeofencing: true,
        speedLimitAlerts: true,
        idleTimeThreshold: 300
      },
      notifications: {
        emailEnabled: true,
        smsEnabled: false,
        pushEnabled: true,
        maintenanceAlerts: true,
        fuelAlerts: true,
        speedingAlerts: true,
        geofenceAlerts: true
      },
      security: {
        sessionTimeout: 3600,
        passwordPolicy: {
          minLength: 8,
          requireUppercase: true,
          requireNumbers: true,
          requireSymbols: false
        },
        twoFactorAuth: false,
        apiRateLimit: 1000
      },
      integrations: {
        traccarUrl: 'http://localhost:8082',
        traccarUsername: 'admin',
        traccarPassword: 'admin',
        mapProvider: 'openstreetmap',
        weatherApi: '',
        fuelPriceApi: ''
      },
      appearance: {
        theme: 'light',
        primaryColor: '#3b82f6',
        secondaryColor: '#1e40af',
        compactMode: false,
        showWelcomeMessage: true
      }
    };

    const finalSettings = { ...defaultSettings, ...organizedSettings };

    res.json({
      success: true,
      settings: finalSettings
    });

  } catch (error) {
    logger.error('Error fetching settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch settings'
    });
  }
});

// Update system settings
router.put('/', async (req: Request, res: Response) => {
  try {
    const settings = req.body;
    
    const db = getDatabase();
    
    // Flatten settings and save to database
    for (const [category, categorySettings] of Object.entries(settings)) {
      for (const [key, value] of Object.entries(categorySettings as any)) {
        const settingValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
        
        const upsertQuery = `
          INSERT INTO system_settings (category, setting_key, setting_value, updated_at)
          VALUES (?, ?, ?, NOW())
          ON DUPLICATE KEY UPDATE 
          setting_value = VALUES(setting_value),
          updated_at = NOW()
        `;
        
        await db.execute(upsertQuery, [category, key, settingValue]);
      }
    }

    logger.info('System settings updated');

    res.json({
      success: true,
      message: 'Settings updated successfully'
    });

  } catch (error) {
    logger.error('Error updating settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update settings'
    });
  }
});

// Test Traccar connection
router.post('/test-traccar', async (req: Request, res: Response) => {
  try {
    const { url, username, password } = req.body;
    
    // Test connection to Traccar server
    const response = await axios.get(`${url}/api/server`, {
      auth: {
        username,
        password
      },
      timeout: 5000
    });

    if (response.status === 200) {
      logger.info('Traccar connection test successful', { url });
      res.json({
        success: true,
        message: 'Connection successful',
        serverInfo: response.data
      });
    } else {
      throw new Error('Invalid response from Traccar server');
    }

  } catch (error: any) {
    logger.error('Traccar connection test failed:', error);
    res.json({
      success: false,
      message: error.message || 'Connection failed',
      error: error.code || 'UNKNOWN_ERROR'
    });
  }
});

// Get specific setting category
router.get('/:category', async (req: Request, res: Response) => {
  try {
    const { category } = req.params;
    
    const db = getDatabase();
    const query = 'SELECT * FROM system_settings WHERE category = ?';
    const [settings] = await db.execute(query, [category]) as any[];
    
    const categorySettings = settings.reduce((acc: any, setting: any) => {
      let value = setting.setting_value;
      try {
        value = JSON.parse(value);
      } catch {
        // Keep as string if not JSON
      }
      acc[setting.setting_key] = value;
      return acc;
    }, {});

    res.json({
      success: true,
      settings: categorySettings
    });

  } catch (error) {
    logger.error('Error fetching category settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch category settings'
    });
  }
});

// Update specific setting
router.patch('/:category/:key', async (req: Request, res: Response) => {
  try {
    const { category, key } = req.params;
    const { value } = req.body;
    
    const db = getDatabase();
    const settingValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
    
    const upsertQuery = `
      INSERT INTO system_settings (category, setting_key, setting_value, updated_at)
      VALUES (?, ?, ?, NOW())
      ON DUPLICATE KEY UPDATE 
      setting_value = VALUES(setting_value),
      updated_at = NOW()
    `;
    
    await db.execute(upsertQuery, [category, key, settingValue]);

    logger.info(`Setting updated: ${category}.${key}`);

    res.json({
      success: true,
      message: 'Setting updated successfully'
    });

  } catch (error) {
    logger.error('Error updating setting:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update setting'
    });
  }
});

// Reset settings to defaults
router.post('/reset', async (req: Request, res: Response) => {
  try {
    const { category } = req.body;
    
    const db = getDatabase();
    
    if (category) {
      // Reset specific category
      await db.execute('DELETE FROM system_settings WHERE category = ?', [category]);
      logger.info(`Settings reset for category: ${category}`);
    } else {
      // Reset all settings
      await db.execute('DELETE FROM system_settings');
      logger.info('All settings reset to defaults');
    }

    res.json({
      success: true,
      message: category ? `${category} settings reset` : 'All settings reset to defaults'
    });

  } catch (error) {
    logger.error('Error resetting settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reset settings'
    });
  }
});

export default router;