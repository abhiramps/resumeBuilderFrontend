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
import { SEO } from "../components/common/SEO";
import { usePublicConfig } from "../hooks/useTemplates";
import { useToast } from "../contexts/ToastContext";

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

  useEffect(() => {
    clearError();
    return () => clearError();
  }, [clearError]);

  const handleOAuthClick = async (provider: "google" | "github") => {
    try {
      await loginWithOAuth(provider);
    } catch {
      // Handled by AuthContext error state
    }
  };

  const handleResendVerification = async () => {
    if (!pendingVerificationEmail || resendingEmail) return;
    setResendingEmail(true);
    try {
      await resendVerificationEmail(pendingVerificationEmail);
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
    setFormData((prev) => ({ ...prev, email: "", confirmPassword: "" }));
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
        title="Create an account"
        description="Create your free ResumeBuildr account to build ATS-friendly resumes."
      />

      <div>
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-ink">
          Create your account
        </h1>
        <p className="text-[14px] sm:text-[15px] text-ink-muted mt-1.5">
          Start building clear, ATS-friendly resumes for free.
        </p>
      </div>

      {showVerificationBanner && pendingVerificationEmail && (
        <div className="mt-6 rounded-card bg-accent-soft border border-accent/25 p-4 space-y-3">
          <div>
            <p className="text-[14px] font-bold text-ink">Check your inbox to verify your email</p>
            <p className="text-[13px] text-ink-muted mt-1 leading-relaxed">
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
              onClick={() => void handleResendVerification()}
            >
              Resend email
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={handleDismissBanner}>
              Go to sign in
            </Button>
            <button
              type="button"
              onClick={handleChangeEmail}
              className="text-[12.5px] font-semibold text-accent hover:underline px-1"
            >
              Use another email
            </button>
          </div>
        </div>
      )}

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
              <Link to="/terms" className="font-semibold text-accent hover:underline">
                Terms of service
              </Link>{" "}
              and{" "}
              <Link to="/privacy-policy" className="font-semibold text-accent hover:underline">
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

        <div className="grid grid-cols-2 gap-3 pt-1">
          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={() => void handleOAuthClick("google")}
            disabled={isLoading || signupsPaused}
          >
            Google
          </Button>
          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={() => void handleOAuthClick("github")}
            disabled={isLoading || signupsPaused}
          >
            GitHub
          </Button>
        </div>
      </form>

      <p className="mt-7 text-[14px]">
        <Link to="/login" className="font-semibold text-accent hover:underline">
          Already have an account? Sign in →
        </Link>
      </p>
    </AuthSplitLayout>
  );
};
