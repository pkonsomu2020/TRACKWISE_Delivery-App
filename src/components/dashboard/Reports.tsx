import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { DatePickerWithRange } from '@/components/ui/date-range-picker';
import { 
  FileText, Download, Calendar, Clock, Send, Settings, 
  Plus, Trash2, Edit, Eye, Share, AlertCircle 
} from 'lucide-react';
import { apiClient } from '@/services/apiClient';
import { reportService, ReportConfig, GeneratedReport } from '@/services/reportService';
import { DateRange } from 'react-day-picker';

const Reports: React.FC = () => {
  const [reports, setReports] = useState<GeneratedReport[]>([]);

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState('generate');

  // Report generation form state
  const [reportConfig, setReportConfig] = useState<Partial<ReportConfig>>({
    type: 'daily',
    format: 'pdf',
    sections: [
      { type: 'summary', title: 'Executive Summary', enabled: true },
      { type: 'kpis', title: 'Key Performance Indicators', enabled: true },
      { type: 'charts', title: 'Visual Analytics', enabled: true },
      { type: 'tables', title: 'Detailed Data Tables', enabled: false },
      { type: 'insights', title: 'AI Insights', enabled: true },
      { type: 'recommendations', title: 'Recommendations', enabled: false }
    ],
    filters: {
      startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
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

  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    to: new Date()
  });



  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const response = await reportService.getReports({ limit: 20 });
      if (response.success) {
        setReports(response.reports);
      }
    } catch (error) {
      console.error('Error fetching reports:', error);
      // Fallback sample data
      setReports([
        {
          id: '1',
          filename: 'fleet-report-2024-01-15.pdf',
          filepath: '/reports/fleet-report-2024-01-15.pdf',
          type: 'daily',
          format: 'pdf',
          size: 2048576,
          generatedAt: '2024-01-15T09:00:00Z',
          generatedBy: 1,
          downloadUrl: '/api/reports/download/1'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };



  const generateReport = async () => {
    if (!reportConfig.type || !reportConfig.format || !reportConfig.sections) return;

    try {
      setGenerating(true);
      const config: ReportConfig = {
        type: reportConfig.type as any,
        format: reportConfig.format as any,
        sections: reportConfig.sections,
        filters: {
          startDate: dateRange?.from || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          endDate: dateRange?.to || new Date(),
          includeCharts: reportConfig.filters?.includeCharts
        },
        branding: reportConfig.branding
      };

      const response = await reportService.generateReport(config);
      if (response.success) {
        setReports(prev => [response.report, ...prev]);
        setActiveTab('history');
      }
    } catch (error) {
      console.error('Error generating report:', error);
    } finally {
      setGenerating(false);
    }
  };



  const downloadReport = async (reportId: string) => {
    try {
      await reportService.downloadReport(reportId);
    } catch (error) {
      console.error('Error downloading report:', error);
    }
  };

  const shareReport = async (report: GeneratedReport) => {
    try {
      const email = window.prompt('Enter recipient email to share this report:');
      if (!email) return;
      const { shareUrl } = await reportService.shareReport(report.id, { email, permissions: 'view', expiresIn: 7 });
      window.alert(`Report shared. Link: ${shareUrl}`);
    } catch (error) {
      console.error('Error sharing report:', error);
    }
  };

  const deleteReport = async (report: GeneratedReport) => {
    try {
      const ok = window.confirm(`Delete ${report.filename}? This action cannot be undone.`);
      if (!ok) return;
      const res = await reportService.deleteReport(report.id);
      if (res.success) {
        setReports(prev => prev.filter(r => r.id !== report.id));
      }
    } catch (error) {
      console.error('Error deleting report:', error);
    }
  };

  const toggleSection = (index: number) => {
    if (!reportConfig.sections) return;
    
    const updatedSections = [...reportConfig.sections];
    updatedSections[index].enabled = !updatedSections[index].enabled;
    setReportConfig(prev => ({ ...prev, sections: updatedSections }));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading reports...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Reports</h1>
          <p className="text-sm sm:text-base text-gray-600">Generate and manage fleet reports</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-2 h-auto p-1">
          <TabsTrigger value="generate" className="text-xs sm:text-sm px-2 sm:px-3 py-2">Generate Report</TabsTrigger>
          <TabsTrigger value="history" className="text-xs sm:text-sm px-2 sm:px-3 py-2">Report History</TabsTrigger>
        </TabsList>

        <TabsContent value="generate" className="space-y-4 md:space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
            <Card>
              <CardHeader className="px-4 py-3 sm:px-6 sm:py-4">
                <CardTitle className="text-base sm:text-lg">Report Configuration</CardTitle>
                <CardDescription className="text-sm">Configure your report settings and content</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 px-4 pb-4 sm:px-6 sm:pb-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="report-type" className="text-xs sm:text-sm">Report Type</Label>
                    <Select 
                      value={reportConfig.type} 
                      onValueChange={(value) => setReportConfig(prev => ({ ...prev, type: value as any }))}
                    >
                      <SelectTrigger className="text-sm">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="daily">Daily Report</SelectItem>
                        <SelectItem value="weekly">Weekly Report</SelectItem>
                        <SelectItem value="monthly">Monthly Report</SelectItem>
                        <SelectItem value="custom">Custom Report</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="report-format" className="text-xs sm:text-sm">Format</Label>
                    <Select 
                      value={reportConfig.format} 
                      onValueChange={(value) => setReportConfig(prev => ({ ...prev, format: value as any }))}
                    >
                      <SelectTrigger className="text-sm">
                        <SelectValue placeholder="Select format" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pdf">PDF</SelectItem>
                        <SelectItem value="excel">Excel</SelectItem>
                        <SelectItem value="csv">CSV</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs sm:text-sm">Date Range</Label>
                  <DatePickerWithRange
                    date={dateRange}
                    onDateChange={setDateRange}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs sm:text-sm">Report Sections</Label>
                  <div className="space-y-2">
                    {reportConfig.sections?.map((section, index) => (
                      <div key={index} className="flex items-center space-x-2">
                        <Checkbox
                          id={`section-${index}`}
                          checked={section.enabled}
                          onCheckedChange={() => toggleSection(index)}
                        />
                        <Label htmlFor={`section-${index}`} className="text-xs sm:text-sm">
                          {section.title}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                <Button 
                  onClick={generateReport} 
                  disabled={generating}
                  className="w-full text-sm"
                >
                  {generating ? (
                    <>
                      <div className="animate-spin rounded-full h-3 w-3 sm:h-4 sm:w-4 border-b-2 border-white mr-2"></div>
                      Generating...
                    </>
                  ) : (
                    <>
                      <FileText className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
                      Generate Report
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="px-4 py-3 sm:px-6 sm:py-4">
                <CardTitle className="text-base sm:text-lg">Report Preview</CardTitle>
                <CardDescription className="text-sm">Preview of your report configuration</CardDescription>
              </CardHeader>
              <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6">
                <div className="space-y-4">
                  <div className="p-3 sm:p-4 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold mb-2 text-sm sm:text-base">Report Details</h4>
                    <div className="space-y-1 text-xs sm:text-sm">
                      <p><span className="font-medium">Type:</span> {reportConfig.type}</p>
                      <p><span className="font-medium">Format:</span> {reportConfig.format?.toUpperCase()}</p>
                      <p><span className="font-medium">Date Range:</span> {
                        dateRange?.from && dateRange?.to 
                          ? `${dateRange.from.toLocaleDateString()} - ${dateRange.to.toLocaleDateString()}`
                          : 'Not selected'
                      }</p>
                      <p><span className="font-medium">Sections:</span> {
                        reportConfig.sections?.filter(s => s.enabled).length || 0
                      } enabled</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-semibold text-sm sm:text-base">Enabled Sections:</h4>
                    <div className="space-y-1">
                      {reportConfig.sections?.filter(s => s.enabled).map((section, index) => (
                        <Badge key={index} variant="secondary" className="mr-1 text-xs">
                          {section.title}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader className="px-4 py-3 sm:px-6 sm:py-4">
              <CardTitle className="text-base sm:text-lg">Generated Reports</CardTitle>
              <CardDescription className="text-sm">Download and manage your generated reports</CardDescription>
            </CardHeader>
            <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6">
              {reports.length === 0 ? (
                <div className="text-center py-8 sm:py-12">
                  <FileText className="w-10 h-10 sm:w-12 sm:h-12 text-gray-400 mx-auto mb-3 sm:mb-4" />
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">No Reports Generated</h3>
                  <p className="text-sm text-gray-600">Generate your first report to see it here.</p>
                </div>
              ) : (
                <div className="space-y-3 sm:space-y-4">
                  {reports.map((report) => (
                    <div key={report.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-4 border rounded-lg hover:bg-gray-50 gap-3 sm:gap-4">
                      <div className="flex items-center space-x-3 sm:space-x-4 min-w-0">
                        <div className="flex-shrink-0">
                          <FileText className="w-6 h-6 sm:w-8 sm:h-8 text-blue-600" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-semibold text-sm sm:text-base truncate">{report.filename}</h4>
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs sm:text-sm text-gray-600">
                            <span>Type: {report.type}</span>
                            <span>Format: {report.format.toUpperCase()}</span>
                            <span>Size: {formatFileSize(report.size)}</span>
                            <span>Generated: {new Date(report.generatedAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => downloadReport(report.id)}
                          className="w-full sm:w-auto text-xs sm:text-sm"
                        >
                          <Download className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
                          Download
                        </Button>
                        <Button variant="outline" size="sm" className="w-full sm:w-auto text-xs sm:text-sm">
                          <Share className="w-3 h-3 sm:w-4 sm:h-4" />
                        </Button>
                        <Button variant="outline" size="sm" className="w-full sm:w-auto text-xs sm:text-sm" onClick={() => deleteReport(report)}>
                          <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Reports;