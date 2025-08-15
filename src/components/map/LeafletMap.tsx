import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default markers in React Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-shadow.png',
});

// Custom vehicle icons with enhanced styling
const createVehicleIcon = (status: string, vehicleType: string) => {
  const colors = {
    'en-route': '#22c55e',    // green
    'idle': '#3b82f6',        // blue  
    'delivered': '#10b981',   // emerald
    'maintenance': '#f59e0b', // amber
    'delayed': '#ef4444',     // red
    'emergency': '#dc2626'    // dark red
  };

  const color = colors[status as keyof typeof colors] || '#6b7280';
  
  // Different icon sizes based on vehicle type
  const iconSize = vehicleType === 'truck' ? 32 : vehicleType === 'van' ? 28 : 24;
  
  return L.divIcon({
    html: `
      <div style="
        background-color: ${color};
        width: ${iconSize}px;
        height: ${iconSize}px;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 4px 8px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: ${vehicleType === 'truck' ? '16px' : vehicleType === 'van' ? '14px' : '12px'};
        color: white;
        font-weight: bold;
        position: relative;
      ">
        ${vehicleType === 'truck' ? '🚛' : vehicleType === 'van' ? '🚐' : vehicleType === 'car' ? '🚗' : '🏍️'}
        <div style="
          position: absolute;
          top: -2px;
          right: -2px;
          width: 8px;
          height: 8px;
          background-color: ${status === 'emergency' ? '#ffffff' : status === 'delayed' ? '#fbbf24' : '#10b981'};
          border-radius: 50%;
          border: 1px solid white;
        "></div>
      </div>
    `,
    className: 'custom-vehicle-marker',
    iconSize: [iconSize, iconSize],
    iconAnchor: [iconSize/2, iconSize/2],
    popupAnchor: [0, -iconSize/2]
  });
};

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

interface LeafletMapProps {
  vehicles: Vehicle[];
  selectedVehicle?: string;
  onVehicleSelect?: (vehicleId: string) => void;
  center?: [number, number];
  zoom?: number;
  className?: string;
  showRoutes?: boolean;
  showTrafficLayer?: boolean;
}

// Component to handle map updates
const MapUpdater: React.FC<{ center: [number, number]; zoom: number }> = ({ center, zoom }) => {
  const map = useMap();
  
  useEffect(() => {
    map.setView(center, zoom);
  }, [map, center, zoom]);
  
  return null;
};

const LeafletMap: React.FC<LeafletMapProps> = ({
  vehicles,
  selectedVehicle,
  onVehicleSelect,
  center = [-1.2921, 36.8219], // Nairobi, Kenya
  zoom = 12,
  className = "w-full h-96",
  showRoutes = false,
  showTrafficLayer = false
}) => {
  const mapRef = useRef<L.Map>(null);

  // Auto-fit bounds to show all vehicles
  useEffect(() => {
    if (mapRef.current && vehicles.length > 0) {
      const bounds = L.latLngBounds(
        vehicles.map(v => [v.location.latitude, v.location.longitude])
      );
      mapRef.current.fitBounds(bounds, { padding: [20, 20] });
    }
  }, [vehicles]);

  // Get route color based on vehicle status and speed
  const getRouteColor = (vehicle: Vehicle, routePoint?: RoutePoint) => {
    if (vehicle.status === 'emergency') return '#dc2626';
    if (vehicle.status === 'delayed') return '#ef4444';
    if (routePoint?.speed && routePoint.speed > 80) return '#f59e0b'; // Speeding
    if (vehicle.status === 'en-route') return '#22c55e';
    return '#3b82f6';
  };

  // Calculate driver score
  const getDriverScore = (vehicle: Vehicle) => {
    let score = 100;
    if (vehicle.harshBraking) score -= vehicle.harshBraking * 10;
    if (vehicle.harshAcceleration) score -= vehicle.harshAcceleration * 8;
    if (vehicle.harshCornering) score -= vehicle.harshCornering * 12;
    return Math.max(0, score);
  };

  // Format timestamp
  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    });
  };

  return (
    <div className={className}>
      <MapContainer
        center={center}
        zoom={zoom}
        className="w-full h-full rounded-lg"
        ref={mapRef}
      >
        {/* OpenStreetMap tiles - completely free! */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        
        {/* Traffic layer overlay (using OpenStreetMap data) */}
        {showTrafficLayer && (
          <TileLayer
            attribution='Traffic data'
            url="https://tile.thunderforest.com/transport/{z}/{x}/{y}.png?apikey=YOUR_API_KEY"
            opacity={0.6}
            maxZoom={18}
          />
        )}
        
        <MapUpdater center={center} zoom={zoom} />
        
        {/* Vehicle routes */}
        {showRoutes && vehicles.map((vehicle) => {
          if (!vehicle.route || vehicle.route.length < 2) return null;
          
          const routePositions: [number, number][] = vehicle.route.map(point => [
            point.latitude,
            point.longitude
          ]);
          
          return (
            <Polyline
              key={`route-${vehicle.id}`}
              positions={routePositions}
              color={getRouteColor(vehicle)}
              weight={4}
              opacity={0.8}
              dashArray={vehicle.status === 'delayed' ? '10, 10' : undefined}
            />
          );
        })}
        
        {/* Vehicle markers */}
        {vehicles.map((vehicle) => (
          <Marker
            key={vehicle.id}
            position={[vehicle.location.latitude, vehicle.location.longitude]}
            icon={createVehicleIcon(vehicle.status, vehicle.vehicleType)}
            eventHandlers={{
              click: () => onVehicleSelect?.(vehicle.id)
            }}
          >
            <Popup className="vehicle-popup">
              <div className="p-3 min-w-[280px] max-w-[320px]">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-lg text-gray-900">{vehicle.name}</h3>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${
                    vehicle.status === 'en-route' ? 'bg-green-100 text-green-800' :
                    vehicle.status === 'idle' ? 'bg-blue-100 text-blue-800' :
                    vehicle.status === 'delivered' ? 'bg-emerald-100 text-emerald-800' :
                    vehicle.status === 'maintenance' ? 'bg-amber-100 text-amber-800' :
                    vehicle.status === 'delayed' ? 'bg-red-100 text-red-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {vehicle.status.replace('-', ' ')}
                  </span>
                </div>
                
                {/* Basic Info */}
                <div className="grid grid-cols-2 gap-3 mb-3">
                  {vehicle.driver && (
                    <div className="col-span-2">
                      <span className="text-sm text-gray-600">Driver:</span>
                      <span className="text-sm font-medium ml-2">{vehicle.driver}</span>
                    </div>
                  )}
                  
                  <div>
                    <span className="text-sm text-gray-600">Type:</span>
                    <span className="text-sm font-medium ml-2 capitalize">{vehicle.vehicleType}</span>
                  </div>
                  
                  {vehicle.currentZone && (
                    <div>
                      <span className="text-sm text-gray-600">Zone:</span>
                      <span className="text-sm font-medium ml-2">{vehicle.currentZone}</span>
                    </div>
                  )}
                </div>

                {/* Telemetry Data */}
                <div className="grid grid-cols-2 gap-3 mb-3 p-2 bg-gray-50 rounded">
                  {vehicle.fuel !== undefined && (
                    <div className="flex items-center space-x-1">
                      <span className="text-xs text-gray-600">⛽</span>
                      <span className="text-xs font-medium">{vehicle.fuel}%</span>
                    </div>
                  )}
                  
                  {vehicle.speed !== undefined && (
                    <div className="flex items-center space-x-1">
                      <span className="text-xs text-gray-600">🚗</span>
                      <span className="text-xs font-medium">{vehicle.speed} km/h</span>
                    </div>
                  )}
                  
                  {vehicle.batteryLevel !== undefined && (
                    <div className="flex items-center space-x-1">
                      <span className="text-xs text-gray-600">🔋</span>
                      <span className="text-xs font-medium">{vehicle.batteryLevel}%</span>
                    </div>
                  )}
                  
                  {vehicle.engineStatus && (
                    <div className="flex items-center space-x-1">
                      <span className="text-xs text-gray-600">⚡</span>
                      <span className="text-xs font-medium capitalize">{vehicle.engineStatus}</span>
                    </div>
                  )}
                </div>

                {/* Trip Information */}
                {(vehicle.tripDistance || vehicle.idleTime) && (
                  <div className="grid grid-cols-2 gap-3 mb-3 p-2 bg-blue-50 rounded">
                    {vehicle.tripDistance && (
                      <div className="flex items-center space-x-1">
                        <span className="text-xs text-gray-600">📏</span>
                        <span className="text-xs font-medium">{vehicle.tripDistance.toFixed(1)} km</span>
                      </div>
                    )}
                    
                    {vehicle.idleTime && (
                      <div className="flex items-center space-x-1">
                        <span className="text-xs text-gray-600">⏰</span>
                        <span className="text-xs font-medium">{vehicle.idleTime} min</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Driver Behavior Score */}
                {(vehicle.harshBraking !== undefined || vehicle.harshAcceleration !== undefined || vehicle.harshCornering !== undefined) && (
                  <div className="mb-3 p-2 bg-yellow-50 rounded">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-gray-600">Driver Score:</span>
                      <span className={`text-xs font-bold ${getDriverScore(vehicle) >= 80 ? 'text-green-600' : getDriverScore(vehicle) >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>
                        {getDriverScore(vehicle)}/100
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      {vehicle.harshBraking !== undefined && (
                        <div className="text-center">
                          <span className="text-red-600">🛑</span>
                          <div className="text-gray-600">{vehicle.harshBraking}</div>
                        </div>
                      )}
                      {vehicle.harshAcceleration !== undefined && (
                        <div className="text-center">
                          <span className="text-orange-600">🚀</span>
                          <div className="text-gray-600">{vehicle.harshAcceleration}</div>
                        </div>
                      )}
                      {vehicle.harshCornering !== undefined && (
                        <div className="text-center">
                          <span className="text-purple-600">🔄</span>
                          <div className="text-gray-600">{vehicle.harshCornering}</div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                
                {/* Last Update */}
                {vehicle.lastUpdate && (
                  <div className="text-xs text-gray-500 text-center pt-2 border-t border-gray-200">
                    Last updated: {vehicle.lastUpdate}
                  </div>
                )}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
};

// Helper function to calculate route distance
const calculateRouteDistance = (route: RoutePoint[]): number => {
  if (route.length < 2) return 0;
  
  let totalDistance = 0;
  for (let i = 1; i < route.length; i++) {
    const prev = route[i - 1];
    const curr = route[i];
    totalDistance += getDistanceBetweenPoints(
      prev.latitude, prev.longitude,
      curr.latitude, curr.longitude
    );
  }
  return totalDistance;
};

// Haversine formula to calculate distance between two points
const getDistanceBetweenPoints = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

export default LeafletMap;