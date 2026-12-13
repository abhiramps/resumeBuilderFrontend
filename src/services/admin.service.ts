import { apiClient } from '../utils/axios';
import { API_CONFIG } from '../config/api.config';
import type { ApiResumeTemplate, TemplateBlueprint } from '../types/template.types';
import type { LayoutSettings } from '../types/resume.types';

export interface AdminTemplateWithUsage extends ApiResumeTemplate {
  resumeCount: number;
}

export interface CreateAdminTemplatePayload {
  slug: string;
  name: string;
  description: string;
  category: string;
  engineType?: 'builtin' | 'schema';
  config: TemplateBlueprint;
  defaultLayout?: Partial<LayoutSettings>;
  previewUrl?: string | null;
  atsScore: number;
  bestFor: string;
  features: string[];
  requiredTier: string;
  isActive: boolean;
  isDefault: boolean;
  sortOrder: number;
}

export type UpdateAdminTemplatePayload = Partial<Omit<CreateAdminTemplatePayload, 'slug'>>;

export interface AnalyticsOverview {
  kpis: {
    totalUsers: number;
    activeUsers7d: number;
    activeUsers30d: number;
    newUsers7d: number;
    newUsers30d: number;
    totalResumes: number;
    publishedResumes: number;
    publicResumes: number;
    totalExports: number;
    totalViews: number;
    paidUsers: number;
  };
  tierDistribution: Array<{ tier: string; count: number }>;
  recentUsers: Array<{
    id: string;
    email: string;
    fullName: string | null;
    role: string;
    subscriptionTier: string;
    createdAt: string;
  }>;
  recentResumes: Array<{
    id: string;
    title: string;
    templateId: string;
    status: string;
    createdAt: string;
    user: { email: string; fullName: string | null };
  }>;
}

export interface AnalyticsTimeseries {
  range: '7d' | '30d' | '90d';
  points: Array<{
    date: string;
    users: number;
    resumes: number;
  }>;
}

export interface AnalyticsTemplateUsage {
  templateId: string;
  name: string;
  requiredTier: string;
  isActive: boolean;
  resumeCount: number;
  exportCount: number;
  viewCount: number;
}

class AdminService {
  // Analytics
  async getAnalyticsOverview(): Promise<AnalyticsOverview> {
    const res = await apiClient.get<AnalyticsOverview>(API_CONFIG.ENDPOINTS.ADMIN.ANALYTICS_OVERVIEW);
    return res.data;
  }

  async getAnalyticsTimeseries(range: '7d' | '30d' | '90d' = '30d'): Promise<AnalyticsTimeseries> {
    const res = await apiClient.get<AnalyticsTimeseries>(
      API_CONFIG.ENDPOINTS.ADMIN.ANALYTICS_TIMESERIES,
      { params: { range } }
    );
    return res.data;
  }

  async getTemplateUsage(): Promise<AnalyticsTemplateUsage[]> {
    const res = await apiClient.get<{ templates: AnalyticsTemplateUsage[] }>(
      API_CONFIG.ENDPOINTS.ADMIN.ANALYTICS_TEMPLATES
    );
    return res.data.templates || [];
  }

  // Templates CMS
  async listTemplates(): Promise<AdminTemplateWithUsage[]> {
    const res = await apiClient.get<{ templates: AdminTemplateWithUsage[] }>(
      API_CONFIG.ENDPOINTS.ADMIN.TEMPLATES
    );
    return res.data.templates || [];
  }

  async getTemplate(id: string): Promise<AdminTemplateWithUsage> {
    const res = await apiClient.get<{ template: AdminTemplateWithUsage }>(
      API_CONFIG.ENDPOINTS.ADMIN.TEMPLATE_DETAIL(id)
    );
    return res.data.template;
  }

  async createTemplate(payload: CreateAdminTemplatePayload): Promise<ApiResumeTemplate> {
    const res = await apiClient.post<{ template: ApiResumeTemplate }>(
      API_CONFIG.ENDPOINTS.ADMIN.TEMPLATES,
      payload
    );
    return res.data.template;
  }

  async updateTemplate(
    id: string,
    payload: UpdateAdminTemplatePayload
  ): Promise<ApiResumeTemplate> {
    const res = await apiClient.put<{ template: ApiResumeTemplate }>(
      API_CONFIG.ENDPOINTS.ADMIN.TEMPLATE_DETAIL(id),
      payload
    );
    return res.data.template;
  }

  async toggleTemplateStatus(
    id: string,
    payload: { isActive?: boolean; isDefault?: boolean }
  ): Promise<ApiResumeTemplate> {
    const res = await apiClient.patch<{ template: ApiResumeTemplate }>(
      API_CONFIG.ENDPOINTS.ADMIN.TEMPLATE_STATUS(id),
      payload
    );
    return res.data.template;
  }

  async duplicateTemplate(id: string): Promise<ApiResumeTemplate> {
    const res = await apiClient.post<{ template: ApiResumeTemplate }>(
      API_CONFIG.ENDPOINTS.ADMIN.TEMPLATE_DUPLICATE(id)
    );
    return res.data.template;
  }

  async deleteTemplate(id: string): Promise<{
    deleted: boolean;
    archived: boolean;
    resumeCount: number;
    message: string;
  }> {
    const res = await apiClient.delete(API_CONFIG.ENDPOINTS.ADMIN.TEMPLATE_DETAIL(id));
    return res.data;
  }
}

export const adminService = new AdminService();
