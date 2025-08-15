import axios from 'axios';
import { logger } from '../utils/logger';
import { getDatabase } from '../config/database';

interface TraccarDevice {
  id: number;
  name: string;
  uniqueId: string;
  status: string;
  lastUpdate: string;
  positionId: number;
  groupId?: number;
  phone?: string;
  model?: string;
  contact?: string;
  category?: string;
}

interface TraccarPosition {
  id: number;
  deviceId: number;
  protocol: string;
  deviceTime: string;
  fixTime: string;
  serverTime: string;
  outdated: boolean;
  valid: boolean;
  latitude: number;
  longitude: number;
  altitude: number;
  speed: number;
  course: number;
  address?: string;
  accuracy?: number;
  network?: any;
  attributes: {
    batteryLevel?: number;
    fuel?: number;
    ignition?: boolean;
    motion?: boolean;
    hours?: number;
    odometer?: number;
    totalDistance?: number;
    [key: string]: any;
  };
}

interface TraccarEvent {
  id: number;
  type: string;
  eventTime: string;
  deviceId: number;
  positionId: number;
  geofenceId?: number;
  attributes: any;
}

export class TraccarService {
  private api: any;
  private db: any = null;
  private isConnected = false;

  private getDB() {
    if (!this.db) {
      this.db = getDatabase();
    }
    return this.db;
  }

  constructor() {
    const baseURL = process.env.TRACCAR_URL || 'http://localhost:8082/api';
    const username = process.env.TRACCAR_USERNAME || 'admin';
    const password = process.env.TRACCAR_PASSWORD || 'admin';

    this.api = axios.create({
      baseURL,
      auth: {
        username,
        password
      },
      timeout: 10000
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    this.api.interceptors.response.use(
      (response: any) => {
        if (!this.isConnected) {
          this.isConnected = true;
          logger.info('Traccar connection established');
        }
        return response;
      },
      (error: any) => {
        if (this.isConnected) {
          this.isConnected = false;
          logger.error('Traccar connection lost:', error.message);
        }
        throw error;
      }
    );
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.api.get('/server');
      this.isConnected = true;
      logger.info('Traccar server connection successful');
      return true;
    } catch (error) {
      this.isConnected = false;
      logger.error('Traccar server connection failed:', error);
      return false;
    }
  }

  async getDevices(): Promise<TraccarDevice[]> {
    try {
      const response = await this.api.get('/devices');
      return response.data;
    } catch (error) {
      logger.error('Failed to fetch Traccar devices:', error);
      throw error;
    }
  }

  async getPositions(deviceIds?: number[]): Promise<TraccarPosition[]> {
    try {
      let url = '/positions';
      if (deviceIds && deviceIds.length > 0) {
        url += `?deviceId=${deviceIds.join('&deviceId=')}`;
      }
      
      const response = await this.api.get(url);
      return response.data;
    } catch (error) {
      logger.error('Failed to fetch Traccar positions:', error);
      throw error;
    }
  }

  async getLatestPositions(): Promise<TraccarPosition[]> {
    try {
      const devices = await this.getDevices();
      const deviceIds = devices.map(d => d.id);
      return await this.getPositions(deviceIds);
    } catch (error) {
      logger.error('Failed to fetch latest positions:', error);
      throw error;
    }
  }

  async getEvents(deviceId?: number, from?: Date, to?: Date): Promise<TraccarEvent[]> {
    try {
      const params: any = {};
      if (deviceId) params.deviceId = deviceId;
      if (from) params.from = from.toISOString();
      if (to) params.to = to.toISOString();

      const response = await this.api.get('/events', { params });
      return response.data;
    } catch (error) {
      logger.error('Failed to fetch Traccar events:', error);
      throw error;
    }
  }

  async syncDevicesWithVehicles(): Promise<void> {
    try {
      const devices = await this.getDevices();
      
      for (const device of devices) {
        // Check if vehicle exists with this device ID
        const [vehicles] = await this.getDB().execute(
          'SELECT id FROM vehicles WHERE gps_device_id = ?',
          [device.uniqueId]
        );

        if ((vehicles as any[]).length === 0) {
          // Create new vehicle for this device
          await this.getDB().execute(
            `INSERT INTO vehicles (vehicle_id, name, registration_number, vehicle_type, fuel_capacity, gps_device_id, status)
             VALUES (?, ?, ?, 'truck', 80.00, ?, 'active')`,
            [
              device.uniqueId,
              device.name || `Vehicle ${device.uniqueId}`,
              device.uniqueId,
              device.uniqueId
            ]
          );

          logger.info(`Created vehicle for Traccar device: ${device.name}`);
        }
      }
    } catch (error) {
      logger.error('Failed to sync devices with vehicles:', error);
      throw error;
    }
  }

  async processPositionUpdate(position: TraccarPosition): Promise<void> {
    try {
      // Find vehicle by device ID
      const [vehicles] = await this.getDB().execute(
        'SELECT id, vehicle_id FROM vehicles WHERE gps_device_id = (SELECT uniqueId FROM traccar_devices WHERE traccar_id = ?)',
        [position.deviceId]
      );

      if ((vehicles as any[]).length === 0) {
        logger.warn(`No vehicle found for Traccar device ID: ${position.deviceId}`);
        return;
      }

      const vehicle = (vehicles as any[])[0];

      // Insert GPS location
      await this.getDB().execute(
        `INSERT INTO gps_locations (
          vehicle_id, latitude, longitude, speed, heading, altitude, accuracy,
          device_id, battery_level, signal_strength, engine_status, fuel_level_raw, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          vehicle.id,
          position.latitude,
          position.longitude,
          position.speed || 0,
          position.course || 0,
          position.altitude || null,
          position.accuracy || null,
          position.deviceId.toString(),
          position.attributes.batteryLevel || null,
          null, // signal strength not available in basic Traccar
          position.attributes.ignition || false,
          position.attributes.fuel || null,
          new Date(position.fixTime)
        ]
      );

      // Update vehicle status based on movement
      const isMoving = position.attributes.motion || (position.speed && position.speed > 1);
      const newStatus = isMoving ? 'en-route' : 'idle';

      await this.getDB().execute(
        'INSERT INTO vehicle_status_updates (vehicle_id, status, fuel_level, timestamp) VALUES (?, ?, ?, ?)',
        [vehicle.id, newStatus, position.attributes.fuel || null, new Date(position.fixTime)]
      );

      logger.debug(`Processed position update for vehicle ${vehicle.vehicle_id}`);
    } catch (error) {
      logger.error('Failed to process position update:', error);
      throw error;
    }
  }

  async startRealtimeTracking(): Promise<void> {
    try {
      if (!this.isConnected) {
        const connected = await this.testConnection();
        if (!connected) {
          logger.warn('Traccar server not available, skipping real-time tracking initialization');
          return;
        }
      }

      // Sync devices first
      await this.syncDevicesWithVehicles();
    } catch (error) {
      logger.warn('Failed to initialize Traccar real-time tracking:', error);
      return;
    }

    // Start polling for position updates
    this.startPositionPolling();

    logger.info('Real-time tracking started');
  }

  private startPositionPolling(): void {
    const pollInterval = parseInt(process.env.TRACCAR_POLL_INTERVAL || '5000'); // 5 seconds

    setInterval(async () => {
      try {
        const positions = await this.getLatestPositions();
        
        for (const position of positions) {
          await this.processPositionUpdate(position);
        }
      } catch (error) {
        logger.error('Position polling error:', error);
      }
    }, pollInterval);

    logger.info(`Position polling started with ${pollInterval}ms interval`);
  }

  async createGeofence(name: string, latitude: number, longitude: number, radius: number): Promise<number> {
    try {
      const response = await this.api.post('/geofences', {
        name,
        description: `Geofence created by TrackWise`,
        area: `CIRCLE (${longitude} ${latitude}, ${radius})`
      });

      logger.info(`Created geofence: ${name}`);
      return response.data.id;
    } catch (error) {
      logger.error('Failed to create geofence:', error);
      throw error;
    }
  }

  isConnectionHealthy(): boolean {
    return this.isConnected;
  }

  async getServerInfo(): Promise<any> {
    try {
      const response = await this.api.get('/server');
      return response.data;
    } catch (error) {
      logger.error('Failed to get server info:', error);
      throw error;
    }
  }
}

export const traccarService = new TraccarService();