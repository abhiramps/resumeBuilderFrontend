/**
 * Forgot Password Page
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthSplitLayout } from '../components/Layout/AuthSplitLayout';
import { Button } from '../components/UI/Button';
import { Input } from '../components/UI/Input';
import { authService } from '../services/auth.service';
import { SEO } from '../components/common/SEO';
import { Check } from 'lucide-react';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    setValidationError(null);
    setError(null);
  };

  const validate = (): boolean => {
    if (!email.trim()) {
      setValidationError('Email address is required');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setValidationError('Enter a valid email address');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsLoading(true);
    setError(null);
    try {
      await authService.resetPassword(email);
      setIsSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Failed to send reset email. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthSplitLayout singleColumn>
      <SEO title="Reset password" noindex />

      {isSuccess ? (
        <div className="space-y-5">
          <div className="w-11 h-11 rounded-control bg-success-soft text-success flex items-center justify-center">
            <Check className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-[24px] font-bold text-ink">Check your email</h1>
            <p className="text-[14px] text-ink-muted mt-1.5 leading-relaxed">
              We sent a password reset link to <span className="font-semibold text-ink">{email}</span>.
              Follow the instructions in your inbox to set a new password.
            </p>
          </div>
          <Link
            to="/login"
            className="inline-block text-[14px] font-semibold text-accent hover:underline"
          >
            ← Back to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div>
            <h1 className="text-[24px] font-bold text-ink">Reset your password</h1>
            <p className="text-[14px] text-ink-muted mt-1.5 leading-relaxed">
              Enter your email address and we&apos;ll send you a password reset link.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-control bg-danger-soft border border-danger/25 px-4 py-3 text-[13px] font-medium text-danger"
            >
              {error}
            </div>
          )}

          <Input
            id="email"
            label="Email address"
            type="email"
            value={email}
            onChange={handleChange}
            placeholder="you@example.com"
            error={validationError || undefined}
            disabled={isLoading}
          />

          <Button type="submit" variant="primary" fullWidth loading={isLoading}>
            Send reset link
          </Button>

          <div className="pt-1">
            <Link
              to="/login"
              className="text-[14px] font-semibold text-accent hover:underline"
            >
              ← Back to sign in
            </Link>
          </div>
        </form>
      )}
    </AuthSplitLayout>
  );
};
