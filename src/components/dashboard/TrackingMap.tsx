import React from 'react';
import LeafletMap from '@/components/map/LeafletMap';
import { Button } from '@/components/ui/button';
import { Layers, RotateCcw } from 'lucide-react';

interface TrackingMapProps {
  className?: string;
}

const TrackingMap = ({ className }: TrackingMapProps) => {
  // Mock vehicle data - this will come from your API later
  const vehicles = [
    { 
      id: "TRK001", 
      name: "Truck-001", 
      driver: "John Kamau",
      status: "en-route",
      vehicleType: "truck",
      location: { latitude: -1.2921, longitude: 36.8219 },
      fuel: 85,
      speed: 45,
      lastUpdate: "2 min ago"
    },
    { 
      id: "VAN002", 
      name: "Van-002", 
      driver: "Mary Wanjiku",
      status: "delivered",
      vehicleType: "van",
      location: { latitude: -1.3032, longitude: 36.8516 },
      fuel: 67,
      speed: 0,
      lastUpdate: "5 min ago"
    },
    { 
      id: "TRK003", 
      name: "Truck-003", 
      driver: "Peter Otieno",
      status: "idle",
      vehicleType: "truck",
      location: { latitude: -1.2765, longitude: 36.7916 },
      fuel: 92,
      speed: 0,
      lastUpdate: "1 hour ago"
    },
    { 
      id: "VAN004", 
      name: "Van-004", 
      driver: "Sarah Njeri",
      status: "maintenance",
      vehicleType: "van",
      location: { latitude: -1.3167, longitude: 36.8833 },
      fuel: 45,
      speed: 0,
      lastUpdate: "3 hours ago"
    },
  ];

  const handleVehicleSelect = (vehicleId: string) => {
    console.log('Selected vehicle:', vehicleId);
    // Handle vehicle selection - could open a sidebar, highlight, etc.
  };

  const handleResetView = () => {
    // Reset map view to show all vehicles
    window.location.reload(); // Simple reset for now
  };

  return (
    <div className="relative">
      <LeafletMap
        vehicles={vehicles}
        onVehicleSelect={handleVehicleSelect}
        center={[-1.2921, 36.8219]} // Nairobi, Kenya
        zoom={12}
        className="w-full h-96"
      />
      
      {/* Map Controls */}
      <div className="absolute top-4 left-4 bg-card/90 backdrop-blur-sm rounded-lg p-2 border border-border space-x-2 flex">
        <Button variant="ghost" size="sm">
          <Layers className="w-4 h-4 mr-2" />
          Layers
        </Button>
        <Button variant="ghost" size="sm" onClick={handleResetView}>
          <RotateCcw className="w-4 h-4 mr-2" />
          Reset View
        </Button>
      </div>

      {/* Vehicle Count */}
      <div className="absolute top-4 right-4 bg-card/90 backdrop-blur-sm rounded-lg p-2 border border-border">
        <div className="text-sm font-medium">
          {vehicles.length} Vehicles Active
        </div>
      </div>
    </div>
  );
};

export default TrackingMap;