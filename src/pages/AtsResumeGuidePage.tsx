import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Check, ShieldCheck } from "lucide-react";
import { PublicLayout } from "../components/Layout/PublicLayout";
import { OG_IMAGES, SEO, SITE_URL } from "../components/common/SEO";
import { buildBreadcrumbSchema, buildFaqSchema } from "../seo/catalog";

const GUIDE_FAQS = [
  {
    id: "guide-reject",
    question: "Do ATS systems automatically reject resumes?",
    answer:
      "Most modern Applicant Tracking Systems do not auto-reject resumes purely on aesthetics, but poor formatting causes parsers to misread dates, job titles, and skills—meaning recruiters cannot find your profile when searching keywords or filtering experience.",
  },
  {
    id: "guide-columns",
    question: "Are two-column resumes bad for ATS?",
    answer:
      "Two-column layouts with floating text boxes or tables frequently scramble reading order in older enterprise parsers (like Taleo and some Workday configurations). A clean single-column layout guarantees reliable extraction across every system.",
  },
  {
    id: "guide-fonts",
    question: "What are the best ATS-safe resume fonts?",
    answer:
      "Standard sans-serif and serif fonts such as Inter, Arial, Helvetica, Calibri, Georgia, and Times New Roman at 10pt to 12pt body size render reliably and extract cleanly as UTF-8 text.",
  },
];

export const AtsResumeGuidePage: React.FC = () => {
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Complete ATS Resume Guide", path: "/ats-resume-guide" },
  ];

  const structuredData = [
    buildBreadcrumbSchema(breadcrumbs),
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: "The Complete ATS Resume Guide (2026): Formatting, Keywords & Checklist",
      description:
        "Learn how Applicant Tracking Systems like Workday, Greenhouse, and Lever parse resumes—plus concrete rules for layout, headings, dates, fonts, and quantified bullets.",
      url: `${SITE_URL}/ats-resume-guide`,
      image: OG_IMAGES.home,
      datePublished: "2026-12-31",
      dateModified: "2026-12-31",
      author: {
        "@type": "Organization",
        name: "ResumeBuildr",
        url: `${SITE_URL}/`,
      },
      publisher: {
        "@type": "Organization",
        name: "ResumeBuildr",
        logo: {
          "@type": "ImageObject",
          url: `${SITE_URL}/logo.svg`,
        },
      },
    },
    buildFaqSchema(GUIDE_FAQS),
  ];

  return (
    <PublicLayout breadcrumbs={breadcrumbs}>
      <SEO
        title="Complete ATS Resume Guide: Beat Workday, Greenhouse & Lever"
        description="Practical, research-backed guide to passing Applicant Tracking Systems. Learn ATS-safe layout rules, canonical headings, date formats, fonts, and keyword strategy."
        path="/ats-resume-guide"
        type="article"
        publishedTime="2026-12-31"
        modifiedTime="2026-12-31"
        image={OG_IMAGES.home}
        imageAlt="The Complete ATS Resume Guide by ResumeBuildr"
        structuredData={structuredData}
      />

      <article className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
        <header className="space-y-4 pb-8 border-b border-border-ui">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-soft text-accent text-[12px] font-semibold">
            <BookOpen className="w-3.5 h-3.5" />
            <span>ATS Best Practices · Updated 2026</span>
          </div>
          <h1 className="text-[30px] sm:text-[42px] font-bold tracking-tight text-ink leading-[1.14]">
            The Complete ATS Resume Guide: How to Pass Workday, Greenhouse &amp; Lever
          </h1>
          <p className="text-[15.5px] sm:text-[17px] text-ink-muted leading-relaxed">
            A practical engineering breakdown of how Applicant Tracking Systems parse resumes, what
            silently breaks extraction, and the exact checklist you need so your application reaches
            a human recruiter intact.
          </p>
          <nav
            aria-label="Table of contents"
            className="bg-surface border border-border-ui rounded-card p-4 text-[13.5px]"
          >
            <p className="font-bold text-ink mb-2">In this guide:</p>
            <ul className="grid sm:grid-cols-2 gap-1.5 text-accent font-medium">
              <li>
                <a href="#how-ats-works" className="hover:underline">
                  1. How ATS parsing actually works
                </a>
              </li>
              <li>
                <a href="#layout-and-fonts" className="hover:underline">
                  2. Single-column layouts &amp; ATS-safe fonts
                </a>
              </li>
              <li>
                <a href="#headings-and-dates" className="hover:underline">
                  3. Canonical section headings &amp; date formats
                </a>
              </li>
              <li>
                <a href="#bullets-and-keywords" className="hover:underline">
                  4. Action verbs, metrics &amp; keyword alignment
                </a>
              </li>
              <li>
                <a href="#pdf-vs-docx" className="hover:underline">
                  5. PDF vs. DOCX: Which should you submit?
                </a>
              </li>
              <li>
                <a href="#ats-checklist" className="hover:underline">
                  6. Pre-submission ATS checklist
                </a>
              </li>
            </ul>
          </nav>
        </header>

        <section id="how-ats-works" className="space-y-3 scroll-mt-20">
          <h2 className="text-[24px] font-bold text-ink">1. How ATS parsing actually works</h2>
          <p className="text-[15px] text-ink-muted leading-relaxed">
            When you submit a resume on Workday, Greenhouse, Lever, iCIMS, or Taleo, the software
            extracts the underlying text stream from your PDF or DOCX and maps it into structured
            database fields: contact info, job titles, employers, employment dates, education, and
            skills.
          </p>
          <p className="text-[15px] text-ink-muted leading-relaxed">
            Recruiters then search and filter that structured database by title, years of
            experience, location, and required technical skills. If a visual design trick breaks
            parsing—such as putting your email inside a PDF header graphic or splitting dates across
            nested tables—your real qualifications vanish from recruiter search results.
          </p>
        </section>

        <section id="layout-and-fonts" className="space-y-3 scroll-mt-20">
          <h2 className="text-[24px] font-bold text-ink">
            2. Single-column layouts &amp; ATS-safe fonts
          </h2>
          <p className="text-[15px] text-ink-muted leading-relaxed">
            The single highest-leverage improvement you can make is switching from a multi-column
            graphic resume to a crisp single-column layout. Single-column templates guarantee top-to-bottom
            reading order in every parser and give each achievement bullet full horizontal width.
          </p>
          <ul className="space-y-2 text-[14.5px] text-ink-muted">
            <li className="flex items-start gap-2">
              <Check className="w-4 h-4 text-success mt-1 flex-shrink-0" />
              <span>
                <strong className="text-ink">Use standard fonts:</strong> Inter, Arial, Helvetica,
                Calibri, Georgia, or Times New Roman at 10pt–12pt body size.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-4 h-4 text-success mt-1 flex-shrink-0" />
              <span>
                <strong className="text-ink">Avoid skill bars &amp; icons:</strong> Parsers cannot
                interpret "4 out of 5 stars" in Python—list the skill name plainly inside a
                categorized Skills section.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-4 h-4 text-success mt-1 flex-shrink-0" />
              <span>
                <strong className="text-ink">Keep contact info in the document body:</strong> Do not
                hide your email or phone number inside Word header/footer containers.
              </span>
            </li>
          </ul>
          <p className="text-[14.5px] text-ink-muted">
            Need a ready-to-use layout? Browse our{" "}
            <Link to="/resume-templates" className="font-semibold text-accent hover:underline">
              verified ATS resume templates
            </Link>{" "}
            including{" "}
            <Link
              to="/resume-templates/professional"
              className="font-semibold text-accent hover:underline"
            >
              Professional
            </Link>
            ,{" "}
            <Link
              to="/resume-templates/technical"
              className="font-semibold text-accent hover:underline"
            >
              Technical
            </Link>
            , and{" "}
            <Link
              to="/resume-templates/academic"
              className="font-semibold text-accent hover:underline"
            >
              Academic
            </Link>
            .
          </p>
        </section>

        <section id="headings-and-dates" className="space-y-3 scroll-mt-20">
          <h2 className="text-[24px] font-bold text-ink">
            3. Canonical section headings &amp; date formats
          </h2>
          <p className="text-[15px] text-ink-muted leading-relaxed">
            ATS parsers rely on dictionary matching to identify where each section starts. Creative
            titles like &ldquo;Where I&apos;ve Made Magic&rdquo; or &ldquo;My Toolbox&rdquo; fail
            section detection. Stick to clear, standard headings:
          </p>
          <div className="grid sm:grid-cols-2 gap-3 text-[14px]">
            <div className="bg-surface border border-border-ui rounded-card p-4">
              <p className="font-bold text-success mb-1.5">Use these headings</p>
              <p className="text-ink-muted">
                Professional Summary · Work Experience · Education · Technical Skills · Projects ·
                Certifications
              </p>
            </div>
            <div className="bg-surface border border-border-ui rounded-card p-4">
              <p className="font-bold text-ink mb-1.5">Use consistent dates</p>
              <p className="text-ink-muted">
                Jan 2023 – Present, 01/2023 – 08/2025, or 2023-01 – 2025-08. Always include both
                month and year so tenure calculates accurately.
              </p>
            </div>
          </div>
        </section>

        <section id="bullets-and-keywords" className="space-y-3 scroll-mt-20">
          <h2 className="text-[24px] font-bold text-ink">
            4. Action verbs, metrics &amp; keyword alignment
          </h2>
          <p className="text-[15px] text-ink-muted leading-relaxed">
            Passing the parser gets you into the shortlist; strong impact bullets earn the
            interview. Open every experience bullet with a strong action verb (Built, Led, Reduced,
            Automated, Shipped) rather than passive phrasing (&ldquo;Responsible for&rdquo; or
            &ldquo;Worked on&rdquo;), and quantify outcomes with concrete numbers (%, latency,
            revenue, scale, or team size) in at least 40% of bullets.
          </p>
          <p className="text-[15px] text-ink-muted leading-relaxed">
            Mirror exact skill phrasing from the job description naturally inside both your Skills
            section and work bullets—for example, include both &ldquo;AWS&rdquo; and &ldquo;Amazon
            Web Services&rdquo; or &ldquo;PostgreSQL&rdquo; when relevant to your real work.
          </p>
        </section>

        <section id="pdf-vs-docx" className="space-y-3 scroll-mt-20">
          <h2 className="text-[24px] font-bold text-ink">
            5. PDF vs. DOCX: Which should you submit?
          </h2>
          <p className="text-[15px] text-ink-muted leading-relaxed">
            Submit a clean, text-selectable PDF whenever the portal accepts PDFs—it locks your A4
            margins, line breaks, and typography across every recruiter&apos;s operating system.
            Quick test: open your exported PDF and try pressing Ctrl/Cmd+A then copy-pasting into a
            plain text editor. If the words appear in exact reading order, your PDF is ATS-ready.
          </p>
        </section>

        <section
          id="ats-checklist"
          className="bg-surface border border-border-ui rounded-card p-6 space-y-4 scroll-mt-20"
        >
          <div className="inline-flex items-center gap-2 text-accent font-bold text-[16px]">
            <ShieldCheck className="w-5 h-5" />
            <h2>6. Quick pre-submission ATS checklist</h2>
          </div>
          <ul className="space-y-2 text-[14.5px] text-ink-muted">
            {[
              "Full name, valid email, phone number, city/country, and full https:// LinkedIn or GitHub URL in plain text",
              "Single-column layout with zero tables, text boxes, or decorative icon glyphs",
              "Canonical headings: Experience, Education, Skills, Projects, Certifications",
              "Consistent Month + Year dates in reverse chronological order",
              "At least 40% of bullets include measurable numbers and start with strong action verbs",
              "Text-selectable A4 PDF under 2 pages (approx. 350–900 words)",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-success stroke-[2.5] mt-1 flex-shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to="/ats-resume-checker"
              className="inline-flex items-center gap-2 px-5 min-h-[44px] rounded-control bg-accent text-white text-[14px] font-semibold hover:bg-accent-hover transition-colors"
            >
              <span>Run free instant ATS check</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/ai-resume-builder"
              className="inline-flex items-center gap-2 px-5 min-h-[44px] rounded-control bg-canvas text-ink border border-border-ui hover:border-border-ui-strong text-[14px] font-semibold transition-colors"
            >
              Convert your PDF with AI
            </Link>
          </div>
        </section>

        {/* FAQ */}
        <section className="space-y-4 pt-4">
          <h2 className="text-[24px] font-bold text-ink">Frequently asked questions</h2>
          {GUIDE_FAQS.map((faq) => (
            <div
              key={faq.id}
              className="bg-surface border border-border-ui rounded-card p-5 space-y-1.5"
            >
              <h3 className="text-[15.5px] font-bold text-ink">{faq.question}</h3>
              <p className="text-[14px] text-ink-muted leading-relaxed">{faq.answer}</p>
            </div>
          ))}
        </section>
      </article>
    </PublicLayout>
  );
};

export default AtsResumeGuidePage;
