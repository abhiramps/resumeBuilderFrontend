import React from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, Check, FileText, Layers, ShieldCheck, Sparkles } from "lucide-react";
import { PublicLayout } from "../components/Layout/PublicLayout";
import { OG_IMAGES, SEO, SITE_URL } from "../components/common/SEO";
import {
  LiveResumeThumbnail,
  getTemplateBackdropColor,
} from "../components/Templates/LiveResumeThumbnail";
import { useAuth } from "../contexts/AuthContext";
import {
  PUBLIC_TEMPLATES,
  PUBLIC_TEMPLATE_BY_SLUG,
  buildBreadcrumbSchema,
  buildFaqSchema,
} from "../seo/catalog";
import { NotFoundPage } from "./NotFoundPage";

export const TemplateDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { isAuthenticated } = useAuth();
  const template = slug ? PUBLIC_TEMPLATE_BY_SLUG[slug] : undefined;

  if (!template) {
    return <NotFoundPage />;
  }

  const relatedTemplates = PUBLIC_TEMPLATES.filter((t) => t.slug !== template.slug).slice(0, 3);
  const canonicalPath = `/resume-templates/${template.slug}`;
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "ATS Resume Templates", path: "/resume-templates" },
    { name: `${template.name} Template`, path: canonicalPath },
  ];

  const structuredData = [
    buildBreadcrumbSchema(breadcrumbs),
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: template.metaTitle,
      url: `${SITE_URL}${canonicalPath}`,
      description: template.metaDescription,
      primaryImageOfPage: OG_IMAGES.home,
    },
    buildFaqSchema(template.faqs),
  ];

  return (
    <PublicLayout breadcrumbs={breadcrumbs}>
      <SEO
        title={template.metaTitle}
        useCompanyTitle={false}
        description={template.metaDescription}
        path={canonicalPath}
        image={OG_IMAGES.home}
        imageAlt={`${template.name} ATS Resume Template preview on ResumeBuildr`}
        structuredData={structuredData}
      />

      {/* Hero Split */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 sm:pt-14 sm:pb-20">
        <div className="grid lg:grid-cols-12 gap-10 items-start">
          {/* Left Preview */}
          <div className="lg:col-span-6">
            <div className="bg-surface border border-border-ui rounded-[20px] p-4 shadow-[0_16px_44px_rgba(24,33,57,0.08)]">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-border-ui text-[12px] font-semibold text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-success" />
                  Live A4 preview · {template.name}
                </span>
                <span className="text-success">ATS Verified</span>
              </div>
              <LiveResumeThumbnail
                variant="showcase"
                templateOverride={template.templateKey}
                backdropColor={getTemplateBackdropColor(template.templateKey)}
                className="w-full h-[420px] sm:h-[520px] border border-border-ui/70"
              />
            </div>
          </div>

          {/* Right Details */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-soft text-accent text-[12px] font-semibold capitalize">
                <ShieldCheck className="w-3.5 h-3.5" />
                {template.category} · ATS-Ready A4 Template
              </span>
              <h1 className="text-[30px] sm:text-[42px] font-bold tracking-tight text-ink leading-[1.12]">
                {template.name} ATS Resume Template
              </h1>
              <p className="text-[15px] sm:text-[16px] text-ink-muted leading-relaxed">
                {template.heroDescription}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                to={isAuthenticated ? "/templates" : "/signup"}
                className="inline-flex items-center justify-center gap-2 px-6 min-h-[48px] rounded-control bg-accent text-white text-[15px] font-semibold hover:bg-accent-hover transition-colors"
              >
                <span>Use the {template.name} template free</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/ats-resume-checker"
                className="inline-flex items-center justify-center gap-2 px-5 min-h-[48px] rounded-control bg-surface text-ink border border-border-ui hover:border-border-ui-strong text-[14px] font-semibold transition-colors"
              >
                Test your resume ATS score
              </Link>
            </div>

            {/* Technical Spec Table */}
            <div className="bg-surface border border-border-ui rounded-card p-5 space-y-3">
              <h2 className="text-[14px] font-bold uppercase tracking-wider text-ink">
                Template Specifications
              </h2>
              <dl className="grid sm:grid-cols-2 gap-3 text-[13.5px]">
                <div className="bg-canvas rounded-control p-3 border border-border-ui/70">
                  <dt className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">
                    Typography
                  </dt>
                  <dd className="text-ink font-semibold mt-0.5">{template.layoutSpecs.font}</dd>
                </div>
                <div className="bg-canvas rounded-control p-3 border border-border-ui/70">
                  <dt className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">
                    Layout Structure
                  </dt>
                  <dd className="text-ink font-semibold mt-0.5">{template.layoutSpecs.structure}</dd>
                </div>
                <div className="bg-canvas rounded-control p-3 border border-border-ui/70">
                  <dt className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">
                    Recommended Length
                  </dt>
                  <dd className="text-ink font-semibold mt-0.5">{template.layoutSpecs.idealLength}</dd>
                </div>
                <div className="bg-canvas rounded-control p-3 border border-border-ui/70">
                  <dt className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">
                    ATS Parsing
                  </dt>
                  <dd className="text-ink font-semibold mt-0.5">
                    {template.layoutSpecs.atsCompatibility}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Best For */}
            <div className="space-y-2.5">
              <h2 className="text-[16px] font-bold text-ink">Best suited for</h2>
              <div className="flex flex-wrap gap-2">
                {template.bestFor.map((role) => (
                  <span
                    key={role}
                    className="px-3 py-1.5 rounded-control bg-surface border border-border-ui text-[13px] font-semibold text-ink"
                  >
                    {role}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Highlights & Section Guide */}
      <section className="bg-surface border-y border-border-ui py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-8">
          <div className="bg-canvas border border-border-ui rounded-card p-6 space-y-4">
            <div className="inline-flex items-center gap-2 text-accent font-bold text-[15px]">
              <Sparkles className="w-4 h-4" />
              <h2>Why recruiters &amp; ATS love this layout</h2>
            </div>
            <ul className="space-y-3 text-[14px] text-ink-muted">
              {template.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-success stroke-[2.5] mt-0.5 flex-shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-canvas border border-border-ui rounded-card p-6 space-y-4">
            <div className="inline-flex items-center gap-2 text-accent font-bold text-[15px]">
              <Layers className="w-4 h-4" />
              <h2>Recommended section order</h2>
            </div>
            <ol className="space-y-2.5 text-[14px] text-ink-muted">
              {template.recommendedSections.map((sec, i) => (
                <li key={sec} className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-accent-soft text-accent text-[12px] font-bold flex items-center justify-center flex-shrink-0">
                    {i + 1}
                  </span>
                  <span className="pt-0.5 text-ink font-medium">{sec}</span>
                </li>
              ))}
            </ol>
            <p className="text-[12.5px] text-ink-muted pt-1">
              Every section can be reordered via drag-and-drop inside the ResumeBuildr editor.
            </p>
          </div>
        </div>
      </section>

      {/* Template FAQ */}
      <section className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <h2 className="text-[24px] sm:text-[28px] font-bold text-ink text-center mb-7">
          {template.name} template FAQ
        </h2>
        <div className="space-y-3.5">
          {template.faqs.map((faq) => (
            <div
              key={faq.id}
              className="bg-surface border border-border-ui rounded-card p-5 space-y-1.5"
            >
              <h3 className="text-[15.5px] font-bold text-ink">{faq.question}</h3>
              <p className="text-[14px] text-ink-muted leading-relaxed">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Related Templates */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="flex items-center justify-between gap-4 mb-6">
          <h2 className="text-[22px] font-bold text-ink">Compare other ATS templates</h2>
          <Link
            to="/resume-templates"
            className="text-[14px] font-semibold text-accent hover:underline inline-flex items-center gap-1"
          >
            <FileText className="w-4 h-4" />
            <span>View all templates</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {relatedTemplates.map((rel, idx) => (
            <Link
              key={rel.slug}
              to={`/resume-templates/${rel.slug}`}
              className="group bg-surface border border-border-ui rounded-card p-3.5 hover:border-accent-border transition-all"
            >
              <LiveResumeThumbnail
                templateOverride={rel.templateKey}
                backdropColor={getTemplateBackdropColor(rel.templateKey, idx)}
                className="w-full h-[210px]"
              />
              <div className="pt-3 flex items-center justify-between">
                <div>
                  <h3 className="text-[16px] font-bold text-ink group-hover:text-accent transition-colors">
                    {rel.name} Template
                  </h3>
                  <p className="text-[12.5px] text-ink-muted line-clamp-1">{rel.tagline}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-accent flex-shrink-0" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </PublicLayout>
  );
};

export default TemplateDetailPage;
