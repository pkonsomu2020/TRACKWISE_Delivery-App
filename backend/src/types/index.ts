// User types
export interface User {
  id: number;
  fullName: string;
  email: string;
  phoneNumber?: string;
  role: 'admin' | 'manager' | 'driver';
  isActive: boolean;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastLogin?: Date;
  failedLoginAttempts: number;
  accountLockedUntil?: Date;
}

export interface CreateUserRequest {
  fullName: string;
  email: string;
  phoneNumber?: string;
  password: string;
  role: 'admin' | 'manager' | 'driver';
}

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface LoginResponse {
  success: boolean;
  token: string;
  user: Omit<User, 'passwordHash'>;
  expiresIn: number;
}

// Vehicle types
export interface Vehicle {
  id: number;
  vehicleId: string;
  name: string;
  registrationNumber: string;
  vehicleType: 'truck' | 'van' | 'motorcycle';
  fuelCapacity: number;
  assignedDriverId?: number;
  assignedDriver?: Pick<User, 'id' | 'fullName' | 'email' | 'phoneNumber'>;
  gpsDeviceId?: string;
  status: 'active' | 'maintenance' | 'retired';
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateVehicleRequest {
  vehicleId: string;
  name: string;
  registrationNumber: string;
  vehicleType: 'truck' | 'van' | 'motorcycle';
  fuelCapacity: number;
  assignedDriverId?: number;
  gpsDeviceId?: string;
}

export interface UpdateVehicleRequest {
  name?: string;
  registrationNumber?: string;
  vehicleType?: 'truck' | 'van' | 'motorcycle';
  fuelCapacity?: number;
  assignedDriverId?: number | null;
  gpsDeviceId?: string | null;
  status?: 'active' | 'maintenance' | 'retired';
}

// GPS and Location types
export interface GPSLocation {
  id: number;
  vehicleId: number;
  latitude: number;
  longitude: number;
  speed?: number;
  heading?: number;
  altitude?: number;
  accuracy?: number;
  timestamp: Date;
  createdAt: Date;
}

export interface LocationUpdateRequest {
  latitude: number;
  longitude: number;
  speed?: number;
  heading?: number;
  altitude?: number;
  accuracy?: number;
  timestamp: string;
}

// Vehicle Status types
export interface VehicleStatus {
  id: number;
  vehicleId: number;
  status: 'idle' | 'en-route' | 'delivered' | 'maintenance' | 'delayed' | 'emergency';
  fuelLevel?: number;
  odometerReading?: number;
  updatedBy?: number;
  notes?: string;
  timestamp: Date;
}

export interface StatusUpdateRequest {
  status: 'idle' | 'en-route' | 'delivered' | 'maintenance' | 'delayed' | 'emergency';
  fuelLevel?: number;
  odometerReading?: number;
  notes?: string;
}

// Delivery types
export interface Delivery {
  id: number;
  deliveryId: string;
  vehicleId: number;
  driverId: number;
  customerName: string;
  customerPhone?: string;
  deliveryAddress: string;
  deliveryLatitude?: number;
  deliveryLongitude?: number;
  scheduledTime: Date;
  actualDeliveryTime?: Date;
  status: 'assigned' | 'in_progress' | 'completed' | 'cancelled' | 'delayed';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Alert types
export interface FleetAlert {
  id: number;
  alertType: 'maintenance' | 'delay' | 'emergency' | 'fuel' | 'speed' | 'route_deviation';
  vehicleId?: number;
  userId?: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  acknowledged: boolean;
  acknowledgedBy?: number;
  acknowledgedAt?: Date;
  resolved: boolean;
  resolvedAt?: Date;
  createdAt: Date;
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: any;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Query types
export interface PaginationQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface VehicleQuery extends PaginationQuery {
  status?: 'active' | 'maintenance' | 'retired';
  vehicleType?: 'truck' | 'van' | 'motorcycle';
  assignedDriverId?: number;
}

// WebSocket event types
export interface VehicleLocationUpdate {
  vehicleId: string;
  location: Omit<GPSLocation, 'id' | 'createdAt'>;
  status?: VehicleStatus['status'];
  timestamp: string;
}

export interface FleetAlertEvent {
  alert: FleetAlert;
  vehicle?: Pick<Vehicle, 'id' | 'vehicleId' | 'name'>;
}

// Audit log types
export interface AuditLog {
  id: number;
  userId?: number;
  action: string;
  resourceType?: string;
  resourceId?: string;
  ipAddress?: string;
  userAgent?: string;
  details?: any;
  timestamp: Date;
}