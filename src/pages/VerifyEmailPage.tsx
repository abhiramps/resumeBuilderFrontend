import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { AuthSplitLayout } from '../components/Layout/AuthSplitLayout';
import { Button } from '../components/UI/Button';
import { API_CONFIG } from '../config/api.config';
import { apiClient } from '../utils/axios';
import { presentError } from '../utils/errorMessages';
import { useAuth } from '../contexts/AuthContext';
import { SEO } from '../components/common/SEO';
import { Check, AlertCircle } from 'lucide-react';

export const VerifyEmailPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, refreshAuth } = useAuth();
  const token = searchParams.get('token');
  const attemptedTokenRef = useRef<string | null>(null);

  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setErrorMessage('No verification token was provided in this link.');
      return;
    }

    // Prevent React StrictMode from double-consuming the single-use verification token
    if (attemptedTokenRef.current === token) return;
    attemptedTokenRef.current = token;

    let mounted = true;
    const verifyEmail = async () => {
      try {
        await apiClient.post(API_CONFIG.ENDPOINTS.AUTH.VERIFY, { token });
        if (!mounted) return;
        setStatus('success');
        if (isAuthenticated) {
          await refreshAuth().catch(() => {});
        }
      } catch (err) {
        if (!mounted) return;
        const presented = presentError(err, {
          fallbackMessage: 'Verification failed. This link may be invalid or expired.',
        });
        setStatus('error');
        setErrorMessage(presented.message);
      }
    };

    void verifyEmail();
    return () => {
      mounted = false;
    };
  }, [token, isAuthenticated, refreshAuth]);

  const primaryDestination = isAuthenticated ? '/dashboard' : '/login';
  const primaryLabel = isAuthenticated ? 'Continue to resumes' : 'Sign in to continue';

  return (
    <AuthSplitLayout singleColumn>
      <SEO title="Verify email" noindex />

      {status === 'verifying' && (
        <div className="py-8 text-center space-y-4">
          <div className="animate-spin rounded-full h-9 w-9 border-2 border-accent border-t-transparent mx-auto" />
          <h1 className="text-[20px] font-bold text-ink">Verifying your email…</h1>
        </div>
      )}

      {status === 'success' && (
        <div className="space-y-5">
          <div className="w-11 h-11 rounded-control bg-success-soft text-success flex items-center justify-center">
            <Check className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-[22px] font-bold text-ink">Email verified</h1>
            <p className="text-[14px] text-ink-muted mt-1.5 leading-relaxed">
              Your email address is verified. You now have full access to PDF and JSON exports.
            </p>
          </div>
          <Button
            variant="primary"
            fullWidth
            onClick={() => navigate(primaryDestination, { replace: true })}
          >
            {primaryLabel}
          </Button>
        </div>
      )}

      {status === 'error' && (
        <div className="space-y-5">
          <div className="w-11 h-11 rounded-control bg-danger-soft text-danger flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-[22px] font-bold text-ink">Verification failed</h1>
            <p className="text-[14px] text-danger mt-1.5 leading-relaxed">{errorMessage}</p>
          </div>
          <Button
            variant="secondary"
            fullWidth
            onClick={() => navigate(primaryDestination, { replace: true })}
          >
            {isAuthenticated ? 'Go to dashboard' : 'Go to sign in'}
          </Button>
        </div>
      )}
    </AuthSplitLayout>
  );
};
