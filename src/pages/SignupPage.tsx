/**
 * Signup Page
 * Uses unified AuthSplitLayout and design tokens while preserving email verification,
 * signup pause config, OAuth, and terms consent.
 */

import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { AuthSplitLayout } from "../components/Layout/AuthSplitLayout";
import { Button } from "../components/UI/Button";
import { Input } from "../components/UI/Input";
import { InlineAlert } from "../components/UI/InlineAlert";
import { OG_IMAGES, SEO } from "../components/common/SEO";
import { usePublicConfig } from "../hooks/useTemplates";
import { useToast } from "../contexts/ToastContext";

const RESEND_COOLDOWN_SECONDS = 60;

export const SignupPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { data: publicConfig } = usePublicConfig();
  const signupsPaused = publicConfig?.settings?.allow_signups === false;
  const {
    signup,
    loginWithOAuth,
    resendVerificationEmail,
    isLoading,
    error,
    clearError,
    pendingVerificationEmail,
    clearPendingVerification,
  } = useAuth();

  const [resendingEmail, setResendingEmail] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    clearError();
    return () => {
      clearError();
      clearPendingVerification();
    };
  }, [clearError, clearPendingVerification]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const handleOAuthClick = async (provider: "google" | "github") => {
    try {
      await loginWithOAuth(provider);
    } catch {
      // Handled by AuthContext error state
    }
  };

  const handleResendVerification = async () => {
    if (!pendingVerificationEmail || resendingEmail || resendCooldown > 0) return;
    setResendingEmail(true);
    try {
      await resendVerificationEmail(pendingVerificationEmail);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      toast.success(`Verification email resent to ${pendingVerificationEmail}.`);
    } catch (err) {
      toast.fromError(err, { fallbackMessage: "Could not resend verification email." });
    } finally {
      setResendingEmail(false);
    }
  };

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const showVerificationBanner = !!pendingVerificationEmail;

  const handleChange =
    (field: keyof typeof formData) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const handleChangeEmail = () => {
    clearPendingVerification();
    setResendCooldown(0);
    setFormData((prev) => ({ ...prev, email: "", password: "", confirmPassword: "" }));
    setValidationErrors({});
    clearError();
  };

  const handleDismissBanner = () => {
    clearPendingVerification();
    navigate("/login");
  };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.fullName.trim()) {
      errors.fullName = "Full name is required";
    }
    if (!formData.email.trim()) {
      errors.email = "Email address is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = "Enter a valid email address";
    }
    if (!formData.password) {
      errors.password = "Password is required";
    } else if (formData.password.length < 8) {
      errors.password = "Password must be at least 8 characters";
    }
    if (!formData.confirmPassword) {
      errors.confirmPassword = "Please confirm your password";
    } else if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }
    if (!acceptedTerms) {
      errors.terms = "You must agree to the Terms of service and Privacy policy";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    try {
      await signup(formData.email, formData.password, formData.fullName);
    } catch {
      // Handled by AuthContext
    }
  };

  return (
    <AuthSplitLayout>
      <SEO
        title="Sign Up for Free"
        description="Create your free ResumeBuildr account to build ATS-friendly resumes with real-time preview and watermark-free PDF export. No credit card required."
        path="/signup"
        image={OG_IMAGES.auth}
        imageAlt="Create your ResumeBuildr account"
      />

      <div>
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-ink">
          Create your account
        </h1>
        <p className="text-[14px] sm:text-[15px] text-ink-muted mt-1.5">
          Start building clear, ATS-friendly resumes for free.
        </p>
      </div>

      {showVerificationBanner && pendingVerificationEmail ? (
        <div className="mt-6 rounded-card bg-accent-soft border border-accent/25 p-5 space-y-4">
          <div>
            <p className="text-[15px] font-bold text-ink">Check your inbox to verify your email</p>
            <p className="text-[13.5px] text-ink-muted mt-1.5 leading-relaxed">
              We sent a verification link to{" "}
              <strong className="text-ink">{pendingVerificationEmail}</strong>. Open the link to
              activate your account.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="primary"
              size="sm"
              loading={resendingEmail}
              disabled={resendCooldown > 0}
              onClick={() => void handleResendVerification()}
            >
              {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend email"}
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={handleDismissBanner}>
              Go to sign in
            </Button>
            <button
              type="button"
              onClick={handleChangeEmail}
              className="inline-flex items-center min-h-[38px] text-[13px] font-semibold text-accent hover:underline px-1.5"
            >
              Use another email
            </button>
          </div>
        </div>
      ) : (
      <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
        {signupsPaused && (
          <InlineAlert
            variant="warning"
            message="New account registrations are temporarily paused. Please check back later."
          />
        )}

        {error && (
          <InlineAlert variant="error" message={error} onDismiss={clearError} />
        )}

        <Input
          id="fullName"
          label="Full name"
          type="text"
          autoComplete="name"
          value={formData.fullName}
          onChange={handleChange("fullName")}
          placeholder="Maya Nair"
          error={validationErrors.fullName}
          disabled={isLoading || signupsPaused}
        />

        <Input
          id="email"
          label="Email address"
          type="email"
          autoComplete="email"
          value={formData.email}
          onChange={handleChange("email")}
          placeholder="you@example.com"
          error={validationErrors.email}
          disabled={isLoading || signupsPaused}
        />

        <Input
          id="password"
          label="Password"
          type="password"
          passwordToggle
          autoComplete="new-password"
          value={formData.password}
          onChange={handleChange("password")}
          placeholder="At least 8 characters"
          error={validationErrors.password}
          disabled={isLoading || signupsPaused}
        />

        <Input
          id="confirmPassword"
          label="Confirm password"
          type="password"
          passwordToggle
          autoComplete="new-password"
          value={formData.confirmPassword}
          onChange={handleChange("confirmPassword")}
          placeholder="Re-enter password"
          error={validationErrors.confirmPassword}
          disabled={isLoading || signupsPaused}
        />

        <div>
          <label
            htmlFor="terms"
            className="flex items-start gap-2.5 text-[13px] text-ink-muted cursor-pointer pt-1"
          >
            <input
              id="terms"
              name="terms"
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => {
                setAcceptedTerms(e.target.checked);
                if (e.target.checked && validationErrors.terms) {
                  setValidationErrors((prev) => {
                    const next = { ...prev };
                    delete next.terms;
                    return next;
                  });
                }
              }}
              disabled={isLoading || signupsPaused}
              className="h-4 w-4 mt-0.5 rounded border-border-ui-strong text-accent focus:ring-accent"
              required
            />
            <span>
              I agree to the{" "}
              <Link
                to="/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-accent hover:underline"
              >
                Terms of service
              </Link>{" "}
              and{" "}
              <Link
                to="/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-accent hover:underline"
              >
                Privacy policy
              </Link>
              .
            </span>
          </label>
          {validationErrors.terms && (
            <p role="alert" className="mt-1.5 text-[12px] font-medium text-danger">
              {validationErrors.terms}
            </p>
          )}
        </div>

        <Button
          type="submit"
          variant="primary"
          fullWidth
          loading={isLoading}
          disabled={signupsPaused}
        >
          Create account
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
            onClick={() => void handleOAuthClick("google")}
            disabled={isLoading || signupsPaused}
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
            onClick={() => void handleOAuthClick("github")}
            disabled={isLoading || signupsPaused}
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
      )}

      <p className="mt-6 text-[14px]">
        <Link
          to="/login"
          className="inline-flex items-center min-h-[40px] font-semibold text-accent hover:underline"
        >
          Already have an account? Sign in →
        </Link>
      </p>
    </AuthSplitLayout>
  );
};
