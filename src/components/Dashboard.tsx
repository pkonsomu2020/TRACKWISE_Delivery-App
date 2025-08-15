import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Truck, BarChart3, FileText, Settings as SettingsIcon,
  MapPin, Activity, Clock, AlertTriangle
} from 'lucide-react';
import FleetManagement from './dashboard/FleetManagement';
import Analytics from './dashboard/Analytics';
import Reports from './dashboard/Reports';
import Settings from './dashboard/Settings';
import FleetOverview from './dashboard/FleetOverview';
import AnalyticsOverview from './dashboard/AnalyticsOverview';
import ReportsOverview from './dashboard/ReportsOverview';
import SettingsOverview from './dashboard/SettingsOverview';
import DashboardLayout from './dashboard/DashboardLayout';

const Dashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('fleet');

  // Quick stats for dashboard overview
  const quickStats = [
    {
      title: 'Active Vehicles',
      value: '12',
      change: '+2 from last week',
      icon: Truck,
      color: 'text-blue-600'
    },
    {
      title: 'Total Distance',
      value: '2,847 km',
      change: '+12% from last month',
      icon: MapPin,
      color: 'text-green-600'
    },
    {
      title: 'Avg Speed',
      value: '45.3 km/h',
      change: '+2% from last week',
      icon: Activity,
      color: 'text-purple-600'
    },
    {
      title: 'Issues',
      value: '3',
      change: '-2 from yesterday',
      icon: AlertTriangle,
      color: 'text-red-600'
    }
  ];

  return (
    <DashboardLayout activeTab={activeTab} onTabChange={setActiveTab}>
      <div className="p-3 sm:p-4 md:p-6">
        {/* Quick Stats Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6 mb-6 md:mb-8">
          {quickStats.map((stat, index) => (
            <Card key={index} className="hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4 py-3 sm:px-4 sm:py-3">
                <CardTitle className="text-xs sm:text-sm font-medium truncate">{stat.title}</CardTitle>
                <stat.icon className={`h-3 w-3 sm:h-4 sm:w-4 ${stat.color} flex-shrink-0`} />
              </CardHeader>
              <CardContent className="px-4 pb-3 sm:px-4 sm:pb-3">
                <div className="text-lg sm:text-xl md:text-2xl font-bold">{stat.value}</div>
                <p className="text-xs text-muted-foreground mt-1 truncate">
                  {stat.change}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Main Dashboard Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4 md:space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:grid-cols-4 h-auto p-1">
            <TabsTrigger value="fleet" className="flex items-center space-x-1 sm:space-x-2 text-xs sm:text-sm px-2 sm:px-3 py-2">
              <Truck className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="hidden xs:inline sm:inline">Fleet</span>
              <span className="xs:hidden sm:hidden">F</span>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center space-x-1 sm:space-x-2 text-xs sm:text-sm px-2 sm:px-3 py-2">
              <BarChart3 className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="hidden xs:inline sm:inline">Analytics</span>
              <span className="xs:hidden sm:hidden">A</span>
            </TabsTrigger>
            <TabsTrigger value="reports" className="flex items-center space-x-1 sm:space-x-2 text-xs sm:text-sm px-2 sm:px-3 py-2">
              <FileText className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="hidden xs:inline sm:inline">Reports</span>
              <span className="xs:hidden sm:hidden">R</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center space-x-1 sm:space-x-2 text-xs sm:text-sm px-2 sm:px-3 py-2">
              <SettingsIcon className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="hidden xs:inline sm:inline">Settings</span>
              <span className="xs:hidden sm:hidden">S</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="fleet" className="space-y-4 md:space-y-6">
            <FleetOverview />
            <FleetManagement />
          </TabsContent>

          <TabsContent value="analytics" className="space-y-4 md:space-y-6">
            <AnalyticsOverview />
            <Analytics />
          </TabsContent>

          <TabsContent value="reports" className="space-y-4 md:space-y-6">
            <ReportsOverview />
            <Reports />
          </TabsContent>

          <TabsContent value="settings" className="space-y-4 md:space-y-6">
            <SettingsOverview />
            <Settings />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;