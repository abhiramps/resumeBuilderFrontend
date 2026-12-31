/**
 * Resume Service
 * Handles all resume-related API calls
 */

import { apiClient } from '../utils/axios';
import { API_CONFIG } from '../config/api.config';
import type {
    ApiResponse,
    PaginatedResponse,
    ResumeResponse,
    CreateResumeRequest,
    UpdateResumeRequest,
    ResumeListQuery,
    ShareResumeRequest,
    ShareResumeResponse,
    ParseResumeResponse,
    ImportResumeRequest,
} from '../types/api.types';

const MAX_IMPORT_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

function fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const result = typeof reader.result === 'string' ? reader.result : '';
            const base64 = result.includes(',') ? result.split(',')[1] : result;
            resolve(base64);
        };
        reader.onerror = () => reject(new Error('Failed to read selected file'));
        reader.readAsDataURL(file);
    });
}

export const resumeService = {
    /**
     * Get list of resumes with pagination and filters
     */
    async getResumes(query?: ResumeListQuery): Promise<PaginatedResponse<ResumeResponse>> {
        const params = new URLSearchParams();

        if (query?.page) params.append('page', query.page.toString());
        if (query?.limit) params.append('limit', query.limit.toString());
        if (query?.status) params.append('status', query.status);
        if (query?.search) params.append('search', query.search);
        if (query?.sortBy) params.append('sortBy', query.sortBy);
        if (query?.sortOrder) params.append('sortOrder', query.sortOrder);

        const response = await apiClient.get<PaginatedResponse<ResumeResponse>>(
            `${API_CONFIG.ENDPOINTS.RESUMES.LIST}?${params.toString()}`
        );

        return response.data;
    },

    /**
     * Get a single resume by ID
     */
    async getResume(id: string): Promise<ResumeResponse> {
        const response = await apiClient.get<ApiResponse<ResumeResponse>>(
            API_CONFIG.ENDPOINTS.RESUMES.GET(id)
        );

        return response.data.data;
    },

    /**
     * Get a public resume by slug
     */
    async getPublicResume(slug: string): Promise<ResumeResponse> {
        const response = await apiClient.get<ApiResponse<ResumeResponse>>(
            API_CONFIG.ENDPOINTS.RESUMES.PUBLIC(slug)
        );

        return response.data.data;
    },

    /**
     * Create a new resume
     */
    async createResume(data: CreateResumeRequest): Promise<ResumeResponse> {
        const response = await apiClient.post<ApiResponse<ResumeResponse>>(
            API_CONFIG.ENDPOINTS.RESUMES.CREATE,
            data
        );

        return response.data.data;
    },

    /**
     * Update an existing resume
     */
    async updateResume(id: string, data: UpdateResumeRequest): Promise<ResumeResponse> {
        const response = await apiClient.put<ApiResponse<ResumeResponse>>(
            API_CONFIG.ENDPOINTS.RESUMES.UPDATE(id),
            data
        );

        return response.data.data;
    },

    /**
     * Delete a resume
     */
    async deleteResume(id: string): Promise<void> {
        await apiClient.delete(API_CONFIG.ENDPOINTS.RESUMES.DELETE(id));
    },

    /**
     * Duplicate a resume
     */
    async duplicateResume(id: string): Promise<ResumeResponse> {
        const response = await apiClient.post<ApiResponse<ResumeResponse>>(
            API_CONFIG.ENDPOINTS.RESUMES.DUPLICATE(id)
        );

        return response.data.data;
    },

    /**
     * Update resume sharing settings
     */
    async shareResume(id: string, data: ShareResumeRequest): Promise<ShareResumeResponse> {
        const response = await apiClient.post<ApiResponse<ShareResumeResponse>>(
            API_CONFIG.ENDPOINTS.RESUMES.SHARE(id),
            data
        );

        return response.data.data;
    },

    /**
     * Export resume in specified format
     */
    /**
     * Export resume to PDF via server-side generation
     */
    async exportResume(html: string, css: string, title?: string): Promise<Blob> {
        const response = await apiClient.post(
            API_CONFIG.ENDPOINTS.RESUMES.EXPORT,
            { html, css, title },
            {
                responseType: 'blob',
            }
        );

        return response.data;
    },

    /**
     * Parse an uploaded resume file (PDF, DOCX, TXT, JSON) without saving to DB yet.
     * Backend runs AI enhancement by default for non-JSON files when configured.
     */
    async parseResumeFile(
        file: File,
        options?: { forceAi?: boolean; skipAi?: boolean }
    ): Promise<ParseResumeResponse> {
        if (file.size === 0) {
            throw new Error('The selected file is empty.');
        }
        if (file.size > MAX_IMPORT_FILE_BYTES) {
            throw new Error('File size exceeds the 5 MB limit. Please upload a smaller file.');
        }

        const contentBase64 = await fileToBase64(file);
        const response = await apiClient.post<ApiResponse<ParseResumeResponse>>(
            API_CONFIG.ENDPOINTS.RESUMES.PARSE,
            {
                fileName: file.name,
                mimeType: file.type || undefined,
                contentBase64,
                ...(options?.forceAi ? { forceAi: true } : {}),
                ...(options?.skipAi ? { skipAi: true } : {}),
            },
            { timeout: 35_000 }
        );

        return response.data.data;
    },

    /**
     * Parse raw pasted resume text without saving to DB yet.
     * Backend runs AI enhancement by default when configured.
     */
    async parseResumeText(
        rawText: string,
        fileName = 'pasted-resume.txt',
        options?: { forceAi?: boolean; skipAi?: boolean }
    ): Promise<ParseResumeResponse> {
        const trimmed = rawText.trim();
        if (!trimmed) {
            throw new Error('Please paste your resume text before analyzing.');
        }

        const response = await apiClient.post<ApiResponse<ParseResumeResponse>>(
            API_CONFIG.ENDPOINTS.RESUMES.PARSE,
            {
                fileName,
                rawText: trimmed,
                ...(options?.forceAi ? { forceAi: true } : {}),
                ...(options?.skipAi ? { skipAi: true } : {}),
            },
            { timeout: 35_000 }
        );

        return response.data.data;
    },

    /**
     * Persist reviewed/confirmed parsed resume content to backend.
     */
    async importResume(payload: ImportResumeRequest): Promise<ResumeResponse> {
        const response = await apiClient.post<ApiResponse<ResumeResponse>>(
            API_CONFIG.ENDPOINTS.RESUMES.IMPORT,
            payload
        );

        return response.data.data;
    },
};
