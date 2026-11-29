import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { supabase } from '../lib/supabase';
import { API_CONFIG, STORAGE_KEYS } from '../config/api.config';
import type { ApiError } from '../types/api.types';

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
        // Handle specific error cases
        if (error.response) {
            const { status, data } = error.response;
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

                // Redirect to login if not already there
                if (!window.location.pathname.includes('/login')) {
                    window.location.href = '/login';
                }
            }

            // Return formatted error
            return Promise.reject({
                status,
                code: data?.error?.code || 'UNKNOWN_ERROR',
                message: data?.error?.message || 'An unexpected error occurred',
                details: data?.error?.details,
            });
        }

        // Network error
        if (error.request) {
            return Promise.reject({
                status: 0,
                code: 'NETWORK_ERROR',
                message: 'Unable to connect to the server. Please check your internet connection.',
            });
        }

        // Other errors
        return Promise.reject({
            status: 0,
            code: 'UNKNOWN_ERROR',
            message: error.message || 'An unexpected error occurred',
        });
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
