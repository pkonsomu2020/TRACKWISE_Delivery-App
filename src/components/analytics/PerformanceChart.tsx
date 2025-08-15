import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  TrendingUp, 
  TrendingDown, 
  BarChart3,
  LineChart,
  Activity
} from 'lucide-react';

interface ChartData {
  date: string;
  [key: string]: any;
}

interface PerformanceChartProps {
  title: string;
  data: ChartData[];
  type: 'line' | 'bar' | 'area';
  dataKey: string;
  color: string;
  description?: string;
}

const PerformanceChart: React.FC<PerformanceChartProps> = ({
  title,
  data,
  type,
  dataKey,
  color,
  description
}) => {
  // Calculate trend
  const calculateTrend = () => {
    if (data.length < 2) return { trend: 'stable', percentage: 0 };
    
    const recent = data.slice(-7); // Last 7 data points
    const older = data.slice(-14, -7); // Previous 7 data points
    
    if (recent.length === 0 || older.length === 0) return { trend: 'stable', percentage: 0 };
    
    const recentAvg = recent.reduce((sum, item) => sum + (item[dataKey] || 0), 0) / recent.length;
    const olderAvg = older.reduce((sum, item) => sum + (item[dataKey] || 0), 0) / older.length;
    
    if (olderAvg === 0) return { trend: 'stable', percentage: 0 };
    
    const percentage = ((recentAvg - olderAvg) / olderAvg) * 100;
    const trend = Math.abs(percentage) < 5 ? 'stable' : percentage > 0 ? 'up' : 'down';
    
    return { trend, percentage: Math.abs(percentage) };
  };

  const { trend, percentage } = calculateTrend();

  const getChartIcon = () => {
    switch (type) {
      case 'line':
        return <LineChart className="w-4 h-4" />;
      case 'bar':
        return <BarChart3 className="w-4 h-4" />;
      case 'area':
        return <Activity className="w-4 h-4" />;
      default:
        return <LineChart className="w-4 h-4" />;
    }
  };

  const getTrendIcon = () => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="w-4 h-4 text-green-600" />;
      case 'down':
        return <TrendingDown className="w-4 h-4 text-red-600" />;
      default:
        return <Activity className="w-4 h-4 text-gray-600" />;
    }
  };

  // Simple SVG chart implementation
  const renderChart = () => {
    if (!data || data.length === 0) {
      return (
        <div className="flex items-center justify-center h-64 text-gray-500">
          <div className="text-center">
            <BarChart3 className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No data available</p>
          </div>
        </div>
      );
    }

    const maxValue = Math.max(...data.map(item => item[dataKey] || 0));
    const minValue = Math.min(...data.map(item => item[dataKey] || 0));
    const range = maxValue - minValue || 1;
    
    const chartWidth = 400;
    const chartHeight = 200;
    const padding = 40;
    
    const points = data.map((item, index) => {
      const x = padding + (index / (data.length - 1)) * (chartWidth - 2 * padding);
      const y = chartHeight - padding - ((item[dataKey] - minValue) / range) * (chartHeight - 2 * padding);
      return { x, y, value: item[dataKey], date: item.date };
    });

    return (
      <div className="relative">
        <svg width="100%" height="240" viewBox={`0 0 ${chartWidth} ${chartHeight + 40}`} className="overflow-visible">
          {/* Grid lines */}
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#f1f5f9" strokeWidth="1"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" opacity="0.5" />
          
          {/* Chart area */}
          {type === 'area' && (
            <path
              d={`M ${points[0]?.x || 0} ${chartHeight - padding} ${points.map(p => `L ${p.x} ${p.y}`).join(' ')} L ${points[points.length - 1]?.x || 0} ${chartHeight - padding} Z`}
              fill={color}
              fillOpacity="0.1"
              stroke="none"
            />
          )}
          
          {/* Chart line */}
          <path
            d={`M ${points.map(p => `${p.x} ${p.y}`).join(' L ')}`}
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          
          {/* Data points */}
          {points.map((point, index) => (
            <g key={index}>
              <circle
                cx={point.x}
                cy={point.y}
                r="4"
                fill={color}
                stroke="white"
                strokeWidth="2"
                className="hover:r-6 transition-all cursor-pointer"
              />
              {/* Tooltip on hover */}
              <title>{`${new Date(point.date).toLocaleDateString()}: ${point.value}`}</title>
            </g>
          ))}
          
          {/* Y-axis labels */}
          <text x="10" y={padding} textAnchor="start" className="text-xs fill-gray-500">
            {maxValue.toFixed(0)}
          </text>
          <text x="10" y={chartHeight - padding + 5} textAnchor="start" className="text-xs fill-gray-500">
            {minValue.toFixed(0)}
          </text>
          
          {/* X-axis labels */}
          {points.length > 0 && (
            <>
              <text x={points[0].x} y={chartHeight + 20} textAnchor="middle" className="text-xs fill-gray-500">
                {new Date(data[0].date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </text>
              <text x={points[points.length - 1].x} y={chartHeight + 20} textAnchor="middle" className="text-xs fill-gray-500">
                {new Date(data[data.length - 1].date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </text>
            </>
          )}
        </svg>
        
        {/* Chart statistics */}
        <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm rounded-lg p-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-gray-600">Avg:</span>
            <span className="font-medium">
              {(data.reduce((sum, item) => sum + (item[dataKey] || 0), 0) / data.length).toFixed(1)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-gray-600">Max:</span>
            <span className="font-medium">{maxValue.toFixed(1)}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {getChartIcon()}
            <CardTitle className="text-lg">{title}</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            {getTrendIcon()}
            {percentage > 0 && (
              <Badge variant="outline" className={
                trend === 'up' ? 'text-green-600 border-green-200' :
                trend === 'down' ? 'text-red-600 border-red-200' :
                'text-gray-600 border-gray-200'
              }>
                {percentage.toFixed(1)}%
              </Badge>
            )}
          </div>
        </div>
        {description && (
          <CardDescription>{description}</CardDescription>
        )}
      </CardHeader>
      <CardContent>
        {renderChart()}
        
        {/* Data summary */}
        <div className="mt-4 grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-sm text-gray-600">Total Points</div>
            <div className="text-lg font-semibold">{data.length}</div>
          </div>
          <div>
            <div className="text-sm text-gray-600">Current</div>
            <div className="text-lg font-semibold">
              {data.length > 0 ? (data[data.length - 1][dataKey] || 0).toFixed(1) : '0'}
            </div>
          </div>
          <div>
            <div className="text-sm text-gray-600">Trend</div>
            <div className={`text-lg font-semibold ${
              trend === 'up' ? 'text-green-600' :
              trend === 'down' ? 'text-red-600' :
              'text-gray-600'
            }`}>
              {trend === 'up' ? '↗' : trend === 'down' ? '↘' : '→'}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default PerformanceChart;