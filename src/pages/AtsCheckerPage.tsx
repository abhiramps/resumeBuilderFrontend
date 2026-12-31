import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileSearch,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { PublicLayout } from "../components/Layout/PublicLayout";
import { OG_IMAGES, SEO, SITE_URL } from "../components/common/SEO";
import { useAuth } from "../contexts/AuthContext";
import { buildBreadcrumbSchema, buildFaqSchema } from "../seo/catalog";
import { canonicalHeading, isValidEmail, isValidPhone } from "../utils/atsValidator";

const SAMPLE_RESUME_TEXT = `Maya Nair
Senior Backend Engineer | San Francisco, CA
maya.nair@example.com | +1 415 555 0192 | https://linkedin.com/in/mayanair

SUMMARY
Backend engineer with 6+ years of experience building high-throughput PostgreSQL and Node.js services.

EXPERIENCE
Senior Backend Engineer — Orbit Labs (Jan 2023 – Present)
- Cut checkout API p95 latency by 38% by redesigning PostgreSQL indexes and Redis caching.
- Built an idempotent billing webhook pipeline processing 1.4M events/month across 3 regions.
- Led migration of 4 legacy services to serverless AWS Lambda, reducing monthly compute spend by $4,200.

EDUCATION
B.S. in Computer Science — University of Washington (2015 – 2019)

SKILLS
TypeScript, Node.js, PostgreSQL, AWS Lambda, Redis, Docker, GraphQL, System Design`;

interface InstantDiagnostic {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

const WEAK_PHRASES_RE =
  /\b(responsible for|worked on|worked with|helped with|duties included|assisted with|involved in)\b/i;
const DECORATIVE_RE = /[◦▪▫■□●○◆◇★☆♦♣♠♥✓✔✗✘➤➢➔→←↑↓☎✆✉❖❯]|\p{Extended_Pictographic}/u;
const METRIC_RE = /(\d+%|\$\d+|\d+\+|\d+[kKmMbB]\b|\b\d+\s*(users|engineers|clients|services|regions|hours|days|months|years|ms|x)\b)/i;

function evaluateRawResumeText(raw: string): {
  score: number;
  wordCount: number;
  checks: InstantDiagnostic[];
} {
  const trimmed = raw.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  const emailMatch = trimmed.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  const hasEmail = Boolean(emailMatch && isValidEmail(emailMatch[0]));

  const phoneMatch = trimmed.match(/(?:\+?\d[\d\s().-]{6,18}\d)/);
  const hasPhone = Boolean(phoneMatch && isValidPhone(phoneMatch[0]));

  const detectedHeadings = new Set<string>();
  for (const line of lines) {
    if (line.length <= 42) {
      const canonical = canonicalHeading(line);
      if (canonical) detectedHeadings.add(canonical);
    }
  }
  const hasCoreHeadings =
    detectedHeadings.has("experience") &&
    (detectedHeadings.has("skills") || detectedHeadings.has("education"));

  const bullets = lines.filter((l) => /^[-•*]\s+/.test(l));
  const metricBullets = bullets.filter((b) => METRIC_RE.test(b)).length;
  const hasQuantifiedImpact =
    bullets.length > 0 ? metricBullets / bullets.length >= 0.35 : METRIC_RE.test(trimmed);

  const hasWeakPhrases = WEAK_PHRASES_RE.test(trimmed);
  const hasDecorativeGlyphs = DECORATIVE_RE.test(trimmed);
  const goodLength = wordCount >= 120 && wordCount <= 1100;

  const checks: InstantDiagnostic[] = [
    {
      id: "email",
      label: "Parseable email address",
      passed: hasEmail,
      detail: hasEmail
        ? "Valid email detected cleanly in plain text."
        : "Include a standard email address (e.g., name@example.com) in your top header.",
    },
    {
      id: "phone",
      label: "Recognisable phone number",
      passed: hasPhone,
      detail: hasPhone
        ? "Phone number format is readable by ATS contact extractors."
        : "Add a standard 7-15 digit phone number so recruiters can reach you.",
    },
    {
      id: "headings",
      label: "Standard ATS section headings",
      passed: hasCoreHeadings,
      detail: hasCoreHeadings
        ? `Recognised standard headings: ${Array.from(detectedHeadings).join(", ")}.`
        : "Use clear standalone headings like Experience, Skills, and Education on their own lines.",
    },
    {
      id: "metrics",
      label: "Quantified achievement metrics",
      passed: hasQuantifiedImpact,
      detail: hasQuantifiedImpact
        ? "Found measurable metrics (%, $, scale) inside your accomplishments."
        : "Quantify at least 40% of experience bullets with numbers, percentages, or dollar impact.",
    },
    {
      id: "weak",
      label: "Action-driven language (no passive fillers)",
      passed: !hasWeakPhrases,
      detail: !hasWeakPhrases
        ? "No weak filler phrases like 'responsible for' or 'worked on' detected."
        : "Replace passive phrases like 'responsible for' or 'worked on' with strong action verbs (Built, Led, Reduced).",
    },
    {
      id: "symbols",
      label: "Clean UTF-8 characters (no decorative symbols)",
      passed: !hasDecorativeGlyphs,
      detail: !hasDecorativeGlyphs
        ? "No emoji or special icon glyphs that break legacy ATS parsers."
        : "Remove decorative glyphs (★, ✓, →) or emoji; use standard hyphens or round bullets.",
    },
    {
      id: "length",
      label: "Optimal resume length",
      passed: goodLength,
      detail: goodLength
        ? `${wordCount} words—within the scannable 1-2 page sweet spot.`
        : wordCount < 120
          ? `${wordCount} words—paste your full resume text for an accurate check (aim for 250-900 words).`
          : `${wordCount} words—consider tightening to keep within 1-2 pages.`,
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  const score = Math.round((passedCount / checks.length) * 100);
  return { score, wordCount, checks };
}

const ATS_CHECKER_FAQS = [
  {
    id: "ats-how",
    question: "How does ResumeBuildr's ATS resume checker work?",
    answer:
      "ResumeBuildr uses a two-stage ATS engine: first, an instant rule-based analyzer evaluates contact details, canonical section headings, date consistency, ATS-safe typography, action verbs, and quantified impact directly in your browser. Second, our optional AI deep check compares your resume against a target job description to surface missing keywords and tailored rewrites.",
  },
  {
    id: "ats-privacy",
    question: "Is the instant ATS check on this page private?",
    answer:
      "Yes. The quick text checker on this page runs 100% locally in your browser—your pasted text is never sent to a server or stored.",
  },
  {
    id: "ats-score",
    question: "What is a good ATS resume score?",
    answer:
      "Aim for 80+ on formatting and completeness checks so automated parsers extract every section cleanly, and then tailor skills and phrasing to mirror the exact requirements of the job description you are applying to.",
  },
  {
    id: "ats-pdf",
    question: "Should I upload a PDF or DOCX to an Applicant Tracking System?",
    answer:
      "Modern ATS platforms (Workday, Greenhouse, Lever, Ashby) parse clean text-selectable PDFs reliably while preserving your exact layout. Avoid image-only or Canva-flattened PDFs whose text cannot be highlighted.",
  },
];

export const AtsCheckerPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [resumeText, setResumeText] = useState(SAMPLE_RESUME_TEXT);
  const result = useMemo(() => evaluateRawResumeText(resumeText), [resumeText]);

  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Free ATS Resume Checker", path: "/ats-resume-checker" },
  ];

  const structuredData = [
    buildBreadcrumbSchema(breadcrumbs),
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "ResumeBuildr Free ATS Resume Checker",
      url: `${SITE_URL}/ats-resume-checker`,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      description:
        "Instant, privacy-safe ATS resume checker. Test contact readability, standard headings, quantified metrics, action verbs, and ATS-safe characters right in your browser.",
    },
    buildFaqSchema(ATS_CHECKER_FAQS),
  ];

  return (
    <PublicLayout breadcrumbs={breadcrumbs}>
      <SEO
        title="Free ATS Resume Checker & Instant Score"
        description="Check your resume for ATS compatibility in seconds. Test headings, contact parsing, quantified metrics, and weak phrasing free in your browser—or run an AI job-description match."
        path="/ats-resume-checker"
        image={OG_IMAGES.home}
        imageAlt="ResumeBuildr Free ATS Resume Checker"
        structuredData={structuredData}
      />

      {/* Hero + Interactive Checker */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 sm:pt-14">
        <div className="max-w-3xl space-y-4 mb-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-soft text-success text-[12px] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>100% Client-Side Instant Check · No Sign-Up Required</span>
          </div>
          <h1 className="text-[32px] sm:text-[44px] font-bold tracking-tight text-ink leading-[1.12]">
            Free ATS Resume Checker
          </h1>
          <p className="text-[15px] sm:text-[17px] text-ink-muted leading-relaxed">
            Paste your resume text below to run an instant, transparent ATS diagnostic covering
            contact parsing, standard section headings, quantified metrics, action verbs, and
            parser-safe characters—powered by the same engine inside ResumeBuildr.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Text Input */}
          <div className="lg:col-span-7 bg-surface border border-border-ui rounded-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="ats-quick-input" className="text-[14px] font-bold text-ink">
                Paste your resume text
              </label>
              <div className="flex items-center gap-2 text-[12px]">
                <span className="text-ink-muted">{result.wordCount} words</span>
                <button
                  type="button"
                  onClick={() => setResumeText(SAMPLE_RESUME_TEXT)}
                  className="font-semibold text-accent hover:underline"
                >
                  Load sample
                </button>
                <button
                  type="button"
                  onClick={() => setResumeText("")}
                  className="font-semibold text-ink-muted hover:text-ink"
                >
                  Clear
                </button>
              </div>
            </div>
            <textarea
              id="ats-quick-input"
              rows={15}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste your plain-text resume here to test ATS readability..."
              className="w-full rounded-control border border-border-ui bg-canvas px-3.5 py-3 text-[13.5px] font-mono text-ink leading-relaxed focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <p className="text-[12px] text-ink-muted">
              Privacy note: This instant check runs entirely in your browser. Want to upload a PDF
              or DOCX and score against a specific Job Description?{" "}
              <Link
                to={isAuthenticated ? "/dashboard" : "/signup"}
                className="font-semibold text-accent hover:underline"
              >
                Open the full AI ATS Analyzer
              </Link>
              .
            </p>
          </div>

          {/* Live Diagnostic Results */}
          <div className="lg:col-span-5 bg-surface border border-border-ui rounded-card p-5 space-y-5">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-border-ui">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted">
                  Instant ATS Health
                </p>
                <p className="text-[34px] font-extrabold text-ink leading-tight mt-0.5">
                  {result.score}
                  <span className="text-[16px] font-semibold text-ink-muted">/100</span>
                </p>
              </div>
              <div
                className={`px-3 py-1.5 rounded-full text-[12px] font-bold ${
                  result.score >= 80
                    ? "bg-success-soft text-success"
                    : result.score >= 55
                      ? "bg-amber-50 text-amber-800 border border-amber-200"
                      : "bg-red-50 text-red-700 border border-red-200"
                }`}
              >
                {result.score >= 80
                  ? "ATS Strong"
                  : result.score >= 55
                    ? "Needs Polish"
                    : "At Risk"}
              </div>
            </div>

            <ul className="space-y-3">
              {result.checks.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start gap-2.5 text-[13.5px] bg-canvas rounded-control p-3 border border-border-ui/70"
                >
                  {item.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-success mt-0.5 flex-shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                  )}
                  <div>
                    <p className="font-semibold text-ink">{item.label}</p>
                    <p className="text-[12.5px] text-ink-muted mt-0.5 leading-snug">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            <Link
              to={isAuthenticated ? "/dashboard" : "/signup"}
              className="w-full inline-flex items-center justify-center gap-2 px-5 min-h-[46px] rounded-control bg-accent text-white text-[14px] font-semibold hover:bg-accent-hover transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>Run Full AI JD Match &amp; Fix Automatically</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Two-Stage Engine Explanation */}
      <section className="bg-surface border-y border-border-ui py-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-8 space-y-2">
            <h2 className="text-[26px] sm:text-[32px] font-bold text-ink">
              Two-stage ATS evaluation: Formatting + AI Role Match
            </h2>
            <p className="text-[14.5px] text-ink-muted">
              Most resume checkers spit out a vague score without telling you what broke.
              ResumeBuildr separates deterministic parsing rules from role-specific AI analysis.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            {[
              {
                icon: ShieldCheck,
                title: "1. Instant Format Guardrails",
                desc: "Checks contact info, canonical section titles, chronological date order, readable 9-14pt typography, and special symbol traps as you type.",
              },
              {
                icon: FileSearch,
                title: "2. Deep AI Job Description Match",
                desc: "Paste any target job posting inside the editor to uncover missing technical keywords, skill gaps, and tailored bullet suggestions.",
              },
              {
                icon: Zap,
                title: "3. One-Click Fix Jumps",
                desc: "Every diagnostic links straight to the exact section and field in your resume so you fix issues in seconds and export a crisp A4 PDF.",
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="bg-canvas border border-border-ui rounded-card p-6 space-y-3"
                >
                  <div className="w-10 h-10 rounded-control bg-accent-soft text-accent flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-[17px] font-bold text-ink">{card.title}</h3>
                  <p className="text-[14px] text-ink-muted leading-relaxed">{card.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <h2 className="text-[24px] sm:text-[30px] font-bold text-ink text-center mb-8">
          ATS Resume Checker FAQ
        </h2>
        <div className="space-y-4">
          {ATS_CHECKER_FAQS.map((faq) => (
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
    </PublicLayout>
  );
};

export default AtsCheckerPage;
