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

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminUserSummary {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  role: 'user' | 'admin' | 'super_admin';
  subscriptionTier: string;
  subscriptionStatus: string;
  subscriptionExpiresAt: string | null;
  resumeCount: number;
  exportCount: number;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  _count?: { resumes: number };
}

export interface AdminUserDetail extends AdminUserSummary {
  resumes: Array<{
    id: string;
    title: string;
    templateId: string;
    status: string;
    isPublic: boolean;
    publicSlug: string | null;
    viewCount: number;
    exportCount: number;
    version: number;
    updatedAt: string;
    createdAt: string;
  }>;
  subscriptions: Array<{
    id: string;
    planId: string;
    status: string;
    provider: string;
    billingCycle: string | null;
    currentPeriodEnd: string;
  }>;
  payments: Array<{
    id: string;
    amount: number;
    currency: string;
    status: string;
    provider: string;
    paidAt: string | null;
    createdAt: string;
  }>;
}

export interface AdminResumeSummary {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  templateId: string;
  status: string;
  isPublic: boolean;
  publicSlug: string | null;
  viewCount: number;
  exportCount: number;
  version: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  user: { id: string; email: string; fullName: string | null };
  _count?: { versions: number };
}

export interface AdminResumeDetail extends AdminResumeSummary {
  content: Record<string, any>;
  versions: Array<{
    id: string;
    versionNumber: number;
    versionName: string | null;
    changesSummary: string | null;
    createdBy: string | null;
    createdAt: string;
  }>;
}

export interface AdminAuditLogItem {
  id: string;
  adminId: string;
  action: string;
  entityType: string;
  entityId: string | null;
  beforeData: unknown;
  afterData: unknown;
  ipAddress: string | null;
  createdAt: string;
  admin: { id: string; email: string; fullName: string | null; role: string };
}

export interface AdminSystemSetting {
  key: string;
  value: any;
  category: string;
  label: string;
  description: string | null;
  isPublic: boolean;
  updatedBy: string | null;
  updatedAt: string;
}

export interface AdminSubscriptionPlan {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  priceMonthly: number;
  priceYearly: number;
  currency: string;
  features: string[];
  limits: Record<string, any>;
  providerIds: {
    stripeMonthly?: string | null;
    stripeYearly?: string | null;
    razorpayMonthly?: string | null;
    razorpayYearly?: string | null;
    [key: string]: string | null | undefined;
  };
  isActive: boolean;
  sortOrder: number;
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

  // Users Management
  async listUsers(params: {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;
    tier?: string;
    isActive?: string;
  }): Promise<{ users: AdminUserSummary[]; pagination: PaginationMeta }> {
    const res = await apiClient.get(API_CONFIG.ENDPOINTS.ADMIN.USERS, { params });
    return res.data;
  }

  async getUser(id: string): Promise<AdminUserDetail> {
    const res = await apiClient.get<{ user: AdminUserDetail }>(
      API_CONFIG.ENDPOINTS.ADMIN.USER_DETAIL(id)
    );
    return res.data.user;
  }

  async updateUser(
    id: string,
    payload: Partial<{
      fullName: string;
      role: 'user' | 'admin' | 'super_admin';
      subscriptionTier: string;
      subscriptionStatus: string;
      isActive: boolean;
    }>
  ): Promise<AdminUserSummary> {
    const res = await apiClient.patch<{ user: AdminUserSummary }>(
      API_CONFIG.ENDPOINTS.ADMIN.USER_DETAIL(id),
      payload
    );
    return res.data.user;
  }

  async suspendUser(id: string): Promise<AdminUserSummary> {
    const res = await apiClient.post<{ user: AdminUserSummary }>(
      API_CONFIG.ENDPOINTS.ADMIN.USER_SUSPEND(id)
    );
    return res.data.user;
  }

  async reactivateUser(id: string): Promise<AdminUserSummary> {
    const res = await apiClient.post<{ user: AdminUserSummary }>(
      API_CONFIG.ENDPOINTS.ADMIN.USER_REACTIVATE(id)
    );
    return res.data.user;
  }

  // Resumes Management
  async listResumes(params: {
    page?: number;
    limit?: number;
    search?: string;
    templateId?: string;
    status?: string;
    isPublic?: string;
    includeDeleted?: boolean;
  }): Promise<{ resumes: AdminResumeSummary[]; pagination: PaginationMeta }> {
    const res = await apiClient.get(API_CONFIG.ENDPOINTS.ADMIN.RESUMES, { params });
    return res.data;
  }

  async getResume(id: string): Promise<AdminResumeDetail> {
    const res = await apiClient.get<{ resume: AdminResumeDetail }>(
      API_CONFIG.ENDPOINTS.ADMIN.RESUME_DETAIL(id)
    );
    return res.data.resume;
  }

  async updateResume(
    id: string,
    payload: Partial<{
      title: string;
      description: string | null;
      templateId: string;
      status: 'draft' | 'published';
      isPublic: boolean;
      content: Record<string, unknown>;
      changesSummary: string;
    }>
  ): Promise<AdminResumeDetail> {
    const res = await apiClient.put<{ resume: AdminResumeDetail }>(
      API_CONFIG.ENDPOINTS.ADMIN.RESUME_DETAIL(id),
      payload
    );
    return res.data.resume;
  }

  async deleteResume(id: string): Promise<{ message: string }> {
    const res = await apiClient.delete(API_CONFIG.ENDPOINTS.ADMIN.RESUME_DETAIL(id));
    return res.data;
  }

  async restoreResume(id: string): Promise<{ message: string }> {
    const res = await apiClient.post(API_CONFIG.ENDPOINTS.ADMIN.RESUME_RESTORE(id));
    return res.data;
  }

  // Audit Logs
  async listAuditLogs(params: {
    page?: number;
    limit?: number;
    entityType?: string;
    action?: string;
  }): Promise<{ logs: AdminAuditLogItem[]; pagination: PaginationMeta }> {
    const res = await apiClient.get(API_CONFIG.ENDPOINTS.ADMIN.AUDIT_LOGS, { params });
    return res.data;
  }

  // Settings & Configuration
  async listSettings(): Promise<AdminSystemSetting[]> {
    const res = await apiClient.get<{ settings: AdminSystemSetting[] }>(
      API_CONFIG.ENDPOINTS.ADMIN.SETTINGS
    );
    return res.data.settings || [];
  }

  async bulkUpdateSettings(
    settings: Array<{ key: string; value: unknown }>
  ): Promise<AdminSystemSetting[]> {
    const res = await apiClient.put<{ settings: AdminSystemSetting[] }>(
      API_CONFIG.ENDPOINTS.ADMIN.SETTINGS_BULK,
      { settings }
    );
    return res.data.settings || [];
  }

  // Subscription Plans
  async listPlans(): Promise<AdminSubscriptionPlan[]> {
    const res = await apiClient.get<{ plans: AdminSubscriptionPlan[] }>(
      API_CONFIG.ENDPOINTS.ADMIN.PLANS
    );
    return res.data.plans || [];
  }

  async createPlan(
    payload: Omit<AdminSubscriptionPlan, 'id'>
  ): Promise<AdminSubscriptionPlan> {
    const res = await apiClient.post<{ plan: AdminSubscriptionPlan }>(
      API_CONFIG.ENDPOINTS.ADMIN.PLANS,
      payload
    );
    return res.data.plan;
  }

  async updatePlan(
    id: string,
    payload: Partial<Omit<AdminSubscriptionPlan, 'id' | 'slug'>>
  ): Promise<AdminSubscriptionPlan> {
    const res = await apiClient.put<{ plan: AdminSubscriptionPlan }>(
      API_CONFIG.ENDPOINTS.ADMIN.PLAN_DETAIL(id),
      payload
    );
    return res.data.plan;
  }
}

export const adminService = new AdminService();
