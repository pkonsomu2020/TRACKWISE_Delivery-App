import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { 
  MapPin, 
  Route, 
  Eye, 
  EyeOff, 
  RefreshCw, 
  Filter,
  TrendingUp,
  AlertTriangle
} from 'lucide-react';
import LeafletMap from '@/components/map/LeafletMap';
import RouteAnalysisPanel from '@/components/map/RouteAnalysisPanel';
import { useAuth } from '@/contexts/AuthContext';

interface Vehicle {
  id: string;
  name: string;
  driver?: string;
  status: string;
  vehicleType: string;
  location: {
    latitude: number;
    longitude: number;
  };
  fuel?: number;
  speed?: number;
  lastUpdate?: string;
  route?: RoutePoint[];
}

interface RoutePoint {
  latitude: number;
  longitude: number;
  timestamp: string;
  speed?: number;
}

const TrackingDashboard: React.FC = () => {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<string | null>(null);
  const [showRoutes, setShowRoutes] = useState(false);
  const [showTrafficLayer, setShowTrafficLayer] = useState(false);
  const [showAnalysisPanel, setShowAnalysisPanel] = useState(false);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  useEffect(() => {
    fetchVehicles();
    
    // Set up real-time updates
    const interval = setInterval(fetchVehicles, 30000); // Update every 30 seconds
    
    return () => clearInterval(interval);
  }, []);

  const fetchVehicles = async () => {
    try {
      const response = await fetch('/api/vehicles', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('trackwise_token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        const vehiclesWithRoutes = await Promise.all(
          data.vehicles.map(async (vehicle: any) => {
            // Fetch route data if routes are enabled
            let route: RoutePoint[] = [];
            if (showRoutes) {
              try {
                const routeResponse = await fetch(`/api/vehicles/${vehicle.id}/history?limit=50`, {
                  headers: {
                    'Authorization': `Bearer ${localStorage.getItem('trackwise_token')}`
                  }
                });
                if (routeResponse.ok) {
                  const routeData = await routeResponse.json();
                  route = routeData.locations.map((loc: any) => ({
                    latitude: loc.latitude,
                    longitude: loc.longitude,
                    timestamp: loc.timestamp,
                    speed: loc.speed
                  }));
                }
              } catch (error) {
                console.error('Error fetching route for vehicle:', vehicle.id, error);
              }
            }

            return {
              id: vehicle.id.toString(),
              name: vehicle.name,
              driver: vehicle.driver_name,
              status: vehicle.current_status || 'idle',
              vehicleType: vehicle.vehicle_type,
              location: {
                latitude: vehicle.latitude || -1.2921,
                longitude: vehicle.longitude || 36.8219
              },
              fuel: vehicle.fuel_level,
              speed: vehicle.speed,
              lastUpdate: vehicle.last_location_update ? 
                new Date(vehicle.last_location_update).toLocaleTimeString() : 
                'No data',
              route
            };
          })
        );
        
        setVehicles(vehiclesWithRoutes);
        setLastUpdate(new Date());
      }
    } catch (error) {
      console.error('Error fetching vehicles:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVehicleSelect = (vehicleId: string) => {
    setSelectedVehicle(vehicleId);
    setShowAnalysisPanel(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'en-route':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'idle':
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'delivered':
        return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
      case 'maintenance':
        return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      case 'delayed':
        return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'emergency':
        return 'bg-red-600/10 text-red-600 border-red-600/20';
      default:
        return 'bg-gray-500/10 text-gray-500 border-gray-500/20';
    }
  };

  const selectedVehicleData = vehicles.find(v => v.id === selectedVehicle);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Live Fleet Tracking</h1>
          <p className="text-muted-foreground">
            Real-time vehicle locations and route optimization
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-sm text-muted-foreground">
            Last updated: {lastUpdate.toLocaleTimeString()}
          </div>
          <Button onClick={fetchVehicles} disabled={loading} size="sm">
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Map Controls
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <div className="flex items-center space-x-2">
              <Switch
                id="show-routes"
                checked={showRoutes}
                onCheckedChange={(checked) => {
                  setShowRoutes(checked);
                  if (checked) {
                    fetchVehicles(); // Refetch with route data
                  }
                }}
              />
              <Label htmlFor="show-routes" className="flex items-center gap-2">
                <Route className="w-4 h-4" />
                Show Routes
              </Label>
            </div>
            
            <div className="flex items-center space-x-2">
              <Switch
                id="show-traffic"
                checked={showTrafficLayer}
                onCheckedChange={setShowTrafficLayer}
              />
              <Label htmlFor="show-traffic" className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Traffic Layer
              </Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="show-analysis"
                checked={showAnalysisPanel}
                onCheckedChange={setShowAnalysisPanel}
              />
              <Label htmlFor="show-analysis" className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Route Analysis
              </Label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Fleet Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Vehicles</p>
                <p className="text-2xl font-bold">{vehicles.length}</p>
              </div>
              <MapPin className="w-8 h-8 text-primary" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">En Route</p>
                <p className="text-2xl font-bold text-green-600">
                  {vehicles.filter(v => v.status === 'en-route').length}
                </p>
              </div>
              <Route className="w-8 h-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Idle</p>
                <p className="text-2xl font-bold text-blue-600">
                  {vehicles.filter(v => v.status === 'idle').length}
                </p>
              </div>
              <Eye className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Issues</p>
                <p className="text-2xl font-bold text-red-600">
                  {vehicles.filter(v => ['maintenance', 'delayed', 'emergency'].includes(v.status)).length}
                </p>
              </div>
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Map */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="w-5 h-5" />
                Fleet Map
              </CardTitle>
              <CardDescription>
                Real-time vehicle locations {showRoutes && 'and route history'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <LeafletMap
                vehicles={vehicles}
                selectedVehicle={selectedVehicle || undefined}
                onVehicleSelect={handleVehicleSelect}
                showRoutes={showRoutes}
                showTrafficLayer={showTrafficLayer}
                className="w-full h-[600px]"
              />
            </CardContent>
          </Card>
        </div>

        {/* Vehicle List */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Fleet Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {vehicles.map((vehicle) => (
                <div
                  key={vehicle.id}
                  className={`p-3 border rounded-lg cursor-pointer transition-colors hover:bg-muted/50 ${
                    selectedVehicle === vehicle.id ? 'border-primary bg-primary/5' : ''
                  }`}
                  onClick={() => handleVehicleSelect(vehicle.id)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium">{vehicle.name}</h4>
                    <Badge variant="outline" className={getStatusColor(vehicle.status)}>
                      {vehicle.status.replace('-', ' ')}
                    </Badge>
                  </div>
                  
                  {vehicle.driver && (
                    <p className="text-sm text-muted-foreground mb-1">
                      Driver: {vehicle.driver}
                    </p>
                  )}
                  
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      {vehicle.speed !== undefined ? `${vehicle.speed} km/h` : 'No speed data'}
                    </span>
                    <span>
                      {vehicle.fuel !== undefined ? `${vehicle.fuel}% fuel` : 'No fuel data'}
                    </span>
                  </div>
                  
                  <div className="text-xs text-muted-foreground mt-1">
                    Updated: {vehicle.lastUpdate}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Route Analysis Panel */}
      {selectedVehicleData && (
        <RouteAnalysisPanel
          vehicleId={selectedVehicleData.id}
          vehicleName={selectedVehicleData.name}
          route={selectedVehicleData.route}
          vehicleType={selectedVehicleData.vehicleType}
          isVisible={showAnalysisPanel}
          onClose={() => setShowAnalysisPanel(false)}
        />
      )}
    </div>
  );
};

export default TrackingDashboard;