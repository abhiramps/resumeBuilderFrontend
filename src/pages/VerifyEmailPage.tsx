import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { AuthSplitLayout } from '../components/Layout/AuthSplitLayout';
import { Button } from '../components/UI/Button';
import { API_CONFIG } from '../config/api.config';
import { useAuth } from '../contexts/AuthContext';
import { SEO } from '../components/common/SEO';
import { Check, AlertCircle } from 'lucide-react';

export const VerifyEmailPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshAuth } = useAuth();
  const token = searchParams.get('token');

  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setErrorMessage('No verification token provided.');
      return;
    }

    const verifyEmail = async () => {
      try {
        const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.AUTH.VERIFY}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        });

        if (response.ok) {
          setStatus('success');
          await refreshAuth();
        } else {
          const data = await response.json();
          setStatus('error');
          setErrorMessage(
            data.error?.message || 'Verification failed. The link may be invalid or expired.'
          );
        }
      } catch {
        setStatus('error');
        setErrorMessage('Network error. Please try again later.');
      }
    };

    verifyEmail();
  }, [token, refreshAuth]);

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
          <Button variant="primary" fullWidth onClick={() => navigate('/dashboard')}>
            Continue to resumes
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
          <Button variant="secondary" fullWidth onClick={() => navigate('/dashboard')}>
            Go to dashboard
          </Button>
        </div>
      )}
    </AuthSplitLayout>
  );
};
