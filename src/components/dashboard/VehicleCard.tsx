import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import StatusBadge from "./StatusBadge";
import { MapPin, Fuel, Clock, MoreVertical } from "lucide-react";

interface VehicleCardProps {
  vehicle: {
    id: string;
    name: string;
    driver: string;
    status: "delivered" | "en-route" | "idle" | "maintenance" | "delayed";
    location: string;
    fuel: number;
    lastUpdate: string;
    deliveries: number;
  };
}

const VehicleCard = ({ vehicle }: VehicleCardProps) => {
  return (
    <Card className="p-4 hover:shadow-lg transition-all duration-300 bg-gradient-to-br from-card to-card/50">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h4 className="font-semibold text-foreground">{vehicle.name}</h4>
          <p className="text-sm text-muted-foreground">{vehicle.driver}</p>
        </div>
        <div className="flex items-center space-x-2">
          <StatusBadge status={vehicle.status} />
          <Button variant="ghost" size="sm">
            <MoreVertical className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="space-y-2 mb-4">
        <div className="flex items-center text-sm text-muted-foreground">
          <MapPin className="w-4 h-4 mr-2" />
          {vehicle.location}
        </div>
        <div className="flex items-center text-sm text-muted-foreground">
          <Fuel className="w-4 h-4 mr-2" />
          {vehicle.fuel}% Fuel
        </div>
        <div className="flex items-center text-sm text-muted-foreground">
          <Clock className="w-4 h-4 mr-2" />
          Updated {vehicle.lastUpdate}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-foreground">
          {vehicle.deliveries} deliveries today
        </span>
        <Button variant="outline" size="sm">
          Track
        </Button>
      </div>
    </Card>
  );
};

export default VehicleCard;