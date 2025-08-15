import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, TrendingUp, TrendingDown, Activity, Fuel, Clock, MapPin, AlertTriangle } from "lucide-react";
import { apiClient } from "@/services/apiClient";

interface AnalyticsData {
  totalDistance: number;
  totalFuelUsed: number;
  averageSpeed: number;
  totalTrips: number;
  activeVehicles: number;
  maintenanceAlerts: number;
  fuelEfficiency: number;
  routeOptimization: number;
}

interface VehiclePerformance {
  id: string;
  name: string;
  distance: number;
  fuelUsed: number;
  efficiency: number;
  trips: number;
  status: string;
}

const Analytics: React.FC = () => {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [vehiclePerformance, setVehiclePerformance] = useState<VehiclePerformance[]>([]);
  const [timeRange, setTimeRange] = useState('7d');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalyticsData();
  }, [timeRange]);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      
      // Fetch analytics data
      const analyticsResponse = await apiClient.get(`/analytics/overview?range=${timeRange}`);
      setAnalyticsData(analyticsResponse.data.data);

      // Fetch vehicle performance
      const performanceResponse = await apiClient.get(`/analytics/vehicle-performance?range=${timeRange}`);
      setVehiclePerformance(performanceResponse.data.data);
      
    } catch (error) {
      console.error('Error fetching analytics:', error);
      // Set mock data for demo
      setAnalyticsData({
        totalDistance: 2847.5,
        totalFuelUsed: 342.8,
        averageSpeed: 45.2,
        totalTrips: 156,
        activeVehicles: 8,
        maintenanceAlerts: 3,
        fuelEfficiency: 8.3,
        routeOptimization: 92.5
      });
      
      setVehiclePerformance([
        { id: '1', name: 'Trackwise_App', distance: 456.2, fuelUsed: 52.1, efficiency: 8.8, trips: 23, status: 'active' },
        { id: '2', name: 'Fleet-002', distance: 389.7, fuelUsed: 48.3, efficiency: 8.1, trips: 19, status: 'active' },
        { id: '3', name: 'Fleet-003', distance: 512.8, fuelUsed: 61.4, efficiency: 8.3, trips: 28, status: 'maintenance' }
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Analytics Dashboard</h1>
          <p className="text-muted-foreground">Real-time fleet performance insights</p>
        </div>
        <div className="flex gap-2">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1d">Last 24h</SelectItem>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 3 months</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={fetchAnalyticsData}>
            <Activity className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Distance</CardTitle>
            <MapPin className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analyticsData?.totalDistance.toFixed(1)} km</div>
            <p className="text-xs text-muted-foreground">
              <TrendingUp className="inline w-3 h-3 mr-1 text-green-500" />
              +12.5% from last period
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Fuel Efficiency</CardTitle>
            <Fuel className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analyticsData?.fuelEfficiency} km/L</div>
            <p className="text-xs text-muted-foreground">
              <TrendingUp className="inline w-3 h-3 mr-1 text-green-500" />
              +2.1% improvement
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Vehicles</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analyticsData?.activeVehicles}</div>
            <p className="text-xs text-muted-foreground">
              {analyticsData?.maintenanceAlerts} maintenance alerts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Route Optimization</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analyticsData?.routeOptimization}%</div>
            <p className="text-xs text-muted-foreground">
              Efficiency score
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Analytics */}
      <Tabs defaultValue="performance" className="space-y-4">
        <TabsList>
          <TabsTrigger value="performance">Vehicle Performance</TabsTrigger>
          <TabsTrigger value="fuel">Fuel Analysis</TabsTrigger>
          <TabsTrigger value="routes">Route Efficiency</TabsTrigger>
          <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
        </TabsList>

        <TabsContent value="performance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Vehicle Performance Overview</CardTitle>
              <CardDescription>Individual vehicle metrics and performance indicators</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {vehiclePerformance.map((vehicle) => (
                  <div key={vehicle.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div>
                        <h3 className="font-semibold">{vehicle.name}</h3>
                        <p className="text-sm text-muted-foreground">{vehicle.trips} trips completed</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-6">
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground">Distance</p>
                        <p className="font-semibold">{vehicle.distance} km</p>
                      </div>
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground">Fuel Used</p>
                        <p className="font-semibold">{vehicle.fuelUsed} L</p>
                      </div>
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground">Efficiency</p>
                        <p className="font-semibold">{vehicle.efficiency} km/L</p>
                      </div>
                      <Badge variant={vehicle.status === 'active' ? 'default' : 'secondary'}>
                        {vehicle.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="fuel" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Fuel Consumption Analysis</CardTitle>
              <CardDescription>Track fuel usage patterns and identify optimization opportunities</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-4 border rounded-lg">
                  <Fuel className="w-8 h-8 mx-auto mb-2 text-blue-500" />
                  <h3 className="font-semibold">Total Fuel Used</h3>
                  <p className="text-2xl font-bold">{analyticsData?.totalFuelUsed} L</p>
                  <p className="text-sm text-muted-foreground">This period</p>
                </div>
                <div className="text-center p-4 border rounded-lg">
                  <TrendingUp className="w-8 h-8 mx-auto mb-2 text-green-500" />
                  <h3 className="font-semibold">Average Efficiency</h3>
                  <p className="text-2xl font-bold">{analyticsData?.fuelEfficiency} km/L</p>
                  <p className="text-sm text-muted-foreground">Fleet average</p>
                </div>
                <div className="text-center p-4 border rounded-lg">
                  <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-amber-500" />
                  <h3 className="font-semibold">Cost Savings</h3>
                  <p className="text-2xl font-bold">$1,247</p>
                  <p className="text-sm text-muted-foreground">Through optimization</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="routes" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Route Efficiency Analysis</CardTitle>
              <CardDescription>Optimize routes for better fuel efficiency and time management</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 border rounded-lg">
                    <h3 className="font-semibold mb-2">Most Efficient Routes</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>Nairobi → Mombasa</span>
                        <Badge variant="default">95% efficient</Badge>
                      </div>
                      <div className="flex justify-between">
                        <span>Nairobi → Kisumu</span>
                        <Badge variant="default">92% efficient</Badge>
                      </div>
                      <div className="flex justify-between">
                        <span>Nairobi → Nakuru</span>
                        <Badge variant="secondary">87% efficient</Badge>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <h3 className="font-semibold mb-2">Optimization Opportunities</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>Route A-B-C</span>
                        <Badge variant="destructive">12% savings possible</Badge>
                      </div>
                      <div className="flex justify-between">
                        <span>Route D-E-F</span>
                        <Badge variant="destructive">8% savings possible</Badge>
                      </div>
                      <div className="flex justify-between">
                        <span>Route G-H-I</span>
                        <Badge variant="secondary">5% savings possible</Badge>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="maintenance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Maintenance Analytics</CardTitle>
              <CardDescription>Predictive maintenance insights and scheduling</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 border rounded-lg">
                  <h3 className="font-semibold mb-2">Upcoming Maintenance</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span>Fleet-001</span>
                      <Badge variant="destructive">Due in 2 days</Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Fleet-003</span>
                      <Badge variant="secondary">Due in 1 week</Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Fleet-005</span>
                      <Badge variant="outline">Due in 2 weeks</Badge>
                    </div>
                  </div>
                </div>
                <div className="p-4 border rounded-lg">
                  <h3 className="font-semibold mb-2">Maintenance Costs</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>This Month</span>
                      <span className="font-semibold">$3,450</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Last Month</span>
                      <span className="font-semibold">$2,890</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Average/Vehicle</span>
                      <span className="font-semibold">$431</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Analytics;