import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, ShieldCheck, Sparkles } from "lucide-react";
import { PublicLayout } from "../components/Layout/PublicLayout";
import { OG_IMAGES, SEO, SITE_URL } from "../components/common/SEO";
import {
  LiveResumeThumbnail,
  getTemplateBackdropColor,
} from "../components/Templates/LiveResumeThumbnail";
import { useAuth } from "../contexts/AuthContext";
import {
  PUBLIC_TEMPLATES,
  type PublicTemplateCategory,
  buildBreadcrumbSchema,
  buildFaqSchema,
} from "../seo/catalog";

type FilterValue = "all" | PublicTemplateCategory;

const FILTER_OPTIONS: Array<{ value: FilterValue; label: string }> = [
  { value: "all", label: "All templates" },
  { value: "executive", label: "Executive" },
  { value: "modern", label: "Modern" },
  { value: "technical", label: "Technical" },
  { value: "minimal", label: "Minimal" },
  { value: "academic", label: "Academic" },
];

const GALLERY_FAQS = [
  {
    id: "gallery-ats",
    question: "Are all ResumeBuildr templates genuinely ATS-friendly?",
    answer:
      "Yes. Every template uses single-column document hierarchy, standard system and metric-compatible fonts, clear section headings, and real selectable PDF text so Applicant Tracking Systems like Workday, Greenhouse, Lever, and Taleo extract your information accurately.",
  },
  {
    id: "gallery-switch",
    question: "Can I switch between templates after importing or writing my resume?",
    answer:
      "Yes. Your resume content is stored separately from styling, so you can compare all templates with your real experience and switch layouts in one click without retyping anything.",
  },
  {
    id: "gallery-free",
    question: "Can I download an ATS template as a watermark-free PDF for free?",
    answer:
      "Yes. You can start free with no credit card required to edit any available template on a live A4 canvas, run instant ATS checks, and export watermark-free A4 PDFs.",
  },
];

export const PublicTemplatesPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [filter, setFilter] = useState<FilterValue>("all");

  const filteredTemplates =
    filter === "all"
      ? PUBLIC_TEMPLATES
      : PUBLIC_TEMPLATES.filter((tpl) => tpl.category === filter);

  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "ATS Resume Templates", path: "/resume-templates" },
  ];

  const structuredData = [
    buildBreadcrumbSchema(breadcrumbs),
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Free ATS-Friendly Resume Templates | ResumeBuildr",
      url: `${SITE_URL}/resume-templates`,
      description:
        "Browse ATS-verified resume templates for software engineers, product managers, executives, and academics. Preview live A4 layouts and export watermark-free PDFs.",
      mainEntity: {
        "@type": "ItemList",
        itemListElement: PUBLIC_TEMPLATES.map((tpl, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: `${tpl.name} Resume Template`,
          url: `${SITE_URL}/resume-templates/${tpl.slug}`,
        })),
      },
    },
    buildFaqSchema(GALLERY_FAQS),
  ];

  return (
    <PublicLayout breadcrumbs={breadcrumbs}>
      <SEO
        title="ATS-Friendly Resume Templates (Free A4 PDF)"
        description="Browse ATS-verified resume templates built for Workday, Greenhouse, and Lever. Compare Professional, Modern, Classic, Minimal, Academic, and Technical A4 layouts."
        path="/resume-templates"
        image={OG_IMAGES.home}
        imageAlt="ResumeBuildr ATS-Friendly Resume Templates"
        structuredData={structuredData}
      />

      {/* Hero */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8 sm:pt-14 sm:pb-12">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-soft text-accent text-[12px] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Verified for Workday · Greenhouse · Lever · Taleo</span>
          </div>
          <h1 className="text-[32px] sm:text-[44px] font-bold tracking-tight text-ink leading-[1.12]">
            ATS-friendly resume templates built for interviews
          </h1>
          <p className="text-[15px] sm:text-[17px] text-ink-muted leading-relaxed">
            Every ResumeBuildr template uses clean single-column structure, standard readable
            typography, and text-selectable A4 PDF output—so automated screeners parse every role
            and hiring managers can scan your impact effortlessly.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to={isAuthenticated ? "/templates" : "/signup"}
              className="inline-flex items-center gap-2 px-6 min-h-[46px] rounded-control bg-accent text-white text-[14px] font-semibold hover:bg-accent-hover transition-colors"
            >
              <span>{isAuthenticated ? "Open template switcher" : "Start building free"}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/ats-resume-checker"
              className="inline-flex items-center gap-2 px-5 min-h-[46px] rounded-control bg-surface text-ink border border-border-ui hover:border-border-ui-strong text-[14px] font-semibold transition-colors"
            >
              Check your current resume ATS score
            </Link>
          </div>
        </div>

        {/* Category filter pills */}
        <div className="mt-8 flex flex-wrap items-center gap-2" role="group" aria-label="Filter templates">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              aria-pressed={filter === opt.value}
              onClick={() => setFilter(opt.value)}
              className={`px-3.5 min-h-[40px] rounded-control text-[13px] font-semibold transition-colors ${
                filter === opt.value
                  ? "bg-accent text-white"
                  : "bg-surface text-ink-muted border border-border-ui hover:text-ink"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* Template Grid */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTemplates.map((tpl, idx) => (
            <article
              key={tpl.slug}
              className="bg-surface border border-border-ui rounded-card p-4 flex flex-col justify-between hover:border-accent-border hover:shadow-[0_12px_32px_rgba(87,66,206,0.08)] transition-all"
            >
              <div>
                <Link
                  to={`/resume-templates/${tpl.slug}`}
                  className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-[10px]"
                  aria-label={`Preview ${tpl.name} ATS resume template`}
                >
                  <LiveResumeThumbnail
                    templateOverride={tpl.templateKey}
                    backdropColor={getTemplateBackdropColor(tpl.templateKey, idx)}
                    className="w-full h-[270px]"
                  />
                </Link>

                <div className="pt-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[19px] font-bold text-ink">
                      <Link
                        to={`/resume-templates/${tpl.slug}`}
                        className="hover:text-accent transition-colors"
                      >
                        {tpl.name} Template
                      </Link>
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-canvas border border-border-ui text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                      {tpl.category}
                    </span>
                  </div>
                  <p className="text-[14px] text-ink-muted leading-relaxed">{tpl.tagline}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {tpl.bestFor.slice(0, 2).map((role) => (
                      <span
                        key={role}
                        className="px-2 py-0.5 rounded-control bg-accent-soft/70 text-accent text-[11.5px] font-medium"
                      >
                        {role}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-border-ui/70 flex items-center justify-between gap-3">
                <Link
                  to={`/resume-templates/${tpl.slug}`}
                  className="text-[13.5px] font-semibold text-accent hover:underline inline-flex items-center gap-1"
                >
                  <span>View details</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to={isAuthenticated ? "/templates" : "/signup"}
                  className="px-3.5 py-2 rounded-control bg-canvas hover:bg-accent hover:text-white border border-border-ui text-[13px] font-semibold text-ink transition-colors"
                >
                  Use template
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Why ATS-Safe Templates Matter */}
      <section className="bg-surface border-y border-border-ui py-14 sm:py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-3">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-accent">
              ATS Engineering
            </p>
            <h2 className="text-[26px] sm:text-[32px] font-bold tracking-tight text-ink leading-tight">
              What makes a resume template truly ATS-safe?
            </h2>
            <p className="text-[14.5px] text-ink-muted leading-relaxed">
              Many graphic resume templates use floating text boxes, two-column sidebars, or
              embedded SVGs that scramble reading order when parsed. ResumeBuildr templates are
              engineered from the ground up for clean linear text extraction.
            </p>
            <Link
              to="/ats-resume-guide"
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-accent hover:underline pt-1"
            >
              <span>Read the complete ATS Resume Guide</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
            {[
              {
                title: "Linear single-column reading order",
                desc: "No multi-column sidebars that interleave skills with work dates when parsed into plain text.",
              },
              {
                title: "Standard parseable headings",
                desc: "Uses canonical section titles like Experience, Education, Skills, and Projects recognized by every ATS.",
              },
              {
                title: "Metric-compatible web & PDF fonts",
                desc: "Renders exact A4 typography using Inter, Arial, Georgia, and Times New Roman equivalents.",
              },
              {
                title: "Selectable Chromium PDF output",
                desc: "Produces crisp, selectable UTF-8 text without watermarks or broken LaTeX ligatures.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="bg-canvas border border-border-ui rounded-card p-5 space-y-2"
              >
                <div className="inline-flex items-center gap-2 text-ink font-bold text-[15px]">
                  <Check className="w-4 h-4 text-success stroke-[2.5] flex-shrink-0" />
                  <h3>{item.title}</h3>
                </div>
                <p className="text-[13.5px] text-ink-muted leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <h2 className="text-[24px] sm:text-[30px] font-bold tracking-tight text-ink text-center mb-8">
          Resume template FAQ
        </h2>
        <div className="space-y-4">
          {GALLERY_FAQS.map((item) => (
            <div
              key={item.id}
              className="bg-surface border border-border-ui rounded-card p-5 space-y-2"
            >
              <h3 className="text-[16px] font-bold text-ink">{item.question}</h3>
              <p className="text-[14px] text-ink-muted leading-relaxed">{item.answer}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 rounded-hero bg-ink text-white p-8 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center sm:text-left">
            <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-accent-on-dark">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI PDF &amp; DOCX Import</span>
            </p>
            <h2 className="text-[22px] sm:text-[26px] font-bold">
              Already have a resume? Switch templates in 30 seconds.
            </h2>
            <p className="text-[14px] text-white/75">
              Import your existing PDF or DOCX and preview it across every ATS layout automatically.
            </p>
          </div>
          <Link
            to={isAuthenticated ? "/dashboard" : "/signup"}
            className="flex-shrink-0 inline-flex items-center gap-2 px-6 min-h-[46px] rounded-control bg-surface text-ink text-[14px] font-semibold hover:bg-accent-soft transition-colors"
          >
            <span>Import &amp; preview free</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
};

export default PublicTemplatesPage;
