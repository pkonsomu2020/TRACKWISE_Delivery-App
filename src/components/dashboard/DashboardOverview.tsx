import KPICard from "./KPICard";
import VehicleCard from "./VehicleCard";
import TrackingMap from "./TrackingMap";
import { Card } from "@/components/ui/card";
import { 
  Truck, 
  Package, 
  Clock, 
  TrendingUp,
  MapPin,
  AlertTriangle 
} from "lucide-react";

const DashboardOverview = () => {
  // Mock data
  const kpis = [
    {
      title: "Active Vehicles",
      value: 24,
      change: "+3 from yesterday",
      trend: "up" as const,
      icon: <Truck className="w-6 h-6 text-primary" />
    },
    {
      title: "Today's Deliveries",
      value: 142,
      change: "+12%",
      trend: "up" as const,
      icon: <Package className="w-6 h-6 text-primary" />
    },
    {
      title: "On-Time Rate",
      value: "94.2%",
      change: "+2.1%",
      trend: "up" as const,
      icon: <Clock className="w-6 h-6 text-primary" />
    },
    {
      title: "Efficiency Score",
      value: "87%",
      change: "-1.2%",
      trend: "down" as const,
      icon: <TrendingUp className="w-6 h-6 text-primary" />
    }
  ];

  const vehicles = [
    {
      id: "1",
      name: "Truck-001",
      driver: "John Kamau",
      status: "en-route" as const,
      location: "Westlands, Nairobi",
      fuel: 85,
      lastUpdate: "2 min ago",
      deliveries: 8
    },
    {
      id: "2",
      name: "Van-002",
      driver: "Mary Wanjiku",
      status: "delivered" as const,
      location: "Karen, Nairobi",
      fuel: 67,
      lastUpdate: "5 min ago",
      deliveries: 12
    },
    {
      id: "3",
      name: "Truck-003",
      driver: "Peter Otieno",
      status: "idle" as const,
      location: "Depot - Central",
      fuel: 92,
      lastUpdate: "1 hour ago",
      deliveries: 6
    },
    {
      id: "4",
      name: "Van-004",
      driver: "Sarah Njeri",
      status: "maintenance" as const,
      location: "Workshop",
      fuel: 45,
      lastUpdate: "3 hours ago",
      deliveries: 0
    }
  ];

  const alerts = [
    {
      id: 1,
      type: "warning",
      message: "Truck-005 scheduled for maintenance in 2 days",
      time: "1 hour ago"
    },
    {
      id: 2,
      type: "info",
      message: "Route optimization saved 15% fuel today",
      time: "3 hours ago"
    },
    {
      id: 3,
      type: "danger",
      message: "Van-003 reported engine issues",
      time: "4 hours ago"
    }
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground mb-2">Dashboard Overview</h1>
        <p className="text-muted-foreground">
          Real-time insights into your delivery operations
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpis.map((kpi, index) => (
          <KPICard key={index} {...kpi} />
        ))}
      </div>

      {/* Map and Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-foreground">Live Fleet Tracking</h2>
              <div className="flex items-center text-sm text-muted-foreground">
                <MapPin className="w-4 h-4 mr-1" />
                24 vehicles active
              </div>
            </div>
            <TrackingMap />
          </Card>
        </div>

        <div>
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-foreground">Recent Alerts</h2>
              <AlertTriangle className="w-5 h-5 text-warning" />
            </div>
            <div className="space-y-3">
              {alerts.map((alert) => (
                <div key={alert.id} className="p-3 rounded-lg bg-muted/30 border border-border">
                  <p className="text-sm text-foreground mb-1">{alert.message}</p>
                  <p className="text-xs text-muted-foreground">{alert.time}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Vehicle Status */}
      <div>
        <Card className="p-6">
          <h2 className="text-xl font-semibold text-foreground mb-4">Vehicle Status</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {vehicles.map((vehicle) => (
              <VehicleCard key={vehicle.id} vehicle={vehicle} />
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default DashboardOverview;