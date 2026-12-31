/**
 * Forgot Password Page
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthSplitLayout } from '../components/Layout/AuthSplitLayout';
import { Button } from '../components/UI/Button';
import { Input } from '../components/UI/Input';
import { InlineAlert } from '../components/UI/InlineAlert';
import { authService } from '../services/auth.service';
import { presentError } from '../utils/errorMessages';
import { SEO } from '../components/common/SEO';
import { Check } from 'lucide-react';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [resentMessage, setResentMessage] = useState<string | null>(null);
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

  const sendResetLink = async (isResend = false) => {
    setIsLoading(true);
    setError(null);
    setResentMessage(null);
    try {
      await authService.resetPassword(email.trim());
      setIsSuccess(true);
      if (isResend) {
        setResentMessage(`A fresh reset link was sent to ${email.trim()}.`);
      }
    } catch (err: unknown) {
      setError(
        presentError(err, { fallbackMessage: 'Failed to send reset email. Please try again.' })
          .message
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    await sendResetLink(false);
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

          {error && (
            <InlineAlert variant="error" message={error} onDismiss={() => setError(null)} />
          )}
          {resentMessage && (
            <InlineAlert
              variant="success"
              message={resentMessage}
              onDismiss={() => setResentMessage(null)}
            />
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={isLoading}
              onClick={() => void sendResetLink(true)}
            >
              Resend link
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isLoading}
              onClick={() => {
                setIsSuccess(false);
                setError(null);
                setResentMessage(null);
              }}
            >
              Use another email
            </Button>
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
            <InlineAlert variant="error" message={error} onDismiss={() => setError(null)} />
          )}

          <Input
            id="email"
            label="Email address"
            type="email"
            autoComplete="email"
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
