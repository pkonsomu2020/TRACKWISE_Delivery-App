import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  TrendingUp, 
  TrendingDown, 
  Minus,
  RefreshCw,
  Calendar,
  Download,
  Filter,
  Target,
  AlertTriangle,
  CheckCircle,
  Clock,
  Fuel,
  Route,
  Users
} from 'lucide-react';
import KPICard from './KPICard';
import PerformanceChart from './PerformanceChart';
import DriverRankings from './DriverRankings';
import InsightsPanel from './InsightsPanel';

interface DashboardMetrics {
  delivery: {
    totalDeliveries: number;
    completedDeliveries: number;
    onTimeDeliveries: number;
    completionRate: number;
    onTimeRate: number;
    averageDeliveryTime: number;
  };
  fuel: {
    totalDistance: number;
    totalFuelConsumed: number;
    averageFuelEfficiency: number;
    fuelCostEstimate: number;
    co2Emissions: number;
  };
  route: {
    totalRoutes: number;
    averageRouteTime: number;
    routeOptimizationScore: number;
    speedingViolations: number;
  };
  trends: Array<{
    date: string;
    total_deliveries: number;
    completed_deliveries: number;
    on_time_deliveries: number;
  }>;
}

interface KPI {
  name: string;
  value: number;
  unit: string;
  trend: 'up' | 'down' | 'stable';
  trendPercentage: number;
  target?: number;
  status: 'excellent' | 'good' | 'warning' | 'critical';
}

const AnalyticsDashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30d');
  const [selectedVehicle, setSelectedVehicle] = useState<string>('');
  const [selectedDriver, setSelectedDriver] = useState<string>('');
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  useEffect(() => {
    fetchAnalyticsData();
    fetchFilterOptions();
    
    // Set up auto-refresh every 5 minutes
    const interval = setInterval(fetchAnalyticsData, 5 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, [dateRange, selectedVehicle, selectedDriver]);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      
      const params = new URLSearchParams();
      
      // Calculate date range
      const endDate = new Date();
      const startDate = new Date();
      
      switch (dateRange) {
        case '7d':
          startDate.setDate(endDate.getDate() - 7);
          break;
        case '30d':
          startDate.setDate(endDate.getDate() - 30);
          break;
        case '90d':
          startDate.setDate(endDate.getDate() - 90);
          break;
        case '1y':
          startDate.setFullYear(endDate.getFullYear() - 1);
          break;
      }
      
      params.append('startDate', startDate.toISOString());
      params.append('endDate', endDate.toISOString());
      
      if (selectedVehicle) params.append('vehicleId', selectedVehicle);
      if (selectedDriver) params.append('driverId', selectedDriver);

      // Fetch dashboard metrics
      const response = await fetch(`/api/metrics/dashboard?${params.toString()}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('trackwise_token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setMetrics(data.dashboard);
        
        // Generate KPIs from metrics
        generateKPIs(data.dashboard);
        setLastUpdate(new Date());
      }
    } catch (error) {
      console.error('Error fetching analytics data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchFilterOptions = async () => {
    try {
      // Fetch vehicles for filter
      const vehiclesResponse = await fetch('/api/vehicles', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('trackwise_token')}`
        }
      });
      
      if (vehiclesResponse.ok) {
        const vehiclesData = await vehiclesResponse.json();
        setVehicles(vehiclesData.vehicles || []);
      }

      // Fetch drivers for filter
      const driversResponse = await fetch('/api/metrics/drivers', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('trackwise_token')}`
        }
      });
      
      if (driversResponse.ok) {
        const driversData = await driversResponse.json();
        setDrivers(driversData.metrics || []);
      }
    } catch (error) {
      console.error('Error fetching filter options:', error);
    }
  };

  const generateKPIs = (dashboardData: DashboardMetrics) => {
    const kpiList: KPI[] = [
      {
        name: 'Total Deliveries',
        value: dashboardData.delivery.totalDeliveries,
        unit: 'deliveries',
        trend: 'up', // Would be calculated from historical data
        trendPercentage: 12.5,
        target: 100,
        status: dashboardData.delivery.totalDeliveries >= 100 ? 'excellent' : 
                dashboardData.delivery.totalDeliveries >= 80 ? 'good' : 
                dashboardData.delivery.totalDeliveries >= 60 ? 'warning' : 'critical'
      },
      {
        name: 'Completion Rate',
        value: dashboardData.delivery.completionRate,
        unit: '%',
        trend: dashboardData.delivery.completionRate >= 90 ? 'up' : 'down',
        trendPercentage: 5.2,
        target: 95,
        status: dashboardData.delivery.completionRate >= 95 ? 'excellent' : 
                dashboardData.delivery.completionRate >= 85 ? 'good' : 
                dashboardData.delivery.completionRate >= 70 ? 'warning' : 'critical'
      },
      {
        name: 'On-Time Rate',
        value: dashboardData.delivery.onTimeRate,
        unit: '%',
        trend: dashboardData.delivery.onTimeRate >= 85 ? 'up' : 'down',
        trendPercentage: -2.1,
        target: 90,
        status: dashboardData.delivery.onTimeRate >= 90 ? 'excellent' : 
                dashboardData.delivery.onTimeRate >= 80 ? 'good' : 
                dashboardData.delivery.onTimeRate >= 70 ? 'warning' : 'critical'
      },
      {
        name: 'Fuel Efficiency',
        value: dashboardData.fuel.averageFuelEfficiency,
        unit: 'km/L',
        trend: 'stable',
        trendPercentage: 1.8,
        target: 15,
        status: dashboardData.fuel.averageFuelEfficiency >= 15 ? 'excellent' : 
                dashboardData.fuel.averageFuelEfficiency >= 12 ? 'good' : 
                dashboardData.fuel.averageFuelEfficiency >= 10 ? 'warning' : 'critical'
      },
      {
        name: 'Route Optimization',
        value: dashboardData.route.routeOptimizationScore,
        unit: 'score',
        trend: 'up',
        trendPercentage: 8.3,
        target: 85,
        status: dashboardData.route.routeOptimizationScore >= 85 ? 'excellent' : 
                dashboardData.route.routeOptimizationScore >= 75 ? 'good' : 
                dashboardData.route.routeOptimizationScore >= 65 ? 'warning' : 'critical'
      },
      {
        name: 'Total Distance',
        value: dashboardData.fuel.totalDistance,
        unit: 'km',
        trend: 'up',
        trendPercentage: 15.7,
        status: 'good'
      }
    ];
    
    setKpis(kpiList);
  };

  const exportData = () => {
    if (!metrics) return;
    
    const exportData = {
      period: dateRange,
      lastUpdate: lastUpdate.toISOString(),
      metrics,
      kpis
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics-${dateRange}-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="w-4 h-4 text-green-600" />;
      case 'down':
        return <TrendingDown className="w-4 h-4 text-red-600" />;
      default:
        return <Minus className="w-4 h-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'excellent':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'good':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'warning':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'critical':
        return 'text-red-600 bg-red-50 border-red-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Analytics Dashboard</h1>
          <p className="text-muted-foreground">
            Fleet performance insights and metrics
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-sm text-muted-foreground">
            Last updated: {lastUpdate.toLocaleTimeString()}
          </div>
          <Button onClick={fetchAnalyticsData} disabled={loading} size="sm">
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button onClick={exportData} variant="outline" size="sm">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filters & Date Range
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Date Range</label>
              <Select value={dateRange} onValueChange={setDateRange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7d">Last 7 days</SelectItem>
                  <SelectItem value="30d">Last 30 days</SelectItem>
                  <SelectItem value="90d">Last 90 days</SelectItem>
                  <SelectItem value="1y">Last year</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Vehicle</label>
              <Select value={selectedVehicle} onValueChange={setSelectedVehicle}>
                <SelectTrigger>
                  <SelectValue placeholder="All vehicles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All vehicles</SelectItem>
                  {vehicles.map((vehicle) => (
                    <SelectItem key={vehicle.id} value={vehicle.id.toString()}>
                      {vehicle.name} ({vehicle.registration_number})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Driver</label>
              <Select value={selectedDriver} onValueChange={setSelectedDriver}>
                <SelectTrigger>
                  <SelectValue placeholder="All drivers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All drivers</SelectItem>
                  {drivers.map((driver) => (
                    <SelectItem key={driver.driverId} value={driver.driverId.toString()}>
                      {driver.driverName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Period</label>
              <Badge variant="outline" className="w-full justify-center py-2">
                <Calendar className="w-4 h-4 mr-2" />
                {dateRange === '7d' ? 'Weekly' : 
                 dateRange === '30d' ? 'Monthly' : 
                 dateRange === '90d' ? 'Quarterly' : 'Yearly'}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map((kpi, index) => (
          <KPICard key={index} kpi={kpi} />
        ))}
      </div>

      {/* Charts Section */}
      {metrics && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <PerformanceChart
            title="Delivery Performance Trend"
            data={metrics.trends}
            type="line"
            dataKey="completed_deliveries"
            color="#22c55e"
          />
          
          <PerformanceChart
            title="On-Time Delivery Rate"
            data={metrics.trends.map(item => ({
              ...item,
              on_time_rate: item.completed_deliveries > 0 ? 
                Math.round((item.on_time_deliveries / item.completed_deliveries) * 100) : 0
            }))}
            type="area"
            dataKey="on_time_rate"
            color="#3b82f6"
          />
        </div>
      )}

      {/* Detailed Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Driver Rankings */}
        <div className="lg:col-span-2">
          <DriverRankings />
        </div>
        
        {/* Insights Panel */}
        <div>
          <InsightsPanel metrics={metrics} />
        </div>
      </div>

      {/* Performance Summary */}
      {metrics && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="w-5 h-5" />
              Performance Summary
            </CardTitle>
            <CardDescription>
              Key metrics overview for the selected period
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <span className="font-medium">Deliveries</span>
                </div>
                <div className="text-2xl font-bold">{metrics.delivery.totalDeliveries}</div>
                <div className="text-sm text-muted-foreground">
                  {metrics.delivery.completedDeliveries} completed ({metrics.delivery.completionRate.toFixed(1)}%)
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-blue-600" />
                  <span className="font-medium">On-Time Rate</span>
                </div>
                <div className="text-2xl font-bold">{metrics.delivery.onTimeRate.toFixed(1)}%</div>
                <div className="text-sm text-muted-foreground">
                  {metrics.delivery.onTimeDeliveries} on-time deliveries
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Fuel className="w-5 h-5 text-amber-600" />
                  <span className="font-medium">Fuel Efficiency</span>
                </div>
                <div className="text-2xl font-bold">{metrics.fuel.averageFuelEfficiency.toFixed(1)} km/L</div>
                <div className="text-sm text-muted-foreground">
                  {metrics.fuel.totalDistance.toFixed(0)} km total distance
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Route className="w-5 h-5 text-purple-600" />
                  <span className="font-medium">Route Score</span>
                </div>
                <div className="text-2xl font-bold">{metrics.route.routeOptimizationScore}/100</div>
                <div className="text-sm text-muted-foreground">
                  {metrics.route.totalRoutes} routes analyzed
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AnalyticsDashboard;