export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiErrorDetails {
  resource?: 'resumes' | 'ai_imports' | 'ai_ats_checks' | 'premium_templates' | string;
  used?: number;
  limit?: number;
  remaining?: number;
  plan?: string;
  upgradeUrl?: string;
  resetsAt?: string;
  templateSlug?: string;
  requiredTier?: string;
  currentPlan?: string;
  cancelAtPeriodEnd?: boolean;
  manageUrl?: string;
  provider?: string;
  quota?: { used: number; limit: number; remaining: number };
  fields?: ApiFieldError[];
  [key: string]: unknown;
}

export const UPGRADE_ERROR_CODES = new Set([
  'RESUME_LIMIT_REACHED',
  'AI_QUOTA_EXCEEDED',
  'PREMIUM_TEMPLATE_REQUIRED',
  'EXPORT_LIMIT_REACHED',
]);

export const QUOTA_ERROR_CODES = new Set([
  'RESUME_LIMIT_REACHED',
  'AI_QUOTA_EXCEEDED',
  'EXPORT_LIMIT_REACHED',
]);

export class AppApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: ApiErrorDetails;
  readonly retryAfter?: number;

  constructor(params: {
    message: string;
    status?: number;
    code?: string;
    details?: ApiErrorDetails;
    retryAfter?: number;
  }) {
    super(params.message || 'An unexpected error occurred');
    this.name = 'AppApiError';
    this.status = params.status ?? 0;
    this.code = params.code || 'UNKNOWN_ERROR';
    this.details = params.details;
    this.retryAfter = params.retryAfter;
    Object.setPrototypeOf(this, AppApiError.prototype);
  }

  get isQuotaError(): boolean {
    return QUOTA_ERROR_CODES.has(this.code);
  }

  get isUpgradeRequired(): boolean {
    return UPGRADE_ERROR_CODES.has(this.code);
  }

  get isTimeout(): boolean {
    return (
      this.code === 'REQUEST_TIMEOUT' ||
      this.code === 'PDF_GENERATION_TIMEOUT' ||
      this.code === 'AI_TIMEOUT' ||
      this.status === 504
    );
  }

  get isNetworkError(): boolean {
    return this.code === 'NETWORK_ERROR' || (this.status === 0 && !this.isTimeout);
  }

  get isAuthError(): boolean {
    return (
      this.status === 401 ||
      this.code === 'AUTH_REQUIRED' ||
      this.code === 'TOKEN_EXPIRED' ||
      this.code === 'ACCOUNT_SUSPENDED'
    );
  }

  get isRateLimited(): boolean {
    return this.status === 429 || this.code === 'RATE_LIMITED' || this.code === 'GATEWAY_RATE_LIMITED';
  }
}

/**
 * Normalize any thrown value (AppApiError, legacy plain error object, AxiosError,
 * native Error, or unknown) into an AppApiError instance.
 */
export function normalizeError(
  err: unknown,
  fallbackMessage = 'Something went wrong. Please try again.'
): AppApiError {
  if (err instanceof AppApiError) {
    return err;
  }

  if (err && typeof err === 'object') {
    const obj = err as {
      status?: unknown;
      code?: unknown;
      message?: unknown;
      details?: unknown;
      retryAfter?: unknown;
      response?: {
        status?: number;
        data?: {
          error?: { code?: string; message?: string; details?: ApiErrorDetails };
          message?: string;
        };
      };
    };

    // Unwrap raw AxiosError shape if encountered directly
    if (obj.response) {
      const apiErr = obj.response.data?.error;
      const msg =
        apiErr?.message ||
        obj.response.data?.message ||
        (typeof obj.message === 'string' && obj.message) ||
        fallbackMessage;
      return new AppApiError({
        status: obj.response.status ?? 0,
        code: apiErr?.code || 'UNKNOWN_ERROR',
        message: msg,
        details: apiErr?.details,
      });
    }

    const code = typeof obj.code === 'string' ? obj.code : 'UNKNOWN_ERROR';
    const status = typeof obj.status === 'number' ? obj.status : 0;
    const message =
      typeof obj.message === 'string' && obj.message.trim().length > 0
        ? obj.message
        : fallbackMessage;
    const details =
      obj.details && typeof obj.details === 'object'
        ? (obj.details as ApiErrorDetails)
        : undefined;
    const retryAfter = typeof obj.retryAfter === 'number' ? obj.retryAfter : undefined;

    return new AppApiError({ status, code, message, details, retryAfter });
  }

  if (typeof err === 'string' && err.trim().length > 0) {
    return new AppApiError({ message: err, code: 'UNKNOWN_ERROR', status: 0 });
  }

  return new AppApiError({ message: fallbackMessage, code: 'UNKNOWN_ERROR', status: 0 });
}

export function isUpgradeError(err: unknown): boolean {
  const normalized = normalizeError(err);
  return normalized.isUpgradeRequired;
}

export function extractFieldErrors(err: unknown): Record<string, string> {
  const normalized = normalizeError(err);
  const fields = normalized.details?.fields;
  if (!Array.isArray(fields)) return {};

  const map: Record<string, string> = {};
  for (const item of fields) {
    if (item && typeof item.field === 'string' && typeof item.message === 'string') {
      if (!map[item.field]) {
        map[item.field] = item.message;
      }
    }
  }
  return map;
}
