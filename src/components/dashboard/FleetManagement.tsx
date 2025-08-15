import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Truck, MapPin, Fuel, Clock, AlertTriangle, CheckCircle, XCircle, Eye, Gauge, Battery, Zap } from 'lucide-react';
import LeafletMap from '../map/LeafletMap';
import { apiClient } from '@/services/apiClient';

interface Vehicle {
  id: string;
  name: string;
  driver?: string;
  status: 'en-route' | 'idle' | 'delivered' | 'maintenance' | 'delayed' | 'emergency';
  vehicleType: 'truck' | 'van' | 'motorcycle' | 'car';
  location: {
    latitude: number;
    longitude: number;
  };
  // Enhanced Traccar data
  fuel?: number;
  speed?: number;
  heading?: number;
  engineStatus?: 'running' | 'stopped' | 'idle';
  batteryLevel?: number;
  lastUpdate?: string;
  route?: RoutePoint[];
  // Trip data
  tripStart?: string;
  tripDistance?: number;
  idleTime?: number;
  // Driver behavior
  harshBraking?: number;
  harshAcceleration?: number;
  harshCornering?: number;
  // Geofencing
  currentZone?: string;
  zoneEvents?: ZoneEvent[];
}

interface RoutePoint {
  latitude: number;
  longitude: number;
  timestamp: string;
  speed?: number;
  heading?: number;
}

interface ZoneEvent {
  zoneName: string;
  eventType: 'enter' | 'exit';
  timestamp: string;
}

const FleetManagement: React.FC = () => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showAdvancedData, setShowAdvancedData] = useState(false);

  // Fetch vehicles from backend with enhanced Traccar data
  useEffect(() => {
    const fetchVehicles = async () => {
      try {
        const response = await apiClient.get('/vehicles');
        if (response.data.success) {
          setVehicles(response.data.vehicles);
        }
      } catch (error) {
        console.error('Error fetching vehicles:', error);
        // Enhanced fallback data with more vehicles and Traccar data
        setVehicles([
          {
            id: '1',
            name: 'Trackwise_App',
            driver: 'John Doe',
            status: 'en-route',
            vehicleType: 'truck',
            location: { latitude: -1.2921, longitude: 36.8219 },
            fuel: 75,
            speed: 45,
            heading: 180,
            engineStatus: 'running',
            batteryLevel: 85,
            lastUpdate: new Date().toLocaleTimeString(),
            tripStart: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
            tripDistance: 45.2,
            idleTime: 15,
            harshBraking: 2,
            harshAcceleration: 1,
            harshCornering: 0,
            currentZone: 'Nairobi CBD',
            zoneEvents: [
              { zoneName: 'Nairobi CBD', eventType: 'enter', timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString() }
            ]
          },
          {
            id: '2',
            name: 'Delivery_Van_001',
            driver: 'Jane Smith',
            status: 'en-route',
            vehicleType: 'van',
            location: { latitude: -1.2841, longitude: 36.8155 },
            fuel: 60,
            speed: 35,
            heading: 90,
            engineStatus: 'running',
            batteryLevel: 92,
            lastUpdate: new Date().toLocaleTimeString(),
            tripStart: new Date(Date.now() - 1.5 * 60 * 60 * 1000).toISOString(),
            tripDistance: 28.7,
            idleTime: 8,
            harshBraking: 0,
            harshAcceleration: 1,
            harshCornering: 1,
            currentZone: 'Westlands',
            zoneEvents: [
              { zoneName: 'Westlands', eventType: 'enter', timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString() }
            ]
          },
          {
            id: '3',
            name: 'LPG_Truck_002',
            driver: 'Mike Johnson',
            status: 'delivered',
            vehicleType: 'truck',
            location: { latitude: -1.2981, longitude: 36.8239 },
            fuel: 45,
            speed: 0,
            heading: 0,
            engineStatus: 'stopped',
            batteryLevel: 78,
            lastUpdate: new Date().toLocaleTimeString(),
            tripStart: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
            tripDistance: 89.3,
            idleTime: 120,
            harshBraking: 3,
            harshAcceleration: 2,
            harshCornering: 1,
            currentZone: 'Industrial Area',
            zoneEvents: [
              { zoneName: 'Industrial Area', eventType: 'enter', timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString() }
            ]
          },
          {
            id: '4',
            name: 'Express_Car_003',
            driver: 'Sarah Wilson',
            status: 'en-route',
            vehicleType: 'car',
            location: { latitude: -1.2861, longitude: 36.8175 },
            fuel: 80,
            speed: 55,
            heading: 270,
            engineStatus: 'running',
            batteryLevel: 95,
            lastUpdate: new Date().toLocaleTimeString(),
            tripStart: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
            tripDistance: 32.1,
            idleTime: 5,
            harshBraking: 0,
            harshAcceleration: 0,
            harshCornering: 0,
            currentZone: 'Kilimani',
            zoneEvents: [
              { zoneName: 'Kilimani', eventType: 'enter', timestamp: new Date(Date.now() - 20 * 60 * 1000).toISOString() }
            ]
          },
          {
            id: '5',
            name: 'Bulk_Truck_004',
            driver: 'David Brown',
            status: 'maintenance',
            vehicleType: 'truck',
            location: { latitude: -1.2901, longitude: 36.8195 },
            fuel: 20,
            speed: 0,
            heading: 0,
            engineStatus: 'stopped',
            batteryLevel: 65,
            lastUpdate: new Date().toLocaleTimeString(),
            tripStart: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
            tripDistance: 156.7,
            idleTime: 300,
            harshBraking: 5,
            harshAcceleration: 3,
            harshCornering: 2,
            currentZone: 'Service Center',
            zoneEvents: [
              { zoneName: 'Service Center', eventType: 'enter', timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString() }
            ]
          }
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchVehicles();
    
    // Real-time updates every 5 seconds
    const interval = setInterval(fetchVehicles, 5000);
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (status: string) => {
    const colors = {
      'en-route': 'bg-green-100 text-green-800',
      'idle': 'bg-blue-100 text-blue-800',
      'delivered': 'bg-emerald-100 text-emerald-800',
      'maintenance': 'bg-amber-100 text-amber-800',
      'delayed': 'bg-red-100 text-red-800',
      'emergency': 'bg-red-200 text-red-900'
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'en-route': return <CheckCircle className="w-4 h-4" />;
      case 'idle': return <Clock className="w-4 h-4" />;
      case 'delivered': return <CheckCircle className="w-4 h-4" />;
      case 'maintenance': return <AlertTriangle className="w-4 h-4" />;
      case 'delayed': return <XCircle className="w-4 h-4" />;
      case 'emergency': return <AlertTriangle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  const getVehicleTypeIcon = (type: string) => {
    switch (type) {
      case 'truck': return <Truck className="w-5 h-5" />;
      case 'van': return <Truck className="w-4 h-4" />;
      case 'car': return <Truck className="w-3 h-3" />;
      case 'motorcycle': return <Truck className="w-3 h-3" />;
      default: return <Truck className="w-4 h-4" />;
    }
  };

  const filteredVehicles = vehicles.filter(vehicle => {
    const matchesFilter = filter === 'all' || vehicle.status === filter;
    const matchesSearch = vehicle.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         vehicle.driver?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const statusCounts = vehicles.reduce((acc, vehicle) => {
    acc[vehicle.status] = (acc[vehicle.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const getDriverScore = (vehicle: Vehicle) => {
    let score = 100;
    if (vehicle.harshBraking) score -= vehicle.harshBraking * 10;
    if (vehicle.harshAcceleration) score -= vehicle.harshAcceleration * 8;
    if (vehicle.harshCornering) score -= vehicle.harshCornering * 12;
    return Math.max(0, score);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading fleet data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Fleet Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4 py-3 sm:px-4 sm:py-3">
            <CardTitle className="text-xs sm:text-sm font-medium truncate">Total Vehicles</CardTitle>
            <Truck className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0" />
          </CardHeader>
          <CardContent className="px-4 pb-3 sm:px-4 sm:pb-3">
            <div className="text-lg sm:text-xl md:text-2xl font-bold">{vehicles.length}</div>
            <p className="text-xs text-muted-foreground truncate">Active fleet size</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4 py-3 sm:px-4 sm:py-3">
            <CardTitle className="text-xs sm:text-sm font-medium truncate">En Route</CardTitle>
            <MapPin className="h-3 w-3 sm:h-4 sm:w-4 text-green-600 flex-shrink-0" />
          </CardHeader>
          <CardContent className="px-4 pb-3 sm:px-4 sm:pb-3">
            <div className="text-lg sm:text-xl md:text-2xl font-bold text-green-600">{statusCounts['en-route'] || 0}</div>
            <p className="text-xs text-muted-foreground truncate">Currently delivering</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4 py-3 sm:px-4 sm:py-3">
            <CardTitle className="text-xs sm:text-sm font-medium truncate">Idle</CardTitle>
            <Clock className="h-3 w-3 sm:h-4 sm:w-4 text-blue-600 flex-shrink-0" />
          </CardHeader>
          <CardContent className="px-4 pb-3 sm:px-4 sm:pb-3">
            <div className="text-lg sm:text-xl md:text-2xl font-bold text-blue-600">{statusCounts['idle'] || 0}</div>
            <p className="text-xs text-muted-foreground truncate">Available vehicles</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4 py-3 sm:px-4 sm:py-3">
            <CardTitle className="text-xs sm:text-sm font-medium truncate">Issues</CardTitle>
            <AlertTriangle className="h-3 w-3 sm:h-4 sm:w-4 text-red-600 flex-shrink-0" />
          </CardHeader>
          <CardContent className="px-4 pb-3 sm:px-4 sm:pb-3">
            <div className="text-lg sm:text-xl md:text-2xl font-bold text-red-600">
              {(statusCounts['maintenance'] || 0) + (statusCounts['delayed'] || 0) + (statusCounts['emergency'] || 0)}
            </div>
            <p className="text-xs text-muted-foreground truncate">Needs attention</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="list" className="space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
          <TabsList className="grid w-full grid-cols-2 sm:w-auto sm:grid-cols-2 h-auto p-1">
            <TabsTrigger value="list" className="text-xs sm:text-sm px-2 sm:px-3 py-2">Vehicle List</TabsTrigger>
            <TabsTrigger value="map" className="text-xs sm:text-sm px-2 sm:px-3 py-2">Live Map</TabsTrigger>
          </TabsList>

          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <Input
              placeholder="Search vehicles or drivers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full sm:w-48 md:w-64 text-sm"
            />
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-full sm:w-32 md:w-40 text-sm">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="en-route">En Route</SelectItem>
                <SelectItem value="idle">Idle</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
                <SelectItem value="maintenance">Maintenance</SelectItem>
                <SelectItem value="delayed">Delayed</SelectItem>
                <SelectItem value="emergency">Emergency</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAdvancedData(!showAdvancedData)}
              className="w-full sm:w-auto text-xs sm:text-sm"
            >
              {showAdvancedData ? 'Hide' : 'Show'} Advanced Data
            </Button>
          </div>
        </div>

        <TabsContent value="list" className="space-y-3 sm:space-y-4">
          <div className="grid gap-3 sm:gap-4">
            {filteredVehicles.map((vehicle) => (
              <Card key={vehicle.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4 sm:p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
                    <div className="flex items-center space-x-3 sm:space-x-4 min-w-0">
                      <div className="flex-shrink-0">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                          {getVehicleTypeIcon(vehicle.vehicleType)}
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-base sm:text-lg font-semibold text-foreground truncate">{vehicle.name}</h3>
                        {vehicle.driver && (
                          <p className="text-sm text-muted-foreground truncate">Driver: {vehicle.driver}</p>
                        )}
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 mt-1">
                          <Badge className={getStatusColor(vehicle.status)}>
                            {getStatusIcon(vehicle.status)}
                            <span className="ml-1 capitalize text-xs sm:text-sm">{vehicle.status.replace('-', ' ')}</span>
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            Type: {vehicle.vehicleType}
                          </span>
                          {vehicle.currentZone && (
                            <Badge variant="outline" className="text-xs">
                              Zone: {vehicle.currentZone}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
                      <div className="grid grid-cols-2 gap-3 sm:gap-4 text-xs sm:text-sm">
                        {vehicle.fuel !== undefined && (
                          <div className="flex items-center space-x-1">
                            <Fuel className="w-3 h-3 sm:w-4 sm:h-4 text-gray-400 flex-shrink-0" />
                            <span>{vehicle.fuel}%</span>
                          </div>
                        )}
                        {vehicle.speed !== undefined && (
                          <div className="flex items-center space-x-1">
                            <Gauge className="w-3 h-3 sm:w-4 sm:h-4 text-gray-400 flex-shrink-0" />
                            <span>{vehicle.speed} km/h</span>
                          </div>
                        )}
                        {vehicle.batteryLevel !== undefined && (
                          <div className="flex items-center space-x-1">
                            <Battery className="w-3 h-3 sm:w-4 sm:h-4 text-gray-400 flex-shrink-0" />
                            <span>{vehicle.batteryLevel}%</span>
                          </div>
                        )}
                        {vehicle.engineStatus && (
                          <div className="flex items-center space-x-1">
                            <Zap className="w-3 h-3 sm:w-4 sm:h-4 text-gray-400 flex-shrink-0" />
                            <span className="capitalize">{vehicle.engineStatus}</span>
                          </div>
                        )}
                        <div className="col-span-2 text-xs text-muted-foreground truncate">
                          Last update: {vehicle.lastUpdate || 'Unknown'}
                        </div>
                      </div>

                      {showAdvancedData && (
                        <div className="grid grid-cols-2 gap-3 sm:gap-4 text-xs sm:text-sm">
                          {vehicle.tripDistance && (
                            <div className="flex items-center space-x-1">
                              <MapPin className="w-3 h-3 sm:w-4 sm:h-4 text-gray-400 flex-shrink-0" />
                              <span>{vehicle.tripDistance.toFixed(1)} km</span>
                            </div>
                          )}
                          {vehicle.idleTime && (
                            <div className="flex items-center space-x-1">
                              <Clock className="w-3 h-3 sm:w-4 sm:h-4 text-gray-400 flex-shrink-0" />
                              <span>{vehicle.idleTime} min</span>
                            </div>
                          )}
                          <div className="col-span-2">
                            <div className="flex items-center space-x-1">
                              <span className="text-xs font-medium">Driver Score:</span>
                              <span className={`text-xs font-bold ${getDriverScore(vehicle) >= 80 ? 'text-green-600' : getDriverScore(vehicle) >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>
                                {getDriverScore(vehicle)}/100
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedVehicle(vehicle.id)}
                        className="w-full sm:w-auto text-xs sm:text-sm"
                      >
                        View Details
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredVehicles.length === 0 && (
            <Card>
              <CardContent className="p-8 sm:p-12 text-center">
                <Truck className="w-10 h-10 sm:w-12 sm:h-12 text-gray-400 mx-auto mb-3 sm:mb-4" />
                <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">No vehicles found</h3>
                <p className="text-sm text-gray-600">
                  {searchTerm || filter !== 'all' 
                    ? 'Try adjusting your search or filter criteria.'
                    : 'No vehicles are currently registered in the system.'
                  }
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="map">
          <Card>
            <CardHeader className="px-4 py-3 sm:px-6 sm:py-4">
              <CardTitle className="text-base sm:text-lg">Live Vehicle Tracking</CardTitle>
              <CardDescription className="text-sm">
                Real-time GPS positions updated every 5 seconds - {vehicles.length} vehicles active
              </CardDescription>
            </CardHeader>
            <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6">
              <LeafletMap
                vehicles={filteredVehicles}
                selectedVehicle={selectedVehicle}
                onVehicleSelect={setSelectedVehicle}
                className="w-full h-64 sm:h-80 md:h-96"
                showRoutes={true}
                showTrafficLayer={false}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default FleetManagement;