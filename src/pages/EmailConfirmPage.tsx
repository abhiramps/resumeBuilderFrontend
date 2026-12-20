/**
 * Email Confirmation Page
 */

import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AuthSplitLayout } from "../components/Layout/AuthSplitLayout";
import { Button } from "../components/UI/Button";
import { SEO } from "../components/common/SEO";
import { Check } from "lucide-react";

export const EmailConfirmPage: React.FC = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate("/login");
    }, 5000);
    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <AuthSplitLayout singleColumn>
      <SEO title="Email confirmed" noindex />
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
        <Button variant="primary" fullWidth onClick={() => navigate("/login")}>
          Go to sign in
        </Button>
        <p className="text-[13px] text-ink-muted text-center">
          Redirecting automatically in 5 seconds…
        </p>
      </div>
    </AuthSplitLayout>
  );
};
