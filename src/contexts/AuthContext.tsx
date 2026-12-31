/**
 * Authentication Context
 * Manages user authentication state and provides auth methods
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { supabase } from '../lib/supabase';
import { authService } from "../services/auth.service";
import { API_CONFIG, STORAGE_KEYS } from "../config/api.config";
import { apiClient, setAuthToken, clearAuthToken } from "../utils/axios";
import { normalizeError } from "../utils/apiError";
import type { User, AuthState } from "../types/auth.types";

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, fullName?: string) => Promise<void>;
  logout: (options?: { localOnly?: boolean }) => Promise<void>;
  refreshAuth: () => Promise<void>;
  clearError: () => void;
  loginWithOAuth: (provider: 'google' | 'github') => Promise<void>;
  errorCode: string | null;
  // Email verification
  isEmailVerified: boolean;
  pendingVerificationEmail: string | null;
  resendVerificationEmail: (email: string) => Promise<void>;
  setPendingVerification: (email: string) => void;
  clearPendingVerification: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_VERIFICATION_PATHS = ['/login', '/auth/confirm', '/reset-password', '/verify'];

const isOnAuthVerificationPath = (pathname: string): boolean =>
  AUTH_VERIFICATION_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<
    string | null
  >(null);

  /**
   * Initialize auth state on mount and listen for changes
   */
  useEffect(() => {
    let mounted = true;

    // Check for initial session (handling OAuth redirect automatically via Supabase client).
    // Optimistic init: paint immediately from cached user, then revalidate in the background
    // so the first render isn't blocked on a network round-trip.
    const initAuth = async () => {
      const isAuthed = authService.isAuthenticated();

      if (!isAuthed) {
        // Never hydrate a cached user without an active access token
        clearAuthToken();
        if (mounted) {
          setUser(null);
          setIsInitializing(false);
        }
        return;
      }

      const storedUser = authService.getStoredUser();
      if (mounted && storedUser) {
        setUser(storedUser);
        setIsInitializing(false);
      }

      try {
        const session = await authService.getSession();
        if (mounted) {
          setUser(session.user);
          setIsInitializing(false);
        }
      } catch (err: unknown) {
        const apiErr = normalizeError(err);
        if (mounted) {
          await authService.signOut();
          setUser(null);
          setIsInitializing(false);
          if (apiErr.code === 'ACCOUNT_SUSPENDED' && !window.location.pathname.includes('/login')) {
            window.location.href = '/login?reason=account_suspended';
          } else if (
            apiErr.code === 'EMAIL_NOT_CONFIRMED' &&
            !isOnAuthVerificationPath(window.location.pathname)
          ) {
            window.location.href = '/login?reason=email_not_confirmed';
          }
        }
      }
    };

    initAuth();

    // Set up real-time auth listener
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        // Keep recovery sessions scoped to /reset-password without redirecting to /dashboard
        return;
      }

      if (event === 'TOKEN_REFRESHED' && session) {
        setAuthToken(session.access_token);
        if (session.refresh_token) {
          localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, session.refresh_token);
        }
        return;
      }

      if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session) {
        // Skip treating a recovery URL hash as a normal login
        if (window.location.pathname === '/reset-password') {
          return;
        }
        // Avoid redundant backend sync on INITIAL_SESSION if already hydrated from token
        if (event === 'INITIAL_SESSION' && authService.isAuthenticated()) {
          return;
        }
        // Sync with backend whenever we get a new session (login, oauth, etc)
        try {
          const data = await authService.syncWithBackend(session);
          if (mounted) {
            setUser(data.user);
            setIsInitializing(false);
          }
        } catch (err) {
          const apiErr = normalizeError(err);
          console.error('Failed to sync auth state:', apiErr);
          if (apiErr.code === 'ACCOUNT_SUSPENDED') {
            if (mounted) {
              setUser(null);
              setError(apiErr.message);
              setErrorCode(apiErr.code);
            }
            if (!window.location.pathname.includes('/login')) {
              window.location.href = '/login?reason=account_suspended';
            }
          } else if (apiErr.code === 'EMAIL_NOT_CONFIRMED') {
            if (mounted) {
              setUser(null);
              setError(apiErr.message);
              setErrorCode(apiErr.code);
            }
            if (!isOnAuthVerificationPath(window.location.pathname)) {
              window.location.href = '/login?reason=email_not_confirmed';
            }
          }
        }
      } else if (event === 'SIGNED_OUT') {
        clearAuthToken();
        if (mounted) setUser(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  /**
   * Login user
   */
  const login = useCallback(async (email: string, password: string) => {
    try {
      setIsLoading(true);
      setError(null);
      setErrorCode(null);

      const response = await authService.signIn({ email, password });

      if (response.user) {
        const loggedInUser = response.user as User;
        setUser((prev) => {
          // Preserve hydrated DB role if onAuthStateChange already synced /auth/session
          if (
            prev &&
            prev.id === loggedInUser.id &&
            (prev.role === 'admin' || prev.role === 'super_admin')
          ) {
            return { ...loggedInUser, role: prev.role };
          }
          return loggedInUser;
        });
      }
    } catch (err: unknown) {
      const apiErr = normalizeError(err, "Login failed. Please try again.");
      setError(apiErr.message);
      setErrorCode(apiErr.code);
      throw apiErr;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Signup new user
   */
  const signup = useCallback(
    async (email: string, password: string, fullName?: string) => {
      try {
        setIsLoading(true);
        setError(null);
        setErrorCode(null);

        const response = await authService.signUp({
          email,
          password,
          fullName,
        });

        if (response.requiresEmailVerification) {
          setPendingVerificationEmail(email);
        } else if (response.user && response.session) {
          setUser(response.user);
        }
      } catch (err: unknown) {
        const apiErr = normalizeError(err, "Signup failed. Please try again.");
        setError(apiErr.message);
        setErrorCode(apiErr.code);
        throw apiErr;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  /**
   * Logout user
   */
  const logout = useCallback(async (options?: { localOnly?: boolean }) => {
    try {
      setIsLoading(true);
      if (options?.localOnly) {
        await authService.clearLocalSession();
      } else {
        await authService.signOut();
      }
      setUser(null);
      setError(null);
    } catch (err: any) {
      console.error("Logout error:", err);
      // Still clear user state even if API call fails
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Refresh authentication state
   */
  const refreshAuth = useCallback(async () => {
    try {
      const session = await authService.getSession();
      setUser(session.user);
      setError(null);
    } catch (err: any) {
      const errorMessage =
        err.message || "Failed to refresh session.";
      setError(errorMessage);
      // If refresh fails, logout
      await logout();
    }
  }, [logout]);

  /**
   * Clear error state
   */
  const clearError = useCallback(() => {
    setError(null);
    setErrorCode(null);
  }, []);

  /**
   * Resend verification email
   */
  const resendVerificationEmail = useCallback(async (email: string) => {
    try {
      await apiClient.post(API_CONFIG.ENDPOINTS.AUTH.RESEND_VERIFICATION, { email });
    } catch (err: unknown) {
      const apiErr = normalizeError(err, "Failed to resend verification email");
      throw apiErr;
    }
  }, []);

  /**
   * Set pending verification email
   */
  const setPendingVerification = useCallback((email: string) => {
    setPendingVerificationEmail(email);
  }, []);

  /**
   * Clear pending verification state
   */
  const clearPendingVerification = useCallback(() => {
    setPendingVerificationEmail(null);
  }, []);

    const loginWithOAuth = useCallback(async (provider: 'google' | 'github') => {
        try {
            setIsLoading(true);
            setError(null);
            setErrorCode(null);
            const { url } = await authService.signInWithOAuth(provider);
            window.location.href = url;
        } catch (err: unknown) {
            const apiErr = normalizeError(err, 'OAuth login failed. Please try again.');
            setError(apiErr.message);
            setErrorCode(apiErr.code);
            throw apiErr;
        } finally {
            setIsLoading(false);
        }
    }, []);

  /**
   * Check if email is verified
   */
  const isEmailVerified = !!(
      user?.email_confirmed_at || 
      user?.confirmed_at || 
      user?.isEmailVerified === true
  );

  const value = React.useMemo<AuthContextType>(
    () => ({
      user,
      isAuthenticated: !!user,
      isLoading,
      isInitializing,
      error,
      errorCode,
      login,
      signup,
      logout,
      refreshAuth,
      clearError,
      loginWithOAuth,
      isEmailVerified,
      pendingVerificationEmail,
      resendVerificationEmail,
      setPendingVerification,
      clearPendingVerification,
    }),
    [
      user,
      isLoading,
      isInitializing,
      error,
      errorCode,
      login,
      signup,
      logout,
      refreshAuth,
      clearError,
      loginWithOAuth,
      isEmailVerified,
      pendingVerificationEmail,
      resendVerificationEmail,
      setPendingVerification,
      clearPendingVerification,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

/**
 * Hook to use auth context
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
