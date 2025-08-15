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
    time?: number; // minutes
    fuel?: number; // percentage
    distance?: number; // kilometers
  };
  priority: 'low' | 'medium' | 'high';
}

interface RouteAnalysis {
  totalDistance: number;
  totalTime: number;
  averageSpeed: number;
  fuelEfficiency: number;
  trafficDelays: number;
  suggestions: OptimizationSuggestion[];
}

export class RouteOptimizationService {
  /**
   * Analyze a vehicle's route and provide optimization suggestions
   */
  static analyzeRoute(route: RoutePoint[], vehicleType: string = 'truck'): RouteAnalysis {
    if (route.length < 2) {
      return {
        totalDistance: 0,
        totalTime: 0,
        averageSpeed: 0,
        fuelEfficiency: 0,
        trafficDelays: 0,
        suggestions: []
      };
    }

    const analysis = this.calculateRouteMetrics(route);
    const suggestions = this.generateOptimizationSuggestions(analysis, route, vehicleType);

    return {
      ...analysis,
      suggestions
    };
  }

  /**
   * Calculate basic route metrics
   */
  private static calculateRouteMetrics(route: RoutePoint[]) {
    let totalDistance = 0;
    let totalTime = 0;
    let speedSum = 0;
    let speedCount = 0;
    let lowSpeedTime = 0; // Time spent in traffic (< 20 km/h)

    for (let i = 1; i < route.length; i++) {
      const prev = route[i - 1];
      const curr = route[i];
      
      // Calculate distance between points
      const distance = this.getDistanceBetweenPoints(
        prev.latitude, prev.longitude,
        curr.latitude, curr.longitude
      );
      totalDistance += distance;

      // Calculate time difference
      const timeDiff = (new Date(curr.timestamp).getTime() - new Date(prev.timestamp).getTime()) / 1000 / 60; // minutes
      totalTime += timeDiff;

      // Track speeds for analysis
      if (curr.speed !== undefined) {
        speedSum += curr.speed;
        speedCount++;
        
        // Count time in traffic
        if (curr.speed < 20) {
          lowSpeedTime += timeDiff;
        }
      }
    }

    const averageSpeed = speedCount > 0 ? speedSum / speedCount : 0;
    const fuelEfficiency = this.estimateFuelEfficiency(averageSpeed, totalDistance);

    return {
      totalDistance,
      totalTime,
      averageSpeed,
      fuelEfficiency,
      trafficDelays: lowSpeedTime
    };
  }

  /**
   * Generate optimization suggestions based on route analysis
   */
  private static generateOptimizationSuggestions(
    analysis: any,
    route: RoutePoint[],
    vehicleType: string
  ): OptimizationSuggestion[] {
    const suggestions: OptimizationSuggestion[] = [];

    // Traffic avoidance suggestion
    if (analysis.trafficDelays > 30) {
      suggestions.push({
        type: 'traffic_avoidance',
        title: 'Avoid Peak Traffic Hours',
        description: `This route experienced ${Math.round(analysis.trafficDelays)} minutes of traffic delays. Consider scheduling deliveries outside peak hours (7-9 AM, 5-7 PM).`,
        estimatedSavings: {
          time: Math.round(analysis.trafficDelays * 0.6),
          fuel: 15
        },
        priority: 'high'
      });
    }

    // Fuel efficiency suggestion
    if (analysis.averageSpeed > 80) {
      suggestions.push({
        type: 'fuel_efficiency',
        title: 'Optimize Driving Speed',
        description: `Average speed of ${Math.round(analysis.averageSpeed)} km/h is above optimal range. Maintaining 60-70 km/h can improve fuel efficiency.`,
        estimatedSavings: {
          fuel: 20
        },
        priority: 'medium'
      });
    }

    // Route optimization for multiple stops
    if (this.hasMultipleStops(route)) {
      suggestions.push({
        type: 'time_saving',
        title: 'Optimize Stop Sequence',
        description: 'Route appears to have multiple stops. Reordering stops using shortest path algorithm could reduce total distance.',
        estimatedSavings: {
          time: 15,
          distance: 5,
          fuel: 10
        },
        priority: 'medium'
      });
    }

    // Maintenance suggestion based on route patterns
    if (analysis.totalDistance > 200) {
      suggestions.push({
        type: 'maintenance',
        title: 'Schedule Preventive Maintenance',
        description: `Long route of ${Math.round(analysis.totalDistance)} km detected. Consider scheduling maintenance check to prevent breakdowns.`,
        estimatedSavings: {},
        priority: 'low'
      });
    }

    return suggestions;
  }

  /**
   * Estimate fuel efficiency based on speed and distance
   */
  private static estimateFuelEfficiency(averageSpeed: number, distance: number): number {
    // Simplified fuel efficiency calculation
    // Optimal speed range is 60-70 km/h for trucks
    let efficiency = 100;
    
    if (averageSpeed < 30) {
      efficiency = 60; // City driving, lots of stops
    } else if (averageSpeed > 80) {
      efficiency = 70; // Highway driving, higher consumption
    } else if (averageSpeed >= 60 && averageSpeed <= 70) {
      efficiency = 90; // Optimal range
    }

    return efficiency;
  }

  /**
   * Check if route has multiple stops (significant speed changes)
   */
  private static hasMultipleStops(route: RoutePoint[]): boolean {
    let stopCount = 0;
    
    for (let i = 1; i < route.length - 1; i++) {
      const curr = route[i];
      const next = route[i + 1];
      
      // Detect stops (speed drops to near zero then increases)
      if (curr.speed !== undefined && next.speed !== undefined) {
        if (curr.speed < 5 && next.speed > 20) {
          stopCount++;
        }
      }
    }
    
    return stopCount > 2;
  }

  /**
   * Calculate distance between two GPS points using Haversine formula
   */
  private static getDistanceBetweenPoints(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  /**
   * Get route optimization suggestions for a specific vehicle
   */
  static async getRouteOptimizationSuggestions(vehicleId: string): Promise<OptimizationSuggestion[]> {
    try {
      // In a real implementation, this would fetch route data from the API
      // For now, return mock suggestions
      return [
        {
          type: 'traffic_avoidance',
          title: 'Avoid Thika Road During Rush Hour',
          description: 'Current route uses Thika Road during peak hours. Alternative route via Outer Ring Road could save 20 minutes.',
          estimatedSavings: {
            time: 20,
            fuel: 12
          },
          priority: 'high'
        },
        {
          type: 'fuel_efficiency',
          title: 'Maintain Steady Speed',
          description: 'Frequent acceleration and braking detected. Maintaining steady speed can improve fuel efficiency by 15%.',
          estimatedSavings: {
            fuel: 15
          },
          priority: 'medium'
        }
      ];
    } catch (error) {
      console.error('Error fetching route optimization suggestions:', error);
      return [];
    }
  }
}