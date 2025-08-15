import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Truck, 
  MapPin, 
  Fuel, 
  Gauge, 
  Users, 
  Clock,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Activity
} from 'lucide-react';

const FleetOverview: React.FC = () => {
  const fleetStats = [
    {
      title: 'Total Fleet Size',
      value: '25',
      icon: Truck,
      color: 'text-blue-600',
      change: '+3 this month'
    },
    {
      title: 'Active Vehicles',
      value: '18',
      icon: Activity,
      color: 'text-green-600',
      change: '72% utilization'
    },
    {
      title: 'In Maintenance',
      value: '4',
      icon: AlertTriangle,
      color: 'text-yellow-600',
      change: '2 scheduled'
    },
    {
      title: 'Available',
      value: '3',
      icon: CheckCircle,
      color: 'text-emerald-600',
      change: 'Ready for assignment'
    }
  ];

  const recentActivities = [
    {
      id: 1,
      vehicle: 'LPG_Truck_002',
      activity: 'Maintenance completed',
      time: '2 hours ago',
      status: 'success'
    },
    {
      id: 2,
      vehicle: 'Delivery_Van_001',
      activity: 'Fuel refill completed',
      time: '4 hours ago',
      status: 'info'
    },
    {
      id: 3,
      vehicle: 'Express_Car_003',
      activity: 'New driver assigned',
      time: '6 hours ago',
      status: 'info'
    },
    {
      id: 4,
      vehicle: 'Trackwise_App',
      activity: 'Route optimization applied',
      time: '8 hours ago',
      status: 'success'
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'bg-green-100 text-green-800';
      case 'warning':
        return 'bg-yellow-100 text-yellow-800';
      case 'error':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-blue-100 text-blue-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Fleet Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {fleetStats.map((stat, index) => (
          <Card key={index} className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">{stat.change}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Fleet Overview Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Fleet Map Preview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <MapPin className="h-5 w-5" />
              <span>Live Fleet Map</span>
            </CardTitle>
            <CardDescription>
              Real-time location of all active vehicles
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative h-64 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-lg border-2 border-dashed border-blue-200 flex items-center justify-center">
              <div className="text-center">
                <MapPin className="h-12 w-12 text-blue-400 mx-auto mb-4" />
                <p className="text-sm text-muted-foreground mb-2">Interactive Fleet Map</p>
                <p className="text-xs text-muted-foreground">
                  Click on any vehicle to view details
                </p>
                <div className="mt-4 flex justify-center space-x-2">
                  <Badge variant="outline" className="text-xs">
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-1"></div>
                    18 Active
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    <div className="w-2 h-2 bg-yellow-500 rounded-full mr-1"></div>
                    4 Maintenance
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mr-1"></div>
                    3 Available
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activities */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Activity className="h-5 w-5" />
              <span>Recent Activities</span>
            </CardTitle>
            <CardDescription>
              Latest fleet operations and updates
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-start space-x-3">
                  <div className="flex-shrink-0 mt-1">
                    <div className={`w-2 h-2 rounded-full ${
                      activity.status === 'success' ? 'bg-green-500' :
                      activity.status === 'warning' ? 'bg-yellow-500' :
                      activity.status === 'error' ? 'bg-red-500' : 'bg-blue-500'
                    }`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      {activity.vehicle}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {activity.activity}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {activity.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Fleet Performance Metrics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <TrendingUp className="h-5 w-5" />
            <span>Fleet Performance</span>
          </CardTitle>
          <CardDescription>
            Key performance indicators for your fleet
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">94%</div>
              <div className="text-sm text-muted-foreground">On-time Delivery</div>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">8.2L/100km</div>
              <div className="text-sm text-muted-foreground">Avg Fuel Efficiency</div>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">87/100</div>
              <div className="text-sm text-muted-foreground">Driver Safety Score</div>
            </div>
            <div className="text-center p-4 bg-orange-50 rounded-lg">
              <div className="text-2xl font-bold text-orange-600">2.3</div>
              <div className="text-sm text-muted-foreground">Avg Deliveries/Day</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default FleetOverview;
