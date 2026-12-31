/**
 * Login Page
 * Matches Web-Sign-in & Mobile-Sign-in with unified BrandMark, remember me,
 * forgot password, Google & GitHub OAuth, and split-screen live preview.
 */

import React, { useEffect, useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { AuthSplitLayout } from '../components/Layout/AuthSplitLayout';
import { Button } from '../components/UI/Button';
import { Input } from '../components/UI/Input';
import { InlineAlert } from '../components/UI/InlineAlert';
import { OG_IMAGES, SEO } from '../components/common/SEO';
import { useToast } from '../contexts/ToastContext';

const RESEND_COOLDOWN_SECONDS = 60;

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    login,
    loginWithOAuth,
    resendVerificationEmail,
    isLoading,
    error,
    errorCode,
    clearError,
  } = useAuth();
  const urlErrorParam = searchParams.get('error');
  const urlReasonParam = searchParams.get('reason');
  const urlVerifiedParam = searchParams.get('verified');
  const rawRedirect = searchParams.get('redirect');
  const safeRedirect =
    rawRedirect && rawRedirect.startsWith('/') && !rawRedirect.startsWith('//')
      ? rawRedirect
      : '/dashboard';

  const [resendingEmail, setResendingEmail] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [verificationResentTo, setVerificationResentTo] = useState<string | null>(null);

  useEffect(() => {
    clearError();
    return () => clearError();
  }, [clearError]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const urlBanner = (() => {
    if (urlVerifiedParam === '1') {
      return {
        variant: 'success' as const,
        title: 'Email verified',
        message: 'Your email address has been confirmed. Sign in to continue.',
      };
    }
    if (urlReasonParam === 'email_not_confirmed') {
      return {
        variant: 'warning' as const,
        title: 'Email not verified',
        message: 'Please verify your email address before signing in.',
      };
    }
    if (urlReasonParam === 'session_expired') {
      return {
        variant: 'warning' as const,
        title: 'Session expired',
        message: 'Your session timed out. Please sign in again to continue.',
      };
    }
    if (urlReasonParam === 'account_suspended') {
      return {
        variant: 'error' as const,
        title: 'Account suspended',
        message: 'Your account is currently suspended. Please contact support for assistance.',
      };
    }
    if (urlErrorParam === 'oauth_cancelled') {
      return {
        variant: 'info' as const,
        title: 'Sign-in cancelled',
        message: 'Social sign-in was cancelled before completion. Try again whenever you are ready.',
      };
    }
    if (urlErrorParam === 'timeout') {
      return {
        variant: 'warning' as const,
        title: 'Sign-in timed out',
        message: 'Sign-in timed out while completing OAuth. Please try signing in again.',
      };
    }
    if (urlErrorParam) {
      return {
        variant: 'error' as const,
        title: 'Sign-in failed',
        message: 'Sign-in could not be completed. Please try again.',
      };
    }
    return null;
  })();

  const dismissUrlBanner = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('error');
    next.delete('reason');
    next.delete('verified');
    setSearchParams(next, { replace: true });
  };

  const handleResendVerification = async () => {
    const email = formData.email.trim();
    if (!email || resendingEmail || resendCooldown > 0) return;
    setResendingEmail(true);
    try {
      await resendVerificationEmail(email);
      setVerificationResentTo(email);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      toast.success(`Verification email sent to ${email}.`);
    } catch (err) {
      toast.fromError(err, { fallbackMessage: 'Could not resend verification email.' });
    } finally {
      setResendingEmail(false);
    }
  };

  const handleOAuthClick = async (provider: 'google' | 'github') => {
    try {
      await loginWithOAuth(provider);
    } catch {
      // Handled by AuthContext error state
    }
  };

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const handleChange =
    (field: keyof typeof formData) => (e: React.ChangeEvent<HTMLInputElement>) => {
      setFormData((prev) => ({
        ...prev,
        [field]: e.target.value,
      }));
      if (validationErrors[field]) {
        setValidationErrors((prev) => {
          const next = { ...prev };
          delete next[field];
          return next;
        });
      }
      if (field === 'email') {
        setResendCooldown(0);
        setVerificationResentTo(null);
      }
      clearError();
    };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.email.trim()) {
      errors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Enter a valid email address';
    }
    if (!formData.password) {
      errors.password = 'Password is required';
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    try {
      await login(formData.email, formData.password);
      navigate(safeRedirect, { replace: true });
    } catch {
      // Handled by AuthContext
    }
  };

  return (
    <AuthSplitLayout>
      <SEO
        title="Login"
        description="Sign in to your ResumeBuildr account to continue editing and exporting your ATS-friendly resumes."
        path="/login"
        image={OG_IMAGES.auth}
        imageAlt="Sign in to ResumeBuildr"
      />

      <div>
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-ink">
          Welcome back
        </h1>
        <p className="text-[14px] sm:text-[15px] text-ink-muted mt-1.5">
          Sign in to continue editing your resumes.
        </p>
      </div>

      <form className="mt-7 space-y-5" onSubmit={handleSubmit} noValidate>
        {error && errorCode === 'EMAIL_NOT_CONFIRMED' ? (
          <InlineAlert
            variant="warning"
            title="Email not verified"
            message={
              verificationResentTo
                ? `We sent a new verification link to ${verificationResentTo}. Check your inbox to activate your account.`
                : error
            }
            action={
              formData.email.trim()
                ? {
                    label: resendingEmail
                      ? 'Sending…'
                      : resendCooldown > 0
                        ? `Resend in ${resendCooldown}s`
                        : 'Resend verification email',
                    onClick: () => void handleResendVerification(),
                    icon: 'retry',
                  }
                : undefined
            }
            onDismiss={() => {
              setVerificationResentTo(null);
              clearError();
            }}
          />
        ) : error ? (
          <InlineAlert variant="error" message={error} onDismiss={clearError} />
        ) : urlBanner ? (
          <InlineAlert
            variant={urlBanner.variant}
            title={urlBanner.title}
            message={urlBanner.message}
            onDismiss={dismissUrlBanner}
          />
        ) : null}

        <Input
          id="email"
          label="Email address"
          type="email"
          autoComplete="email"
          value={formData.email}
          onChange={handleChange('email')}
          placeholder="you@example.com"
          error={validationErrors.email}
          disabled={isLoading}
        />

        <Input
          id="password"
          label="Password"
          type="password"
          passwordToggle
          autoComplete="current-password"
          value={formData.password}
          onChange={handleChange('password')}
          placeholder="••••••••••"
          error={validationErrors.password}
          disabled={isLoading}
        />

        <div className="flex items-center justify-end">
          <Link
            to="/forgot-password"
            className="inline-flex items-center min-h-[38px] text-[14px] font-semibold text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" variant="primary" fullWidth loading={isLoading}>
          Sign in
        </Button>

        <div className="relative py-1">
          <div className="absolute inset-0 flex items-center" aria-hidden="true">
            <div className="w-full border-t border-border-ui" />
          </div>
          <div className="relative flex justify-center">
            <span className="bg-canvas px-3 text-[12px] font-medium text-ink-muted">
              or continue with
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={() => void handleOAuthClick('google')}
            disabled={isLoading}
            leftIcon={
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
            }
          >
            Google
          </Button>
          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={() => void handleOAuthClick('github')}
            disabled={isLoading}
            leftIcon={
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
              </svg>
            }
          >
            GitHub
          </Button>
        </div>
      </form>

      <p className="mt-6 text-[14px]">
        <Link
          to="/signup"
          className="inline-flex items-center min-h-[40px] font-semibold text-accent hover:underline"
        >
          New here? Create an account →
        </Link>
      </p>
    </AuthSplitLayout>
  );
};
