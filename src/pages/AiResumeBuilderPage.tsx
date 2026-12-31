import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Cpu,
  Download,
  History,
  MousePointerClick,
  ScanText,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { PublicLayout } from "../components/Layout/PublicLayout";
import { OG_IMAGES, SEO, SITE_URL } from "../components/common/SEO";
import { useAuth } from "../contexts/AuthContext";
import { buildBreadcrumbSchema, buildFaqSchema } from "../seo/catalog";

const AI_BUILDER_FAQS = [
  {
    id: "ai-builder-how",
    question: "How does ResumeBuildr convert an existing PDF or DOCX resume?",
    answer:
      "Upload a PDF, DOCX, TXT, or JSON resume—or paste raw text. Our AI parser untangles multi-column layouts, extracts work experience, dates, skills, education, and projects, and shows a confidence review screen so you can verify or remap any field before saving.",
  },
  {
    id: "ai-builder-rewrite",
    question: "Does the AI fabricate fake experience or alter my voice?",
    answer:
      "Never. ResumeBuildr uses AI to structure your real career history cleanly and surface actionable ATS improvements—you approve every section and can edit directly on the live A4 canvas with full Undo/Redo.",
  },
  {
    id: "ai-builder-pdf",
    question: "Will my exported PDF look identical to the live preview?",
    answer:
      "Yes. Our server-side Chromium PDF engine renders exact A4 pagination, margins, and fonts with zero watermarks.",
  },
];

export const AiResumeBuilderPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const ctaTo = isAuthenticated ? "/dashboard" : "/signup";

  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "AI Resume Builder", path: "/ai-resume-builder" },
  ];

  const structuredData = [
    buildBreadcrumbSchema(breadcrumbs),
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "ResumeBuildr AI Resume Builder",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: `${SITE_URL}/ai-resume-builder`,
      image: OG_IMAGES.home,
      description:
        "Convert any PDF or DOCX resume into an ATS-optimized layout with AI parsing, live A4 canvas editing, version history, and watermark-free PDF export.",
      offers: {
        "@type": "AggregateOffer",
        lowPrice: "0",
        highPrice: "9",
        priceCurrency: "USD",
        offerCount: "3",
      },
    },
    buildFaqSchema(AI_BUILDER_FAQS),
  ];

  return (
    <PublicLayout breadcrumbs={breadcrumbs}>
      <SEO
        title="AI Resume Builder & PDF/DOCX Resume Parser"
        description="Turn any messy PDF or DOCX into an ATS-ready resume in seconds. AI extraction with confidence scores, direct A4 canvas editing, and watermark-free PDF export."
        path="/ai-resume-builder"
        image={OG_IMAGES.home}
        imageAlt="ResumeBuildr AI Resume Builder"
        structuredData={structuredData}
      />

      {/* Hero */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 sm:pt-16 sm:pb-20">
        <div className="max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-soft text-accent text-[12px] font-semibold">
            <Cpu className="w-3.5 h-3.5" />
            <span>AI-Powered Import · Live A4 Canvas · Exact Chromium PDF</span>
          </div>
          <h1 className="text-[32px] sm:text-[46px] font-bold tracking-tight text-ink leading-[1.1]">
            The AI resume builder that keeps you in complete control
          </h1>
          <p className="text-[15.5px] sm:text-[18px] text-ink-muted leading-relaxed">
            Skip manual copy-pasting from Word or broken PDFs. Upload your existing resume, let AI
            structure every role, date, and skill with transparent confidence badges, edit directly
            on a live A4 canvas, and export a watermark-free PDF ready for any ATS.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to={ctaTo}
              className="inline-flex items-center gap-2 px-6 min-h-[48px] rounded-control bg-accent text-white text-[15px] font-semibold hover:bg-accent-hover transition-colors"
            >
              <span>{isAuthenticated ? "Open my workspace" : "Start building free"}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/resume-templates"
              className="inline-flex items-center gap-2 px-5 min-h-[48px] rounded-control bg-surface text-ink border border-border-ui hover:border-border-ui-strong text-[14.5px] font-semibold transition-colors"
            >
              Browse ATS templates
            </Link>
          </div>
        </div>

        {/* Pipeline Cards */}
        <div className="mt-12 grid md:grid-cols-3 gap-5">
          {[
            {
              icon: Upload,
              step: "01",
              title: "Upload PDF, DOCX, TXT, or JSON",
              desc: "Drop an existing resume or paste raw text. Layout-aware AI parsing detects single- and multi-column sections automatically.",
            },
            {
              icon: ScanText,
              step: "02",
              title: "Review Match Score & Remap",
              desc: "Inspect extracted contact details, roles, dates, skills, and projects side-by-side before saving to your workspace.",
            },
            {
              icon: MousePointerClick,
              step: "03",
              title: "Edit Inline & Export A4 PDF",
              desc: "Click directly on the A4 preview to polish copy, verify ATS checks, save a version snapshot, and export exact PDFs.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="bg-surface border border-border-ui rounded-card p-6 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-control bg-accent-soft text-accent flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[12px] font-bold tracking-widest text-ink-muted">
                    STEP {item.step}
                  </span>
                </div>
                <h2 className="text-[18px] font-bold text-ink">{item.title}</h2>
                <p className="text-[14px] text-ink-muted leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Capabilities Grid */}
      <section className="bg-surface border-y border-border-ui py-14 sm:py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-[26px] sm:text-[32px] font-bold text-ink mb-8">
            Why engineers &amp; professionals choose ResumeBuildr AI
          </h2>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                icon: Sparkles,
                title: "Accurate multi-column extraction",
                desc: "Untangles tricky two-column PDFs and normalizes employment dates without scrambling bullet points.",
              },
              {
                icon: ShieldCheck,
                title: "Transparent ATS scoring",
                desc: "Combines instant deterministic formatting guardrails with optional AI job-description keyword matching.",
              },
              {
                icon: History,
                title: "Role-specific version history",
                desc: "Maintain tailored resume snapshots for different roles and roll back any change with automatic safety backups.",
              },
              {
                icon: Download,
                title: "Exact A4 Chromium PDF export",
                desc: "Print-accurate, selectable PDF text with zero watermarks—matching your live canvas pixel for pixel.",
              },
              {
                icon: Check,
                title: "Portable JSON ownership",
                desc: "Export your complete structured resume as JSON anytime so you are never locked into a proprietary editor.",
              },
              {
                icon: Cpu,
                title: "Instant template switching",
                desc: "Switch across Professional, Modern, Classic, Minimal, Academic, and Technical layouts without losing a single word.",
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="bg-canvas border border-border-ui rounded-card p-5 space-y-2.5"
                >
                  <div className="w-9 h-9 rounded-control bg-accent-soft text-accent flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-[16px] font-bold text-ink">{feat.title}</h3>
                  <p className="text-[13.5px] text-ink-muted leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ + CTA */}
      <section className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <h2 className="text-[24px] sm:text-[30px] font-bold text-ink text-center mb-8">
          AI Resume Builder FAQ
        </h2>
        <div className="space-y-4">
          {AI_BUILDER_FAQS.map((faq) => (
            <div
              key={faq.id}
              className="bg-surface border border-border-ui rounded-card p-5 space-y-1.5"
            >
              <h3 className="text-[15.5px] font-bold text-ink">{faq.question}</h3>
              <p className="text-[14px] text-ink-muted leading-relaxed">{faq.answer}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 rounded-hero bg-ink text-white p-8 sm:p-10 text-center space-y-4">
          <h2 className="text-[24px] sm:text-[30px] font-bold">
            Ready to transform your resume with AI?
          </h2>
          <p className="text-[14.5px] text-white/80 max-w-xl mx-auto">
            Start free with no credit card required—import your existing PDF or DOCX, check your ATS
            score, and download a crisp A4 PDF in minutes.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              to={ctaTo}
              className="inline-flex items-center gap-2 px-6 min-h-[46px] rounded-control bg-surface text-ink text-[14px] font-semibold hover:bg-accent-soft transition-colors"
            >
              <span>Get started free</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/pricing"
              className="inline-flex items-center gap-2 px-5 min-h-[46px] rounded-control border border-white/25 text-white text-[14px] font-semibold hover:bg-white/10 transition-colors"
            >
              Compare Free, Plus &amp; Pro plans
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

export default AiResumeBuilderPage;
