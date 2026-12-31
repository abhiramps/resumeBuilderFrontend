/**
 * Reset Password Page
 */

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { clearAuthToken } from '../utils/axios';
import { AuthSplitLayout } from '../components/Layout/AuthSplitLayout';
import { Button } from '../components/UI/Button';
import { Input } from '../components/UI/Input';
import { InlineAlert } from '../components/UI/InlineAlert';
import { presentError } from '../utils/errorMessages';
import { SEO } from '../components/common/SEO';
import { Check } from 'lucide-react';

function extractUrlAuthError(search: string, hash: string): string | null {
  const searchParams = new URLSearchParams(search);
  const hashParams = new URLSearchParams(hash.replace(/^#/, ''));
  const code = hashParams.get('error_code') || searchParams.get('error_code');
  const err = hashParams.get('error') || searchParams.get('error');
  const desc = hashParams.get('error_description') || searchParams.get('error_description');
  if (!err && !code) return null;
  if (code === 'otp_expired') {
    return 'This password reset link has expired. Please request a new one.';
  }
  return desc ? desc.replace(/\+/g, ' ') : 'This password reset link is invalid or has expired.';
}

export const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTimerRef = useRef<number | null>(null);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const [invalidReason, setInvalidReason] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    const urlErr = extractUrlAuthError(location.search, location.hash);
    if (urlErr) {
      setInvalidReason(urlErr);
      setHasRecoverySession(false);
      setIsCheckingSession(false);
      return;
    }

    const hasRecoveryMarker =
      location.hash.includes('type=recovery') ||
      new URLSearchParams(location.search).has('code');

    let fallbackTimer: number | null = null;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY' && session) {
        setHasRecoverySession(true);
        setIsCheckingSession(false);
      } else if (event === 'SIGNED_IN' && hasRecoveryMarker && session) {
        setHasRecoverySession(true);
        setIsCheckingSession(false);
      }
    });

    const checkSession = async () => {
      if (!hasRecoveryMarker) {
        // Wait briefly in case Supabase already stripped the hash and emitted PASSWORD_RECOVERY
        fallbackTimer = window.setTimeout(() => {
          if (mounted) {
            setIsCheckingSession(false);
          }
        }, 600);
        return;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!mounted) return;
      if (session) {
        setHasRecoverySession(true);
        setIsCheckingSession(false);
      } else {
        fallbackTimer = window.setTimeout(async () => {
          if (!mounted) return;
          const { data } = await supabase.auth.getSession();
          if (mounted) {
            setHasRecoverySession(!!data.session);
            setIsCheckingSession(false);
          }
        }, 2500);
      }
    };

    void checkSession();
    return () => {
      mounted = false;
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
      subscription.unsubscribe();
    };
  }, [location.hash, location.search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setIsLoading(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      try {
        await supabase.auth.signOut();
      } catch {
        // Ignore signOut errors after successful password update
      }
      clearAuthToken();
      setSuccess(true);
      redirectTimerRef.current = window.setTimeout(
        () => navigate('/login', { replace: true }),
        3000
      );
    } catch (err: unknown) {
      console.error('Reset password error:', err);
      const presented = presentError(err, {
        fallbackMessage: 'Failed to reset password. Please try again.',
      });
      setError(presented.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthSplitLayout singleColumn>
      <SEO title="Reset password" noindex />

      {isCheckingSession ? (
        <div className="py-10 flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-9 w-9 border-2 border-accent border-t-transparent" />
          <p className="text-[14px] text-ink-muted">Checking reset link…</p>
        </div>
      ) : !hasRecoverySession && !success ? (
        <div className="space-y-4">
          <h1 className="text-[22px] font-bold text-ink">Invalid or expired link</h1>
          <p className="text-[14px] text-ink-muted leading-relaxed">
            {invalidReason ||
              'This password reset link is invalid or has expired. Please request a new one.'}
          </p>
          <Link
            to="/forgot-password"
            className="inline-block text-[14px] font-semibold text-accent hover:underline"
          >
            Request a new reset link →
          </Link>
        </div>
      ) : success ? (
        <div className="space-y-4">
          <div className="w-11 h-11 rounded-control bg-success-soft text-success flex items-center justify-center">
            <Check className="w-5 h-5" />
          </div>
          <h1 className="text-[22px] font-bold text-ink">Password updated</h1>
          <p className="text-[14px] text-ink-muted leading-relaxed">
            Your password has been updated. Redirecting you to sign in…
          </p>
          <Link
            to="/login"
            replace
            className="inline-block text-[14px] font-semibold text-accent hover:underline"
          >
            Sign in now →
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div>
            <h1 className="text-[24px] font-bold text-ink">Set a new password</h1>
            <p className="text-[14px] text-ink-muted mt-1">
              Enter your new password below.
            </p>
          </div>

          {error && (
            <InlineAlert variant="error" message={error} onDismiss={() => setError(null)} />
          )}

          <Input
            id="password"
            label="New password"
            type="password"
            passwordToggle
            autoComplete="new-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError(null);
            }}
            placeholder="At least 8 characters"
            disabled={isLoading}
          />

          <Input
            id="confirmPassword"
            label="Confirm new password"
            type="password"
            passwordToggle
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Re-enter password"
            disabled={isLoading}
          />

          <Button type="submit" variant="primary" fullWidth loading={isLoading}>
            Update password
          </Button>
        </form>
      )}
    </AuthSplitLayout>
  );
};
