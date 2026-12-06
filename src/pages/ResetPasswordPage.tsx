/**
 * Reset Password Page
 * Page to handle setting a new password after using the reset link
 */

import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { clearAuthToken } from '../utils/axios';
import { Button } from '../components/UI/Button';
import { Input } from '../components/UI/Input';
import { SEO } from '../components/common/SEO';

export const ResetPasswordPage: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isCheckingSession, setIsCheckingSession] = useState(true);
    const [hasRecoverySession, setHasRecoverySession] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        let mounted = true;
        const hasRecoveryHash =
            location.hash.includes('type=recovery') ||
            new URLSearchParams(location.search).has('code');

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((event, session) => {
            if (!mounted) return;
            if ((event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') && session) {
                setHasRecoverySession(true);
                setIsCheckingSession(false);
            }
        });

        const checkSession = async () => {
            const {
                data: { session },
            } = await supabase.auth.getSession();
            if (!mounted) return;
            if (session) {
                setHasRecoverySession(true);
                setIsCheckingSession(false);
            } else if (!hasRecoveryHash) {
                setHasRecoverySession(false);
                setIsCheckingSession(false);
            } else {
                // Give Supabase a short window to finish exchanging the recovery token
                setTimeout(async () => {
                    if (!mounted) return;
                    const { data } = await supabase.auth.getSession();
                    if (mounted) {
                        setHasRecoverySession(!!data.session);
                        setIsCheckingSession(false);
                    }
                }, 1500);
            }
        };

        checkSession();

        return () => {
            mounted = false;
            subscription.unsubscribe();
        };
    }, [location.hash, location.search]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (password !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (password.length < 8) {
            setError('Password must be at least 8 characters');
            return;
        }

        setIsLoading(true);

        try {
            const { error: updateError } = await supabase.auth.updateUser({
                password: password,
            });

            if (updateError) throw updateError;

            // Sign out the recovery session so the user signs in fresh with the new password
            try {
                await supabase.auth.signOut();
            } catch {
                // Ignore signOut errors after successful password update
            }
            clearAuthToken();

            setSuccess(true);

            // Redirect to login after 3 seconds
            setTimeout(() => {
                navigate('/login', { replace: true });
            }, 3000);
        } catch (err: any) {
            console.error('Reset password error:', err);
            setError(err.message || 'Failed to reset password');
        } finally {
            setIsLoading(false);
        }
    };

    if (isCheckingSession) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <SEO title="Reset Password" noindex />
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
            </div>
        );
    }

    if (!hasRecoverySession && !success) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
                <SEO title="Reset Password" noindex />
                <div className="max-w-md w-full space-y-6 bg-white p-8 rounded-lg shadow-md text-center">
                    <h2 className="text-2xl font-bold text-gray-900">
                        Invalid or Expired Reset Link
                    </h2>
                    <p className="text-sm text-gray-600">
                        This password reset link is invalid or has expired. Please request a new one.
                    </p>
                    <Link
                        to="/forgot-password"
                        className="inline-block font-medium text-blue-600 hover:text-blue-500"
                    >
                        Request a new reset link
                    </Link>
                </div>
            </div>
        );
    }

    if (success) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
                <SEO title="Reset Password" noindex />
                <div className="max-w-md w-full space-y-8">
                    <div>
                        <h2 className="mt-6 text-center text-3xl font-bold text-gray-900">
                            Password Reset Successful
                        </h2>
                        <div className="mt-4 rounded-md bg-green-50 p-4">
                            <div className="flex">
                                <div className="ml-3">
                                    <p className="text-sm font-medium text-green-800">
                                        Your password has been successfully updated.
                                    </p>
                                    <p className="mt-2 text-sm text-green-700">
                                        Redirecting to login page...
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="mt-6 text-center">
                            <Link to="/login" className="font-medium text-blue-600 hover:text-blue-500">
                                Go to Login
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <SEO title="Reset Password" noindex />
            <div className="max-w-md w-full space-y-8">
                <div>
                    <h2 className="mt-6 text-center text-3xl font-bold text-gray-900">
                        Set New Password
                    </h2>
                    <p className="mt-2 text-center text-sm text-gray-600">
                        Please enter your new password below.
                    </p>
                </div>

                <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
                    {error && (
                        <div className="rounded-md bg-red-50 p-4">
                            <div className="ml-3">
                                <h3 className="text-sm font-medium text-red-800">{error}</h3>
                            </div>
                        </div>
                    )}

                    <div className="space-y-4">
                        <div>
                            <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                                New Password
                            </label>
                            <Input
                                id="password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                className="mt-1"
                                disabled={isLoading}
                                required
                            />
                        </div>

                        <div>
                            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                                Confirm New Password
                            </label>
                            <Input
                                id="confirmPassword"
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="••••••••"
                                className="mt-1"
                                disabled={isLoading}
                                required
                            />
                        </div>
                    </div>

                    <Button
                        type="submit"
                        variant="primary"
                        className="w-full"
                        disabled={isLoading}
                    >
                        {isLoading ? 'Updating...' : 'Update Password'}
                    </Button>
                </form>
            </div>
        </div>
    );
};
