import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { OG_IMAGES, SEO } from "../components/common/SEO";
import { BrandMark } from "../components/UI/BrandMark";

export const TermsPage: React.FC = () => {
  return (
    <div className="min-h-[100dvh] bg-canvas text-ink">
      <SEO
        title="Terms of Service"
        description="Read the ResumeBuildr terms of service governing your use of our free ATS resume builder."
        path="/terms"
        image={OG_IMAGES.auth}
        imageAlt="ResumeBuildr Terms of Service"
        useCompanyTitle={true}
      />

      <header className="sticky top-0 z-20 h-16 bg-surface border-b border-border-ui">
        <div className="max-w-3xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between">
          <Link to="/" aria-label="ResumeBuildr Home">
            <BrandMark size="md" />
          </Link>
          <div className="flex items-center gap-4">
            <Link
              to="/privacy-policy"
              className="text-[13px] font-medium text-ink-muted hover:text-ink transition-colors"
            >
              Privacy policy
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
              Terms of service
            </h1>
            <p className="text-[14px] text-ink-muted mt-1.5">
              Last updated: December 7, 2025
            </p>
          </div>

          <div className="space-y-5 text-[15px] leading-relaxed text-ink-muted">
            <p>
              Please read these Terms of Service (&ldquo;Terms&rdquo;) carefully before using ResumeBuildr
              (the &ldquo;Service&rdquo;) operated by ResumeBuildr (&ldquo;us&rdquo;, &ldquo;we&rdquo;, or &ldquo;our&rdquo;).
            </p>

            <section className="space-y-2">
              <h2 className="text-[18px] font-bold text-ink">1. Acceptance of terms</h2>
              <p>
                By accessing and using the Service, you accept and agree to be bound by the terms and provisions of this agreement.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[18px] font-bold text-ink">2. Description of service</h2>
              <p>
                ResumeBuildr provides tools to create, edit, and export resumes. The Service is currently provided free of charge, though we reserve the right to introduce optional paid features in the future.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[18px] font-bold text-ink">3. User accounts</h2>
              <p>
                To access certain features of the Service, you may register for an account. You are responsible for safeguarding your password and for any activities or actions under your account.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[18px] font-bold text-ink">4. Content ownership and rights</h2>
              <p>
                You retain all rights to the resumes you create using our Service. By using the Service, you grant us a limited license to store and process your content solely to provide the Service to you. We do not claim ownership over your content.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[18px] font-bold text-ink">5. Acceptable use</h2>
              <p>
                You agree not to use the Service to create illegal or abusive content, or to interfere with or disrupt the Service or its connected infrastructure.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[18px] font-bold text-ink">6. Disclaimer of warranties</h2>
              <p>
                The Service is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without warranties of any kind.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[18px] font-bold text-ink">7. Limitation of liability</h2>
              <p>
                In no event shall ResumeBuildr be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of or inability to use the Service.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-[18px] font-bold text-ink">8. Contact us</h2>
              <p>
                Questions about these Terms? Contact us at{" "}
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
