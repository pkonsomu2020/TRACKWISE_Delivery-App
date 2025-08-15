import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  FileText, 
  Download, 
  Calendar,
  BarChart3,
  PieChart,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertTriangle,
  Eye,
  Share2,
  Filter
} from 'lucide-react';

const ReportsOverview: React.FC = () => {
  const reportTypes = [
    {
      id: 1,
      title: 'Fleet Performance Report',
      description: 'Comprehensive analysis of vehicle efficiency and driver performance',
      type: 'Monthly',
      lastGenerated: '2 days ago',
      status: 'ready',
      icon: BarChart3
    },
    {
      id: 2,
      title: 'Delivery Analytics Report',
      description: 'Detailed delivery metrics, routes, and customer satisfaction data',
      type: 'Weekly',
      lastGenerated: '1 day ago',
      status: 'ready',
      icon: TrendingUp
    },
    {
      id: 3,
      title: 'Financial Summary Report',
      description: 'Revenue, costs, and profitability analysis for the fleet operations',
      type: 'Monthly',
      lastGenerated: '5 days ago',
      status: 'pending',
      icon: PieChart
    },
    {
      id: 4,
      title: 'Maintenance Schedule Report',
      description: 'Vehicle maintenance history and upcoming service requirements',
      type: 'Bi-weekly',
      lastGenerated: '3 days ago',
      status: 'ready',
      icon: Clock
    }
  ];

  const recentReports = [
    {
      id: 1,
      name: 'Fleet_Performance_Jan_2024.pdf',
      type: 'PDF',
      size: '2.4 MB',
      generated: '2 days ago',
      downloads: 12
    },
    {
      id: 2,
      name: 'Delivery_Analytics_Week_3.pdf',
      type: 'PDF',
      size: '1.8 MB',
      generated: '1 day ago',
      downloads: 8
    },
    {
      id: 3,
      name: 'Financial_Summary_Dec_2023.xlsx',
      type: 'Excel',
      size: '3.1 MB',
      generated: '5 days ago',
      downloads: 15
    }
  ];

  const reportStats = [
    {
      title: 'Total Reports',
      value: '24',
      change: '+3 this month',
      icon: FileText,
      color: 'text-blue-600'
    },
    {
      title: 'Downloads',
      value: '156',
      change: '+12% from last month',
      icon: Download,
      color: 'text-green-600'
    },
    {
      title: 'Scheduled Reports',
      value: '8',
      change: 'Auto-generated',
      icon: Calendar,
      color: 'text-purple-600'
    },
    {
      title: 'Pending Reports',
      value: '2',
      change: 'In progress',
      icon: Clock,
      color: 'text-orange-600'
    }
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'ready':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'error':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ready':
        return <Badge variant="default" className="bg-green-100 text-green-800">Ready</Badge>;
      case 'pending':
        return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">Pending</Badge>;
      case 'error':
        return <Badge variant="destructive">Error</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Report Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {reportStats.map((stat, index) => (
          <Card key={index} className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">{stat.change}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Reports Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Report Generator Preview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <FileText className="h-5 w-5" />
              <span>Report Generator</span>
            </CardTitle>
            <CardDescription>
              Create custom reports with advanced filtering and visualization
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative h-64 bg-gradient-to-br from-green-50 to-emerald-100 rounded-lg border-2 border-dashed border-green-200 flex items-center justify-center">
              <div className="text-center">
                <FileText className="h-12 w-12 text-green-400 mx-auto mb-4" />
                <p className="text-sm text-muted-foreground mb-2">Advanced Report Builder</p>
                <p className="text-xs text-muted-foreground mb-4">
                  Generate custom reports with charts, tables, and insights
                </p>
                <div className="space-y-2">
                  <Button size="sm" className="w-full">
                    <FileText className="w-4 h-4 mr-2" />
                    Generate New Report
                  </Button>
                  <div className="flex justify-center space-x-2 text-xs">
                    <Badge variant="outline">PDF</Badge>
                    <Badge variant="outline">Excel</Badge>
                    <Badge variant="outline">CSV</Badge>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Reports */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Download className="h-5 w-5" />
              <span>Recent Reports</span>
            </CardTitle>
            <CardDescription>
              Recently generated and downloaded reports
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentReports.map((report) => (
                <div key={report.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                      <FileText className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{report.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {report.size} • {report.downloads} downloads
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button variant="ghost" size="sm">
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm">
                      <Download className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm">
                      <Share2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Report Types */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Filter className="h-5 w-5" />
            <span>Available Report Types</span>
          </CardTitle>
          <CardDescription>
            Choose from our comprehensive report templates
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reportTypes.map((report) => (
              <div key={report.id} className="p-4 border rounded-lg hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      <report.icon className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-foreground">{report.title}</h4>
                      <p className="text-xs text-muted-foreground">{report.type}</p>
                    </div>
                  </div>
                  {getStatusIcon(report.status)}
                </div>
                <p className="text-xs text-muted-foreground mb-3">{report.description}</p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {getStatusBadge(report.status)}
                    <span className="text-xs text-muted-foreground">
                      {report.lastGenerated}
                    </span>
                  </div>
                  <Button size="sm" variant="outline">
                    Generate
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <Calendar className="h-8 w-8 text-blue-500 mx-auto mb-2" />
              <h4 className="text-sm font-medium mb-1">Schedule Reports</h4>
              <p className="text-xs text-muted-foreground mb-3">
                Set up automatic report generation
              </p>
              <Button size="sm" variant="outline" className="w-full">
                Configure
              </Button>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <Share2 className="h-8 w-8 text-green-500 mx-auto mb-2" />
              <h4 className="text-sm font-medium mb-1">Share Reports</h4>
              <p className="text-xs text-muted-foreground mb-3">
                Send reports to team members
              </p>
              <Button size="sm" variant="outline" className="w-full">
                Share
              </Button>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <Download className="h-8 w-8 text-purple-500 mx-auto mb-2" />
              <h4 className="text-sm font-medium mb-1">Export Data</h4>
              <p className="text-xs text-muted-foreground mb-3">
                Download data in various formats
              </p>
              <Button size="sm" variant="outline" className="w-full">
                Export
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ReportsOverview;
