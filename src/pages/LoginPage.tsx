/**
 * Login Page
 * Matches Web-Sign-in & Mobile-Sign-in with unified BrandMark, remember me,
 * forgot password, Google & GitHub OAuth, and split-screen live preview.
 */

import React, { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { AuthSplitLayout } from '../components/Layout/AuthSplitLayout';
import { Button } from '../components/UI/Button';
import { Input } from '../components/UI/Input';
import { SEO } from '../components/common/SEO';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, loginWithOAuth, isLoading, error, clearError } = useAuth();
  const urlErrorParam = searchParams.get('error');
  const urlErrorMessage =
    urlErrorParam === 'timeout'
      ? 'Sign-in timed out while completing OAuth. Please try signing in again.'
      : urlErrorParam
      ? 'Sign-in could not be completed. Please try again.'
      : null;
  const displayError = error || urlErrorMessage;

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [rememberMe, setRememberMe] = useState(true);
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
      navigate('/dashboard');
    } catch {
      // Handled by AuthContext
    }
  };

  return (
    <AuthSplitLayout>
      <SEO
        title="Sign in"
        description="Sign in to ResumeBuildr to continue editing your resumes."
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
        {displayError && (
          <div
            role="alert"
            className="rounded-control bg-danger-soft border border-danger/25 px-4 py-3 text-[13px] font-medium text-danger"
          >
            {displayError}
          </div>
        )}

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
          autoComplete="current-password"
          value={formData.password}
          onChange={handleChange('password')}
          placeholder="••••••••••"
          error={validationErrors.password}
          disabled={isLoading}
        />

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <label
            htmlFor="remember-me"
            className="inline-flex items-center gap-2 text-[14px] text-ink cursor-pointer select-none min-h-[36px]"
          >
            <input
              id="remember-me"
              name="remember-me"
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-border-ui-strong text-accent focus:ring-accent"
            />
            <span>Remember me</span>
          </label>

          <Link
            to="/forgot-password"
            className="text-[14px] font-semibold text-accent hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" variant="primary" fullWidth loading={isLoading}>
          Sign in
        </Button>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={() => loginWithOAuth('google')}
            disabled={isLoading}
          >
            Google
          </Button>
          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={() => loginWithOAuth('github')}
            disabled={isLoading}
          >
            GitHub
          </Button>
        </div>
      </form>

      <p className="mt-8 text-[14px]">
        <Link
          to="/signup"
          className="font-semibold text-accent hover:underline"
        >
          New here? Create an account →
        </Link>
      </p>
    </AuthSplitLayout>
  );
};
