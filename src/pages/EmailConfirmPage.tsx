/**
 * Email Confirmation Page
 */

import React, { useEffect, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AuthSplitLayout } from "../components/Layout/AuthSplitLayout";
import { Button } from "../components/UI/Button";
import { SEO } from "../components/common/SEO";
import { AlertCircle, Check } from "lucide-react";

export const EmailConfirmPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const urlError = useMemo(() => {
    const searchParams = new URLSearchParams(location.search);
    const hashParams = new URLSearchParams(location.hash.replace(/^#/, ""));
    const err = hashParams.get("error") || searchParams.get("error");
    const code = hashParams.get("error_code") || searchParams.get("error_code");
    const desc =
      hashParams.get("error_description") || searchParams.get("error_description");
    if (!err && !code) return null;
    if (code === "otp_expired") {
      return "This confirmation link has expired or was already used. Sign in or request a new verification email.";
    }
    return desc
      ? desc.replace(/\+/g, " ")
      : "This confirmation link is invalid or has expired.";
  }, [location.hash, location.search]);

  useEffect(() => {
    if (urlError) return;
    const timer = window.setTimeout(() => {
      navigate("/login", { replace: true });
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [navigate, urlError]);

  return (
    <AuthSplitLayout singleColumn>
      <SEO title={urlError ? "Confirmation link expired" : "Email confirmed"} noindex />
      {urlError ? (
        <div className="space-y-5">
          <div className="w-11 h-11 rounded-control bg-danger-soft text-danger flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-[22px] font-bold text-ink">Confirmation failed</h1>
            <p className="text-[14px] text-ink-muted mt-1.5 leading-relaxed">
              {urlError}
            </p>
          </div>
          <Button
            variant="primary"
            fullWidth
            onClick={() => navigate("/login", { replace: true })}
          >
            Go to sign in
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="w-11 h-11 rounded-control bg-success-soft text-success flex items-center justify-center">
            <Check className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-[22px] font-bold text-ink">Email confirmed</h1>
            <p className="text-[14px] text-ink-muted mt-1.5 leading-relaxed">
              Your email address has been verified. You can now sign in to your account.
            </p>
          </div>
          <Button
            variant="primary"
            fullWidth
            onClick={() => navigate("/login", { replace: true })}
          >
            Go to sign in
          </Button>
          <p className="text-[13px] text-ink-muted text-center">
            Redirecting automatically in 5 seconds…
          </p>
        </div>
      )}
    </AuthSplitLayout>
  );
};
