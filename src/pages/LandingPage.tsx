/**
 * Landing Page
 * AI-first, futuristic, high-conversion landing page aligned with the ResumeBuildr design system.
 */

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Cpu,
  Download,
  FileCode2,
  History,
  Layers,
  Menu,
  Minus,
  MousePointerClick,
  Palette,
  ScanText,
  Share2,
  ShieldCheck,
  Sparkles,
  Upload,
  Wand2,
  X,
  Zap,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { usePublicConfig } from "../hooks/useTemplates";
import { OG_IMAGES, SEO, SITE_URL } from "../components/common/SEO";
import { BrandMark } from "../components/UI/BrandMark";
import {
  LiveResumeThumbnail,
  getTemplateBackdropColor,
} from "../components/Templates/LiveResumeThumbnail";

type HeroTemplateSlug = "professional" | "modern" | "classic" | "professional-sample-1";
type AiTabKey = "parse" | "enhance" | "ats";
type TemplateFilter = "all" | "executive" | "modern" | "technical";
type FaqCategory = "all" | "ai" | "ats" | "pricing";

const HERO_TEMPLATES: Array<{ slug: HeroTemplateSlug; label: string }> = [
  { slug: "professional", label: "Professional" },
  { slug: "modern", label: "Modern" },
  { slug: "classic", label: "Classic" },
  { slug: "professional-sample-1", label: "Technical" },
];

const METRICS = [
  { value: "PDF · DOCX · JSON", label: "Multi-format AI import" },
  { value: "6+ Layouts", label: "Live-rendered ATS templates" },
  { value: "5/5 Checks", label: "Transparent ATS guardrails" },
  { value: "$0 Forever", label: "Watermark-free A4 PDFs" },
];

const AI_PIPELINE_TABS: Array<{
  key: AiTabKey;
  label: string;
  badge: string;
  title: string;
  description: string;
  highlights: string[];
}> = [
  {
    key: "parse",
    label: "AI Resume Parser",
    badge: "Step 01 · Extraction",
    title: "Turn any messy PDF or DOCX into structured data in seconds.",
    description:
      "Upload an existing resume or paste raw text. Our layout-aware parser detects single- and multi-column sections, extracts roles, dates, skills, and links, and scores parse confidence before you import.",
    highlights: [
      "Circular match-score ring with per-section confidence badges",
      "Remap or exclude any detected section before saving",
      "Zero manual copy-pasting from legacy Word or PDF files",
    ],
  },
  {
    key: "enhance",
    label: "AI-Powered Import",
    badge: "Step 02 · Intelligence",
    title: "Automatic AI structuring with full review before saving.",
    description:
      "Every PDF, DOCX, and pasted resume is enhanced with AI by default to untangle dense layouts, normalize bullet achievements, and cleanly classify sections—while keeping you in full control.",
    highlights: [
      "AI extraction runs automatically by default with layout-aware fallback",
      "Side-by-side parsed vs. raw text inspection for every section",
      "Never overwrites your voice without your explicit approval",
    ],
  },
  {
    key: "ats",
    label: "ATS Guardrails",
    badge: "Step 03 · Verification",
    title: "Plain-English ATS diagnostics with one-click Fix jumps.",
    description:
      "Instead of opaque black-box scores, ResumeBuildr runs real-time checks across contact details, standard section headings, consistent date formatting, and ATS-safe single-column typography.",
    highlights: [
      "Instant 5-point checklist separated into Contact & Formatting",
      "One-click Fix links jump straight to the exact section & field",
      "Custom sections stay ATS-safe without false-positive penalties",
    ],
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    icon: Upload,
    title: "Import or start with the wizard",
    description:
      "Drop an existing PDF, DOCX, TXT, or JSON resume for AI parsing—or launch our 2-step starter wizard with role suggestions.",
  },
  {
    step: "02",
    icon: Wand2,
    title: "Refine with AI & direct canvas edit",
    description:
      "Enhance parsed sections with AI, edit one outline section at a time, or click directly on the live A4 preview to tweak copy inline.",
  },
  {
    step: "03",
    icon: Download,
    title: "Verify ATS checks & export exact PDF",
    description:
      "Confirm 5/5 formatting checks, save a role-specific version snapshot, and download a crisp watermark-free A4 PDF or share a public link.",
  },
];

const SHOWCASE_TEMPLATES: Array<{
  slug: string;
  realSlug?: string;
  name: string;
  subtitle: string;
  tag: Exclude<TemplateFilter, "all">;
}> = [
  { slug: "professional", name: "Professional", subtitle: "Balanced & executive", tag: "executive" },
  { slug: "classic", name: "Classic", subtitle: "Traditional serif", tag: "executive" },
  { slug: "modern", name: "Modern", subtitle: "Clean contemporary", tag: "modern" },
  {
    slug: "technical",
    realSlug: "professional-sample-1",
    name: "Technical",
    subtitle: "Built for engineering",
    tag: "technical",
  },
];

const COMPARISON_ROWS: Array<{
  feature: string;
  ours: string | boolean;
  word: string | boolean;
  paywalled: string | boolean;
}> = [
  {
    feature: "AI multi-format PDF / DOCX import & mapping",
    ours: true,
    word: false,
    paywalled: "Limited / Paid",
  },
  {
    feature: "Direct inline canvas editing + live A4 pagination",
    ours: true,
    word: "Breaks margins",
    paywalled: "Partial",
  },
  {
    feature: "Transparent ATS diagnostics with Fix jumps",
    ours: true,
    word: false,
    paywalled: "Paywalled",
  },
  {
    feature: "Unlimited watermark-free A4 PDF export",
    ours: true,
    word: true,
    paywalled: "$15–$29/mo",
  },
  {
    feature: "Role-specific version history & rollback",
    ours: true,
    word: false,
    paywalled: "Paid tier",
  },
  {
    feature: "One-click public recruiter links + analytics",
    ours: true,
    word: false,
    paywalled: "Paid tier",
  },
];

const FAQ_ITEMS: Array<{
  id: string;
  category: Exclude<FaqCategory, "all">;
  question: string;
  answer: string;
}> = [
  {
    id: "ai-import",
    category: "ai",
    question: "How does the AI resume import and enhancement work?",
    answer:
      "Upload any PDF, DOCX, TXT, or JSON resume (or paste raw text). ResumeBuildr automatically runs AI-powered extraction by default (with layout-aware deterministic fallback) to accurately structure roles, dates, skills, and bullet points, then shows a Match Score Ring so you can review and remap everything before saving.",
  },
  {
    id: "retyping",
    category: "ai",
    question: "Can I import my existing resume without retyping everything?",
    answer:
      "Yes. Your contact details, work experience, achievements, projects, skills, education, and certifications are automatically mapped into editable outline sections so you can refine and switch templates immediately.",
  },
  {
    id: "ats-readability",
    category: "ats",
    question: "Will Applicant Tracking Systems (ATS) read these templates accurately?",
    answer:
      "Yes. Every built-in template uses clean semantic structure, text-selectable PDF output, standard ATS-safe typefaces (Inter, Arial, Helvetica, Calibri, Georgia, Times New Roman), and single-column hierarchy verified against modern ATS parsers like Workday, Greenhouse, and Lever.",
  },
  {
    id: "pdf-watermark",
    category: "ats",
    question: "Does PDF export match my live preview without watermarks?",
    answer:
      "Yes. Our server-side Chromium PDF engine renders the exact A4 pagination, margins, and typography shown in your live preview—completely free and with zero watermarks.",
  },
  {
    id: "free-forever",
    category: "pricing",
    question: "Is ResumeBuildr really free with no credit card required?",
    answer:
      "Yes. You can create resumes, import existing files, run ATS checks, save version snapshots, publish recruiter share links, and download watermark-free A4 PDFs without hitting a surprise checkout wall.",
  },
  {
    id: "privacy-delete",
    category: "pricing",
    question: "Is my resume data private, and can I export or delete it anytime?",
    answer:
      "Your resumes are private by default unless you explicitly create a public share link (which you can revoke with one click). You can export full JSON backups anytime or permanently delete your account and all associated data directly from Account settings.",
  },
];

export const LandingPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const { data: publicConfig } = usePublicConfig();
  const billingEnabled = Boolean(publicConfig?.billing?.enabled);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroTemplate, setHeroTemplate] = useState<HeroTemplateSlug>("professional");
  const [activeAiTab, setActiveAiTab] = useState<AiTabKey>("parse");
  const [templateFilter, setTemplateFilter] = useState<TemplateFilter>("all");
  const [faqCategory, setFaqCategory] = useState<FaqCategory>("all");
  const [openFaqId, setOpenFaqId] = useState<string>("ai-import");

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [mobileMenuOpen]);

  const handleFaqCategoryChange = (cat: FaqCategory) => {
    setFaqCategory(cat);
    const nextList = cat === "all" ? FAQ_ITEMS : FAQ_ITEMS.filter((item) => item.category === cat);
    if (nextList.length > 0 && !nextList.some((item) => item.id === openFaqId)) {
      setOpenFaqId(nextList[0].id);
    }
  };

  const primaryCtaTo = isAuthenticated ? "/dashboard" : "/signup";
  const primaryCtaLabel = isAuthenticated ? "Open my resumes" : "Start building with AI";

  const activeAiContent =
    AI_PIPELINE_TABS.find((tab) => tab.key === activeAiTab) || AI_PIPELINE_TABS[0];

  const filteredTemplates =
    templateFilter === "all"
      ? SHOWCASE_TEMPLATES
      : SHOWCASE_TEMPLATES.filter((t) => t.tag === templateFilter);

  const filteredFaqs =
    faqCategory === "all"
      ? FAQ_ITEMS
      : FAQ_ITEMS.filter((item) => item.category === faqCategory);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "ResumeBuildr - AI-First Free ATS Resume Builder",
    url: `${SITE_URL}/`,
    description:
      "Build an AI-structured, ATS-proof resume in minutes for free. Import PDF/DOCX with AI enhancement, edit directly on an A4 canvas, verify transparent ATS checks, and export watermark-free PDFs.",
  };

  return (
    <div className="min-h-[100dvh] bg-canvas text-ink flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-control focus:bg-accent focus:text-white focus:font-semibold"
      >
        Skip to content
      </a>
      <SEO
        title="AI-First ATS Resume Builder"
        description="Build an AI-structured, ATS-proof resume in minutes. Import PDF or DOCX with AI parsing, edit directly on the canvas, run transparent ATS checks, and export exact A4 PDFs."
        path="/"
        image={OG_IMAGES.home}
        imageAlt="ResumeBuildr - AI-First ATS Resume Builder"
        structuredData={structuredData}
      />

      {/* Sticky Glassmorphic Header */}
      <header className="sticky top-0 z-40 h-16 bg-surface/90 backdrop-blur-md border-b border-border-ui">
        <div className="max-w-[1200px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <Link to="/" aria-label="ResumeBuildr home">
            <BrandMark size="md" />
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-[14px] font-semibold text-ink-muted">
            <a href="#ai-engine" className="hover:text-ink transition-colors">
              AI Engine
            </a>
            <a href="#workflow" className="hover:text-ink transition-colors">
              How it works
            </a>
            <a href="#templates" className="hover:text-ink transition-colors">
              Templates
            </a>
            <a href="#features" className="hover:text-ink transition-colors">
              Features
            </a>
            <a href="#compare" className="hover:text-ink transition-colors">
              Compare
            </a>
            {billingEnabled && (
              <Link to="/pricing" className="hover:text-ink transition-colors">
                Pricing
              </Link>
            )}
            <a href="#faq" className="hover:text-ink transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden md:flex items-center gap-2.5">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center justify-center px-5 min-h-[42px] rounded-control bg-accent text-white text-[13px] font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                >
                  My resumes
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center px-4 min-h-[42px] rounded-control bg-surface text-ink border border-border-ui hover:border-border-ui-strong hover:bg-canvas text-[13px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/signup"
                    className="inline-flex items-center justify-center px-5 min-h-[42px] rounded-control bg-accent text-white hover:bg-accent-hover text-[13px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                  >
                    Get started free
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="landing-mobile-menu"
              className="lg:hidden w-11 h-11 rounded-control flex items-center justify-center text-ink hover:bg-canvas transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div
            id="landing-mobile-menu"
            className="lg:hidden bg-surface border-b border-border-ui px-4 py-4 space-y-3 shadow-lg"
          >
            <div className="flex flex-col space-y-1">
              {[
                { href: "#ai-engine", label: "AI Engine" },
                { href: "#workflow", label: "How it works" },
                { href: "#templates", label: "Templates" },
                { href: "#features", label: "Features" },
                { href: "#compare", label: "Compare" },
                { href: "#faq", label: "FAQ" },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-control text-[15px] font-semibold text-ink hover:bg-canvas"
                >
                  {link.label}
                </a>
              ))}
              {billingEnabled && (
                <Link
                  to="/pricing"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-control text-[15px] font-semibold text-ink hover:bg-canvas"
                >
                  Pricing
                </Link>
              )}
            </div>
            <div className="md:hidden grid grid-cols-2 gap-2.5 pt-2 border-t border-border-ui">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="col-span-2 inline-flex items-center justify-center min-h-[44px] rounded-control bg-accent text-white text-[14px] font-semibold hover:bg-accent-hover transition-colors"
                >
                  Open my resumes
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center justify-center min-h-[44px] rounded-control bg-surface text-ink border border-border-ui text-[14px] font-semibold hover:bg-canvas transition-colors"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center justify-center min-h-[44px] rounded-control bg-accent text-white text-[14px] font-semibold hover:bg-accent-hover transition-colors"
                  >
                    Sign up free
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-1">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        {/* Subtle Ambient Background */}
        <div
          className="pointer-events-none absolute inset-0 z-0"
          aria-hidden="true"
          style={{
            backgroundImage:
              "radial-gradient(60% 50% at 75% 20%, rgba(87, 66, 206, 0.11), transparent 70%), radial-gradient(45% 45% at 15% 10%, rgba(128, 114, 218, 0.08), transparent 70%)",
          }}
        />

        <div className="relative z-10 max-w-[1200px] mx-auto w-full px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pt-16 sm:pb-20">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 min-w-0 space-y-5 sm:space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-border-ui shadow-xs text-ink-subtle text-[12px] sm:text-[13px] font-semibold max-w-full">
                <Sparkles className="w-3.5 h-3.5 text-accent flex-shrink-0" />
                <span className="truncate">
                  {billingEnabled
                    ? "AI Resume Engine · Free to Start · A4 PDF"
                    : "AI Resume Engine · Free Forever · A4 PDF"}
                </span>
              </div>

              <h1 className="text-[32px] sm:text-[48px] lg:text-[50px] font-bold tracking-tight text-ink leading-[1.1]">
                Build an AI-structured, ATS-ready resume in minutes.
              </h1>

              <p className="text-[15px] sm:text-[18px] text-ink-muted leading-relaxed max-w-xl mx-auto lg:mx-0">
                Upload any PDF or DOCX and let AI parse, structure, and enhance your
                sections with transparent confidence scores. Edit directly on a live A4
                canvas and export crisp, watermark-free PDFs.
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center lg:justify-start gap-3 pt-1">
                <Link
                  to={primaryCtaTo}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 min-h-[48px] rounded-control bg-accent text-white text-[15px] font-semibold hover:bg-accent-hover shadow-[0_8px_24px_rgba(87,66,206,0.24)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                >
                  <span>{primaryCtaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#ai-engine"
                  className="w-full sm:w-auto inline-flex items-center justify-center px-6 min-h-[48px] rounded-control bg-surface text-ink border border-border-ui hover:border-border-ui-strong hover:bg-canvas text-[15px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                >
                  See how it works
                </a>
              </div>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-2 pt-1 text-[12px] sm:text-[13px] text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-success stroke-[2.5] flex-shrink-0" />
                  No credit card required
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-success stroke-[2.5] flex-shrink-0" />
                  AI PDF, DOCX &amp; TXT import
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-success stroke-[2.5] flex-shrink-0" />
                  Direct canvas editing
                </span>
              </div>
            </div>

            {/* Right Interactive Live AI Preview Showcase */}
            <div className="lg:col-span-6 min-w-0">
              <div className="relative rounded-[18px] sm:rounded-[20px] bg-surface border border-border-ui p-3 sm:p-4 shadow-[0_20px_50px_rgba(24,33,57,0.08)]">
                {/* Interactive Template Switcher Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pb-3 mb-3 border-b border-border-ui">
                  <div className="inline-flex items-center justify-center sm:justify-start gap-1.5 text-[12px] font-semibold text-ink-muted">
                    <span className="w-2 h-2 rounded-full bg-success" />
                    <span>Live A4 template preview</span>
                  </div>
                  <div className="flex items-center justify-start gap-1 bg-canvas p-1 rounded-control border border-border-ui overflow-x-auto no-scrollbar">
                    {HERO_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.slug}
                        type="button"
                        aria-pressed={heroTemplate === tpl.slug}
                        onClick={() => setHeroTemplate(tpl.slug)}
                        className={`flex-1 sm:flex-none min-h-[36px] sm:min-h-[32px] px-2.5 py-1.5 sm:py-1 rounded-[7px] text-[12px] font-semibold text-center whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                          heroTemplate === tpl.slug
                            ? "bg-accent text-white shadow-xs"
                            : "text-ink-muted hover:text-ink"
                        }`}
                      >
                        {tpl.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Rendered Resume (unobstructed A4 document) */}
                <LiveResumeThumbnail
                  variant="showcase"
                  templateOverride={heroTemplate}
                  backdropColor="#EEEBFF"
                  className="w-full h-[340px] sm:h-[460px] border border-border-ui/70"
                />

                {/* Clean Status Bar Below Paper (never obscures resume content) */}
                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2 mt-3">
                  <div className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-control bg-canvas text-ink text-[12px] font-semibold border border-border-ui min-w-0 overflow-hidden">
                    <Sparkles className="w-3.5 h-3.5 text-accent flex-shrink-0" />
                    <span className="truncate">AI Parse Match · 96%</span>
                  </div>
                  <div className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-control bg-success-soft text-success text-[12px] font-semibold border border-success/20 min-w-0 overflow-hidden">
                    <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" />
                    <span className="truncate">ATS Check · 5/5 Passed</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Stat Capability Strip */}
          <div className="mt-10 sm:mt-16 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {METRICS.map((item) => (
              <div
                key={item.label}
                className="min-w-0 bg-surface/90 backdrop-blur-sm border border-border-ui rounded-card px-3 py-3.5 sm:px-5 sm:py-5 text-center sm:text-left"
              >
                <p className="text-[13.5px] min-[375px]:text-[15px] sm:text-[21px] font-bold tracking-tight text-ink break-words">
                  {item.value}
                </p>
                <p className="text-[12px] sm:text-[13px] text-ink-muted mt-1 leading-snug">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dark Futuristic AI Engine Interactive Showcase */}
      <section
        id="ai-engine"
        className="relative overflow-hidden bg-ink text-white py-14 sm:py-24 scroll-mt-16"
      >
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
          style={{
            backgroundImage:
              "radial-gradient(50% 60% at 85% 20%, rgba(128, 114, 218, 0.28), transparent 70%), radial-gradient(40% 50% at 10% 90%, rgba(87, 66, 206, 0.22), transparent 70%)",
          }}
        />

        <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3 mb-8 sm:mb-10 text-center sm:text-left mx-auto sm:mx-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-accent-on-dark text-[12px] font-semibold uppercase tracking-[0.08em]">
              <Cpu className="w-3.5 h-3.5" />
              <span>AI-First Architecture</span>
            </div>
            <h2 className="text-[26px] sm:text-[38px] font-bold tracking-tight leading-tight">
              Intelligent parsing &amp; enhancement—with you in full control.
            </h2>
            <p className="text-[14px] sm:text-[16px] text-white/75 leading-relaxed">
              No black-box rewrites. Inspect every detected section, boost complex layouts
              with on-demand AI, and verify ATS guardrails before exporting.
            </p>
          </div>

          {/* Interactive 3-Tab Switcher (Single balanced row on mobile) */}
          <div className="grid grid-cols-3 sm:inline-flex gap-2 mb-6 sm:mb-8">
            {AI_PIPELINE_TABS.map((tab) => {
              const isActive = tab.key === activeAiTab;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveAiTab(tab.key)}
                  className={`px-2 py-2 sm:px-4 min-h-[44px] rounded-control text-[12px] sm:text-[14px] font-semibold text-center leading-tight transition-all border ${
                    isActive
                      ? "bg-accent text-white border-accent-border shadow-[0_0_24px_rgba(87,66,206,0.45)]"
                      : "bg-white/5 text-white/75 border-white/10 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Interactive Stage Card */}
          <div className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
            {/* Left Explanation */}
            <div className="lg:col-span-5 bg-white/[0.05] border border-white/10 rounded-hero p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-accent-on-dark">
                  {activeAiContent.badge}
                </p>
                <h3 className="text-[22px] sm:text-[26px] font-bold tracking-tight leading-snug">
                  {activeAiContent.title}
                </h3>
                <p className="text-[14px] sm:text-[15px] text-white/75 leading-relaxed">
                  {activeAiContent.description}
                </p>
                <ul className="space-y-2.5 pt-2">
                  {activeAiContent.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-[14px] text-white/90">
                      <span className="mt-0.5 w-5 h-5 rounded-full bg-accent/30 border border-accent-on-dark/40 flex items-center justify-center flex-shrink-0">
                        <Check className="w-3 h-3 text-accent-on-dark stroke-[2.5]" />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <Link
                  to={primaryCtaTo}
                  className="inline-flex items-center gap-2 text-[14px] font-semibold text-accent-on-dark hover:text-white transition-colors"
                >
                  <span>Try this workflow free</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Right Interactive Telemetry Mockup */}
            <div className="lg:col-span-7 bg-[#11192E] border border-white/10 rounded-hero p-5 sm:p-7 flex flex-col justify-between space-y-5 shadow-2xl">
              {activeAiTab === "parse" && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-control bg-accent/25 border border-accent-on-dark/30 flex items-center justify-center text-accent-on-dark flex-shrink-0">
                        <ScanText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-white truncate">
                          senior_engineer_resume.pdf
                        </p>
                        <p className="text-[12px] text-white/60">
                          Multi-column layout detected · 6 sections structured
                        </p>
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#09755C]/25 border border-[#34D399]/30 text-[#6EE7B7] text-[12px] font-bold">
                      <span>Match Score</span>
                      <span className="text-[14px]">96%</span>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {[
                      { section: "Personal Details", mapped: "Name, Email, Phone, LinkedIn, GitHub", conf: "High" },
                      { section: "Work Experience", mapped: "3 roles · 11 achievement bullets", conf: "High" },
                      { section: "Technical Skills", mapped: "5 categories · 22 skills extracted", conf: "High" },
                      { section: "Education & Projects", mapped: "2 entries · Dates normalized", conf: "High" },
                    ].map((row) => (
                      <div
                        key={row.section}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-control bg-white/[0.04] border border-white/10 px-4 py-3"
                      >
                        <div>
                          <p className="text-[14px] font-semibold text-white">{row.section}</p>
                          <p className="text-[12px] text-white/60">{row.mapped}</p>
                        </div>
                        <span className="self-start sm:self-center px-2.5 py-0.5 rounded-full bg-[#09755C]/25 text-[#6EE7B7] text-[11px] font-semibold">
                          {row.conf} confidence
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {activeAiTab === "enhance" && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-control bg-accent/25 border border-accent-on-dark/30 flex items-center justify-center text-accent-on-dark">
                        <Wand2 className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[14px] font-semibold text-white">
                          AI Enhancement Pass
                        </p>
                        <p className="text-[12px] text-white/60">
                          On-demand structured refinement · Human review before save
                        </p>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-accent/30 border border-accent-on-dark/40 text-accent-on-dark text-[12px] font-semibold">
                      AI Enhanced
                    </span>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div className="rounded-card bg-white/[0.03] border border-white/10 p-4 space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
                        Raw PDF Extract
                      </p>
                      <p className="text-[12px] font-mono text-white/65 leading-relaxed">
                        Orbit Labs 2023-Now Backend Eng worked on postgres queries made order
                        lookup faster 32% built retry queue 6 regions
                      </p>
                    </div>
                    <div className="rounded-card bg-accent/15 border border-accent-on-dark/35 p-4 space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-on-dark flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        AI Structured Output
                      </p>
                      <p className="text-[13px] font-semibold text-white">
                        Backend Engineer · Orbit Labs (Jan 2023 – Present)
                      </p>
                      <ul className="text-[12px] text-white/85 space-y-1 list-disc list-inside">
                        <li>Cut order lookup latency by 32% with indexed PostgreSQL queries.</li>
                        <li>Built a resilient delivery retry queue spanning six regions.</li>
                      </ul>
                    </div>
                  </div>
                </>
              )}

              {activeAiTab === "ats" && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-control bg-[#09755C]/25 border border-[#34D399]/30 flex items-center justify-center text-[#6EE7B7]">
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[14px] font-semibold text-white">
                          Real-Time ATS Diagnostics
                        </p>
                        <p className="text-[12px] text-white/60">
                          5 of 5 formatting &amp; contact checks passed
                        </p>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#09755C]/25 text-[#6EE7B7] text-[12px] font-bold">
                      ATS Ready
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {[
                      { label: "Contact email & phone detected", status: "Passed" },
                      { label: "Standard ATS section headings", status: "Passed" },
                      { label: "Consistent Month / Year date formats", status: "Passed" },
                      { label: "Single-column selectable typography", status: "Passed" },
                    ].map((check) => (
                      <div
                        key={check.label}
                        className="flex items-center justify-between gap-3 rounded-control bg-white/[0.04] border border-white/10 px-4 py-3"
                      >
                        <span className="inline-flex items-center gap-2.5 text-[13px] font-medium text-white min-w-0">
                          <Check className="w-4 h-4 text-[#6EE7B7] stroke-[2.5] flex-shrink-0" />
                          <span>{check.label}</span>
                        </span>
                        <span className="text-[12px] font-semibold text-[#6EE7B7] flex-shrink-0">
                          {check.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}

              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[12px] text-white/60">
                <span className="inline-flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-accent-on-dark" />
                  Live auto-save &amp; full Undo/Redo history
                </span>
                <span>Zero watermarks · Exact A4 Chromium PDF</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works — 3-Step Pipeline */}
      <section id="workflow" className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 sm:py-24 scroll-mt-16">
        <div className="max-w-2xl mb-10 sm:mb-12 text-center sm:text-left mx-auto sm:mx-0">
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-accent">
            How it works
          </p>
          <h2 className="text-[26px] sm:text-[34px] font-bold tracking-tight text-ink mt-1.5">
            From raw file to interview-ready PDF in three steps
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {WORKFLOW_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative bg-surface border border-border-ui rounded-card p-6 space-y-4 hover:border-accent-border/50 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-control bg-accent-soft text-accent flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[13px] font-bold tracking-widest text-ink-muted/60">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="text-[18px] font-bold text-ink leading-snug">{item.title}</h3>
                <p className="text-[14px] text-ink-muted leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Templates Showcase with Category Filters */}
      <section
        id="templates"
        className="bg-surface border-y border-border-ui py-14 sm:py-20 scroll-mt-16"
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7 sm:mb-8 text-center md:text-left">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-accent">
                ATS-Verified Layouts
              </p>
              <h2 className="text-[26px] sm:text-[34px] font-bold tracking-tight text-ink mt-1">
                Templates built for clarity
              </h2>
              <p className="text-[14px] sm:text-[15px] text-ink-muted mt-1.5">
                Compare layouts with your real content and switch anytime without losing a single word.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center md:justify-end gap-1.5 sm:gap-2">
              {(["all", "executive", "modern", "technical"] as TemplateFilter[]).map((filter) => (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={templateFilter === filter}
                  onClick={() => setTemplateFilter(filter)}
                  className={`px-3 sm:px-3.5 min-h-[40px] rounded-control text-[12.5px] sm:text-[13px] font-semibold capitalize text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    templateFilter === filter
                      ? "bg-accent text-white"
                      : "bg-canvas text-ink-muted hover:text-ink border border-border-ui"
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {filteredTemplates.map((tpl, idx) => {
              const slug = tpl.realSlug || tpl.slug;
              return (
                <div
                  key={tpl.slug}
                  className="relative group bg-surface border border-border-ui rounded-card p-2 sm:p-3 hover:border-accent-border hover:shadow-[0_10px_30px_rgba(87,66,206,0.10)] focus-within:ring-2 focus-within:ring-accent focus-within:ring-offset-2 transition-all"
                >
                  <LiveResumeThumbnail
                    templateOverride={slug}
                    backdropColor={getTemplateBackdropColor(slug, idx)}
                    className="w-full h-[175px] sm:h-[220px]"
                  />
                  <div className="pt-2.5 sm:pt-3.5 px-1 flex items-center justify-between gap-1.5">
                    <div className="min-w-0">
                      <Link
                        to={isAuthenticated ? "/templates" : "/signup"}
                        className="text-[14px] sm:text-[16px] font-bold text-ink after:absolute after:inset-0 focus-visible:outline-none block truncate"
                      >
                        {tpl.name}
                      </Link>
                      <p className="text-[12px] sm:text-[13px] text-ink-muted truncate">{tpl.subtitle}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-accent opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 hidden sm:block" />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex justify-center">
            <Link
              to={isAuthenticated ? "/templates" : "/signup"}
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-accent hover:underline"
            >
              <span>Compare all templates with your resume</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Modular Bento Feature Grid */}
      <section id="features" className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 sm:py-24 scroll-mt-16">
        <div className="max-w-2xl mb-10 sm:mb-12 text-center sm:text-left mx-auto sm:mx-0">
          <h2 className="text-[26px] sm:text-[34px] font-bold tracking-tight text-ink">
            Everything you need, engineered without clutter
          </h2>
          <p className="text-[14px] sm:text-[15px] text-ink-muted mt-2 leading-relaxed">
            One workspace that keeps your resume structured, versioned,
            and print-accurate from first draft to final A4 PDF.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
          {/* Anchor Bento Card 1 */}
          <div className="md:col-span-4 bg-surface border border-border-ui rounded-hero p-6 sm:p-7 flex flex-col justify-between space-y-5 hover:border-accent-border/60 transition-colors">
            <div className="flex items-start justify-between gap-4">
              <div className="w-11 h-11 rounded-control bg-accent-soft text-accent flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <span className="px-2.5 py-1 rounded-full bg-accent-soft text-accent text-[11px] font-bold uppercase tracking-wider">
                AI-Powered
              </span>
            </div>
            <div className="space-y-2">
              <h3 className="text-[20px] font-bold text-ink">
                AI Multi-Format Import &amp; Section Mapping
              </h3>
              <p className="text-[14px] text-ink-muted leading-relaxed max-w-xl">
                Upload PDF, DOCX, TXT, or JSON files—or paste plain text. AI extraction runs
                automatically by default to structure tricky layouts, then lets you review your
                Match Score Ring and remap sections before saving.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {["PDF", "DOCX", "TXT", "JSON", "AI Extraction"].map((pill) => (
                <span
                  key={pill}
                  className="px-2.5 py-1 rounded-control bg-canvas border border-border-ui text-[12px] font-semibold text-ink-subtle"
                >
                  {pill}
                </span>
              ))}
            </div>
          </div>

          {/* Anchor Bento Card 2 */}
          <div className="md:col-span-2 bg-ink text-white rounded-hero p-6 sm:p-7 flex flex-col justify-between space-y-5">
            <div className="w-11 h-11 rounded-control bg-white/10 text-accent-on-dark flex items-center justify-center">
              <MousePointerClick className="w-5 h-5" />
            </div>
            <div className="space-y-2">
              <h3 className="text-[19px] font-bold">Direct Inline Canvas Edit</h3>
              <p className="text-[14px] text-white/75 leading-relaxed">
                Click any headline, bullet, or date directly on the live A4 page to polish copy
                in place with instant pagination updates.
              </p>
            </div>
          </div>

          {/* Row 2 Bento Cards */}
          <div className="md:col-span-2 bg-surface border border-border-ui rounded-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-control bg-success-soft text-success flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-[16px] font-bold text-ink">Transparent ATS Checks</h3>
            <p className="text-[14px] text-ink-muted leading-relaxed">
              Real-time checks for contact info, standard headings, dates, and fonts with
              one-click Fix jumps.
            </p>
          </div>

          <div className="md:col-span-2 bg-surface border border-border-ui rounded-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-control bg-accent-soft text-accent flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="text-[16px] font-bold text-ink">Outline-First Editing</h3>
            <p className="text-[14px] text-ink-muted leading-relaxed">
              Edit one section or role at a time with drag-and-drop ordering, Undo/Redo, and
              auto-save flush protection.
            </p>
          </div>

          <div className="md:col-span-2 bg-surface border border-border-ui rounded-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-control bg-accent-soft text-accent flex items-center justify-center">
              <Palette className="w-5 h-5" />
            </div>
            <h3 className="text-[16px] font-bold text-ink">Precision Layout Controls</h3>
            <p className="text-[14px] text-ink-muted leading-relaxed">
              Fine-tune typeface, pt sizes, linked margins (in / mm), line spacing, and accent
              palettes live.
            </p>
          </div>

          {/* Row 3 Bento Cards */}
          <div className="md:col-span-2 bg-surface border border-border-ui rounded-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-control bg-accent-soft text-accent flex items-center justify-center">
              <History className="w-5 h-5" />
            </div>
            <h3 className="text-[16px] font-bold text-ink">Version Snapshots</h3>
            <p className="text-[14px] text-ink-muted leading-relaxed">
              Save role-specific revisions and restore earlier snapshots anytime with automatic
              safety backups.
            </p>
          </div>

          <div className="md:col-span-2 bg-surface border border-border-ui rounded-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-control bg-accent-soft text-accent flex items-center justify-center">
              <Share2 className="w-5 h-5" />
            </div>
            <h3 className="text-[16px] font-bold text-ink">Recruiter Share Links</h3>
            <p className="text-[14px] text-ink-muted leading-relaxed">
              Publish a clean read-only web resume with view analytics and revoke public access
              in one click.
            </p>
          </div>

          <div className="md:col-span-2 bg-surface border border-border-ui rounded-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-control bg-accent-soft text-accent flex items-center justify-center">
              <FileCode2 className="w-5 h-5" />
            </div>
            <h3 className="text-[16px] font-bold text-ink">Exact A4 PDF &amp; JSON</h3>
            <p className="text-[14px] text-ink-muted leading-relaxed">
              Download pixel-accurate, watermark-free A4 PDFs or portable JSON backups you own
              forever.
            </p>
          </div>
        </div>
      </section>

      {/* Competitive Comparison Matrix */}
      <section
        id="compare"
        className="bg-surface border-y border-border-ui py-14 sm:py-20 scroll-mt-16"
      >
        <div className="max-w-[1000px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-accent">
              Why switch
            </p>
            <h2 className="text-[26px] sm:text-[34px] font-bold tracking-tight text-ink mt-1.5">
              Built to beat broken docs and paywalled builders
            </h2>
          </div>

          {/* Mobile Stacked Comparison Cards (Zero horizontal scroll) */}
          <div className="md:hidden space-y-3">
            {COMPARISON_ROWS.map((row) => (
              <div
                key={row.feature}
                className="rounded-card border border-border-ui bg-surface p-4 space-y-3"
              >
                <p className="text-[14px] font-semibold text-ink leading-snug">{row.feature}</p>
                <div className="grid grid-cols-1 min-[380px]:grid-cols-3 gap-2 text-left min-[380px]:text-center">
                  <div className="min-w-0 rounded-control bg-accent-soft/70 border border-accent-border/30 px-2.5 py-2 flex items-center justify-between min-[380px]:block">
                    <p className="text-[10.5px] font-bold uppercase tracking-wide text-accent truncate">
                      ResumeBuildr
                    </p>
                    <p className="text-[12px] font-bold text-success min-[380px]:mt-1 inline-flex items-center justify-center gap-1 flex-shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>Yes</span>
                    </p>
                  </div>
                  <div className="min-w-0 rounded-control bg-canvas border border-border-ui px-2.5 py-2 flex items-center justify-between min-[380px]:block">
                    <p className="text-[10.5px] font-semibold uppercase tracking-wide text-ink-muted truncate">
                      Word / Docs
                    </p>
                    <p className="text-[11.5px] font-medium text-ink-muted min-[380px]:mt-1">
                      {row.word === true ? "Yes" : row.word === false ? "No" : row.word}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-control bg-canvas border border-border-ui px-2.5 py-2 flex items-center justify-between min-[380px]:block">
                    <p className="text-[10.5px] font-semibold uppercase tracking-wide text-ink-muted truncate">
                      Paywalled
                    </p>
                    <p className="text-[11.5px] font-medium text-ink-muted min-[380px]:mt-1">
                      {row.paywalled === true ? "Yes" : row.paywalled === false ? "No" : row.paywalled}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop 4-Column Comparison Table */}
          <div className="hidden md:block overflow-x-auto rounded-hero border border-border-ui bg-surface shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border-ui bg-canvas/80">
                  <th className="py-4 px-5 text-[13px] font-semibold text-ink-muted">
                    Capability
                  </th>
                  <th className="py-4 px-5 text-[14px] font-bold text-accent bg-accent-soft/60">
                    ResumeBuildr AI
                  </th>
                  <th className="py-4 px-5 text-[13px] font-semibold text-ink-muted">
                    Word / Docs
                  </th>
                  <th className="py-4 px-5 text-[13px] font-semibold text-ink-muted">
                    Paywalled Builders
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-ui text-[14px]">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature} className="hover:bg-canvas/40 transition-colors">
                    <td className="py-3.5 px-5 font-medium text-ink">{row.feature}</td>
                    <td className="py-3.5 px-5 bg-accent-soft/30 font-semibold text-success">
                      <span className="inline-flex items-center gap-1.5">
                        <Check className="w-4 h-4 stroke-[2.5]" />
                        <span>Included</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-ink-muted">
                      {row.word === true ? (
                        <Check className="w-4 h-4 text-success" />
                      ) : row.word === false ? (
                        <Minus className="w-4 h-4 text-ink-muted/50" />
                      ) : (
                        <span className="text-[13px]">{row.word}</span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-ink-muted">
                      {row.paywalled === true ? (
                        <Check className="w-4 h-4 text-success" />
                      ) : row.paywalled === false ? (
                        <Minus className="w-4 h-4 text-ink-muted/50" />
                      ) : (
                        <span className="text-[13px]">{row.paywalled}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Categorized Interactive FAQ Accordion */}
      <section id="faq" className="max-w-[900px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 sm:py-24 scroll-mt-16">
        <div className="text-center max-w-xl mx-auto mb-8">
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-accent">
            FAQ
          </p>
          <h2 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-ink mt-1.5">
            Common questions, answered clearly
          </h2>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
          {[
            { key: "all" as FaqCategory, label: "All" },
            { key: "ai" as FaqCategory, label: "AI & Import" },
            { key: "ats" as FaqCategory, label: "ATS & Export" },
            { key: "pricing" as FaqCategory, label: "Privacy & Pricing" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              aria-pressed={faqCategory === tab.key}
              onClick={() => handleFaqCategoryChange(tab.key)}
              className={`px-3.5 min-h-[40px] rounded-control text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                faqCategory === tab.key
                  ? "bg-accent text-white"
                  : "bg-surface text-ink-muted hover:text-ink border border-border-ui"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {filteredFaqs.map((item) => {
            const isOpen = openFaqId === item.id;
            return (
              <div
                key={item.id}
                className="bg-surface border border-border-ui rounded-card overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${item.id}`}
                  onClick={() => setOpenFaqId(isOpen ? "" : item.id)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-canvas/50 transition-colors"
                >
                  <span className="text-[15px] font-semibold text-ink">{item.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-ink-muted flex-shrink-0 transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-accent" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div
                    id={`faq-panel-${item.id}`}
                    className="px-5 pb-4 pt-1 text-[14px] text-ink-muted leading-relaxed border-t border-border-ui/60"
                  >
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Final Futuristic CTA Banner */}
      <section className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 lg:px-8 pb-20">
        <div className="relative overflow-hidden rounded-hero bg-ink text-white px-7 py-10 sm:px-12 sm:py-14">
          <div
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
            style={{
              backgroundImage:
                "radial-gradient(50% 80% at 90% 50%, rgba(128, 114, 218, 0.35), transparent 70%)",
            }}
          />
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

          <div className="relative z-10 max-w-xl space-y-4 text-center sm:text-left">
            <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-accent-on-dark">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{billingEnabled ? "Free to Start · No Watermarks" : "AI-First · Zero Paywalls"}</span>
            </p>
            <h2 className="text-[26px] sm:text-[36px] font-bold tracking-tight leading-tight">
              Ready to upgrade your resume?
            </h2>
            <p className="text-[14px] sm:text-[15px] text-white/80 leading-relaxed">
              Import an existing PDF or DOCX, refine sections with AI &amp; direct canvas
              editing, verify ATS checks, and download an exact A4 PDF in minutes.
            </p>
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-2">
              <Link
                to={primaryCtaTo}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 min-h-[46px] rounded-control bg-surface text-ink text-[15px] font-semibold hover:bg-accent-soft transition-colors"
              >
                <span>{primaryCtaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              {!isAuthenticated && (
                <Link
                  to="/login"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 min-h-[46px] rounded-control border border-white/20 text-white text-[15px] font-semibold hover:bg-white/10 transition-colors"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
      </main>

      {/* Footer */}
      <footer className="mt-auto bg-surface border-t border-border-ui py-10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <BrandMark size="sm" />
            <span className="hidden sm:inline text-border-ui-strong">·</span>
            <span className="text-[13px] text-ink-muted">
              ATS-friendly resume builder
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-[13px] font-medium text-ink-muted">
            <a href="#ai-engine" className="hover:text-ink transition-colors">
              AI Engine
            </a>
            <a href="#templates" className="hover:text-ink transition-colors">
              Templates
            </a>
            {billingEnabled && (
              <Link to="/pricing" className="hover:text-ink transition-colors">
                Pricing
              </Link>
            )}
            <a href="#faq" className="hover:text-ink transition-colors">
              FAQ
            </a>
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
