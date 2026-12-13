import { apiClient } from '../utils/axios';
import { API_CONFIG } from '../config/api.config';
import type { ApiResumeTemplate, PublicConfig } from '../types/template.types';

class TemplateService {
  async listTemplates(category?: string): Promise<ApiResumeTemplate[]> {
    const response = await apiClient.get<{ templates: ApiResumeTemplate[] }>(
      API_CONFIG.ENDPOINTS.TEMPLATES.LIST,
      { params: category ? { category } : undefined }
    );
    return response.data.templates || [];
  }

  async getTemplateBySlug(slug: string): Promise<ApiResumeTemplate> {
    const response = await apiClient.get<{ template: ApiResumeTemplate }>(
      API_CONFIG.ENDPOINTS.TEMPLATES.GET(slug)
    );
    return response.data.template;
  }

  async getPublicConfig(): Promise<PublicConfig> {
    const response = await apiClient.get<PublicConfig>(
      API_CONFIG.ENDPOINTS.CONFIG.PUBLIC
    );
    return response.data;
  }
}

export const templateService = new TemplateService();
