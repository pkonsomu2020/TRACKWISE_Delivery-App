import { apiClient } from './apiClient';

export interface ReportConfig {
  type: 'daily' | 'weekly' | 'monthly' | 'custom';
  format: 'pdf' | 'excel' | 'csv';
  sections: ReportSection[];
  filters: ReportFilters;
  branding?: ReportBranding;
}

export interface ReportSection {
  type: 'summary' | 'kpis' | 'charts' | 'tables' | 'insights' | 'recommendations';
  title: string;
  enabled: boolean;
  config?: any;
}

export interface ReportFilters {
  startDate: Date;
  endDate: Date;
  vehicleIds?: number[];
  driverIds?: number[];
  includeCharts?: boolean;
}

export interface ReportBranding {
  companyName?: string;
  logo?: string;
  colors?: {
    primary: string;
    secondary: string;
  };
}

export interface GeneratedReport {
  id: string;
  filename: string;
  filepath: string;
  type: string;
  format: string;
  size: number;
  generatedAt: string;
  generatedBy: number;
  downloadUrl: string;
}

export interface ReportTemplate {
  id: number;
  name: string;
  description: string;
  type: string;
  sections: ReportSection[];
  branding: ReportBranding;
  is_default: boolean;
  created_by: number;
  created_by_name: string;
}



export interface ReportShare {
  id: number;
  shareUrl: string;
  expiresAt: string;
}

class ReportService {
  /**
   * Generate a new report
   */
  async generateReport(config: ReportConfig): Promise<{ success: boolean; report: GeneratedReport }> {
    const payload = {
      ...config,
      filters: {
        ...config.filters,
        startDate: config.filters.startDate.toISOString(),
        endDate: config.filters.endDate.toISOString()
      }
    };

    const response = await apiClient.post('/reports/generate', payload);
    return response.data;
  }

  /**
   * Get list of generated reports
   */
  async getReports(params?: {
    page?: number;
    limit?: number;
    type?: string;
    format?: string;
  }): Promise<{
    success: boolean;
    reports: GeneratedReport[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }> {
    const response = await apiClient.get('/reports', { params });
    return response.data;
  }

  /**
   * Download a generated report
   */
  async downloadReport(reportId: string): Promise<void> {
    const response = await apiClient.get(`/reports/download/${reportId}`, {
      responseType: 'blob'
    });

    // Create blob link to download
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    
    // Get filename from response headers
    const contentDisposition = response.headers['content-disposition'];
    let filename = 'report';
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename="(.+)"/);
      if (filenameMatch) {
        filename = filenameMatch[1];
      }
    }
    
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  }

  /**
   * Get report templates
   */
  async getTemplates(): Promise<{ success: boolean; templates: ReportTemplate[] }> {
    const response = await apiClient.get('/reports/templates');
    return response.data;
  }

  /**
   * Create a new report template
   */
  async createTemplate(template: {
    name: string;
    description?: string;
    type: string;
    sections: ReportSection[];
    branding?: ReportBranding;
    isPublic?: boolean;
  }): Promise<{ success: boolean; templateId: number }> {
    const response = await apiClient.post('/reports/templates', template);
    return response.data;
  }



  /**
   * Share a report
   */
  async shareReport(reportId: string, options: {
    email: string;
    permissions?: 'view' | 'download';
    expiresIn?: number; // days
  }): Promise<{ success: boolean; shareId: number; shareUrl: string; expiresAt: string }> {
    const response = await apiClient.post(`/reports/${reportId}/share`, options);
    return response.data;
  }

  /**
   * Delete a report
   */
  async deleteReport(reportId: string): Promise<{ success: boolean }> {
    const response = await apiClient.delete(`/reports/${reportId}`);
    return response.data;
  }

  /**
   * Get report analytics/stats
   */
  async getReportStats(): Promise<{
    success: boolean;
    stats: {
      totalReports: number;
      reportsThisMonth: number;

      mostUsedFormat: string;
      mostUsedType: string;
    };
  }> {
    const response = await apiClient.get('/reports/stats');
    return response.data;
  }
}

export const reportService = new ReportService();