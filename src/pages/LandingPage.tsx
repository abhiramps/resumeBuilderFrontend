/**
 * Landing Page
 * Calm, authoritative, high-conversion landing page aligned with the ResumeBuildr design system.
 */

import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Download,
  FileText,
  History,
  LayoutGrid,
  Menu,
  Palette,
  Share2,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { SEO, SITE_URL } from "../components/common/SEO";
import { BrandMark } from "../components/UI/BrandMark";
import { Button } from "../components/UI/Button";
import {
  LiveResumeThumbnail,
  getTemplateBackdropColor,
} from "../components/Templates/LiveResumeThumbnail";

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Transparent ATS checks",
    description:
      "Separate contact details from formatting rules with plain-language explanations and one-click Fix links.",
  },
  {
    icon: LayoutGrid,
    title: "Six focused templates",
    description:
      "Compare Professional, Classic, Modern, Minimal, Academic, and Technical layouts using your actual resume content.",
  },
  {
    icon: FileText,
    title: "Outline-first editing",
    description:
      "Edit one section or role at a time without endless scrolling—with keyboard reordering and Undo on removal.",
  },
  {
    icon: Palette,
    title: "Calm layout controls",
    description:
      "Dial in typeface, text size, linked margins, and line spacing while keeping template typography crisp.",
  },
  {
    icon: Download,
    title: "Exact PDF export",
    description:
      "Download unlimited, watermark-free A4 PDFs that match your live preview margin for margin.",
  },
  {
    icon: Upload,
    title: "Import & backup",
    description:
      "Import existing PDF, DOCX, TXT, or JSON resumes and export portable JSON snapshots anytime.",
  },
  {
    icon: History,
    title: "Version history",
    description:
      "Save role-specific snapshots and restore earlier revisions safely whenever you tailor for a new application.",
  },
  {
    icon: Share2,
    title: "Shareable links",
    description:
      "Publish a clean read-only web link for recruiters and revoke public access with one click.",
  },
];

const SHOWCASE_TEMPLATES = [
  { slug: "professional", name: "Professional", subtitle: "Balanced & executive" },
  { slug: "classic", name: "Classic", subtitle: "Traditional serif" },
  { slug: "modern", name: "Modern", subtitle: "Clean contemporary" },
  { slug: "technical", realSlug: "professional-sample-1", name: "Technical", subtitle: "Built for engineering" },
];

export const LandingPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const primaryCtaTo = isAuthenticated ? "/dashboard" : "/signup";
  const primaryCtaLabel = isAuthenticated ? "Open my resumes" : "Start building free";

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "ResumeBuildr - Free ATS Resume Builder",
    url: `${SITE_URL}/`,
    description:
      "Create clear, ATS-friendly resumes for free with real-time preview, transparent formatting checks, version history, and unlimited watermark-free PDF export.",
  };

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <SEO
        title="Free ATS Resume Builder"
        description="Build clear, ATS-friendly resumes for free with outline-first editing, transparent formatting checks, real-time preview, and unlimited watermark-free PDF export."
        path="/"
        structuredData={structuredData}
      />

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 h-16 bg-surface/95 backdrop-blur-md border-b border-border-ui">
        <div className="max-w-[1200px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <Link to="/" aria-label="ResumeBuildr home">
            <BrandMark size="md" />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-[14px] font-semibold text-ink-muted">
            <a href="#features" className="hover:text-ink transition-colors">
              Features
            </a>
            <a href="#templates" className="hover:text-ink transition-colors">
              Templates
            </a>
            <a href="#workflow" className="hover:text-ink transition-colors">
              How it works
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link to="/dashboard">
                <Button variant="primary" size="sm" className="px-5 min-h-[42px]">
                  My resumes
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="secondary" size="sm" className="px-4 min-h-[42px]">
                    Sign in
                  </Button>
                </Link>
                <Link to="/signup">
                  <Button variant="primary" size="sm" className="px-5 min-h-[42px]">
                    Get started free
                  </Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            className="md:hidden w-11 h-11 rounded-control flex items-center justify-center text-ink hover:bg-canvas transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-surface border-b border-border-ui px-4 py-4 space-y-3 shadow-lg">
            <div className="flex flex-col space-y-1">
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-control text-[15px] font-semibold text-ink hover:bg-canvas"
              >
                Features
              </a>
              <a
                href="#templates"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-control text-[15px] font-semibold text-ink hover:bg-canvas"
              >
                Templates
              </a>
              <a
                href="#workflow"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-control text-[15px] font-semibold text-ink hover:bg-canvas"
              >
                How it works
              </a>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-border-ui">
              {isAuthenticated ? (
                <Link to="/dashboard" className="col-span-2">
                  <Button variant="primary" fullWidth>
                    Open my resumes
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/login">
                    <Button variant="secondary" fullWidth>
                      Sign in
                    </Button>
                  </Link>
                  <Link to="/signup">
                    <Button variant="primary" fullWidth>
                      Sign up
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 lg:px-8 pt-12 pb-16 sm:pt-16 sm:pb-24 overflow-x-hidden">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 min-w-0 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-accent-soft text-accent text-[13px] font-semibold">
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>100% free · No watermarks · Exact A4 PDF</span>
            </div>

            <h1 className="text-[36px] sm:text-[48px] font-bold tracking-tight text-ink leading-[1.12]">
              A calm, focused resume builder designed to get you hired.
            </h1>

            <p className="text-[16px] sm:text-[18px] text-ink-muted leading-relaxed max-w-xl">
              Edit one section at a time, compare ATS-friendly templates with your real
              content, check formatting details transparently, and export crisp PDFs
              from desktop or mobile.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to={primaryCtaTo}>
                <Button variant="primary" size="lg" className="px-7">
                  <span>{primaryCtaLabel}</span>
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              {!isAuthenticated && (
                <Link to="/login">
                  <Button variant="secondary" size="lg" className="px-6">
                    Sign in
                  </Button>
                </Link>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-[13px] text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-success stroke-[2.5]" />
                No credit card required
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-success stroke-[2.5]" />
                Import PDF, DOCX & JSON
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-success stroke-[2.5]" />
                Direct inline canvas editing
              </span>
            </div>
          </div>

          {/* Live Rendered Resume Preview Card */}
          <div className="lg:col-span-6">
            <LiveResumeThumbnail
              variant="showcase"
              templateOverride="professional"
              backdropColor="#EEEBFF"
              className="w-full h-[420px] sm:h-[520px] border border-border-ui/70"
            />
          </div>
        </div>
      </section>

      {/* Templates Showcase */}
      <section
        id="templates"
        className="bg-surface border-y border-border-ui py-16 sm:py-20"
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-ink">
                Templates built for clarity
              </h2>
              <p className="text-[15px] text-ink-muted mt-1.5">
                Single-column, clean hierarchy, and readable typography that parse reliably.
              </p>
            </div>
            <Link
              to={isAuthenticated ? "/templates" : "/signup"}
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-accent hover:underline"
            >
              <span>Compare all templates</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {SHOWCASE_TEMPLATES.map((tpl, idx) => {
              const slug = tpl.realSlug || tpl.slug;
              return (
                <div
                  key={tpl.slug}
                  className="relative group bg-surface border border-border-ui rounded-card p-3 hover:border-border-ui-strong hover:shadow-[0_6px_24px_rgba(24,33,57,0.06)] transition-all"
                >
                  <LiveResumeThumbnail
                    templateOverride={slug}
                    backdropColor={getTemplateBackdropColor(slug, idx)}
                    className="w-full h-[220px]"
                  />
                  <div className="pt-3.5 px-1 flex items-center justify-between gap-2">
                    <div>
                      <Link
                        to={isAuthenticated ? "/templates" : "/signup"}
                        className="text-[16px] font-bold text-ink after:absolute after:inset-0 focus-visible:outline-none"
                      >
                        {tpl.name}
                      </Link>
                      <p className="text-[13px] text-ink-muted">{tpl.subtitle}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-accent opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="max-w-2xl mb-12">
          <h2 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-ink">
            Everything you need, without the clutter
          </h2>
          <p className="text-[15px] text-ink-muted mt-2 leading-relaxed">
            Built around real editing workflows so you spend your energy on achievements,
            not wrestling with margins or broken copy-paste.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="bg-surface border border-border-ui rounded-card p-5 space-y-3"
              >
                <div className="w-10 h-10 rounded-control bg-accent-soft text-accent flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-[16px] font-bold text-ink">{feature.title}</h3>
                <p className="text-[14px] text-ink-muted leading-relaxed">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Workflow Banner (matches Dashboard Continue Editing hero card) */}
      <section id="workflow" className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 lg:px-8 pb-20">
        <div className="relative overflow-hidden rounded-hero bg-ink text-white px-7 py-10 sm:px-12 sm:py-14">
          <svg
            className="hidden md:block absolute right-8 top-1/2 -translate-y-1/2 w-[360px] h-[220px] pointer-events-none opacity-65"
            viewBox="0 0 340 200"
            fill="none"
            aria-hidden="true"
          >
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
              <ellipse
                key={i}
                cx={110 + i * 14}
                cy="100"
                rx="82"
                ry="88"
                stroke="#8072DA"
                strokeWidth="1"
                strokeOpacity={0.22 + i * 0.04}
              />
            ))}
          </svg>

          <div className="relative z-10 max-w-xl space-y-4">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-accent-on-dark">
              Ready in minutes
            </p>
            <h2 className="text-[28px] sm:text-[34px] font-bold tracking-tight leading-tight">
              Build your next resume with zero paywalls.
            </h2>
            <p className="text-[15px] text-white/80 leading-relaxed">
              Import an existing resume or start from a clean outline, verify formatting
              checks, and download an exact A4 PDF in seconds.
            </p>
            <div className="pt-2">
              <Link
                to={primaryCtaTo}
                className="inline-flex items-center gap-2 px-6 min-h-[46px] rounded-control bg-surface text-ink text-[15px] font-semibold hover:bg-accent-soft transition-colors"
              >
                <span>{primaryCtaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-surface border-t border-border-ui py-8">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandMark size="sm" />
          <div className="flex items-center gap-6 text-[13px] font-medium text-ink-muted">
            <Link to="/terms" className="hover:text-ink transition-colors">
              Terms of service
            </Link>
            <Link to="/privacy-policy" className="hover:text-ink transition-colors">
              Privacy policy
            </Link>
            <Link to="/login" className="hover:text-ink transition-colors">
              Sign in
            </Link>
          </div>
          <p className="text-[13px] text-ink-muted">
            © {new Date().getFullYear()} ResumeBuildr
          </p>
        </div>
      </footer>
    </div>
  );
};
