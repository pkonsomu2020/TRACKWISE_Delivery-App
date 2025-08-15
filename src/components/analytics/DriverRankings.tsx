import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { 
  Trophy, 
  Medal, 
  Award,
  TrendingUp,
  Star,
  Fuel,
  Clock,
  CheckCircle,
  Shield
} from 'lucide-react';

interface DriverMetric {
  driverId: number;
  driverName: string;
  totalDeliveries: number;
  completionRate: number;
  onTimeRate: number;
  averageRating: number;
  safetyScore: number;
  fuelEfficiency: number;
}

const DriverRankings: React.FC = () => {
  const [drivers, setDrivers] = useState<DriverMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'completionRate' | 'onTimeRate' | 'safetyScore' | 'fuelEfficiency'>('completionRate');

  useEffect(() => {
    fetchDriverMetrics();
  }, []);

  const fetchDriverMetrics = async () => {
    try {
      const response = await fetch('/api/metrics/drivers', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('trackwise_token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setDrivers(data.metrics || []);
      }
    } catch (error) {
      console.error('Error fetching driver metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="w-5 h-5 text-yellow-500" />;
      case 2:
        return <Medal className="w-5 h-5 text-gray-400" />;
      case 3:
        return <Award className="w-5 h-5 text-amber-600" />;
      default:
        return <span className="w-5 h-5 flex items-center justify-center text-sm font-bold text-gray-500">#{rank}</span>;
    }
  };

  const getPerformanceColor = (value: number, type: 'rate' | 'score') => {
    if (type === 'rate') {
      if (value >= 95) return 'text-green-600';
      if (value >= 85) return 'text-blue-600';
      if (value >= 75) return 'text-yellow-600';
      return 'text-red-600';
    } else {
      if (value >= 90) return 'text-green-600';
      if (value >= 80) return 'text-blue-600';
      if (value >= 70) return 'text-yellow-600';
      return 'text-red-600';
    }
  };

  const getPerformanceBadge = (value: number, type: 'rate' | 'score') => {
    if (type === 'rate') {
      if (value >= 95) return 'bg-green-50 text-green-700 border-green-200';
      if (value >= 85) return 'bg-blue-50 text-blue-700 border-blue-200';
      if (value >= 75) return 'bg-yellow-50 text-yellow-700 border-yellow-200';
      return 'bg-red-50 text-red-700 border-red-200';
    } else {
      if (value >= 90) return 'bg-green-50 text-green-700 border-green-200';
      if (value >= 80) return 'bg-blue-50 text-blue-700 border-blue-200';
      if (value >= 70) return 'bg-yellow-50 text-yellow-700 border-yellow-200';
      return 'bg-red-50 text-red-700 border-red-200';
    }
  };

  const sortedDrivers = [...drivers].sort((a, b) => {
    switch (sortBy) {
      case 'completionRate':
        return b.completionRate - a.completionRate;
      case 'onTimeRate':
        return b.onTimeRate - a.onTimeRate;
      case 'safetyScore':
        return b.safetyScore - a.safetyScore;
      case 'fuelEfficiency':
        return b.fuelEfficiency - a.fuelEfficiency;
      default:
        return b.completionRate - a.completionRate;
    }
  });

  const getSortLabel = () => {
    switch (sortBy) {
      case 'completionRate':
        return 'Completion Rate';
      case 'onTimeRate':
        return 'On-Time Rate';
      case 'safetyScore':
        return 'Safety Score';
      case 'fuelEfficiency':
        return 'Fuel Efficiency';
      default:
        return 'Completion Rate';
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5" />
            Driver Rankings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="w-5 h-5" />
          Driver Rankings
        </CardTitle>
        <CardDescription>
          Top performing drivers ranked by {getSortLabel().toLowerCase()}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Sort Options */}
        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { key: 'completionRate', label: 'Completion', icon: CheckCircle },
            { key: 'onTimeRate', label: 'On-Time', icon: Clock },
            { key: 'safetyScore', label: 'Safety', icon: Shield },
            { key: 'fuelEfficiency', label: 'Fuel', icon: Fuel }
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setSortBy(key as any)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                sortBy === key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Driver List */}
        <div className="space-y-4">
          {sortedDrivers.map((driver, index) => {
            const rank = index + 1;
            const sortValue = driver[sortBy];
            
            return (
              <div
                key={driver.driverId}
                className={`flex items-center gap-4 p-4 rounded-lg border transition-all hover:shadow-md ${
                  rank <= 3 ? 'bg-gradient-to-r from-yellow-50 to-orange-50 border-yellow-200' : 'bg-white border-gray-200'
                }`}
              >
                {/* Rank */}
                <div className="flex items-center justify-center w-10 h-10">
                  {getRankIcon(rank)}
                </div>

                {/* Driver Info */}
                <div className="flex items-center gap-3 flex-1">
                  <Avatar className="w-10 h-10">
                    <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                      {getInitials(driver.driverName)}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">{driver.driverName}</h4>
                    <p className="text-sm text-gray-600">
                      {driver.totalDeliveries} deliveries completed
                    </p>
                  </div>
                </div>

                {/* Metrics */}
                <div className="flex items-center gap-4">
                  {/* Primary Sort Metric */}
                  <div className="text-center">
                    <div className={`text-lg font-bold ${getPerformanceColor(sortValue, sortBy.includes('Rate') ? 'rate' : 'score')}`}>
                      {sortBy === 'fuelEfficiency' ? `${sortValue.toFixed(1)}%` : `${sortValue.toFixed(1)}%`}
                    </div>
                    <div className="text-xs text-gray-500">{getSortLabel()}</div>
                  </div>

                  {/* Performance Badge */}
                  <Badge 
                    variant="outline" 
                    className={getPerformanceBadge(sortValue, sortBy.includes('Rate') ? 'rate' : 'score')}
                  >
                    {sortValue >= 90 ? 'Excellent' : 
                     sortValue >= 80 ? 'Good' : 
                     sortValue >= 70 ? 'Average' : 'Needs Improvement'}
                  </Badge>

                  {/* Star Rating */}
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= driver.averageRating
                            ? 'text-yellow-400 fill-current'
                            : 'text-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Trend Indicator */}
                <div className="flex items-center">
                  <TrendingUp className="w-4 h-4 text-green-600" />
                </div>
              </div>
            );
          })}
        </div>

        {drivers.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <Trophy className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No driver data available</p>
            <p className="text-sm">Driver metrics will appear here once deliveries are completed</p>
          </div>
        )}

        {/* Summary Stats */}
        {drivers.length > 0 && (
          <div className="mt-6 pt-6 border-t border-gray-200">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <div className="text-sm text-gray-600">Top Performer</div>
                <div className="font-semibold">
                  {sortedDrivers[0]?.driverName.split(' ')[0] || 'N/A'}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Average {getSortLabel()}</div>
                <div className="font-semibold">
                  {(drivers.reduce((sum, d) => sum + d[sortBy], 0) / drivers.length).toFixed(1)}%
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Total Deliveries</div>
                <div className="font-semibold">
                  {drivers.reduce((sum, d) => sum + d.totalDeliveries, 0)}
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Active Drivers</div>
                <div className="font-semibold">{drivers.length}</div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default DriverRankings;