import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  FileText, 
  Plus, 
  Calendar, 
  BarChart3,
  TrendingUp,
  Clock
} from 'lucide-react';
import { ReportGenerator } from '@/components/reports/ReportGenerator';
import { ReportList } from '@/components/reports/ReportList';

export const Reports: React.FC = () => {
  const [activeTab, setActiveTab] = useState('list');

  const handleGenerateNew = () => {
    setActiveTab('generate');
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
          <p className="text-muted-foreground">
            Generate comprehensive fleet performance reports and analytics
          </p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <FileText className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-2xl font-bold">24</p>
                <p className="text-sm text-muted-foreground">Total Reports</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Calendar className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-2xl font-bold">8</p>
                <p className="text-sm text-muted-foreground">This Month</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Clock className="h-5 w-5 text-orange-600" />
              <div>
                <p className="text-2xl font-bold">3</p>
                <p className="text-sm text-muted-foreground">Scheduled</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <TrendingUp className="h-5 w-5 text-purple-600" />
              <div>
                <p className="text-2xl font-bold">PDF</p>
                <p className="text-sm text-muted-foreground">Most Used</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="list" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Generated Reports
          </TabsTrigger>
          <TabsTrigger value="generate" className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Generate New
          </TabsTrigger>
          <TabsTrigger value="scheduled" className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Scheduled
          </TabsTrigger>
          <TabsTrigger value="templates" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Templates
          </TabsTrigger>
        </TabsList>

        <TabsContent value="list">
          <ReportList onGenerateNew={handleGenerateNew} />
        </TabsContent>

        <TabsContent value="generate">
          <ReportGenerator />
        </TabsContent>

        <TabsContent value="scheduled">
          <ScheduledReports />
        </TabsContent>

        <TabsContent value="templates">
          <ReportTemplates />
        </TabsContent>
      </Tabs>
    </div>
  );
};

// Placeholder components for scheduled reports and templates
const ScheduledReports: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Scheduled Reports</h2>
          <p className="text-muted-foreground">
            Manage automated report generation and delivery
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="text-center py-12">
            <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Scheduled Reports</h3>
            <p className="text-muted-foreground mb-4">
              Set up automated report generation to receive regular fleet performance updates
            </p>
            <div className="space-y-2">
              <Badge variant="outline">Daily Reports at 6:00 AM</Badge>
              <Badge variant="outline">Weekly Reports on Mondays</Badge>
              <Badge variant="outline">Monthly Executive Summary</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

const ReportTemplates: React.FC = () => {
  const templates = [
    {
      name: 'Daily Operations Report',
      description: 'Comprehensive daily fleet performance overview',
      type: 'daily',
      sections: 4,
      isDefault: true
    },
    {
      name: 'Weekly Performance Report',
      description: 'Weekly fleet performance analysis with trends',
      type: 'weekly',
      sections: 5,
      isDefault: true
    },
    {
      name: 'Monthly Executive Report',
      description: 'Comprehensive monthly report for executives',
      type: 'monthly',
      sections: 6,
      isDefault: true
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Report Templates</h2>
          <p className="text-muted-foreground">
            Pre-configured report templates for quick generation
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {templates.map((template, index) => (
          <Card key={index} className="cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{template.name}</CardTitle>
                {template.isDefault && (
                  <Badge variant="secondary">Default</Badge>
                )}
              </div>
              <CardDescription>{template.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{template.type}</Badge>
                  <span className="text-muted-foreground">
                    {template.sections} sections
                  </span>
                </div>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};