import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown,
  Target,
  DollarSign,
  Clock,
  Fuel,
  MapPin,
  Activity,
  Users,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';

const AnalyticsOverview: React.FC = () => {
  const performanceMetrics = [
    {
      title: 'Revenue Growth',
      value: '+12.5%',
      change: '+2.3% from last month',
      icon: TrendingUp,
      color: 'text-green-600',
      trend: 'up'
    },
    {
      title: 'Cost Reduction',
      value: '-8.2%',
      change: '-1.5% from last month',
      icon: TrendingDown,
      color: 'text-green-600',
      trend: 'down'
    },
    {
      title: 'Customer Satisfaction',
      value: '4.8/5',
      change: '+0.2 from last month',
      icon: Target,
      color: 'text-blue-600',
      trend: 'up'
    },
    {
      title: 'Operational Efficiency',
      value: '87%',
      change: '+3% from last month',
      icon: Activity,
      color: 'text-purple-600',
      trend: 'up'
    }
  ];

  const topPerformers = [
    {
      id: 1,
      vehicle: 'Trackwise_App',
      driver: 'John Doe',
      deliveries: 45,
      efficiency: '94%',
      rating: '4.9/5'
    },
    {
      id: 2,
      vehicle: 'Express_Car_003',
      driver: 'Sarah Wilson',
      deliveries: 38,
      efficiency: '91%',
      rating: '4.8/5'
    },
    {
      id: 3,
      vehicle: 'Delivery_Van_001',
      driver: 'Jane Smith',
      deliveries: 42,
      efficiency: '89%',
      rating: '4.7/5'
    }
  ];

  const insights = [
    {
      id: 1,
      type: 'success',
      title: 'Route Optimization Success',
      description: 'Average delivery time reduced by 15% through AI-powered route optimization',
      impact: '+15% efficiency'
    },
    {
      id: 2,
      type: 'info',
      title: 'Fuel Efficiency Improvement',
      description: 'Fleet-wide fuel consumption decreased by 8% with driver training programs',
      impact: '-8% fuel costs'
    },
    {
      id: 3,
      type: 'warning',
      title: 'Maintenance Alert',
      description: '3 vehicles approaching maintenance schedule - plan service appointments',
      impact: 'Preventive action needed'
    }
  ];

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      case 'error':
        return <AlertTriangle className="h-5 w-5 text-red-500" />;
      default:
        return <Activity className="h-5 w-5 text-blue-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Performance Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {performanceMetrics.map((metric, index) => (
          <Card key={index} className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{metric.title}</CardTitle>
              <metric.icon className={`h-4 w-4 ${metric.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metric.value}</div>
              <p className="text-xs text-muted-foreground">{metric.change}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Analytics Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Data Visualization Preview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="h-5 w-5" />
              <span>Performance Analytics</span>
            </CardTitle>
            <CardDescription>
              Interactive charts and data visualization
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative h-64 bg-gradient-to-br from-purple-50 to-blue-100 rounded-lg border-2 border-dashed border-purple-200 flex items-center justify-center">
              <div className="text-center">
                <BarChart3 className="h-12 w-12 text-purple-400 mx-auto mb-4" />
                <p className="text-sm text-muted-foreground mb-2">Interactive Analytics Dashboard</p>
                <p className="text-xs text-muted-foreground mb-4">
                  Real-time performance metrics and trends
                </p>
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div className="text-center">
                    <div className="text-lg font-bold text-green-600">+12.5%</div>
                    <div className="text-muted-foreground">Revenue</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-blue-600">-8.2%</div>
                    <div className="text-muted-foreground">Costs</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-purple-600">94%</div>
                    <div className="text-muted-foreground">Efficiency</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-orange-600">4.8/5</div>
                    <div className="text-muted-foreground">Satisfaction</div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Top Performers */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Users className="h-5 w-5" />
              <span>Top Performers</span>
            </CardTitle>
            <CardDescription>
              Best performing vehicles and drivers this month
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {topPerformers.map((performer, index) => (
                <div key={performer.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                      <span className="text-sm font-bold text-primary">#{index + 1}</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{performer.vehicle}</p>
                      <p className="text-xs text-muted-foreground">{performer.driver}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-foreground">{performer.deliveries} deliveries</div>
                    <div className="text-xs text-muted-foreground">{performer.efficiency} efficiency</div>
                    <div className="text-xs text-muted-foreground">{performer.rating} rating</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Key Insights */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Target className="h-5 w-5" />
            <span>Key Insights</span>
          </CardTitle>
          <CardDescription>
            AI-powered insights and recommendations
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {insights.map((insight) => (
              <div key={insight.id} className="p-4 border rounded-lg">
                <div className="flex items-start space-x-3">
                  {getInsightIcon(insight.type)}
                  <div className="flex-1">
                    <h4 className="text-sm font-medium text-foreground mb-1">
                      {insight.title}
                    </h4>
                    <p className="text-xs text-muted-foreground mb-2">
                      {insight.description}
                    </p>
                    <Badge variant="outline" className="text-xs">
                      {insight.impact}
                    </Badge>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <DollarSign className="h-8 w-8 text-green-500" />
              <div>
                <p className="text-sm font-medium">Monthly Revenue</p>
                <p className="text-2xl font-bold">$45,230</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Clock className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-sm font-medium">Avg Delivery Time</p>
                <p className="text-2xl font-bold">2.3h</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Fuel className="h-8 w-8 text-orange-500" />
              <div>
                <p className="text-sm font-medium">Fuel Efficiency</p>
                <p className="text-2xl font-bold">8.2L/100km</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <MapPin className="h-8 w-8 text-purple-500" />
              <div>
                <p className="text-sm font-medium">Total Distance</p>
                <p className="text-2xl font-bold">2,847km</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AnalyticsOverview;
