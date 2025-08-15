import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { 
  Settings as SettingsIcon, User, Bell, Shield, Database, 
  Wifi, MapPin, Fuel, Clock, Save, RefreshCw, AlertTriangle,
  Key, Mail, Phone, Building, Globe, Palette
} from 'lucide-react';
import { apiClient } from '@/services/apiClient';

interface SystemSettings {
  company: {
    name: string;
    address: string;
    phone: string;
    email: string;
    website: string;
    logo?: string;
  };
  tracking: {
    updateInterval: number;
    gpsAccuracy: 'high' | 'medium' | 'low';
    enableGeofencing: boolean;
    speedLimitAlerts: boolean;
    idleTimeThreshold: number;
  };
  notifications: {
    emailEnabled: boolean;
    smsEnabled: boolean;
    pushEnabled: boolean;
    maintenanceAlerts: boolean;
    fuelAlerts: boolean;
    speedingAlerts: boolean;
    geofenceAlerts: boolean;
  };
  security: {
    sessionTimeout: number;
    passwordPolicy: {
      minLength: number;
      requireUppercase: boolean;
      requireNumbers: boolean;
      requireSymbols: boolean;
    };
    twoFactorAuth: boolean;
    apiRateLimit: number;
  };
  integrations: {
    traccarUrl: string;
    traccarUsername: string;
    traccarPassword: string;
    mapProvider: 'openstreetmap' | 'google' | 'mapbox';
    weatherApi: string;
    fuelPriceApi: string;
  };
  appearance: {
    theme: 'light' | 'dark' | 'auto';
    primaryColor: string;
    secondaryColor: string;
    compactMode: boolean;
    showWelcomeMessage: boolean;
  };
}

const Settings: React.FC = () => {
  const [settings, setSettings] = useState<SystemSettings>({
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
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'success' | 'error' | null>(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await apiClient.get('/settings');
      if (response.data.success) {
        setSettings(response.data.settings);
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    try {
      setSaving(true);
      const response = await apiClient.put('/settings', settings);
      if (response.data.success) {
        // Show success message
        console.log('Settings saved successfully');
      }
    } catch (error) {
      console.error('Error saving settings:', error);
    } finally {
      setSaving(false);
    }
  };

  const testTraccarConnection = async () => {
    try {
      setTestingConnection(true);
      const response = await apiClient.post('/settings/test-traccar', {
        url: settings.integrations.traccarUrl,
        username: settings.integrations.traccarUsername,
        password: settings.integrations.traccarPassword
      });
      
      setConnectionStatus(response.data.success ? 'success' : 'error');
      setTimeout(() => setConnectionStatus(null), 3000);
    } catch (error) {
      setConnectionStatus('error');
      setTimeout(() => setConnectionStatus(null), 3000);
    } finally {
      setTestingConnection(false);
    }
  };

  const updateSetting = (path: string, value: any) => {
    const keys = path.split('.');
    setSettings(prev => {
      const updated = { ...prev };
      let current: any = updated;
      
      for (let i = 0; i < keys.length - 1; i++) {
        current[keys[i]] = { ...current[keys[i]] };
        current = current[keys[i]];
      }
      
      current[keys[keys.length - 1]] = value;
      return updated;
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Settings</h1>
          <p className="text-sm sm:text-base text-gray-600">Manage your fleet management system configuration</p>
        </div>
        <Button onClick={saveSettings} disabled={saving} className="w-full sm:w-auto text-sm">
          {saving ? (
            <>
              <div className="animate-spin rounded-full h-3 w-3 sm:h-4 sm:w-4 border-b-2 border-white mr-2"></div>
              Saving...
            </>
          ) : (
            <>
              <Save className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
              Save Changes
            </>
          )}
        </Button>
      </div>

      <Tabs defaultValue="company" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3 h-auto p-1">
          <TabsTrigger value="company" className="text-xs sm:text-sm px-2 sm:px-3 py-2">Company</TabsTrigger>
          <TabsTrigger value="tracking" className="text-xs sm:text-sm px-2 sm:px-3 py-2">Tracking</TabsTrigger>
          <TabsTrigger value="notifications" className="text-xs sm:text-sm px-2 sm:px-3 py-2">Notifications</TabsTrigger>
        </TabsList>

        <TabsContent value="company" className="space-y-4">
          <Card>
            <CardHeader className="px-4 py-3 sm:px-6 sm:py-4">
              <CardTitle className="text-base sm:text-lg">Company Information</CardTitle>
              <CardDescription className="text-sm">Update your company details and branding</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 px-4 pb-4 sm:px-6 sm:pb-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div className="space-y-2">
                  <Label htmlFor="company-name" className="text-xs sm:text-sm">Company Name</Label>
                  <Input
                    id="company-name"
                    value={settings.company.name}
                    onChange={(e) => updateSetting('company.name', e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="company-email" className="text-xs sm:text-sm">Contact Email</Label>
                  <Input
                    id="company-email"
                    type="email"
                    value={settings.company.email}
                    onChange={(e) => updateSetting('company.email', e.target.value)}
                    className="text-sm"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="company-address" className="text-xs sm:text-sm">Address</Label>
                <Textarea
                  id="company-address"
                  value={settings.company.address}
                  onChange={(e) => updateSetting('company.address', e.target.value)}
                  className="text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div className="space-y-2">
                  <Label htmlFor="company-phone" className="text-xs sm:text-sm">Phone Number</Label>
                  <Input
                    id="company-phone"
                    value={settings.company.phone}
                    onChange={(e) => updateSetting('company.phone', e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="company-website" className="text-xs sm:text-sm">Website</Label>
                  <Input
                    id="company-website"
                    value={settings.company.website}
                    onChange={(e) => updateSetting('company.website', e.target.value)}
                    className="text-sm"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tracking" className="space-y-4">
          <Card>
            <CardHeader className="px-4 py-3 sm:px-6 sm:py-4">
              <CardTitle className="text-base sm:text-lg">Tracking Configuration</CardTitle>
              <CardDescription className="text-sm">Configure GPS tracking and location settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 px-4 pb-4 sm:px-6 sm:pb-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div className="space-y-2">
                  <Label htmlFor="update-frequency" className="text-xs sm:text-sm">Location Update Frequency</Label>
                  <Select value={settings.tracking.updateFrequency} onValueChange={(value) => updateSetting('tracking.updateFrequency', value)}>
                    <SelectTrigger className="text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="high">High (&lt; 5m)</SelectItem>
                      <SelectItem value="medium">Medium (&lt; 10m)</SelectItem>
                      <SelectItem value="low">Low (&lt; 20m)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="geofence-radius" className="text-xs sm:text-sm">Geofence Radius (km)</Label>
                  <Input
                    id="geofence-radius"
                    type="number"
                    min="0.1"
                    max="10"
                    step="0.1"
                    value={settings.tracking.geofenceRadius}
                    onChange={(e) => updateSetting('tracking.geofenceRadius', parseFloat(e.target.value))}
                    className="text-sm"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="speed-threshold" className="text-xs sm:text-sm">Speed Alert Threshold (km/h)</Label>
                <Input
                  id="speed-threshold"
                  type="number"
                  min="0"
                  max="200"
                  value={settings.tracking.speedThreshold}
                  onChange={(e) => updateSetting('tracking.speedThreshold', parseInt(e.target.value))}
                  className="text-sm"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-4">
          <Card>
            <CardHeader className="px-4 py-3 sm:px-6 sm:py-4">
              <CardTitle className="text-base sm:text-lg">Notification Preferences</CardTitle>
              <CardDescription className="text-sm">Configure how and when you receive alerts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 px-4 pb-4 sm:px-6 sm:pb-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm">Email Notifications</Label>
                    <p className="text-xs text-gray-500">Receive alerts via email</p>
                  </div>
                  <Switch
                    checked={settings.notifications.email}
                    onCheckedChange={(checked) => updateSetting('notifications.email', checked)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm">SMS Notifications</Label>
                    <p className="text-xs text-gray-500">Receive critical alerts via SMS</p>
                  </div>
                  <Switch
                    checked={settings.notifications.sms}
                    onCheckedChange={(checked) => updateSetting('notifications.sms', checked)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm">Speed Violations</Label>
                    <p className="text-xs text-gray-500">Alert when vehicles exceed speed limit</p>
                  </div>
                  <Switch
                    checked={settings.notifications.speedViolations}
                    onCheckedChange={(checked) => updateSetting('notifications.speedViolations', checked)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm">Geofence Alerts</Label>
                    <p className="text-xs text-gray-500">Alert when vehicles enter/exit zones</p>
                  </div>
                  <Switch
                    checked={settings.notifications.geofenceAlerts}
                    onCheckedChange={(checked) => updateSetting('notifications.geofenceAlerts', checked)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Settings;