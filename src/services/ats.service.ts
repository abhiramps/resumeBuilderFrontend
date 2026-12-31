/**
 * ATS Service
 * AI-powered ATS analysis API calls
 */

import { apiClient } from '../utils/axios';
import { API_CONFIG } from '../config/api.config';
import { normalizeError } from '../utils/apiError';
import type { ApiResponse } from '../types/api.types';
import type { AtsAnalysisResult, AtsAnalyzeRequest, AtsQuota } from '../types/ats.types';

export type AtsErrorCode =
  | 'AI_QUOTA_EXCEEDED'
  | 'AI_TIMEOUT'
  | 'AI_UNAVAILABLE'
  | 'NETWORK_ERROR'
  | 'UNKNOWN';

export class AtsAnalysisError extends Error {
  constructor(
    message: string,
    public readonly code: AtsErrorCode,
    public readonly quota?: AtsQuota,
    public readonly resetsAt?: string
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
      const apiErr = normalizeError(err, 'AI analysis failed. Please try again.');
      if (apiErr.code === 'AI_QUOTA_EXCEEDED') {
        throw new AtsAnalysisError(
          apiErr.message || 'You have used all AI ATS analyses for this month.',
          'AI_QUOTA_EXCEEDED',
          apiErr.details?.quota,
          apiErr.details?.resetsAt
        );
      }
      if (apiErr.code === 'AI_TIMEOUT' || apiErr.isTimeout) {
        throw new AtsAnalysisError(
          'AI analysis timed out. Please try again in a moment.',
          'AI_TIMEOUT'
        );
      }
      if (apiErr.code === 'AI_UNAVAILABLE') {
        throw new AtsAnalysisError(
          'AI analysis is unavailable right now. Your rule-based checks still work; please try again shortly.',
          'AI_UNAVAILABLE'
        );
      }
      if (apiErr.isNetworkError) {
        throw new AtsAnalysisError(
          apiErr.message || 'Unable to connect to the server. Please check your internet connection.',
          'NETWORK_ERROR'
        );
      }
      throw new AtsAnalysisError(apiErr.message || 'AI analysis failed. Please try again.', 'UNKNOWN');
    }
  },
};
