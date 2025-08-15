import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Settings, 
  Shield, 
  Bell, 
  Palette,
  Database,
  Users,
  Key,
  Globe,
  Smartphone,
  Wifi,
  Zap,
  CheckCircle,
  AlertTriangle,
  Clock
} from 'lucide-react';

const SettingsOverview: React.FC = () => {
  const systemStatus = [
    {
      title: 'System Health',
      status: 'Excellent',
      color: 'text-green-600',
      icon: CheckCircle,
      details: 'All systems operational'
    },
    {
      title: 'Database',
      status: 'Connected',
      color: 'text-green-600',
      icon: Database,
      details: 'MySQL 8.0.35'
    },
    {
      title: 'GPS Tracking',
      status: 'Active',
      color: 'text-green-600',
      icon: Globe,
      details: 'Traccar server online'
    },
    {
      title: 'API Services',
      status: 'Running',
      color: 'text-green-600',
      icon: Zap,
      details: 'All endpoints responding'
    }
  ];

  const quickSettings = [
    {
      id: 1,
      title: 'Notifications',
      description: 'Configure alert preferences and notification channels',
      icon: Bell,
      color: 'text-blue-500',
      status: 'Configured',
      items: ['Email alerts', 'SMS notifications', 'Push notifications']
    },
    {
      id: 2,
      title: 'Security',
      description: 'Manage authentication, permissions, and access controls',
      icon: Shield,
      color: 'text-green-500',
      status: 'Active',
      items: ['2FA enabled', 'Role-based access', 'Session management']
    },
    {
      id: 3,
      title: 'Appearance',
      description: 'Customize theme, layout, and display preferences',
      icon: Palette,
      color: 'text-purple-500',
      status: 'Dark mode',
      items: ['Theme selection', 'Layout options', 'Color schemes']
    },
    {
      id: 4,
      title: 'Integrations',
      description: 'Connect with external services and APIs',
      icon: Wifi,
      color: 'text-orange-500',
      status: 'Connected',
      items: ['Traccar GPS', 'Email service', 'SMS gateway']
    }
  ];

  const recentActivities = [
    {
      id: 1,
      action: 'Settings updated',
      description: 'Notification preferences modified',
      time: '2 hours ago',
      user: 'Admin User'
    },
    {
      id: 2,
      action: 'New user added',
      description: 'Driver account created for Sarah Wilson',
      time: '4 hours ago',
      user: 'Manager'
    },
    {
      id: 3,
      action: 'System backup',
      description: 'Automated database backup completed',
      time: '6 hours ago',
      user: 'System'
    },
    {
      id: 4,
      action: 'Security scan',
      description: 'Vulnerability assessment completed',
      time: '1 day ago',
      user: 'System'
    }
  ];

  const maintenanceTasks = [
    {
      id: 1,
      title: 'Database Optimization',
      status: 'Scheduled',
      nextRun: 'Tomorrow 2:00 AM',
      icon: Database
    },
    {
      id: 2,
      title: 'Log Cleanup',
      status: 'Completed',
      lastRun: 'Yesterday 3:00 AM',
      icon: Clock
    },
    {
      id: 3,
      title: 'Security Update',
      status: 'Available',
      priority: 'High',
      icon: Shield
    }
  ];

  return (
    <div className="space-y-6">
      {/* System Status */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {systemStatus.map((status, index) => (
          <Card key={index} className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{status.title}</CardTitle>
              <status.icon className={`h-4 w-4 ${status.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{status.status}</div>
              <p className="text-xs text-muted-foreground">{status.details}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Settings Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Settings Dashboard Preview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Settings className="h-5 w-5" />
              <span>System Configuration</span>
            </CardTitle>
            <CardDescription>
              Centralized control panel for all system settings
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative h-64 bg-gradient-to-br from-gray-50 to-slate-100 rounded-lg border-2 border-dashed border-gray-200 flex items-center justify-center">
              <div className="text-center">
                <Settings className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-sm text-muted-foreground mb-2">Configuration Center</p>
                <p className="text-xs text-muted-foreground mb-4">
                  Manage all system settings and preferences
                </p>
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div className="text-center">
                    <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-1">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                    </div>
                    <div className="text-muted-foreground">System</div>
                  </div>
                  <div className="text-center">
                    <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-1">
                      <Users className="w-4 h-4 text-blue-600" />
                    </div>
                    <div className="text-muted-foreground">Users</div>
                  </div>
                  <div className="text-center">
                    <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-1">
                      <Shield className="w-4 h-4 text-purple-600" />
                    </div>
                    <div className="text-muted-foreground">Security</div>
                  </div>
                  <div className="text-center">
                    <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center mx-auto mb-1">
                      <Bell className="w-4 h-4 text-orange-600" />
                    </div>
                    <div className="text-muted-foreground">Alerts</div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Key className="h-5 w-5" />
              <span>Quick Settings</span>
            </CardTitle>
            <CardDescription>
              Frequently used configuration options
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {quickSettings.map((setting) => (
                <div key={setting.id} className="p-3 border rounded-lg hover:shadow-sm transition-shadow">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center space-x-3">
                      <div className={`w-8 h-8 bg-opacity-10 rounded-lg flex items-center justify-center ${setting.color.replace('text-', 'bg-')}`}>
                        <setting.icon className={`w-4 h-4 ${setting.color}`} />
                      </div>
                      <div>
                        <h4 className="text-sm font-medium text-foreground">{setting.title}</h4>
                        <p className="text-xs text-muted-foreground">{setting.description}</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {setting.status}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {setting.items.map((item, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {item}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* System Activities and Maintenance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activities */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Clock className="h-5 w-5" />
              <span>Recent Activities</span>
            </CardTitle>
            <CardDescription>
              Latest system configuration changes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-start space-x-3">
                  <div className="flex-shrink-0 mt-1">
                    <div className="w-2 h-2 bg-blue-500 rounded-full" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      {activity.action}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {activity.description}
                    </p>
                    <div className="flex items-center space-x-2 mt-1">
                      <span className="text-xs text-muted-foreground">
                        {activity.time}
                      </span>
                      <span className="text-xs text-muted-foreground">•</span>
                      <span className="text-xs text-muted-foreground">
                        {activity.user}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Maintenance Tasks */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Zap className="h-5 w-5" />
              <span>Maintenance Tasks</span>
            </CardTitle>
            <CardDescription>
              Scheduled and pending system maintenance
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {maintenanceTasks.map((task) => (
                <div key={task.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                      <task.icon className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{task.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {task.status === 'Scheduled' ? task.nextRun : 
                         task.status === 'Completed' ? task.lastRun : 
                         task.priority}
                      </p>
                    </div>
                  </div>
                  <Badge 
                    variant={task.status === 'Completed' ? 'default' : 
                           task.status === 'Scheduled' ? 'secondary' : 'destructive'}
                    className="text-xs"
                  >
                    {task.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <Users className="h-8 w-8 text-blue-500 mx-auto mb-2" />
              <h4 className="text-sm font-medium mb-1">User Management</h4>
              <p className="text-xs text-muted-foreground mb-3">
                Manage users and permissions
              </p>
              <Button size="sm" variant="outline" className="w-full">
                Manage
              </Button>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <Shield className="h-8 w-8 text-green-500 mx-auto mb-2" />
              <h4 className="text-sm font-medium mb-1">Security</h4>
              <p className="text-xs text-muted-foreground mb-3">
                Configure security settings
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
              <Bell className="h-8 w-8 text-purple-500 mx-auto mb-2" />
              <h4 className="text-sm font-medium mb-1">Notifications</h4>
              <p className="text-xs text-muted-foreground mb-3">
                Set up alert preferences
              </p>
              <Button size="sm" variant="outline" className="w-full">
                Setup
              </Button>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <Palette className="h-8 w-8 text-orange-500 mx-auto mb-2" />
              <h4 className="text-sm font-medium mb-1">Appearance</h4>
              <p className="text-xs text-muted-foreground mb-3">
                Customize theme and layout
              </p>
              <Button size="sm" variant="outline" className="w-full">
                Customize
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SettingsOverview;
