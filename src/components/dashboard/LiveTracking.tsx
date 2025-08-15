import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import StatusBadge from "./StatusBadge";
import TrackingMap from "./TrackingMap";
import { 
  Search, 
  Filter, 
  RefreshCw, 
  Navigation,
  Truck,
  Clock,
  Fuel
} from "lucide-react";

const LiveTracking = () => {
  const [selectedVehicle, setSelectedVehicle] = useState<string | null>(null);

  const vehicles = [
    {
      id: "TRK001",
      name: "Truck-001",
      driver: "John Kamau",
      status: "en-route" as const,
      location: "Westlands → Karen",
      speed: 45,
      fuel: 85,
      eta: "14:30",
      distance: "12.5 km",
      deliveries: 8,
      route: "Route A-1"
    },
    {
      id: "VAN002",
      name: "Van-002", 
      driver: "Mary Wanjiku",
      status: "delivered" as const,
      location: "Karen Shopping Center",
      speed: 0,
      fuel: 67,
      eta: "Completed",
      distance: "0 km",
      deliveries: 12,
      route: "Route B-3"
    },
    {
      id: "TRK003",
      name: "Truck-003",
      driver: "Peter Otieno", 
      status: "idle" as const,
      location: "Central Depot",
      speed: 0,
      fuel: 92,
      eta: "Waiting",
      distance: "0 km",
      deliveries: 6,
      route: "Route C-2"
    },
    {
      id: "VAN004",
      name: "Van-004",
      driver: "Sarah Njeri",
      status: "maintenance" as const,
      location: "Workshop Bay 2",
      speed: 0,
      fuel: 45,
      eta: "N/A",
      distance: "0 km",
      deliveries: 0,
      route: "N/A"
    },
    {
      id: "TRK005",
      name: "Truck-005",
      driver: "David Mwangi",
      status: "delayed" as const,
      location: "Thika Road Traffic",
      speed: 15,
      fuel: 73,
      eta: "16:45",
      distance: "8.2 km",
      deliveries: 5,
      route: "Route D-1"
    }
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Live Fleet Tracking</h1>
          <p className="text-muted-foreground">Monitor all vehicles in real-time</p>
        </div>
        <div className="flex items-center space-x-3">
          <Button variant="outline" size="sm">
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" size="sm">
            <Filter className="w-4 h-4 mr-2" />
            Filter
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by vehicle, driver, or route..."
            className="pl-10"
          />
        </div>
        <div className="flex items-center space-x-2 text-sm text-muted-foreground">
          <div className="w-2 h-2 bg-success rounded-full"></div>
          <span>Live tracking active</span>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Map */}
        <div className="lg:col-span-2">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-foreground">Real-Time Map</h2>
              <div className="flex items-center space-x-2">
                <Navigation className="w-4 h-4 text-primary" />
                <span className="text-sm text-muted-foreground">
                  {vehicles.filter(v => v.status === "en-route").length} vehicles en route
                </span>
              </div>
            </div>
            <TrackingMap />
          </Card>
        </div>

        {/* Vehicle List */}
        <div>
          <Card className="p-6">
            <h2 className="text-xl font-semibold text-foreground mb-4">Fleet Status</h2>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {vehicles.map((vehicle) => (
                <div
                  key={vehicle.id}
                  className={`p-4 rounded-lg border border-border cursor-pointer transition-all duration-200 ${
                    selectedVehicle === vehicle.id 
                      ? 'bg-primary/10 border-primary' 
                      : 'bg-muted/20 hover:bg-muted/40'
                  }`}
                  onClick={() => setSelectedVehicle(vehicle.id)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <Truck className="w-4 h-4 text-muted-foreground" />
                      <span className="font-medium text-foreground">{vehicle.name}</span>
                    </div>
                    <StatusBadge status={vehicle.status} />
                  </div>
                  
                  <p className="text-sm text-muted-foreground mb-2">{vehicle.driver}</p>
                  <p className="text-sm text-foreground mb-3">{vehicle.location}</p>
                  
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center space-x-1">
                      <Clock className="w-3 h-3" />
                      <span>ETA: {vehicle.eta}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Fuel className="w-3 h-3" />
                      <span>{vehicle.fuel}%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Detailed Vehicle Info */}
      {selectedVehicle && (
        <Card className="p-6">
          <h2 className="text-xl font-semibold text-foreground mb-4">
            Vehicle Details: {vehicles.find(v => v.id === selectedVehicle)?.name}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {(() => {
              const vehicle = vehicles.find(v => v.id === selectedVehicle);
              if (!vehicle) return null;
              
              return (
                <>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">Current Speed</p>
                    <p className="text-2xl font-bold text-foreground">{vehicle.speed} km/h</p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">Fuel Level</p>
                    <p className="text-2xl font-bold text-foreground">{vehicle.fuel}%</p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">Distance Remaining</p>
                    <p className="text-2xl font-bold text-foreground">{vehicle.distance}</p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">Deliveries Today</p>
                    <p className="text-2xl font-bold text-foreground">{vehicle.deliveries}</p>
                  </div>
                </>
              );
            })()}
          </div>
        </Card>
      )}
    </div>
  );
};

export default LiveTracking;