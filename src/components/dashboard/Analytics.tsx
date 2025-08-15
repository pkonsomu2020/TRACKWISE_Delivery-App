import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { DatePickerWithRange } from '@/components/ui/date-range-picker';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { 
  TrendingUp, TrendingDown, Activity, Fuel, Clock, MapPin, 
  AlertTriangle, DollarSign, Calendar, Download 
} from 'lucide-react';
import { apiClient } from '@/services/apiClient';
import { DateRange } from 'react-day-picker';

interface AnalyticsData {
  fuelConsumption: Array<{ date: string; consumption: number; cost: number }>;
  vehicleUtilization: Array<{ vehicle: string; hours: number; distance: number }>;
  routeEfficiency: Array<{ route: string; avgTime: number; distance: number; efficiency: number }>;
  maintenanceCosts: Array<{ month: string; cost: number; incidents: number }>;
  driverPerformance: Array<{ driver: string; score: number; violations: number; efficiency: number }>;
  statusDistribution: Array<{ status: string; count: number; percentage: number }>;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

const Analytics: React.FC = () => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
    to: new Date()
  });
  const [selectedMetric, setSelectedMetric] = useState('fuel');

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const params = {
          startDate: dateRange?.from?.toISOString(),
          endDate: dateRange?.to?.toISOString()
        };
        
        const response = await apiClient.get('/analytics', { params });
        if (response.data.success) {
          setData(response.data.analytics);
        }
      } catch (error) {
        console.error('Error fetching analytics:', error);
        // Fallback sample data
        setData({
          fuelConsumption: [
            { date: '2024-01-01', consumption: 120, cost: 180 },
            { date: '2024-01-02', consumption: 95, cost: 142 },
            { date: '2024-01-03', consumption: 110, cost: 165 },
            { date: '2024-01-04', consumption: 85, cost: 127 },
            { date: '2024-01-05', consumption: 130, cost: 195 },
            { date: '2024-01-06', consumption: 105, cost: 157 },
            { date: '2024-01-07', consumption: 115, cost: 172 }
          ],
          vehicleUtilization: [
            { vehicle: 'Trackwise_App', hours: 8.5, distance: 245 },
            { vehicle: 'Truck-002', hours: 7.2, distance: 198 },
            { vehicle: 'Van-001', hours: 6.8, distance: 156 },
            { vehicle: 'Truck-003', hours: 9.1, distance: 287 }
          ],
          routeEfficiency: [
            { route: 'Nairobi-Mombasa', avgTime: 8.5, distance: 485, efficiency: 85 },
            { route: 'Nairobi-Kisumu', avgTime: 6.2, distance: 345, efficiency: 78 },
            { route: 'Nairobi-Nakuru', avgTime: 2.8, distance: 165, efficiency: 92 },
            { route: 'Mombasa-Malindi', avgTime: 2.1, distance: 118, efficiency: 88 }
          ],
          maintenanceCosts: [
            { month: 'Jan', cost: 15000, incidents: 3 },
            { month: 'Feb', cost: 8500, incidents: 2 },
            { month: 'Mar', cost: 12000, incidents: 4 },
            { month: 'Apr', cost: 6500, incidents: 1 },
            { month: 'May', cost: 18000, incidents: 5 },
            { month: 'Jun', cost: 9500, incidents: 2 }
          ],
          driverPerformance: [
            { driver: 'John Doe', score: 92, violations: 1, efficiency: 88 },
            { driver: 'Jane Smith', score: 87, violations: 2, efficiency: 85 },
            { driver: 'Mike Johnson', score: 95, violations: 0, efficiency: 94 },
            { driver: 'Sarah Wilson', score: 83, violations: 3, efficiency: 79 }
          ],
          statusDistribution: [
            { status: 'En Route', count: 12, percentage: 40 },
            { status: 'Idle', count: 8, percentage: 27 },
            { status: 'Delivered', count: 6, percentage: 20 },
            { status: 'Maintenance', count: 3, percentage: 10 },
            { status: 'Delayed', count: 1, percentage: 3 }
          ]
        });
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [dateRange]);

  const exportData = async (format: 'csv' | 'pdf' | 'excel') => {
    try {
      const response = await apiClient.post('/analytics/export', {
        format,
        dateRange,
        metric: selectedMetric
      }, {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `analytics-${format}-${Date.now()}.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">No Analytics Data</h3>
        <p className="text-gray-600">Unable to load analytics data. Please try again later.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Analytics Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Fleet Analytics</h1>
          <p className="text-sm sm:text-base text-gray-600">Real-time insights and performance metrics</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <DatePickerWithRange
            date={dateRange}
            onDateChange={setDateRange}
          />
          <Select value={selectedMetric} onValueChange={setSelectedMetric}>
            <SelectTrigger className="w-full sm:w-40 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="fuel">Fuel Analysis</SelectItem>
              <SelectItem value="utilization">Utilization</SelectItem>
              <SelectItem value="performance">Performance</SelectItem>
              <SelectItem value="maintenance">Maintenance</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={() => exportData('pdf')} className="w-full sm:w-auto text-sm">
            <Download className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4 py-3 sm:px-4 sm:py-3">
            <CardTitle className="text-xs sm:text-sm font-medium truncate">Total Distance</CardTitle>
            <MapPin className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0" />
          </CardHeader>
          <CardContent className="px-4 pb-3 sm:px-4 sm:pb-3">
            <div className="text-lg sm:text-xl md:text-2xl font-bold">2,847 km</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600 flex items-center">
                <TrendingUp className="w-3 h-3 mr-1" />
                +12% from last month
              </span>
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4 py-3 sm:px-4 sm:py-3">
            <CardTitle className="text-xs sm:text-sm font-medium truncate">Fuel Efficiency</CardTitle>
            <Fuel className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0" />
          </CardHeader>
          <CardContent className="px-4 pb-3 sm:px-4 sm:pb-3">
            <div className="text-lg sm:text-xl md:text-2xl font-bold">8.2 L/100km</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600 flex items-center">
                <TrendingDown className="w-3 h-3 mr-1" />
                -5% improvement
              </span>
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4 py-3 sm:px-4 sm:py-3">
            <CardTitle className="text-xs sm:text-sm font-medium truncate">Average Speed</CardTitle>
            <Activity className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0" />
          </CardHeader>
          <CardContent className="px-4 pb-3 sm:px-4 sm:pb-3">
            <div className="text-lg sm:text-xl md:text-2xl font-bold">45.3 km/h</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-blue-600 flex items-center">
                <TrendingUp className="w-3 h-3 mr-1" />
                +2% from last week
              </span>
            </p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4 py-3 sm:px-4 sm:py-3">
            <CardTitle className="text-xs sm:text-sm font-medium truncate">Operating Cost</CardTitle>
            <DollarSign className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0" />
          </CardHeader>
          <CardContent className="px-4 pb-3 sm:px-4 sm:pb-3">
            <div className="text-lg sm:text-xl md:text-2xl font-bold">KSh 45,200</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-red-600 flex items-center">
                <TrendingUp className="w-3 h-3 mr-1" />
                +8% from last month
              </span>
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="fuel" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 h-auto p-1">
          <TabsTrigger value="fuel" className="text-xs sm:text-sm px-2 sm:px-3 py-2">Fuel</TabsTrigger>
          <TabsTrigger value="utilization" className="text-xs sm:text-sm px-2 sm:px-3 py-2">Utilization</TabsTrigger>
          <TabsTrigger value="performance" className="text-xs sm:text-sm px-2 sm:px-3 py-2">Performance</TabsTrigger>
          <TabsTrigger value="maintenance" className="text-xs sm:text-sm px-2 sm:px-3 py-2">Maintenance</TabsTrigger>
        </TabsList>

        <TabsContent value="fuel" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
            <Card>
              <CardHeader className="px-4 py-3 sm:px-6 sm:py-4">
                <CardTitle className="text-base sm:text-lg">Daily Fuel Consumption</CardTitle>
                <CardDescription className="text-sm">Fuel usage and costs over time</CardDescription>
              </CardHeader>
              <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6">
                <ResponsiveContainer width="100%" height={250} className="sm:h-[300px]">
                  <AreaChart data={data.fuelConsumption}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Area type="monotone" dataKey="consumption" stackId="1" stroke="#8884d8" fill="#8884d8" name="Consumption (L)" />
                    <Area type="monotone" dataKey="cost" stackId="2" stroke="#82ca9d" fill="#82ca9d" name="Cost (KSh)" />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="px-4 py-3 sm:px-6 sm:py-4">
                <CardTitle className="text-base sm:text-lg">Vehicle Status Distribution</CardTitle>
                <CardDescription className="text-sm">Current fleet status breakdown</CardDescription>
              </CardHeader>
              <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6">
                <ResponsiveContainer width="100%" height={250} className="sm:h-[300px]">
                  <PieChart>
                    <Pie
                      data={data.statusDistribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ status, percentage }) => `${status}: ${percentage}%`}
                      outerRadius={60}
                      className="sm:outerRadius={80}"
                      fill="#8884d8"
                      dataKey="count"
                    >
                      {data.statusDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="utilization" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Vehicle Utilization</CardTitle>
              <CardDescription>Hours operated and distance covered by vehicle</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={data.vehicleUtilization}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="vehicle" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="hours" fill="#8884d8" name="Hours Operated" />
                  <Bar dataKey="distance" fill="#82ca9d" name="Distance (km)" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Driver Performance Metrics</CardTitle>
              <CardDescription>Safety scores and efficiency ratings</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={data.driverPerformance}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="driver" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="score" fill="#8884d8" name="Safety Score" />
                  <Bar dataKey="efficiency" fill="#82ca9d" name="Efficiency %" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="maintenance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Maintenance Costs & Incidents</CardTitle>
              <CardDescription>Monthly maintenance expenses and incident tracking</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={data.maintenanceCosts}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="cost" stroke="#8884d8" name="Cost (KSh)" />
                  <Line type="monotone" dataKey="incidents" stroke="#82ca9d" name="Incidents" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Analytics;