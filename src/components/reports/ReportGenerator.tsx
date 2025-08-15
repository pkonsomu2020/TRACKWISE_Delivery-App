import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  FileText, 
  Download, 
  Calendar as CalendarIcon, 
  Settings, 
  Palette,
  Users,
  Truck,
  BarChart3,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { reportService } from '@/services/reportService';

interface ReportSection {
  type: 'summary' | 'kpis' | 'charts' | 'tables' | 'insights' | 'recommendations';
  title: string;
  enabled: boolean;
  config?: any;
}

interface ReportTemplate {
  id: number;
  name: string;
  description: string;
  type: string;
  sections: ReportSection[];
  branding: any;
  is_default: boolean;
}

interface ReportFilters {
  startDate: Date;
  endDate: Date;
  vehicleIds?: number[];
  driverIds?: number[];
  includeCharts?: boolean;
}

interface ReportConfig {
  type: 'daily' | 'weekly' | 'monthly' | 'custom';
  format: 'pdf' | 'excel' | 'csv';
  sections: ReportSection[];
  filters: ReportFilters;
  branding?: {
    companyName?: string;
    logo?: string;
    colors?: {
      primary: string;
      secondary: string;
    };
  };
}

const defaultSections: ReportSection[] = [
  { type: 'summary', title: 'Executive Summary', enabled: true },
  { type: 'kpis', title: 'Key Performance Indicators', enabled: true },
  { type: 'charts', title: 'Performance Charts', enabled: false },
  { type: 'tables', title: 'Detailed Data Tables', enabled: true },
  { type: 'insights', title: 'AI-Generated Insights', enabled: true },
  { type: 'recommendations', title: 'Recommendations', enabled: false }
];

const sectionIcons = {
  summary: FileText,
  kpis: BarChart3,
  charts: TrendingUp,
  tables: FileText,
  insights: AlertCircle,
  recommendations: CheckCircle2
};

export const ReportGenerator: React.FC = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [templates, setTemplates] = useState<ReportTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<ReportTemplate | null>(null);
  
  const [reportConfig, setReportConfig] = useState<ReportConfig>({
    type: 'weekly',
    format: 'pdf',
    sections: defaultSections,
    filters: {
      startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
      endDate: new Date(),
      includeCharts: true
    },
    branding: {
      companyName: 'TrackWise Fleet Management',
      colors: {
        primary: '#3b82f6',
        secondary: '#1e40af'
      }
    }
  });

  const [vehicles, setVehicles] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);

  useEffect(() => {
    loadTemplates();
    loadVehicles();
    loadDrivers();
  }, []);

  const loadTemplates = async () => {
    try {
      const response = await reportService.getTemplates();
      setTemplates(response.templates);
    } catch (error) {
      console.error('Error loading templates:', error);
      toast({
        title: 'Error',
        description: 'Failed to load report templates',
        variant: 'destructive'
      });
    }
  };

  const loadVehicles = async () => {
    try {
      const response = await fetch('/api/vehicles');
      if (response.ok) {
        const data = await response.json();
        setVehicles(data.vehicles || []);
      }
    } catch (error) {
      console.error('Error loading vehicles:', error);
    }
  };

  const loadDrivers = async () => {
    try {
      const response = await fetch('/api/users?role=driver');
      if (response.ok) {
        const data = await response.json();
        setDrivers(data.users || []);
      }
    } catch (error) {
      console.error('Error loading drivers:', error);
    }
  };

  const handleTemplateSelect = (template: ReportTemplate) => {
    setSelectedTemplate(template);
    setReportConfig(prev => ({
      ...prev,
      type: template.type as any,
      sections: template.sections,
      branding: template.branding
    }));
  };

  const handleSectionToggle = (sectionType: string, enabled: boolean) => {
    setReportConfig(prev => ({
      ...prev,
      sections: prev.sections.map(section =>
        section.type === sectionType ? { ...section, enabled } : section
      )
    }));
  };

  const handleGenerateReport = async () => {
    setLoading(true);
    try {
      const response = await reportService.generateReport(reportConfig);
      
      toast({
        title: 'Success',
        description: 'Report generated successfully! Download will start shortly.',
      });

      // Trigger download
      window.open(response.report.downloadUrl, '_blank');
      
    } catch (error: any) {
      console.error('Error generating report:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to generate report',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const getPresetDateRange = (type: string) => {
    const now = new Date();
    const ranges = {
      daily: {
        start: new Date(now.getTime() - 24 * 60 * 60 * 1000),
        end: now
      },
      weekly: {
        start: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
        end: now
      },
      monthly: {
        start: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
        end: now
      }
    };
    return ranges[type as keyof typeof ranges] || ranges.weekly;
  };

  const handleTypeChange = (type: string) => {
    const range = getPresetDateRange(type);
    setReportConfig(prev => ({
      ...prev,
      type: type as any,
      filters: {
        ...prev.filters,
        startDate: range.start,
        endDate: range.end
      }
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Generate Report</h2>
          <p className="text-muted-foreground">
            Create comprehensive fleet performance reports with customizable sections and formats
          </p>
        </div>
      </div>

      <Tabs defaultValue="configure" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="configure">Configure</TabsTrigger>
          <TabsTrigger value="customize">Customize</TabsTrigger>
          <TabsTrigger value="generate">Generate</TabsTrigger>
        </TabsList>

        <TabsContent value="configure" className="space-y-6">
          {/* Template Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Report Templates
              </CardTitle>
              <CardDescription>
                Choose from predefined templates or start with a custom configuration
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {templates.map((template) => (
                  <Card 
                    key={template.id}
                    className={cn(
                      "cursor-pointer transition-colors hover:bg-accent",
                      selectedTemplate?.id === template.id && "ring-2 ring-primary"
                    )}
                    onClick={() => handleTemplateSelect(template)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold">{template.name}</h4>
                        {template.is_default && (
                          <Badge variant="secondary">Default</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">
                        {template.description}
                      </p>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{template.type}</Badge>
                        <span className="text-xs text-muted-foreground">
                          {template.sections.filter(s => s.enabled).length} sections
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Basic Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Basic Configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="report-type">Report Type</Label>
                  <Select 
                    value={reportConfig.type} 
                    onValueChange={handleTypeChange}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="custom">Custom Range</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="report-format">Format</Label>
                  <Select 
                    value={reportConfig.format} 
                    onValueChange={(value) => setReportConfig(prev => ({ ...prev, format: value as any }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select format" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pdf">PDF</SelectItem>
                      <SelectItem value="excel">Excel</SelectItem>
                      <SelectItem value="csv">CSV</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Include Charts</Label>
                  <div className="flex items-center space-x-2 pt-2">
                    <Checkbox
                      id="include-charts"
                      checked={reportConfig.filters.includeCharts}
                      onCheckedChange={(checked) => 
                        setReportConfig(prev => ({
                          ...prev,
                          filters: { ...prev.filters, includeCharts: checked as boolean }
                        }))
                      }
                    />
                    <Label htmlFor="include-charts" className="text-sm">
                      Include performance charts
                    </Label>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Date Range */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarIcon className="h-5 w-5" />
                Date Range
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !reportConfig.filters.startDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {reportConfig.filters.startDate ? (
                          format(reportConfig.filters.startDate, "PPP")
                        ) : (
                          <span>Pick a date</span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={reportConfig.filters.startDate}
                        onSelect={(date) => date && setReportConfig(prev => ({
                          ...prev,
                          filters: { ...prev.filters, startDate: date }
                        }))}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label>End Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !reportConfig.filters.endDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {reportConfig.filters.endDate ? (
                          format(reportConfig.filters.endDate, "PPP")
                        ) : (
                          <span>Pick a date</span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={reportConfig.filters.endDate}
                        onSelect={(date) => date && setReportConfig(prev => ({
                          ...prev,
                          filters: { ...prev.filters, endDate: date }
                        }))}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Filters
              </CardTitle>
              <CardDescription>
                Filter the report data by specific vehicles or drivers
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Vehicles</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="All vehicles" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Vehicles</SelectItem>
                                             {vehicles.map((vehicle) => (
                         <SelectItem key={vehicle.id} value={vehicle.id.toString()}>
                           {vehicle.name} - {vehicle.vehicle_type}
                         </SelectItem>
                       ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Drivers</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="All drivers" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Drivers</SelectItem>
                                             {drivers.map((driver) => (
                         <SelectItem key={driver.id} value={driver.id.toString()}>
                           {driver.name}
                         </SelectItem>
                       ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="customize" className="space-y-6">
          {/* Report Sections */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Report Sections
              </CardTitle>
              <CardDescription>
                Choose which sections to include in your report
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {reportConfig.sections.map((section) => {
                  const IconComponent = sectionIcons[section.type];
                  return (
                    <div key={section.type} className="flex items-center space-x-3 p-3 border rounded-lg">
                      <Checkbox
                        id={section.type}
                        checked={section.enabled}
                        onCheckedChange={(checked) => 
                          handleSectionToggle(section.type, checked as boolean)
                        }
                      />
                      <IconComponent className="h-5 w-5 text-muted-foreground" />
                      <div className="flex-1">
                        <Label htmlFor={section.type} className="font-medium">
                          {section.title}
                        </Label>
                        <p className="text-sm text-muted-foreground">
                          {getSectionDescription(section.type)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Branding */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                Branding
              </CardTitle>
              <CardDescription>
                Customize the appearance of your report
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="company-name">Company Name</Label>
                <Input
                  id="company-name"
                  value={reportConfig.branding?.companyName || ''}
                  onChange={(e) => setReportConfig(prev => ({
                    ...prev,
                    branding: {
                      ...prev.branding,
                      companyName: e.target.value
                    }
                  }))}
                  placeholder="Enter company name"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="primary-color">Primary Color</Label>
                  <div className="flex items-center space-x-2">
                    <Input
                      id="primary-color"
                      type="color"
                      value={reportConfig.branding?.colors?.primary || '#3b82f6'}
                      onChange={(e) => setReportConfig(prev => ({
                        ...prev,
                        branding: {
                          ...prev.branding,
                          colors: {
                            ...prev.branding?.colors,
                            primary: e.target.value
                          }
                        }
                      }))}
                      className="w-16 h-10"
                    />
                    <Input
                      value={reportConfig.branding?.colors?.primary || '#3b82f6'}
                      onChange={(e) => setReportConfig(prev => ({
                        ...prev,
                        branding: {
                          ...prev.branding,
                          colors: {
                            ...prev.branding?.colors,
                            primary: e.target.value
                          }
                        }
                      }))}
                      placeholder="#3b82f6"
                      className="flex-1"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="secondary-color">Secondary Color</Label>
                  <div className="flex items-center space-x-2">
                    <Input
                      id="secondary-color"
                      type="color"
                      value={reportConfig.branding?.colors?.secondary || '#1e40af'}
                      onChange={(e) => setReportConfig(prev => ({
                        ...prev,
                        branding: {
                          ...prev.branding,
                          colors: {
                            ...prev.branding?.colors,
                            secondary: e.target.value
                          }
                        }
                      }))}
                      className="w-16 h-10"
                    />
                    <Input
                      value={reportConfig.branding?.colors?.secondary || '#1e40af'}
                      onChange={(e) => setReportConfig(prev => ({
                        ...prev,
                        branding: {
                          ...prev.branding,
                          colors: {
                            ...prev.branding?.colors,
                            secondary: e.target.value
                          }
                        }
                      }))}
                      placeholder="#1e40af"
                      className="flex-1"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="generate" className="space-y-6">
          {/* Report Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Report Preview
              </CardTitle>
              <CardDescription>
                Review your report configuration before generating
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <Label className="text-sm font-medium">Type</Label>
                  <Badge variant="outline">{reportConfig.type}</Badge>
                </div>
                <div className="space-y-1">
                  <Label className="text-sm font-medium">Format</Label>
                  <Badge variant="outline">{reportConfig.format.toUpperCase()}</Badge>
                </div>
                <div className="space-y-1">
                  <Label className="text-sm font-medium">Date Range</Label>
                  <p className="text-sm text-muted-foreground">
                    {format(reportConfig.filters.startDate, 'MMM dd')} - {format(reportConfig.filters.endDate, 'MMM dd, yyyy')}
                  </p>
                </div>
                <div className="space-y-1">
                  <Label className="text-sm font-medium">Sections</Label>
                  <p className="text-sm text-muted-foreground">
                    {reportConfig.sections.filter(s => s.enabled).length} enabled
                  </p>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label className="text-sm font-medium">Enabled Sections</Label>
                <div className="flex flex-wrap gap-2">
                  {reportConfig.sections
                    .filter(section => section.enabled)
                    .map(section => (
                      <Badge key={section.type} variant="secondary">
                        {section.title}
                      </Badge>
                    ))}
                </div>
              </div>

              {reportConfig.branding?.companyName && (
                <>
                  <Separator />
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Branding</Label>
                    <div className="flex items-center gap-4">
                      <span className="text-sm">{reportConfig.branding.companyName}</span>
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-4 h-4 rounded border"
                          style={{ backgroundColor: reportConfig.branding.colors?.primary }}
                        />
                        <div 
                          className="w-4 h-4 rounded border"
                          style={{ backgroundColor: reportConfig.branding.colors?.secondary }}
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Generate Button */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center space-y-4">
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Report generation may take a few minutes depending on the data range and selected sections.
                  </AlertDescription>
                </Alert>
                
                <Button 
                  onClick={handleGenerateReport}
                  disabled={loading}
                  size="lg"
                  className="w-full md:w-auto"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating Report...
                    </>
                  ) : (
                    <>
                      <Download className="mr-2 h-4 w-4" />
                      Generate Report
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

function getSectionDescription(type: string): string {
  const descriptions = {
    summary: 'High-level overview of fleet performance metrics',
    kpis: 'Key performance indicators and metrics dashboard',
    charts: 'Visual charts and graphs showing performance trends',
    tables: 'Detailed data tables with comprehensive information',
    insights: 'AI-generated insights and performance analysis',
    recommendations: 'Actionable recommendations for improvement'
  };
  return descriptions[type as keyof typeof descriptions] || '';
}