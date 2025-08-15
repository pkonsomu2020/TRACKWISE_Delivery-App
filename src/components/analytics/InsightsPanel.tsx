import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Lightbulb, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle,
  Target,
  Zap,
  RefreshCw,
  ArrowRight,
  Clock,
  Fuel,
  Route
} from 'lucide-react';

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
}

interface Insight {
  type: 'positive' | 'warning' | 'critical' | 'neutral';
  title: string;
  description: string;
  metric?: string;
  value?: number;
  icon: React.ComponentType<any>;
}

interface Recommendation {
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  estimatedImpact: string;
  category: 'efficiency' | 'cost' | 'safety' | 'performance';
}

interface InsightsPanelProps {
  metrics: DashboardMetrics | null;
}

const InsightsPanel: React.FC<InsightsPanelProps> = ({ metrics }) => {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [activeTab, setActiveTab] = useState<'insights' | 'recommendations'>('insights');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (metrics) {
      generateInsights(metrics);
      generateRecommendations(metrics);
    }
  }, [metrics]);

  const generateInsights = (data: DashboardMetrics) => {
    const newInsights: Insight[] = [];

    // Delivery performance insights
    if (data.delivery.completionRate >= 95) {
      newInsights.push({
        type: 'positive',
        title: 'Excellent Completion Rate',
        description: `Your fleet maintains a ${data.delivery.completionRate.toFixed(1)}% completion rate, exceeding industry standards.`,
        metric: 'Completion Rate',
        value: data.delivery.completionRate,
        icon: CheckCircle
      });
    } else if (data.delivery.completionRate < 80) {
      newInsights.push({
        type: 'critical',
        title: 'Low Completion Rate',
        description: `Completion rate of ${data.delivery.completionRate.toFixed(1)}% is below target. Investigate delivery failures.`,
        metric: 'Completion Rate',
        value: data.delivery.completionRate,
        icon: AlertTriangle
      });
    }

    // On-time delivery insights
    if (data.delivery.onTimeRate >= 90) {
      newInsights.push({
        type: 'positive',
        title: 'Strong On-Time Performance',
        description: `${data.delivery.onTimeRate.toFixed(1)}% on-time rate demonstrates reliable service delivery.`,
        metric: 'On-Time Rate',
        value: data.delivery.onTimeRate,
        icon: Clock
      });
    } else if (data.delivery.onTimeRate < 75) {
      newInsights.push({
        type: 'warning',
        title: 'On-Time Performance Concern',
        description: `On-time rate of ${data.delivery.onTimeRate.toFixed(1)}% suggests route optimization opportunities.`,
        metric: 'On-Time Rate',
        value: data.delivery.onTimeRate,
        icon: Clock
      });
    }

    // Fuel efficiency insights
    if (data.fuel.averageFuelEfficiency >= 15) {
      newInsights.push({
        type: 'positive',
        title: 'Good Fuel Efficiency',
        description: `Average efficiency of ${data.fuel.averageFuelEfficiency.toFixed(1)} km/L is above industry average.`,
        metric: 'Fuel Efficiency',
        value: data.fuel.averageFuelEfficiency,
        icon: Fuel
      });
    } else if (data.fuel.averageFuelEfficiency < 10) {
      newInsights.push({
        type: 'warning',
        title: 'Poor Fuel Efficiency',
        description: `Low fuel efficiency (${data.fuel.averageFuelEfficiency.toFixed(1)} km/L) is increasing operational costs.`,
        metric: 'Fuel Efficiency',
        value: data.fuel.averageFuelEfficiency,
        icon: Fuel
      });
    }

    // Route optimization insights
    if (data.route.routeOptimizationScore >= 85) {
      newInsights.push({
        type: 'positive',
        title: 'Well-Optimized Routes',
        description: `Route optimization score of ${data.route.routeOptimizationScore}/100 indicates efficient planning.`,
        metric: 'Route Score',
        value: data.route.routeOptimizationScore,
        icon: Route
      });
    } else if (data.route.routeOptimizationScore < 70) {
      newInsights.push({
        type: 'warning',
        title: 'Route Optimization Needed',
        description: `Score of ${data.route.routeOptimizationScore}/100 suggests significant route improvement potential.`,
        metric: 'Route Score',
        value: data.route.routeOptimizationScore,
        icon: Route
      });
    }

    // Cost insights
    if (data.fuel.fuelCostEstimate > 0) {
      const costPerDelivery = data.delivery.totalDeliveries > 0 ? 
        data.fuel.fuelCostEstimate / data.delivery.totalDeliveries : 0;
      
      if (costPerDelivery > 500) {
        newInsights.push({
          type: 'warning',
          title: 'High Fuel Cost Per Delivery',
          description: `Average fuel cost of KES ${costPerDelivery.toFixed(0)} per delivery is above optimal range.`,
          metric: 'Cost per Delivery',
          value: costPerDelivery,
          icon: TrendingUp
        });
      }
    }

    setInsights(newInsights);
  };

  const generateRecommendations = (data: DashboardMetrics) => {
    const newRecommendations: Recommendation[] = [];

    // Route optimization recommendations
    if (data.route.routeOptimizationScore < 80) {
      newRecommendations.push({
        priority: 'high',
        title: 'Implement Route Optimization Software',
        description: 'Use advanced routing algorithms to reduce travel time and fuel consumption.',
        estimatedImpact: '15-25% reduction in fuel costs',
        category: 'efficiency'
      });
    }

    // On-time delivery recommendations
    if (data.delivery.onTimeRate < 85) {
      newRecommendations.push({
        priority: 'high',
        title: 'Adjust Delivery Time Estimates',
        description: 'Analyze historical data to set more realistic delivery windows.',
        estimatedImpact: '10-15% improvement in on-time rate',
        category: 'performance'
      });
    }

    // Fuel efficiency recommendations
    if (data.fuel.averageFuelEfficiency < 12) {
      newRecommendations.push({
        priority: 'medium',
        title: 'Driver Training Program',
        description: 'Implement eco-driving training to improve fuel efficiency.',
        estimatedImpact: '8-12% fuel savings',
        category: 'cost'
      });

      newRecommendations.push({
        priority: 'medium',
        title: 'Vehicle Maintenance Schedule',
        description: 'Regular maintenance can improve fuel efficiency and reduce breakdowns.',
        estimatedImpact: '5-10% efficiency improvement',
        category: 'efficiency'
      });
    }

    // Completion rate recommendations
    if (data.delivery.completionRate < 90) {
      newRecommendations.push({
        priority: 'high',
        title: 'Delivery Process Review',
        description: 'Analyze failed deliveries to identify and address common issues.',
        estimatedImpact: '5-8% completion rate improvement',
        category: 'performance'
      });
    }

    // Safety recommendations
    if (data.route.speedingViolations > 5) {
      newRecommendations.push({
        priority: 'high',
        title: 'Speed Monitoring System',
        description: 'Implement real-time speed monitoring and driver alerts.',
        estimatedImpact: 'Reduce accidents by 20-30%',
        category: 'safety'
      });
    }

    // General efficiency recommendations
    newRecommendations.push({
      priority: 'low',
      title: 'Predictive Analytics Implementation',
      description: 'Use machine learning to predict delivery delays and optimize schedules.',
      estimatedImpact: '10-15% overall efficiency gain',
      category: 'efficiency'
    });

    setRecommendations(newRecommendations.slice(0, 6)); // Limit to top 6 recommendations
  };

  const refreshInsights = async () => {
    setLoading(true);
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    if (metrics) {
      generateInsights(metrics);
      generateRecommendations(metrics);
    }
    setLoading(false);
  };

  const getInsightIcon = (insight: Insight) => {
    const IconComponent = insight.icon;
    const colorClass = 
      insight.type === 'positive' ? 'text-green-600' :
      insight.type === 'warning' ? 'text-yellow-600' :
      insight.type === 'critical' ? 'text-red-600' : 'text-blue-600';
    
    return <IconComponent className={`w-5 h-5 ${colorClass}`} />;
  };

  const getInsightBadgeColor = (type: string) => {
    switch (type) {
      case 'positive':
        return 'bg-green-50 text-green-700 border-green-200';
      case 'warning':
        return 'bg-yellow-50 text-yellow-700 border-yellow-200';
      case 'critical':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-blue-50 text-blue-700 border-blue-200';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'medium':
        return 'bg-yellow-50 text-yellow-700 border-yellow-200';
      case 'low':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'efficiency':
        return <Zap className="w-4 h-4" />;
      case 'cost':
        return <TrendingUp className="w-4 h-4" />;
      case 'safety':
        return <AlertTriangle className="w-4 h-4" />;
      case 'performance':
        return <Target className="w-4 h-4" />;
      default:
        return <Lightbulb className="w-4 h-4" />;
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-5 h-5" />
            <CardTitle className="text-lg">AI Insights</CardTitle>
          </div>
          <Button onClick={refreshInsights} disabled={loading} size="sm" variant="outline">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
        <CardDescription>
          Automated analysis and recommendations
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Tab Navigation */}
        <div className="flex gap-2 mb-4">
          <Button
            variant={activeTab === 'insights' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('insights')}
          >
            Insights ({insights.length})
          </Button>
          <Button
            variant={activeTab === 'recommendations' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('recommendations')}
          >
            Recommendations ({recommendations.length})
          </Button>
        </div>

        {/* Insights Tab */}
        {activeTab === 'insights' && (
          <div className="space-y-4">
            {insights.map((insight, index) => (
              <div key={index} className="p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                <div className="flex items-start gap-3">
                  {getInsightIcon(insight)}
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="font-medium text-sm">{insight.title}</h4>
                      <Badge variant="outline" className={getInsightBadgeColor(insight.type)}>
                        {insight.type}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{insight.description}</p>
                    {insight.metric && insight.value && (
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <span>{insight.metric}:</span>
                        <span className="font-medium">
                          {insight.metric.includes('Rate') || insight.metric.includes('Efficiency') ? 
                            `${insight.value.toFixed(1)}%` : 
                            insight.value.toFixed(1)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {insights.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Lightbulb className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No insights available</p>
                <p className="text-sm">Insights will appear as data is analyzed</p>
              </div>
            )}
          </div>
        )}

        {/* Recommendations Tab */}
        {activeTab === 'recommendations' && (
          <div className="space-y-4">
            {recommendations.map((rec, index) => (
              <div key={index} className="p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                <div className="flex items-start gap-3">
                  {getCategoryIcon(rec.category)}
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="font-medium text-sm">{rec.title}</h4>
                      <Badge variant="outline" className={getPriorityColor(rec.priority)}>
                        {rec.priority} priority
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{rec.description}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-green-600 font-medium">
                        {rec.estimatedImpact}
                      </span>
                      <Button size="sm" variant="ghost" className="h-6 px-2 text-xs">
                        Learn More
                        <ArrowRight className="w-3 h-3 ml-1" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {recommendations.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Target className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No recommendations available</p>
                <p className="text-sm">Recommendations will appear based on performance analysis</p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default InsightsPanel;