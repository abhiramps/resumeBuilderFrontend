

import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { AuthSplitLayout } from '../components/Layout/AuthSplitLayout';
import { SEO } from '../components/common/SEO';

export const OAuthCallbackPage: React.FC = () => {
    const navigate = useNavigate();
    const { isAuthenticated, error } = useAuth();

    useEffect(() => {
        if (isAuthenticated) {
            navigate('/dashboard', { replace: true });
        }
    }, [isAuthenticated, navigate]);

    useEffect(() => {
        const timer = setTimeout(() => {
            if (!isAuthenticated) {
                console.error("OAuth callback timeout");
                navigate('/login?error=timeout');
            }
        }, 10000);

        return () => clearTimeout(timer);
    }, [isAuthenticated, navigate]);

    return (
        <AuthSplitLayout singleColumn>
            <SEO title="Signing in" noindex />
            <div className="py-4 text-center space-y-4">
                <div className="animate-spin rounded-full h-11 w-11 border-2 border-accent border-t-transparent mx-auto" />
                <div>
                    <h1 className="text-[20px] font-bold tracking-tight text-ink">
                        Completing sign-in…
                    </h1>
                    <p className="mt-1.5 text-[14px] text-ink-muted">
                        Please wait while we verify your account.
                    </p>
                </div>
                {error && (
                    <div
                        role="alert"
                        className="rounded-control bg-danger-soft border border-danger/25 px-4 py-3 text-[13px] font-medium text-danger text-left"
                    >
                        {error}
                    </div>
                )}
            </div>
        </AuthSplitLayout>
    );
};
