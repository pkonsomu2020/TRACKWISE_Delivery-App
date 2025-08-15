import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Route, 
  Clock, 
  Fuel, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle,
  MapPin,
  Zap,
  Settings
} from 'lucide-react';
import { RouteOptimizationService } from '@/services/routeOptimizationService';

interface RoutePoint {
  latitude: number;
  longitude: number;
  timestamp: string;
  speed?: number;
}

interface OptimizationSuggestion {
  type: 'fuel_efficiency' | 'time_saving' | 'traffic_avoidance' | 'maintenance';
  title: string;
  description: string;
  estimatedSavings: {
    time?: number;
    fuel?: number;
    distance?: number;
  };
  priority: 'low' | 'medium' | 'high';
}

interface RouteAnalysisPanelProps {
  vehicleId: string;
  vehicleName: string;
  route?: RoutePoint[];
  vehicleType?: string;
  isVisible: boolean;
  onClose: () => void;
}

const RouteAnalysisPanel: React.FC<RouteAnalysisPanelProps> = ({
  vehicleId,
  vehicleName,
  route = [],
  vehicleType = 'truck',
  isVisible,
  onClose
}) => {
  const [analysis, setAnalysis] = useState<any>(null);
  const [suggestions, setSuggestions] = useState<OptimizationSuggestion[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isVisible && route.length > 0) {
      analyzeRoute();
    }
  }, [isVisible, route]);

  const analyzeRoute = async () => {
    setLoading(true);
    try {
      // Analyze current route
      const routeAnalysis = RouteOptimizationService.analyzeRoute(route, vehicleType);
      setAnalysis(routeAnalysis);
      
      // Get additional optimization suggestions
      const additionalSuggestions = await RouteOptimizationService.getRouteOptimizationSuggestions(vehicleId);
      setSuggestions([...routeAnalysis.suggestions, ...additionalSuggestions]);
    } catch (error) {
      console.error('Error analyzing route:', error);
    } finally {
      setLoading(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'medium':
        return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'low':
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      default:
        return 'bg-gray-500/10 text-gray-500 border-gray-500/20';
    }
  };

  const getSuggestionIcon = (type: string) => {
    switch (type) {
      case 'fuel_efficiency':
        return <Fuel className="w-4 h-4" />;
      case 'time_saving':
        return <Clock className="w-4 h-4" />;
      case 'traffic_avoidance':
        return <Route className="w-4 h-4" />;
      case 'maintenance':
        return <Settings className="w-4 h-4" />;
      default:
        return <TrendingUp className="w-4 h-4" />;
    }
  };

  if (!isVisible) return null;

  return (
    <div className="fixed right-4 top-20 w-96 max-h-[calc(100vh-6rem)] overflow-y-auto z-50">
      <Card className="shadow-lg border-2">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Route className="w-5 h-5" />
                Route Analysis
              </CardTitle>
              <CardDescription>{vehicleName}</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              ×
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : analysis ? (
            <>
              {/* Route Metrics */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="w-4 h-4" />
                    Distance
                  </div>
                  <div className="text-2xl font-bold">
                    {analysis.totalDistance.toFixed(1)} km
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="w-4 h-4" />
                    Duration
                  </div>
                  <div className="text-2xl font-bold">
                    {Math.round(analysis.totalTime)} min
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Zap className="w-4 h-4" />
                    Avg Speed
                  </div>
                  <div className="text-2xl font-bold">
                    {Math.round(analysis.averageSpeed)} km/h
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Fuel className="w-4 h-4" />
                    Efficiency
                  </div>
                  <div className="text-2xl font-bold">
                    {Math.round(analysis.fuelEfficiency)}%
                  </div>
                </div>
              </div>

              {/* Traffic Delays */}
              {analysis.trafficDelays > 0 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <div className="flex items-center gap-2 text-amber-800">
                    <AlertTriangle className="w-4 h-4" />
                    <span className="font-medium">Traffic Delays Detected</span>
                  </div>
                  <p className="text-sm text-amber-700 mt-1">
                    {Math.round(analysis.trafficDelays)} minutes spent in slow traffic
                  </p>
                </div>
              )}

              <Separator />

              {/* Optimization Suggestions */}
              <div>
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Optimization Suggestions
                </h3>
                
                {suggestions.length === 0 ? (
                  <div className="text-center py-4 text-muted-foreground">
                    <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-500" />
                    <p>Route is well optimized!</p>
                    <p className="text-sm">No major improvements suggested.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {suggestions.map((suggestion, index) => (
                      <Card key={index} className="p-3">
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5">
                            {getSuggestionIcon(suggestion.type)}
                          </div>
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center justify-between">
                              <h4 className="font-medium text-sm">{suggestion.title}</h4>
                              <Badge variant="outline" className={getPriorityColor(suggestion.priority)}>
                                {suggestion.priority}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {suggestion.description}
                            </p>
                            
                            {/* Estimated Savings */}
                            {Object.keys(suggestion.estimatedSavings).length > 0 && (
                              <div className="flex gap-3 text-xs">
                                {suggestion.estimatedSavings.time && (
                                  <div className="flex items-center gap-1 text-green-600">
                                    <Clock className="w-3 h-3" />
                                    -{suggestion.estimatedSavings.time}min
                                  </div>
                                )}
                                {suggestion.estimatedSavings.fuel && (
                                  <div className="flex items-center gap-1 text-blue-600">
                                    <Fuel className="w-3 h-3" />
                                    -{suggestion.estimatedSavings.fuel}%
                                  </div>
                                )}
                                {suggestion.estimatedSavings.distance && (
                                  <div className="flex items-center gap-1 text-purple-600">
                                    <MapPin className="w-3 h-3" />
                                    -{suggestion.estimatedSavings.distance}km
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2">
                <Button size="sm" className="flex-1">
                  Apply Suggestions
                </Button>
                <Button variant="outline" size="sm" onClick={analyzeRoute}>
                  Refresh Analysis
                </Button>
              </div>
            </>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Route className="w-8 h-8 mx-auto mb-2" />
              <p>No route data available</p>
              <p className="text-sm">Vehicle needs to have GPS tracking history</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default RouteAnalysisPanel;