import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { OG_IMAGES, SEO } from "../components/common/SEO";
import { BrandMark } from "../components/UI/BrandMark";

export const PrivacyPolicyPage: React.FC = () => {
  return (
    <div className="min-h-[100dvh] bg-canvas text-ink">
      <SEO
        title="Privacy Policy"
        description="Read the ResumeBuildr privacy policy to learn how we protect your resume data and personal information."
        path="/privacy-policy"
        image={OG_IMAGES.auth}
        imageAlt="ResumeBuildr Privacy Policy"
        useCompanyTitle={true}
      />

      <header className="sticky top-0 z-20 h-16 bg-surface border-b border-border-ui">
        <div className="max-w-3xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between">
          <Link to="/" aria-label="ResumeBuildr Home">
            <BrandMark size="md" />
          </Link>
          <div className="flex items-center gap-4">
            <Link
              to="/terms"
              className="text-[13px] font-medium text-ink-muted hover:text-ink transition-colors"
            >
              Terms of service
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-accent hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to home</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <article className="bg-surface rounded-card border border-border-ui p-6 sm:p-10 space-y-6">
          <div className="border-b border-border-ui pb-6">
            <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-ink">
              Privacy policy
            </h1>
            <p className="text-[14px] text-ink-muted mt-1.5">
              Last updated: December 7, 2025
            </p>
          </div>

          <div className="space-y-5 text-[15px] leading-relaxed text-ink-muted">
            <p>
              At ResumeBuildr, we take your privacy seriously. This Privacy Policy explains how we collect, use, and safeguard your information when you use our resume building service.
            </p>

            <section className="space-y-2">
              <h2 className="text-[18px] font-bold text-ink">1. Information we collect</h2>
              <p>We collect information you provide directly when you create an account, build or edit a resume, or contact support—including your name, email address, and resume details.</p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[18px] font-bold text-ink">2. How we use your information</h2>
              <ul className="list-disc pl-5 space-y-1">
                <li>Provide, operate, and maintain your resume workspace</li>
                <li>Save your drafts, version history, and exported PDFs</li>
                <li>Communicate account verification and password reset emails</li>
                <li>Improve product reliability without collecting resume text for analytics</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-[18px] font-bold text-ink">3. Data security</h2>
              <p>
                We implement appropriate technical and organizational measures to protect your personal information against unauthorized access, alteration, or loss.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[18px] font-bold text-ink">4. Sharing your information</h2>
              <p>
                We do not sell or trade your personal information. Your resumes remain private unless you explicitly generate a public share link.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[18px] font-bold text-ink">5. Your data rights</h2>
              <p>
                You can export your resumes as JSON or PDF, revoke public links, or delete your account at any time.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[18px] font-bold text-ink">6. Contact us</h2>
              <p>
                Questions about this Privacy Policy? Contact us at{" "}
                <a
                  href="mailto:abhiramps776@gmail.com"
                  className="font-semibold text-accent hover:underline"
                >
                  abhiramps776@gmail.com
                </a>
                .
              </p>
            </section>
          </div>
        </article>
      </main>
    </div>
  );
};
