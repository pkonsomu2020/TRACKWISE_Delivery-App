const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public response?: any
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

class ApiClient {
  private baseURL: string;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  private getAuthToken(): string | null {
    return localStorage.getItem('trackwise_token');
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    const token = this.getAuthToken();

    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new ApiError(
          data.message || `HTTP ${response.status}`,
          response.status,
          data
        );
      }

      return data;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      
      throw new ApiError(
        error instanceof Error ? error.message : 'Network error',
        0
      );
    }
  }

  // Auth endpoints
  async login(email: string, password: string, rememberMe = false) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, rememberMe }),
    });
  }

  async signup(userData: {
    fullName: string;
    email: string;
    phoneNumber?: string;
    password: string;
    role: string;
  }) {
    return this.request('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async forgotPassword(email: string) {
    return this.request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async resetPassword(token: string, password: string) {
    return this.request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    });
  }

  async refreshToken() {
    return this.request('/auth/refresh-token', {
      method: 'POST',
    });
  }

  // Vehicle endpoints
  async getVehicles(params?: {
    page?: number;
    limit?: number;
    status?: string;
    driverId?: number;
  }) {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, value.toString());
        }
      });
    }
    
    const query = searchParams.toString();
    return this.request(`/vehicles${query ? `?${query}` : ''}`);
  }

  async getVehicle(id: number) {
    return this.request(`/vehicles/${id}`);
  }

  async createVehicle(vehicleData: {
    vehicleId: string;
    name: string;
    registrationNumber: string;
    vehicleType: string;
    fuelCapacity: number;
    assignedDriverId?: number;
    gpsDeviceId?: string;
  }) {
    return this.request('/vehicles', {
      method: 'POST',
      body: JSON.stringify(vehicleData),
    });
  }

  async updateVehicle(id: number, vehicleData: any) {
    return this.request(`/vehicles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(vehicleData),
    });
  }

  async deleteVehicle(id: number) {
    return this.request(`/vehicles/${id}`, {
      method: 'DELETE',
    });
  }

  async updateVehicleLocation(id: number, locationData: {
    latitude: number;
    longitude: number;
    speed?: number;
    heading?: number;
    altitude?: number;
    accuracy?: number;
    timestamp?: string;
  }) {
    return this.request(`/vehicles/${id}/location`, {
      method: 'POST',
      body: JSON.stringify(locationData),
    });
  }

  async getVehicleHistory(id: number, params?: {
    startDate?: string;
    endDate?: string;
    limit?: number;
  }) {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, value.toString());
        }
      });
    }
    
    const query = searchParams.toString();
    return this.request(`/vehicles/${id}/history${query ? `?${query}` : ''}`);
  }

  async updateVehicleStatus(id: number, statusData: {
    status: string;
    fuelLevel?: number;
    odometerReading?: number;
    notes?: string;
  }) {
    return this.request(`/vehicles/${id}/status`, {
      method: 'POST',
      body: JSON.stringify(statusData),
    });
  }

  async getVehicleAlerts(id: number) {
    return this.request(`/vehicles/${id}/alerts`);
  }
}

export const apiClient = new ApiClient(API_BASE_URL);