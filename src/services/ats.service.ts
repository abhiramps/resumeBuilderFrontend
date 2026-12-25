/**
 * ATS Service
 * AI-powered ATS analysis API calls
 */

import { apiClient } from '../utils/axios';
import { API_CONFIG } from '../config/api.config';
import type { ApiResponse } from '../types/api.types';
import type { AtsAnalysisResult, AtsAnalyzeRequest, AtsQuota } from '../types/ats.types';

export type AtsErrorCode = 'AI_QUOTA_EXCEEDED' | 'AI_UNAVAILABLE' | 'NETWORK_ERROR' | 'UNKNOWN';

export class AtsAnalysisError extends Error {
  constructor(
    message: string,
    public readonly code: AtsErrorCode,
    public readonly quota?: AtsQuota
  ) {
    super(message);
    this.name = 'AtsAnalysisError';
  }
}

export const atsService = {
  /** Runs the AI ATS analysis. Throws AtsAnalysisError with a user-friendly message. */
  async analyze(payload: AtsAnalyzeRequest): Promise<AtsAnalysisResult> {
    try {
      const response = await apiClient.post<ApiResponse<AtsAnalysisResult>>(
        API_CONFIG.ENDPOINTS.RESUMES.ATS_ANALYZE,
        payload,
        { timeout: 40_000 }
      );
      return response.data.data;
    } catch (err) {
      const e = err as { status?: number; code?: string; message?: string; details?: { quota?: AtsQuota } };
      if (e?.code === 'AI_QUOTA_EXCEEDED') {
        throw new AtsAnalysisError(
          'You have used all AI ATS analyses for this period.',
          'AI_QUOTA_EXCEEDED',
          e.details?.quota
        );
      }
      if (e?.code === 'AI_UNAVAILABLE') {
        throw new AtsAnalysisError(
          'AI analysis is unavailable right now. Your rule-based checks still work; please try again shortly.',
          'AI_UNAVAILABLE'
        );
      }
      if (e?.code === 'NETWORK_ERROR') {
        throw new AtsAnalysisError(e.message || 'Network error', 'NETWORK_ERROR');
      }
      throw new AtsAnalysisError(e?.message || 'AI analysis failed. Please try again.', 'UNKNOWN');
    }
  },
};
