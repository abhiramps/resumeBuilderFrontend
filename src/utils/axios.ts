import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { supabase } from '../lib/supabase';
import { API_CONFIG, STORAGE_KEYS } from '../config/api.config';
import type { ApiError } from '../types/api.types';
import { AppApiError, type ApiErrorDetails } from './apiError';

// In-memory cache of the access token. localStorage I/O is synchronous and
// shows up on every request when read inside the axios interceptor; cache it
// once at load and keep it in sync via setAuthToken / clearAuthToken / cross-tab
// storage events.
let cachedAccessToken: string | null =
    typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN) : null;

if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
        if (event.key === null || event.key === STORAGE_KEYS.ACCESS_TOKEN) {
            cachedAccessToken = event.key === null ? null : event.newValue;
        }
    });
}

// Auth endpoints that should never trigger a 401 token-refresh / forced-logout loop
const SKIP_REFRESH_PATHS = [
    API_CONFIG.ENDPOINTS.AUTH.SIGNIN,
    API_CONFIG.ENDPOINTS.AUTH.SIGNUP,
    API_CONFIG.ENDPOINTS.AUTH.SIGNOUT,
    API_CONFIG.ENDPOINTS.AUTH.RESET_PASSWORD,
    API_CONFIG.ENDPOINTS.AUTH.VERIFY,
    API_CONFIG.ENDPOINTS.AUTH.RESEND_VERIFICATION,
    '/auth/refresh',
];

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
    if (!refreshPromise) {
        refreshPromise = (async () => {
            try {
                const { data, error } = await supabase.auth.refreshSession();
                if (error || !data.session?.access_token) {
                    return null;
                }
                setAuthToken(data.session.access_token);
                if (data.session.refresh_token) {
                    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, data.session.refresh_token);
                }
                return data.session.access_token;
            } catch {
                return null;
            } finally {
                refreshPromise = null;
            }
        })();
    }
    return refreshPromise;
}

/**
 * When a request specifies `responseType: 'blob'` (e.g., PDF export) and the server
 * responds with a JSON error, Axios returns a Blob in `error.response.data`.
 * Decode it back to JSON so backend codes and messages are preserved.
 */
async function extractErrorPayload(
    rawData: unknown
): Promise<{ code?: string; message?: string; details?: ApiErrorDetails }> {
    let data: unknown = rawData;

    if (typeof Blob !== 'undefined' && data instanceof Blob) {
        try {
            const text = await data.text();
            data = JSON.parse(text);
        } catch {
            return {};
        }
    } else if (typeof data === 'string') {
        try {
            data = JSON.parse(data);
        } catch {
            return {};
        }
    }

    if (!data || typeof data !== 'object') {
        return {};
    }

    const typed = data as {
        error?: { code?: string; message?: string; details?: ApiErrorDetails };
        message?: string;
        code?: string;
    };

    if (typed.error && typeof typed.error === 'object') {
        return {
            code: typed.error.code,
            message: typed.error.message,
            details: typed.error.details,
        };
    }

    return {
        code: typed.code,
        message: typed.message,
    };
}

function parseRetryAfter(headers: unknown): number | undefined {
    if (!headers || typeof headers !== 'object') return undefined;
    const raw = (headers as Record<string, unknown>)['retry-after'];
    if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
    if (typeof raw === 'string') {
        const parsed = parseInt(raw, 10);
        if (!Number.isNaN(parsed) && parsed > 0) return parsed;
    }
    return undefined;
}

function defaultCodeForStatus(status: number): string {
    switch (status) {
        case 400:
            return 'BAD_REQUEST';
        case 401:
            return 'TOKEN_EXPIRED';
        case 403:
            return 'FORBIDDEN';
        case 404:
            return 'NOT_FOUND';
        case 409:
            return 'CONFLICT';
        case 413:
            return 'PAYLOAD_TOO_LARGE';
        case 429:
            return 'RATE_LIMITED';
        case 503:
            return 'SERVICE_UNAVAILABLE';
        case 504:
            return 'REQUEST_TIMEOUT';
        default:
            return status >= 500 ? 'INTERNAL_SERVER_ERROR' : 'UNKNOWN_ERROR';
    }
}

// Create axios instance
export const apiClient = axios.create({
    baseURL: API_CONFIG.BASE_URL,
    timeout: API_CONFIG.TIMEOUT,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor - Add auth token
apiClient.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
        if (cachedAccessToken && config.headers) {
            config.headers.Authorization = `Bearer ${cachedAccessToken}`;
        }

        return config;
    },
    (error: AxiosError) => {
        return Promise.reject(error);
    }
);

// Response interceptor - Handle errors
apiClient.interceptors.response.use(
    (response) => {
        return response;
    },
    async (error: AxiosError<ApiError>) => {
        // Handle HTTP error responses
        if (error.response) {
            const { status, data, headers } = error.response;
            const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
            const requestUrl = originalRequest?.url || '';
            const isAuthEndpoint = SKIP_REFRESH_PATHS.some((path) => requestUrl.includes(path));

            // Unauthorized - attempt single-flight refresh once before signing out
            if (status === 401 && !isAuthEndpoint) {
                if (originalRequest && !originalRequest._retry) {
                    originalRequest._retry = true;
                    const newToken = await refreshAccessToken();
                    if (newToken) {
                        if (originalRequest.headers) {
                            originalRequest.headers.Authorization = `Bearer ${newToken}`;
                        }
                        return apiClient(originalRequest);
                    }
                }

                clearAuthToken();

                // CRITICAL: Sign out from Supabase to prevent auto-login loop
                try {
                    await supabase.auth.signOut();
                } catch {
                    // Ignore signOut errors when session is already invalid
                }

                // Redirect to login with clear reason if not already there
                if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
                    window.location.href = '/login?reason=session_expired';
                }
            }

            const parsed = await extractErrorPayload(data);
            const code = parsed.code || defaultCodeForStatus(status);
            const message =
                parsed.message ||
                (status >= 500
                    ? 'Something went wrong on our end. Please try again.'
                    : 'An unexpected error occurred. Please try again.');

            return Promise.reject(
                new AppApiError({
                    status,
                    code,
                    message,
                    details: parsed.details,
                    retryAfter: parseRetryAfter(headers),
                })
            );
        }

        // Timeout errors (must be checked BEFORE error.request!)
        if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
            return Promise.reject(
                new AppApiError({
                    status: 504,
                    code: 'REQUEST_TIMEOUT',
                    message: 'This request took too long to complete. Please try again.',
                })
            );
        }

        // Network error (offline / DNS / CORS / server unreachable)
        if (error.request) {
            return Promise.reject(
                new AppApiError({
                    status: 0,
                    code: 'NETWORK_ERROR',
                    message: 'Unable to connect to the server. Please check your internet connection.',
                })
            );
        }

        // Other client-side errors
        return Promise.reject(
            new AppApiError({
                status: 0,
                code: 'UNKNOWN_ERROR',
                message: error.message || 'An unexpected error occurred.',
            })
        );
    }
);

// Helper function to set auth token
export const setAuthToken = (token: string) => {
    cachedAccessToken = token;
    localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, token);
};

// Helper function to clear auth token
export const clearAuthToken = () => {
    cachedAccessToken = null;
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
};

// Helper function to get auth token
export const getAuthToken = (): string | null => {
    return cachedAccessToken;
};

export default apiClient;
