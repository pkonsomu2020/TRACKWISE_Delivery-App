import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Target,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';

interface KPI {
  name: string;
  value: number;
  unit: string;
  trend: 'up' | 'down' | 'stable';
  trendPercentage: number;
  target?: number;
  status: 'excellent' | 'good' | 'warning' | 'critical';
}

interface KPICardProps {
  kpi: KPI;
}

const KPICard: React.FC<KPICardProps> = ({ kpi }) => {
  const getTrendIcon = () => {
    switch (kpi.trend) {
      case 'up':
        return <TrendingUp className="w-4 h-4" />;
      case 'down':
        return <TrendingDown className="w-4 h-4" />;
      default:
        return <Minus className="w-4 h-4" />;
    }
  };

  const getTrendColor = () => {
    switch (kpi.trend) {
      case 'up':
        return 'text-green-600';
      case 'down':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const getStatusColor = () => {
    switch (kpi.status) {
      case 'excellent':
        return 'bg-green-50 border-green-200 text-green-800';
      case 'good':
        return 'bg-blue-50 border-blue-200 text-blue-800';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      case 'critical':
        return 'bg-red-50 border-red-200 text-red-800';
      default:
        return 'bg-gray-50 border-gray-200 text-gray-800';
    }
  };

  const getStatusIcon = () => {
    switch (kpi.status) {
      case 'excellent':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'good':
        return <CheckCircle className="w-4 h-4 text-blue-600" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-600" />;
      case 'critical':
        return <AlertTriangle className="w-4 h-4 text-red-600" />;
      default:
        return <Minus className="w-4 h-4 text-gray-600" />;
    }
  };

  const formatValue = (value: number, unit: string) => {
    if (unit === '%') {
      return `${value.toFixed(1)}%`;
    } else if (unit === 'km' || unit === 'km/L') {
      return `${value.toFixed(1)} ${unit}`;
    } else if (unit === 'deliveries' || unit === 'score') {
      return `${Math.round(value)} ${unit === 'deliveries' ? '' : unit}`;
    } else {
      return `${value} ${unit}`;
    }
  };

  const getProgressPercentage = () => {
    if (!kpi.target) return 100;
    return Math.min((kpi.value / kpi.target) * 100, 100);
  };

  return (
    <Card className={`transition-all duration-200 hover:shadow-md ${getStatusColor()}`}>
      <CardContent className="p-4">
        <div className="space-y-3">
          {/* Header */}
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-gray-700 truncate">
              {kpi.name}
            </h3>
            {getStatusIcon()}
          </div>

          {/* Value */}
          <div className="space-y-1">
            <div className="text-2xl font-bold">
              {formatValue(kpi.value, kpi.unit)}
            </div>
            
            {/* Trend */}
            {kpi.trendPercentage !== 0 && (
              <div className={`flex items-center gap-1 text-sm ${getTrendColor()}`}>
                {getTrendIcon()}
                <span>
                  {Math.abs(kpi.trendPercentage).toFixed(1)}%
                </span>
                <span className="text-gray-500">vs last period</span>
              </div>
            )}
          </div>

          {/* Target Progress */}
          {kpi.target && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-gray-600">
                <span>Target: {formatValue(kpi.target, kpi.unit)}</span>
                <span>{getProgressPercentage().toFixed(0)}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all duration-300 ${
                    kpi.status === 'excellent' ? 'bg-green-500' :
                    kpi.status === 'good' ? 'bg-blue-500' :
                    kpi.status === 'warning' ? 'bg-yellow-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${getProgressPercentage()}%` }}
                />
              </div>
            </div>
          )}

          {/* Status Badge */}
          <div className="flex items-center justify-between">
            <Badge 
              variant="outline" 
              className={`text-xs ${
                kpi.status === 'excellent' ? 'border-green-300 text-green-700' :
                kpi.status === 'good' ? 'border-blue-300 text-blue-700' :
                kpi.status === 'warning' ? 'border-yellow-300 text-yellow-700' : 
                'border-red-300 text-red-700'
              }`}
            >
              {kpi.status.charAt(0).toUpperCase() + kpi.status.slice(1)}
            </Badge>
            
            {kpi.target && (
              <div className="flex items-center gap-1 text-xs text-gray-500">
                <Target className="w-3 h-3" />
                <span>Target</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default KPICard;