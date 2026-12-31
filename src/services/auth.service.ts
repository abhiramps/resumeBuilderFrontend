/**
 * Authentication Service
 * Handles all authentication-related API calls
 */

import { apiClient, setAuthToken, clearAuthToken, getAuthToken } from '../utils/axios';
import { normalizeError } from '../utils/apiError';
import { API_CONFIG, STORAGE_KEYS } from '../config/api.config';
import { supabase } from '../lib/supabase';
import type {
    SignUpRequest,
    SignInRequest,
    AuthResponse,
    SessionResponse,
} from '../types/api.types';
import type { User } from '../types/auth.types';
import { Session } from '@supabase/supabase-js';

interface OAuthResponse {
    url: string;
}

export const authService = {
    /**
     * Sign up a new user
     */
    async signUp(data: SignUpRequest): Promise<AuthResponse> {
        const response = await apiClient.post<AuthResponse>(
            API_CONFIG.ENDPOINTS.AUTH.SIGNUP,
            data
        );

        // Only store token and user data if session exists and email is verified
        // Don't store anything if email verification is required
        if (response.data.session && !response.data.requiresEmailVerification && response.data.user) {
            setAuthToken(response.data.session.access_token);
            localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, response.data.session.refresh_token);
            localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(response.data.user));
            
            // Sync with local Supabase client
            await supabase.auth.setSession({
                access_token: response.data.session.access_token,
                refresh_token: response.data.session.refresh_token,
            });
        }

        return response.data;
    },

    /**
     * Sign in an existing user
     */
    async signIn(data: SignInRequest): Promise<AuthResponse> {
        const response = await apiClient.post<AuthResponse>(
            API_CONFIG.ENDPOINTS.AUTH.SIGNIN,
            data
        );

        // Store token and user data
        if (response.data.session) {
            setAuthToken(response.data.session.access_token);
            localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, response.data.session.refresh_token);
            localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(response.data.user));

            // Sync with local Supabase client
            await supabase.auth.setSession({
                access_token: response.data.session.access_token,
                refresh_token: response.data.session.refresh_token,
            });
        }

        return response.data;
    },

    /**
     * Sign out the current user
     */
    async signOut(): Promise<void> {
        try {
            await apiClient.post(API_CONFIG.ENDPOINTS.AUTH.SIGNOUT);
        } catch (error) {
            console.error('Backend signout failed:', error);
        } finally {
            try {
                await supabase.auth.signOut();
            } catch (error) {
                console.error('Supabase signout failed:', error);
            }
            
            // Always clear local storage
            clearAuthToken();
            
            // Manually clear Supabase tokens to prevent infinite loops
            Object.keys(localStorage).forEach(key => {
                if (key.startsWith('sb-') && key.endsWith('-auth-token')) {
                    localStorage.removeItem(key);
                }
            });
        }
    },

    /**
     * Get current session
     */
    async getSession(): Promise<SessionResponse> {
        const response = await apiClient.get<SessionResponse>(
            API_CONFIG.ENDPOINTS.AUTH.SESSION
        );

        // Update stored user data
        if (response.data.user) {
            localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(response.data.user));
        }

        return response.data;
    },

    /**
     * OAuth sign in
     */
    async signInWithOAuth(provider: 'google' | 'github'): Promise<OAuthResponse> {
        const redirectUrl = `${window.location.origin}/auth/callback`;

        const { data, error } = await supabase.auth.signInWithOAuth({
            provider,
            options: {
                redirectTo: redirectUrl,
                skipBrowserRedirect: true,
            },
        });

        if (error) throw error;
        return { url: data.url };
    },

    /**
     * Request password reset
     */
    async resetPassword(email: string): Promise<void> {
        // We can call supabase directly or our backend if we want to log it
        // Usually, backend endpoint /auth/reset-password handles this via supabase admin or similar
        // Let's use the backend endpoint if it exists in API_CONFIG, or fallback to Supabase directly
        // The backend auth.service.ts has resetPassword method, so let's call backend
        
        await apiClient.post(API_CONFIG.ENDPOINTS.AUTH.RESET_PASSWORD, { email });
    },

    /**
     * Update current user's profile
     */
    async updateProfile(data: { fullName?: string; avatarUrl?: string | null }): Promise<User> {
        const response = await apiClient.put<User>(
            API_CONFIG.ENDPOINTS.USER.UPDATE_PROFILE,
            data
        );
        const updatedUser = response.data;
        if (updatedUser) {
            const stored = this.getStoredUser();
            localStorage.setItem(
                STORAGE_KEYS.USER,
                JSON.stringify({ ...(stored || {}), ...updatedUser })
            );
        }
        return updatedUser;
    },

    /**
     * Clear local session without invoking remote signout endpoints
     * (used after account deletion when the user no longer exists remotely)
     */
    async clearLocalSession(): Promise<void> {
        clearAuthToken();
        Object.keys(localStorage).forEach(key => {
            if (key.startsWith('sb-') && key.endsWith('-auth-token')) {
                localStorage.removeItem(key);
            }
        });
    },

    /**
     * Permanently delete the current user's account
     */
    async deleteAccount(): Promise<void> {
        await apiClient.delete(API_CONFIG.ENDPOINTS.USER.DELETE_ACCOUNT);
    },

    /**
     * Sync Supabase session with Backend
     */
    async syncWithBackend(session: Session): Promise<AuthResponse> {
        // 1. Set local tokens
        setAuthToken(session.access_token);
        localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, session.refresh_token);
        const supabaseUser = session.user;

        // Only seed localStorage with raw supabaseUser if we don't already have a hydrated user for this ID
        const existingStored = this.getStoredUser();
        if (!existingStored || existingStored.id !== supabaseUser?.id) {
            localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(supabaseUser));
        }

        // 2. Sync with Backend (ensure user exists in DB and fetch role/profile)
        try {
            const response = await apiClient.get<SessionResponse>(API_CONFIG.ENDPOINTS.AUTH.SESSION);
            const hydratedUser = response.data.user || supabaseUser;

            // Always persist the hydrated backend user (includes DB role) to localStorage
            if (hydratedUser) {
                localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(hydratedUser));
            }

            return {
                user: hydratedUser,
                session: session,
            };
        } catch (err) {
                const apiErr = normalizeError(err);
                console.error("Frontend: Failed to sync user with backend:", apiErr);

                // Never let a suspended or unconfirmed account enter the app with a raw Supabase fallback
                if (
                    apiErr.code === 'ACCOUNT_SUSPENDED' ||
                    apiErr.code === 'EMAIL_NOT_CONFIRMED' ||
                    apiErr.status === 403
                ) {
                    clearAuthToken();
                    try {
                        await supabase.auth.signOut();
                    } catch {
                        // ignore
                    }
                    throw apiErr;
                }

                // If backend sync fails transiently, return the Supabase user data so the frontend can function.
                const fallbackUser = {
                    ...supabaseUser!,
                    email: supabaseUser?.email || '',
                    fullName: supabaseUser?.user_metadata?.full_name,
                    email_confirmed_at: supabaseUser?.email_confirmed_at || undefined
                };
                return {
                    user: fallbackUser,
                    session: session,
                };
        }
    },

    /**
     * Check if user is authenticated
     */
    isAuthenticated(): boolean {
        return !!getAuthToken();
    },

    /**
     * Get stored user data
     */
    getStoredUser(): SessionResponse['user'] | null {
        const userStr = localStorage.getItem(STORAGE_KEYS.USER);
        if (!userStr) return null;

        try {
            return JSON.parse(userStr);
        } catch {
            return null;
        }
    },
};
