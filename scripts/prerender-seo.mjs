import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "dist");
const publicDir = path.join(rootDir, "public");
const SITE_URL = "https://resumebuildr.org";
const OG_HOME = `${SITE_URL}/og-home.png`;
const OG_PRICING = `${SITE_URL}/og-pricing.png`;
const OG_AUTH = `${SITE_URL}/og-auth.png`;
const LASTMOD = new Date().toISOString().slice(0, 10);

const SHARED_NAV_HTML = `
  <header>
    <nav aria-label="Primary">
      <a href="/">ResumeBuildr</a>
      <a href="/resume-templates">Templates</a>
      <a href="/ats-resume-checker">ATS Checker</a>
      <a href="/ai-resume-builder">AI Builder</a>
      <a href="/ats-resume-guide">ATS Guide</a>
      <a href="/pricing">Pricing</a>
      <a href="/login">Sign In</a>
      <a href="/signup">Get Started Free</a>
    </nav>
  </header>
`;

const SHARED_FOOTER_HTML = `
  <footer>
    <a href="/ai-resume-builder">AI Resume Builder</a>
    <a href="/ats-resume-checker">Free ATS Resume Checker</a>
    <a href="/resume-templates">ATS Resume Templates</a>
    <a href="/resume-templates/professional">Professional Template</a>
    <a href="/resume-templates/modern">Modern Template</a>
    <a href="/resume-templates/classic">Classic Template</a>
    <a href="/resume-templates/minimal">Minimal Template</a>
    <a href="/resume-templates/academic">Academic Template</a>
    <a href="/resume-templates/technical">Technical Template</a>
    <a href="/ats-resume-guide">Complete ATS Resume Guide</a>
    <a href="/pricing">Pricing &amp; Plans</a>
    <a href="/terms">Terms of Service</a>
    <a href="/privacy-policy">Privacy Policy</a>
  </footer>
`;

function breadcrumbSchema(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.path === "/" ? `${SITE_URL}/` : `${SITE_URL}${item.path}`,
    })),
  };
}

function faqSchema(faqs) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

const HOME_FAQS = [
  {
    question: "How does the AI resume import and enhancement work?",
    answer:
      "Upload any PDF, DOCX, TXT, or JSON resume (or paste raw text). ResumeBuildr automatically runs AI-powered extraction by default (with layout-aware deterministic fallback) to accurately structure roles, dates, skills, and bullet points, then shows a Match Score Ring so you can review and remap everything before saving.",
  },
  {
    question: "Can I import my existing resume without retyping everything?",
    answer:
      "Yes. Your contact details, work experience, achievements, projects, skills, education, and certifications are automatically mapped into editable outline sections so you can refine and switch templates immediately.",
  },
  {
    question: "Will Applicant Tracking Systems (ATS) read these templates accurately?",
    answer:
      "Yes. Every built-in template uses clean semantic structure, text-selectable PDF output, standard ATS-safe typefaces (Inter, Arial, Helvetica, Calibri, Georgia, Times New Roman), and single-column hierarchy verified against modern ATS parsers like Workday, Greenhouse, and Lever.",
  },
  {
    question: "Does PDF export match my live preview without watermarks?",
    answer:
      "Yes. Our server-side Chromium PDF engine renders the exact A4 pagination, margins, and typography shown in your live preview with zero watermarks.",
  },
  {
    question: "Can I start using ResumeBuildr for free with no credit card required?",
    answer:
      "Yes. Start free with no credit card required to create resumes, import existing PDF or DOCX files, run instant ATS checks, publish recruiter share links, and export watermark-free A4 PDFs, with Plus and Pro upgrades available whenever you need higher monthly AI and resume limits.",
  },
  {
    question: "Is my resume data private, and can I export or delete it anytime?",
    answer:
      "Your resumes are private by default unless you explicitly create a public share link (which you can revoke with one click). You can export full JSON backups anytime or permanently delete your account and all associated data directly from Account settings.",
  },
];

const TEMPLATE_SPECS = [
  {
    slug: "professional",
    name: "Professional",
    title: "Professional ATS Resume Template (Free PDF) | ResumeBuildr",
    description:
      "Use the Professional ATS resume template on ResumeBuildr. Single-column hierarchy, crisp typography, live A4 preview, and watermark-free PDF export.",
    summary:
      "Engineered from high-converting software engineering and product resumes, pairing a crisp centered header with clean section dividers and right-aligned dates for Workday, Greenhouse, and Lever.",
    roles: ["Backend & Full-Stack Engineers", "Product Managers", "Operations & Strategy Leads"],
  },
  {
    slug: "modern",
    name: "Modern",
    title: "Modern ATS-Friendly Resume Template (Free PDF) | ResumeBuildr",
    description:
      "Build a standout resume with the Modern ATS template. Clean contemporary styling, subtle accent hierarchy, live A4 editing, and watermark-free PDF export.",
    summary:
      "Combines sharp typographic hierarchy and restrained color accents with a strictly parseable single-column document flow—ideal for frontend, design, growth, and startup roles.",
    roles: ["Frontend & Mobile Developers", "Product & UX Designers", "Growth & Marketing Specialists"],
  },
  {
    slug: "classic",
    name: "Classic",
    title: "Classic ATS Resume Template - Traditional Serif Format | ResumeBuildr",
    description:
      "Create a timeless resume with the Classic ATS template. Traditional serif typography, clean horizontal rules, and exact A4 PDF output for consulting, finance, and enterprise roles.",
    summary:
      "Modeled on the gold-standard chronological format preferred by investment banks, management consultancies, and enterprise hiring committees.",
    roles: ["Finance, Banking & Consulting", "Legal & Compliance Roles", "Senior Management & Directors"],
  },
  {
    slug: "minimal",
    name: "Minimal",
    title: "Minimal ATS Resume Template - Clean One-Page Format | ResumeBuildr",
    description:
      "Build a crisp, space-efficient resume with the Minimal ATS template. Ideal for one-page resumes with high readability, live A4 preview, and free PDF export.",
    summary:
      "Ultra-clean, space-efficient single-column layout tuned to fit rich experience cleanly on one A4 page without sacrificing readability.",
    roles: ["Early-Career & New Grad Applicants", "Data Analysts & Scientists", "One-Page Resume Conversions"],
  },
  {
    slug: "academic",
    name: "Academic",
    title: "Academic & LaTeX-Style ATS Resume Template | ResumeBuildr",
    description:
      "Get the clean LaTeX academic CV look without writing TeX code. ATS-friendly template built for software engineers, ML researchers, and graduate applicants.",
    summary:
      "Delivers the crisp precision of a classic LaTeX CV with a live visual A4 editor and clean UTF-8 selectable PDF text for CS graduates, ML researchers, and FAANG candidates.",
    roles: ["Computer Science & Engineering Graduates", "Machine Learning & AI Researchers", "FAANG Engineering Candidates"],
  },
  {
    slug: "technical",
    name: "Technical",
    title: "Technical & Software Engineer ATS Resume Template | ResumeBuildr",
    description:
      "Download an ATS-ready software engineer resume template. Highlight languages, frameworks, system architecture, and quantified impact with live A4 PDF export.",
    summary:
      "Built specifically for software, DevOps, QA, and cloud engineers with categorized technical skills, scannable standard bullets, and project links.",
    roles: ["Software & Systems Engineers", "DevOps, SRE & Cloud Architects", "QA Automation & Data Engineers"],
  },
];

const ROUTES = [
  {
    route: "/",
    outputFile: path.join(distDir, "index.html"),
    title: "ResumeBuildr - AI-First ATS Resume Builder",
    description:
      "Build an AI-structured, ATS-proof resume in minutes. Import PDF or DOCX with AI parsing, edit directly on a live A4 canvas, run transparent ATS checks, and export watermark-free PDFs.",
    canonical: `${SITE_URL}/`,
    image: OG_HOME,
    imageAlt: "ResumeBuildr - AI-First ATS Resume Builder",
    ogType: "website",
    inSitemap: true,
    changefreq: "weekly",
    priority: "1.0",
    structuredData: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebSite",
          name: "ResumeBuildr",
          alternateName: ["ATS Resume Builder", "ResumeBuilder"],
          url: `${SITE_URL}/`,
        },
        {
          "@type": "Organization",
          name: "ResumeBuildr",
          url: `${SITE_URL}/`,
          logo: `${SITE_URL}/logo.svg`,
          sameAs: [
            "https://github.com/abhiramps",
            "https://www.linkedin.com/in/abhiramps",
          ],
        },
        {
          "@type": "SoftwareApplication",
          name: "ResumeBuildr",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          url: `${SITE_URL}/`,
          image: OG_HOME,
          description:
            "AI-first ATS-friendly resume builder with real-time A4 preview, ATS-optimized templates, version control, and watermark-free PDF export.",
          offers: {
            "@type": "AggregateOffer",
            lowPrice: "0",
            highPrice: "9",
            priceCurrency: "USD",
            offerCount: "3",
          },
          featureList: [
            "AI-powered PDF, DOCX, TXT, and JSON resume import",
            "On-demand AI layout & section enhancement",
            "Direct inline canvas editing with live A4 pagination",
            "Instant ATS diagnostics with one-click Fix jumps",
            "Watermark-free A4 PDF export",
            "Resume version history snapshots and rollback",
            "Shareable recruiter links with view analytics",
          ],
        },
        {
          "@type": "FAQPage",
          mainEntity: HOME_FAQS.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: item.answer,
            },
          })),
        },
      ],
    },
    bodyHtml: `
      ${SHARED_NAV_HTML}
      <main>
        <section>
          <h1>Build an AI-structured, ATS-ready resume in minutes.</h1>
          <p>Upload any PDF or DOCX and let AI parse, structure, and enhance your sections with transparent confidence scores. Edit directly on a live A4 canvas and export crisp, watermark-free PDFs.</p>
          <a href="/signup">Start building with AI</a>
          <a href="/resume-templates">Browse ATS templates</a>
          <a href="/ats-resume-checker">Free ATS Resume Checker</a>
        </section>
        <section id="features">
          <h2>Everything you need, engineered without clutter</h2>
          <ul>
            <li><strong>AI Multi-Format Import:</strong> Upload PDF, DOCX, TXT, or JSON resumes with automatic section extraction and confidence scoring.</li>
            <li><strong>Direct Inline Canvas Edit:</strong> Click directly on the live A4 page to polish copy with instant pagination updates.</li>
            <li><strong>Transparent ATS Checks:</strong> Real-time checks for contact info, standard headings, dates, fonts, and metrics with one-click Fix jumps.</li>
            <li><strong>ATS-Verified Templates:</strong> Compare <a href="/resume-templates/professional">Professional</a>, <a href="/resume-templates/modern">Modern</a>, <a href="/resume-templates/classic">Classic</a>, <a href="/resume-templates/minimal">Minimal</a>, <a href="/resume-templates/academic">Academic</a>, and <a href="/resume-templates/technical">Technical</a> layouts.</li>
            <li><strong>Version Snapshots &amp; Share Links:</strong> Maintain role-specific versions and publish clean recruiter links.</li>
          </ul>
        </section>
        <section id="faq">
          <h2>Common questions, answered clearly</h2>
          ${HOME_FAQS.map((f) => `<h3>${f.question}</h3><p>${f.answer}</p>`).join("")}
        </section>
      </main>
      ${SHARED_FOOTER_HTML}
    `,
  },
  {
    route: "/resume-templates",
    outputFile: path.join(distDir, "resume-templates", "index.html"),
    title: "ATS-Friendly Resume Templates (Free A4 PDF) | ResumeBuildr",
    description:
      "Browse ATS-verified resume templates built for Workday, Greenhouse, and Lever. Compare Professional, Modern, Classic, Minimal, Academic, and Technical A4 layouts.",
    canonical: `${SITE_URL}/resume-templates`,
    image: OG_HOME,
    imageAlt: "ResumeBuildr ATS-Friendly Resume Templates",
    ogType: "website",
    inSitemap: true,
    changefreq: "weekly",
    priority: "0.9",
    structuredData: {
      "@context": "https://schema.org",
      "@graph": [
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "ATS Resume Templates", path: "/resume-templates" },
        ]),
        {
          "@type": "CollectionPage",
          name: "ATS-Friendly Resume Templates (Free A4 PDF) | ResumeBuildr",
          url: `${SITE_URL}/resume-templates`,
          description:
            "Browse ATS-verified resume templates built for Workday, Greenhouse, and Lever.",
          mainEntity: {
            "@type": "ItemList",
            itemListElement: TEMPLATE_SPECS.map((tpl, idx) => ({
              "@type": "ListItem",
              position: idx + 1,
              name: `${tpl.name} Resume Template`,
              url: `${SITE_URL}/resume-templates/${tpl.slug}`,
            })),
          },
        },
      ],
    },
    bodyHtml: `
      ${SHARED_NAV_HTML}
      <main>
        <h1>ATS-friendly resume templates built for interviews</h1>
        <p>Every ResumeBuildr template uses clean single-column structure, standard readable typography, and text-selectable A4 PDF output verified for Workday, Greenhouse, Lever, and Taleo.</p>
        <ul>
          ${TEMPLATE_SPECS.map(
            (tpl) =>
              `<li><h2><a href="/resume-templates/${tpl.slug}">${tpl.name} Template</a></h2><p>${tpl.summary}</p></li>`
          ).join("")}
        </ul>
        <p><a href="/ats-resume-checker">Check your current resume ATS score</a> or <a href="/ats-resume-guide">read our complete ATS Resume Guide</a>.</p>
      </main>
      ${SHARED_FOOTER_HTML}
    `,
  },
  ...TEMPLATE_SPECS.map((tpl) => ({
    route: `/resume-templates/${tpl.slug}`,
    outputFile: path.join(distDir, "resume-templates", tpl.slug, "index.html"),
    title: tpl.title,
    description: tpl.description,
    canonical: `${SITE_URL}/resume-templates/${tpl.slug}`,
    image: OG_HOME,
    imageAlt: `${tpl.name} ATS Resume Template preview on ResumeBuildr`,
    ogType: "website",
    inSitemap: true,
    changefreq: "monthly",
    priority: "0.8",
    structuredData: {
      "@context": "https://schema.org",
      "@graph": [
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "ATS Resume Templates", path: "/resume-templates" },
          { name: `${tpl.name} Template`, path: `/resume-templates/${tpl.slug}` },
        ]),
        {
          "@type": "WebPage",
          name: tpl.title,
          url: `${SITE_URL}/resume-templates/${tpl.slug}`,
          description: tpl.description,
        },
      ],
    },
    bodyHtml: `
      ${SHARED_NAV_HTML}
      <main>
        <h1>${tpl.name} ATS Resume Template</h1>
        <p>${tpl.summary}</p>
        <h2>Best suited for</h2>
        <ul>${tpl.roles.map((r) => `<li>${r}</li>`).join("")}</ul>
        <p><a href="/signup">Use the ${tpl.name} template free</a> · <a href="/resume-templates">Browse all ATS templates</a></p>
      </main>
      ${SHARED_FOOTER_HTML}
    `,
  })),
  {
    route: "/ats-resume-checker",
    outputFile: path.join(distDir, "ats-resume-checker", "index.html"),
    title: "Free ATS Resume Checker & Instant Score | ResumeBuildr",
    description:
      "Check your resume for ATS compatibility in seconds. Test headings, contact parsing, quantified metrics, and weak phrasing free in your browser—or run an AI job-description match.",
    canonical: `${SITE_URL}/ats-resume-checker`,
    image: OG_HOME,
    imageAlt: "ResumeBuildr Free ATS Resume Checker",
    ogType: "website",
    inSitemap: true,
    changefreq: "weekly",
    priority: "0.9",
    structuredData: {
      "@context": "https://schema.org",
      "@graph": [
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Free ATS Resume Checker", path: "/ats-resume-checker" },
        ]),
        {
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
            "Instant, privacy-safe ATS resume checker testing contact readability, standard headings, quantified metrics, action verbs, and ATS-safe characters.",
        },
      ],
    },
    bodyHtml: `
      ${SHARED_NAV_HTML}
      <main>
        <h1>Free ATS Resume Checker</h1>
        <p>Run an instant, privacy-safe ATS diagnostic directly in your browser covering parseable email and phone fields, canonical section headings, quantified metrics, strong action verbs, and clean UTF-8 characters.</p>
        <h2>Two-stage ATS evaluation: Formatting + AI Role Match</h2>
        <ul>
          <li>Instant deterministic format guardrails for Workday, Greenhouse, Lever, and Taleo</li>
          <li>Optional deep AI job-description matching to surface missing keywords</li>
          <li>One-click Fix jumps straight to the section and field that needs attention</li>
        </ul>
        <a href="/signup">Run Full AI JD Match Free</a>
      </main>
      ${SHARED_FOOTER_HTML}
    `,
  },
  {
    route: "/ai-resume-builder",
    outputFile: path.join(distDir, "ai-resume-builder", "index.html"),
    title: "AI Resume Builder & PDF/DOCX Resume Parser | ResumeBuildr",
    description:
      "Turn any messy PDF or DOCX into an ATS-ready resume in seconds. AI extraction with confidence scores, direct A4 canvas editing, and watermark-free PDF export.",
    canonical: `${SITE_URL}/ai-resume-builder`,
    image: OG_HOME,
    imageAlt: "ResumeBuildr AI Resume Builder",
    ogType: "website",
    inSitemap: true,
    changefreq: "weekly",
    priority: "0.9",
    structuredData: {
      "@context": "https://schema.org",
      "@graph": [
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "AI Resume Builder", path: "/ai-resume-builder" },
        ]),
        {
          "@type": "SoftwareApplication",
          name: "ResumeBuildr AI Resume Builder",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          url: `${SITE_URL}/ai-resume-builder`,
          image: OG_HOME,
          offers: {
            "@type": "AggregateOffer",
            lowPrice: "0",
            highPrice: "9",
            priceCurrency: "USD",
            offerCount: "3",
          },
        },
      ],
    },
    bodyHtml: `
      ${SHARED_NAV_HTML}
      <main>
        <h1>The AI resume builder that keeps you in complete control</h1>
        <p>Upload any existing PDF, DOCX, TXT, or JSON resume. Layout-aware AI parsing extracts your experience, dates, skills, and projects with transparent confidence scores so you can edit directly on a live A4 canvas and export exact watermark-free PDFs.</p>
        <ol>
          <li>Upload PDF, DOCX, TXT, or JSON resume files</li>
          <li>Review Match Score Ring and remap sections before saving</li>
          <li>Edit inline on the live A4 preview, run ATS checks, and export print-ready PDFs</li>
        </ol>
        <a href="/signup">Start building free</a>
      </main>
      ${SHARED_FOOTER_HTML}
    `,
  },
  {
    route: "/ats-resume-guide",
    outputFile: path.join(distDir, "ats-resume-guide", "index.html"),
    title: "Complete ATS Resume Guide: Beat Workday, Greenhouse & Lever | ResumeBuildr",
    description:
      "Practical, research-backed guide to passing Applicant Tracking Systems. Learn ATS-safe layout rules, canonical headings, date formats, fonts, and keyword strategy.",
    canonical: `${SITE_URL}/ats-resume-guide`,
    image: OG_HOME,
    imageAlt: "The Complete ATS Resume Guide by ResumeBuildr",
    ogType: "article",
    inSitemap: true,
    changefreq: "monthly",
    priority: "0.8",
    structuredData: {
      "@context": "https://schema.org",
      "@graph": [
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Complete ATS Resume Guide", path: "/ats-resume-guide" },
        ]),
        {
          "@type": "Article",
          headline: "The Complete ATS Resume Guide: How to Pass Workday, Greenhouse & Lever",
          url: `${SITE_URL}/ats-resume-guide`,
          image: OG_HOME,
          datePublished: LASTMOD,
          dateModified: LASTMOD,
          author: { "@type": "Organization", name: "ResumeBuildr", url: `${SITE_URL}/` },
          publisher: {
            "@type": "Organization",
            name: "ResumeBuildr",
            logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.svg` },
          },
        },
      ],
    },
    bodyHtml: `
      ${SHARED_NAV_HTML}
      <main>
        <article>
          <h1>The Complete ATS Resume Guide: How to Pass Workday, Greenhouse &amp; Lever</h1>
          <p>Learn how Applicant Tracking Systems parse resumes, why single-column layouts outperform two-column templates, which standard headings and date formats extract cleanly, and how to quantify achievements for recruiter searches.</p>
          <h2>1. How ATS parsing actually works</h2>
          <p>ATS platforms extract plain text and map contact info, titles, employers, dates, education, and skills into searchable database fields.</p>
          <h2>2. Single-column layouts &amp; ATS-safe fonts</h2>
          <p>Use single-column hierarchy and standard fonts like Inter, Arial, Helvetica, Calibri, Georgia, or Times New Roman at 10-12pt.</p>
          <h2>3. Canonical section headings &amp; date formats</h2>
          <p>Use standard titles (Work Experience, Education, Skills, Projects) and consistent Month/Year dates.</p>
          <p><a href="/ats-resume-checker">Test your resume with our free ATS Checker</a> or <a href="/resume-templates">pick an ATS-verified template</a>.</p>
        </article>
      </main>
      ${SHARED_FOOTER_HTML}
    `,
  },
  {
    route: "/pricing",
    outputFile: path.join(distDir, "pricing", "index.html"),
    title: "Pricing & Plans | ResumeBuildr",
    description:
      "Compare Free, Plus, and Pro plans on ResumeBuildr. Unlock unlimited resumes, Pro ATS templates, AI resume imports, and deep AI ATS checks.",
    canonical: `${SITE_URL}/pricing`,
    image: OG_PRICING,
    imageAlt: "ResumeBuildr Pricing & Plans",
    ogType: "website",
    inSitemap: true,
    changefreq: "weekly",
    priority: "0.8",
    structuredData: {
      "@context": "https://schema.org",
      "@graph": [
        breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Pricing & Plans", path: "/pricing" },
        ]),
        {
          "@type": "WebPage",
          name: "Pricing & Plans | ResumeBuildr",
          url: `${SITE_URL}/pricing`,
          description:
            "Compare Free, Plus, and Pro plans on ResumeBuildr. Start free with watermark-free PDF exports and upgrade for higher monthly AI and resume limits.",
        },
      ],
    },
    bodyHtml: `
      ${SHARED_NAV_HTML}
      <main>
        <h1>Simple, transparent pricing</h1>
        <p>Start free with no credit card required, and upgrade to Plus or Pro whenever you need more resumes, AI PDF/DOCX imports, and deep AI ATS job-description checks.</p>
        <section>
          <h2>Free Plan</h2>
          <p>Create up to 2 resumes, access ATS-optimized templates, run instant ATS formatting checks, use monthly AI resume imports and deep AI ATS checks, and export watermark-free A4 PDFs.</p>
          <h2>Plus Plan</h2>
          <p>Create up to 5 resumes, 10 monthly AI resume imports, 10 monthly AI ATS job-description checks, 20 watermark-free PDF exports per month, and priority email support.</p>
          <h2>Pro Plan</h2>
          <p>Higher monthly AI quotas (50 AI imports and 50 AI ATS checks), full resume and version history capacity, all Pro ATS templates, and priority support.</p>
        </section>
        <a href="/signup">Get Started Free</a>
      </main>
      ${SHARED_FOOTER_HTML}
    `,
  },
  {
    route: "/terms",
    outputFile: path.join(distDir, "terms", "index.html"),
    title: "Terms of Service | ResumeBuildr",
    description:
      "Read the ResumeBuildr terms of service governing your use of our free ATS resume builder.",
    canonical: `${SITE_URL}/terms`,
    image: OG_AUTH,
    imageAlt: "ResumeBuildr Terms of Service",
    ogType: "website",
    inSitemap: true,
    changefreq: "yearly",
    priority: "0.3",
    structuredData: {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: "Terms of Service | ResumeBuildr",
      url: `${SITE_URL}/terms`,
    },
    bodyHtml: `
      ${SHARED_NAV_HTML}
      <main>
        <h1>Terms of Service</h1>
        <p>Terms of Service for using ResumeBuildr (resumebuildr.org). You retain all rights to the resumes you create using our service.</p>
        <a href="/">Back to Home</a>
      </main>
      ${SHARED_FOOTER_HTML}
    `,
  },
  {
    route: "/privacy-policy",
    outputFile: path.join(distDir, "privacy-policy", "index.html"),
    title: "Privacy Policy | ResumeBuildr",
    description:
      "Read the ResumeBuildr privacy policy to learn how we protect your resume data and personal information.",
    canonical: `${SITE_URL}/privacy-policy`,
    image: OG_AUTH,
    imageAlt: "ResumeBuildr Privacy Policy",
    ogType: "website",
    inSitemap: true,
    changefreq: "yearly",
    priority: "0.3",
    structuredData: {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: "Privacy Policy | ResumeBuildr",
      url: `${SITE_URL}/privacy-policy`,
    },
    bodyHtml: `
      ${SHARED_NAV_HTML}
      <main>
        <h1>Privacy Policy</h1>
        <p>Privacy Policy for ResumeBuildr (resumebuildr.org). We do not sell, trade, or transfer your personal information to outside parties.</p>
        <a href="/">Back to Home</a>
      </main>
      ${SHARED_FOOTER_HTML}
    `,
  },
  // Auth pages remain prerendered for crisp OG/Twitter social previews, but excluded from sitemap.xml
  {
    route: "/signup",
    outputFile: path.join(distDir, "signup", "index.html"),
    title: "Sign Up for Free | ResumeBuildr",
    description:
      "Create your free ResumeBuildr account to build ATS-friendly resumes with real-time preview and watermark-free PDF export. No credit card required.",
    canonical: `${SITE_URL}/signup`,
    image: OG_AUTH,
    imageAlt: "Create your ResumeBuildr account",
    ogType: "website",
    inSitemap: false,
    structuredData: {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: "Sign Up for Free | ResumeBuildr",
      url: `${SITE_URL}/signup`,
    },
    bodyHtml: `
      <main>
        <h1>Create your account</h1>
        <p>Sign up for a free ResumeBuildr account to build ATS-friendly resumes and export watermark-free A4 PDFs.</p>
        <a href="/login">Sign in to existing account</a>
      </main>
    `,
  },
  {
    route: "/login",
    outputFile: path.join(distDir, "login", "index.html"),
    title: "Login | ResumeBuildr",
    description:
      "Sign in to your ResumeBuildr account to continue editing and exporting your ATS-friendly resumes.",
    canonical: `${SITE_URL}/login`,
    image: OG_AUTH,
    imageAlt: "Sign in to ResumeBuildr",
    ogType: "website",
    inSitemap: false,
    structuredData: {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: "Login | ResumeBuildr",
      url: `${SITE_URL}/login`,
    },
    bodyHtml: `
      <main>
        <h1>Sign in to your account</h1>
        <p>Sign in to ResumeBuildr to access your saved resumes, versions, and PDF exports.</p>
        <a href="/signup">Create a new account</a>
      </main>
    `,
  },
];

function escapeAttr(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function renderRouteHtml(template, routeConfig) {
  let html = template;

  const safeTitle = escapeAttr(routeConfig.title);
  const safeDesc = escapeAttr(routeConfig.description);
  const safeCanonical = escapeAttr(routeConfig.canonical);
  const safeImage = escapeAttr(routeConfig.image || OG_HOME);
  const safeImageAlt = escapeAttr(routeConfig.imageAlt || routeConfig.title);
  const safeOgType = escapeAttr(routeConfig.ogType || "website");

  html = html.replace(
    /<title(?:\s+data-rh="true")?>[\s\S]*?<\/title>/i,
    `<title data-rh="true">${safeTitle}</title>`
  );
  html = html.replace(
    /<meta\s+name="description"\s+content="[\s\S]*?"(?:\s+data-rh="true")?\s*\/>/i,
    `<meta name="description" content="${safeDesc}" data-rh="true" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[\s\S]*?"(?:\s+data-rh="true")?\s*\/>/i,
    `<link rel="canonical" href="${safeCanonical}" data-rh="true" />`
  );
  html = html.replace(
    /<meta\s+property="og:type"\s+content="[\s\S]*?"(?:\s+data-rh="true")?\s*\/>/i,
    `<meta property="og:type" content="${safeOgType}" data-rh="true" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[\s\S]*?"(?:\s+data-rh="true")?\s*\/>/i,
    `<meta property="og:url" content="${safeCanonical}" data-rh="true" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[\s\S]*?"(?:\s+data-rh="true")?\s*\/>/i,
    `<meta property="og:title" content="${safeTitle}" data-rh="true" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[\s\S]*?"(?:\s+data-rh="true")?\s*\/>/i,
    `<meta property="og:description" content="${safeDesc}" data-rh="true" />`
  );
  html = html.replace(
    /<meta\s+property="og:image"\s+content="[\s\S]*?"(?:\s+data-rh="true")?\s*\/>/i,
    `<meta property="og:image" content="${safeImage}" data-rh="true" />`
  );
  html = html.replace(
    /<meta\s+property="og:image:alt"\s+content="[\s\S]*?"(?:\s+data-rh="true")?\s*\/>/i,
    `<meta property="og:image:alt" content="${safeImageAlt}" data-rh="true" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:url"\s+content="[\s\S]*?"(?:\s+data-rh="true")?\s*\/>/i,
    `<meta name="twitter:url" content="${safeCanonical}" data-rh="true" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[\s\S]*?"(?:\s+data-rh="true")?\s*\/>/i,
    `<meta name="twitter:title" content="${safeTitle}" data-rh="true" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[\s\S]*?"(?:\s+data-rh="true")?\s*\/>/i,
    `<meta name="twitter:description" content="${safeDesc}" data-rh="true" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:image"\s+content="[\s\S]*?"(?:\s+data-rh="true")?\s*\/>/i,
    `<meta name="twitter:image" content="${safeImage}" data-rh="true" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:image:alt"\s+content="[\s\S]*?"(?:\s+data-rh="true")?\s*\/>/i,
    `<meta name="twitter:image:alt" content="${safeImageAlt}" data-rh="true" />`
  );

  // Replace JSON-LD script block (keeping data-rh="true" so react-helmet-async replaces instead of duplicating)
  html = html.replace(
    /<script\s+type="application\/ld\+json"(?:\s+data-rh="true")?>[\s\S]*?<\/script>/i,
    `<script type="application/ld+json" data-rh="true">${JSON.stringify(routeConfig.structuredData)}</script>`
  );

  // Inject static SEO fallback markup inside #root (replaced by React on mount)
  const compactBody = routeConfig.bodyHtml.replace(/\n\s+/g, " ").trim();
  html = html.replace(
    /<div id="root"><\/div>/i,
    `<div id="root">${compactBody}</div>`
  );

  return html;
}

function generateSitemapXml(routes) {
  const entries = routes
    .filter((r) => r.inSitemap)
    .map(
      (r) => `  <url>
    <loc>${r.canonical}</loc>
    <lastmod>${LASTMOD}</lastmod>
    <changefreq>${r.changefreq || "monthly"}</changefreq>
    <priority>${r.priority || "0.5"}</priority>
  </url>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

const baseTemplatePath = path.join(distDir, "index.html");
if (!fs.existsSync(baseTemplatePath)) {
  console.error("dist/index.html not found. Run vite build first.");
  process.exit(1);
}

const baseTemplate = fs.readFileSync(baseTemplatePath, "utf8");

for (const routeConfig of ROUTES) {
  const outputHtml = renderRouteHtml(baseTemplate, routeConfig);
  fs.mkdirSync(path.dirname(routeConfig.outputFile), { recursive: true });
  fs.writeFileSync(routeConfig.outputFile, outputHtml, "utf8");
  console.log(
    `Prerendered SEO HTML: ${routeConfig.route} -> ${path.relative(distDir, routeConfig.outputFile)}`
  );
}

const sitemapXml = generateSitemapXml(ROUTES);
fs.writeFileSync(path.join(distDir, "sitemap.xml"), sitemapXml, "utf8");
fs.writeFileSync(path.join(publicDir, "sitemap.xml"), sitemapXml, "utf8");
console.log(
  `Generated sitemap.xml with ${ROUTES.filter((r) => r.inSitemap).length} indexable URLs`
);
