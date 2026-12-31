/**
 * Email Confirmation Page
 *
 * Supports three flows:
 * 1. Scanner-safe token_hash mode (?token_hash=...&type=email|signup|email_change):
 *    Requires an explicit user click so email security scanners cannot prefetch
 *    and burn the one-time token on GET.
 * 2. URL error mode (?error=... or #error=...):
 *    Displays the error alongside an inline resend verification email form.
 * 3. Legacy direct-redirect mode (no token_hash, no error):
 *    Routes authenticated users to /dashboard and unauthenticated users to /login?verified=1.
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AuthSplitLayout } from "../components/Layout/AuthSplitLayout";
import { Button } from "../components/UI/Button";
import { Input } from "../components/UI/Input";
import { InlineAlert } from "../components/UI/InlineAlert";
import { SEO } from "../components/common/SEO";
import { API_CONFIG } from "../config/api.config";
import { apiClient } from "../utils/axios";
import { presentError } from "../utils/errorMessages";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { AlertCircle, Check, MailCheck } from "lucide-react";

type VerifyType = "email" | "signup" | "email_change";

const ALLOWED_VERIFY_TYPES = new Set<VerifyType>(["email", "signup", "email_change"]);
const RESEND_COOLDOWN_SECONDS = 60;

export const EmailConfirmPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { isAuthenticated, isInitializing, resendVerificationEmail } = useAuth();
  const redirectTimerRef = useRef<number | null>(null);

  const { tokenHash, verifyType, urlError } = useMemo(() => {
    const searchParams = new URLSearchParams(location.search);
    const hashParams = new URLSearchParams(location.hash.replace(/^#/, ""));

    const err = hashParams.get("error") || searchParams.get("error");
    const code = hashParams.get("error_code") || searchParams.get("error_code");
    const desc =
      hashParams.get("error_description") || searchParams.get("error_description");

    let parsedError: string | null = null;
    if (err || code) {
      if (code === "otp_expired") {
        parsedError =
          "This confirmation link has expired or was already used. Request a fresh verification email below.";
      } else {
        parsedError = desc
          ? desc.replace(/\+/g, " ")
          : "This confirmation link is invalid or has expired.";
      }
    }

    const rawTokenHash = searchParams.get("token_hash")?.trim() || null;
    const rawType = searchParams.get("type") as VerifyType | null;
    const safeType: VerifyType =
      rawType && ALLOWED_VERIFY_TYPES.has(rawType) ? rawType : "email";

    return {
      tokenHash: rawTokenHash,
      verifyType: safeType,
      urlError: parsedError,
    };
  }, [location.hash, location.search]);

  const [pendingTokenHash, setPendingTokenHash] = useState<string | null>(tokenHash);
  const [status, setStatus] = useState<"ready" | "verifying" | "success" | "error">(
    urlError ? "error" : tokenHash ? "ready" : "success"
  );
  const [errorMessage, setErrorMessage] = useState<string>(urlError || "");

  // Inline resend state for expired/invalid links
  const [resendEmail, setResendEmail] = useState("");
  const [resendEmailError, setResendEmailError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendSentTo, setResendSentTo] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  // Auto-redirect only after confirmed success (legacy redirect or post-button verification)
  useEffect(() => {
    if (status !== "success") return;
    if (!tokenHash && isInitializing) return;

    const destination = isAuthenticated ? "/dashboard" : "/login?verified=1";
    redirectTimerRef.current = window.setTimeout(() => {
      navigate(destination, { replace: true });
    }, 3000);

    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
        redirectTimerRef.current = null;
      }
    };
  }, [status, tokenHash, isAuthenticated, isInitializing, navigate]);

  const handleConfirmClick = async () => {
    if (!pendingTokenHash || status === "verifying") return;
    setStatus("verifying");
    setErrorMessage("");

    try {
      await apiClient.post(API_CONFIG.ENDPOINTS.AUTH.VERIFY, {
        token: pendingTokenHash,
        type: verifyType,
      });
      window.history.replaceState({}, "", "/auth/confirm");
      setPendingTokenHash(null);
      setStatus("success");
    } catch (err) {
      const presented = presentError(err, {
        fallbackMessage:
          "This confirmation link is invalid or has expired. Request a new verification email below.",
      });
      setStatus("error");
      setErrorMessage(presented.message);
    }
  };

  const handleResendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = resendEmail.trim();
    if (!trimmed) {
      setResendEmailError("Email address is required");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setResendEmailError("Enter a valid email address");
      return;
    }
    if (resending || resendCooldown > 0) return;

    setResendEmailError(null);
    setResending(true);
    try {
      await resendVerificationEmail(trimmed);
      setResendSentTo(trimmed);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      toast.success(`Verification email sent to ${trimmed}.`);
    } catch (err) {
      toast.fromError(err, { fallbackMessage: "Could not resend verification email." });
    } finally {
      setResending(false);
    }
  };

  const successDestination = isAuthenticated ? "/dashboard" : "/login?verified=1";
  const successLabel = isAuthenticated ? "Continue to dashboard" : "Go to sign in";

  return (
    <AuthSplitLayout singleColumn>
      <SEO
        title={
          status === "error"
            ? "Confirmation link expired"
            : status === "ready" || status === "verifying"
              ? "Confirm your email"
              : "Email confirmed"
        }
        noindex
      />

      {(status === "ready" || status === "verifying") && (
        <div className="space-y-5">
          <div className="w-11 h-11 rounded-control bg-accent-soft text-accent flex items-center justify-center">
            <MailCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-[22px] font-bold text-ink">Confirm your email address</h1>
            <p className="text-[14px] text-ink-muted mt-1.5 leading-relaxed">
              Click the button below to finish verifying your ResumeBuildr email address.
            </p>
          </div>
          <Button
            type="button"
            variant="primary"
            fullWidth
            loading={status === "verifying"}
            onClick={() => void handleConfirmClick()}
          >
            {status === "verifying" ? "Verifying…" : "Verify my email"}
          </Button>
          <p className="text-[13px] text-ink-muted text-center">
            <Link to="/login" className="font-semibold text-accent hover:underline">
              Back to sign in
            </Link>
          </p>
        </div>
      )}

      {status === "error" && (
        <div className="space-y-5">
          <div className="w-11 h-11 rounded-control bg-danger-soft text-danger flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-[22px] font-bold text-ink">Confirmation failed</h1>
            <p className="text-[14px] text-ink-muted mt-1.5 leading-relaxed">
              {errorMessage}
            </p>
          </div>

          {resendSentTo && (
            <InlineAlert
              variant="success"
              message={`A fresh verification link was sent to ${resendSentTo}. Check your inbox.`}
              onDismiss={() => setResendSentTo(null)}
            />
          )}

          <form
            onSubmit={handleResendSubmit}
            className="space-y-3 pt-2 border-t border-border-ui"
            noValidate
          >
            <Input
              id="resend-email"
              label="Need a new verification link?"
              type="email"
              autoComplete="email"
              value={resendEmail}
              onChange={(e) => {
                setResendEmail(e.target.value);
                if (resendEmailError) setResendEmailError(null);
              }}
              placeholder="you@example.com"
              error={resendEmailError || undefined}
              disabled={resending}
            />
            <Button
              type="submit"
              variant="primary"
              fullWidth
              loading={resending}
              disabled={resendCooldown > 0}
            >
              {resendCooldown > 0
                ? `Resend in ${resendCooldown}s`
                : "Resend verification email"}
            </Button>
          </form>

          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={() => navigate("/login", { replace: true })}
          >
            Go to sign in
          </Button>
        </div>
      )}

      {status === "success" && (
        <div className="space-y-5">
          <div className="w-11 h-11 rounded-control bg-success-soft text-success flex items-center justify-center">
            <Check className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-[22px] font-bold text-ink">Email verified</h1>
            <p className="text-[14px] text-ink-muted mt-1.5 leading-relaxed">
              {isAuthenticated
                ? "Your email address has been verified. Redirecting you to your dashboard…"
                : "Your email address has been verified. You can now sign in to your account."}
            </p>
          </div>
          <Button
            type="button"
            variant="primary"
            fullWidth
            onClick={() => navigate(successDestination, { replace: true })}
          >
            {successLabel}
          </Button>
          <p className="text-[13px] text-ink-muted text-center">
            Redirecting automatically in 3 seconds…
          </p>
        </div>
      )}
    </AuthSplitLayout>
  );
};
