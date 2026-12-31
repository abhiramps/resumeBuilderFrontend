import { SITE_URL, OG_IMAGES } from "../components/common/SEO";
import type { TemplateType } from "../types/resume.types";

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export type PublicTemplateCategory =
  | "executive"
  | "modern"
  | "technical"
  | "minimal"
  | "academic";

export interface PublicTemplateEntry {
  slug: string;
  templateKey: TemplateType;
  name: string;
  shortLabel: string;
  tagline: string;
  category: PublicTemplateCategory;
  metaTitle: string;
  metaDescription: string;
  heroDescription: string;
  bestFor: string[];
  layoutSpecs: {
    font: string;
    structure: string;
    idealLength: string;
    atsCompatibility: string;
  };
  highlights: string[];
  recommendedSections: string[];
  faqs: FaqItem[];
}

export const PUBLIC_TEMPLATES: PublicTemplateEntry[] = [
  {
    slug: "professional",
    templateKey: "professional",
    name: "Professional",
    shortLabel: "Professional",
    tagline: "Balanced executive layout built for clear recruiter scanning",
    category: "executive",
    metaTitle: "Professional ATS Resume Template (Free PDF) | ResumeBuildr",
    metaDescription:
      "Use the Professional ATS resume template on ResumeBuildr. Single-column hierarchy, crisp typography, live A4 preview, and watermark-free PDF export.",
    heroDescription:
      "Engineered from high-converting software engineering and product resumes, the Professional template pairs a crisp centered header with clean section dividers and right-aligned dates so both ATS parsers and hiring managers scan your impact in seconds.",
    bestFor: [
      "Backend & Full-Stack Engineers",
      "Product Managers",
      "Operations & Strategy Leads",
      "Mid-to-Senior Professionals",
    ],
    layoutSpecs: {
      font: "Arial / Helvetica / Inter (ATS-safe sans-serif)",
      structure: "Single-column reverse-chronological",
      idealLength: "1 to 2 A4 pages",
      atsCompatibility: "Verified for Workday, Greenhouse, Lever & Taleo",
    },
    highlights: [
      "Clean single-column flow prevents text scrambling across legacy ATS parsers",
      "Right-aligned employment dates help recruiters verify career progression immediately",
      "Categorized skills block surfaces core technical and domain keywords at a glance",
      "Balanced margins and whitespace keep dense experience bullets readable on screen and print",
    ],
    recommendedSections: [
      "Contact Header & LinkedIn / GitHub",
      "Professional Summary (2-3 impact sentences)",
      "Work Experience with Quantified Achievements",
      "Technical & Core Skills (Categorized)",
      "Key Projects & Education",
    ],
    faqs: [
      {
        id: "prof-ats",
        question: "Does the Professional template pass Workday and Greenhouse ATS?",
        answer:
          "Yes. It uses a single-column layout, standard section titles, real selectable text, and ATS-safe sans-serif fonts with zero tables or text boxes that break automated parsing.",
      },
      {
        id: "prof-customize",
        question: "Can I adjust font size, margins, and section order in the Professional template?",
        answer:
          "Yes. Inside the ResumeBuildr editor you can drag-and-drop sections, adjust point sizes, tune A4 margins, and switch to any other template without retyping a single line.",
      },
      {
        id: "prof-pdf",
        question: "Is the PDF export watermark-free?",
        answer:
          "Yes. ResumeBuildr renders an exact, selectable A4 PDF using our Chromium engine with zero watermarks, starting on the Free plan.",
      },
    ],
  },
  {
    slug: "modern",
    templateKey: "modern",
    name: "Modern",
    shortLabel: "Modern",
    tagline: "Contemporary visual accents without sacrificing ATS readability",
    category: "modern",
    metaTitle: "Modern ATS-Friendly Resume Template (Free PDF) | ResumeBuildr",
    metaDescription:
      "Build a standout resume with the Modern ATS template. Clean contemporary styling, subtle accent hierarchy, live A4 editing, and watermark-free PDF export.",
    heroDescription:
      "The Modern template combines sharp typographic hierarchy and restrained color accents with a strictly parseable single-column document flow—ideal for product, design, frontend, and startup roles where visual polish matters alongside ATS accuracy.",
    bestFor: [
      "Frontend & Mobile Developers",
      "Product & UX Designers",
      "Growth & Marketing Specialists",
      "Startup & Tech Generalists",
    ],
    layoutSpecs: {
      font: "Inter / Helvetica (Modern geometric sans-serif)",
      structure: "Single-column with refined accent headers",
      idealLength: "1 A4 page (up to 2 for senior roles)",
      atsCompatibility: "100% text-selectable, zero multi-column parse errors",
    },
    highlights: [
      "Subtle accent styling creates strong visual hierarchy without heavy graphics or icons",
      "Zero decorative progress bars or skill ratings that confuse ATS extractors",
      "Clean typographic contrast highlights job titles, companies, and measurable metrics",
      "Customizable accent palette lets you match subtle brand tones while staying print-safe",
    ],
    recommendedSections: [
      "Header with Role Title & Portfolio Link",
      "Concise Professional Summary",
      "Experience Focused on Shipped Outcomes",
      "Featured Projects & Skills",
      "Education & Certifications",
    ],
    faqs: [
      {
        id: "modern-color",
        question: "Are subtle accent colors safe for Applicant Tracking Systems?",
        answer:
          "Yes. ATS software extracts underlying text and semantic structure, not font colors. Because the Modern template keeps real selectable text in a clean reading order, accent headings remain 100% ATS-safe.",
      },
      {
        id: "modern-switch",
        question: "Can I import my existing PDF resume into the Modern template?",
        answer:
          "Yes. Upload any PDF or DOCX and ResumeBuildr's AI parser maps your roles, dates, skills, and achievements directly into the Modern layout in seconds.",
      },
      {
        id: "modern-designers",
        question: "Is this template suitable for UX and product roles?",
        answer:
          "Yes. Many product and UX applicants keep a clean ATS-friendly resume like the Modern template for online portals while linking directly to their visual portfolio in the header.",
      },
    ],
  },
  {
    slug: "classic",
    templateKey: "classic",
    name: "Classic",
    shortLabel: "Classic",
    tagline: "Timeless serif typography trusted by finance, consulting & law",
    category: "executive",
    metaTitle: "Classic ATS Resume Template - Traditional Serif Format | ResumeBuildr",
    metaDescription:
      "Create a timeless resume with the Classic ATS template. Traditional serif typography, clean horizontal rules, and exact A4 PDF output for consulting, finance, and enterprise roles.",
    heroDescription:
      "Modeled on the gold-standard chronological format preferred by investment banks, management consultancies, and enterprise hiring committees, the Classic template puts authoritative serif typography and disciplined spacing front and center.",
    bestFor: [
      "Finance, Banking & Consulting",
      "Legal & Compliance Roles",
      "Senior Management & Directors",
      "Enterprise & Government Applications",
    ],
    layoutSpecs: {
      font: "Georgia / Times New Roman / Tinos (Classic serif)",
      structure: "Traditional single-column chronological",
      idealLength: "1 page (early/mid) or 2 pages (executive)",
      atsCompatibility: "Highest compatibility across legacy & enterprise ATS",
    },
    highlights: [
      "Traditional serif typeface projects executive authority and print elegance",
      "Full-width section dividers establish crystal-clear boundaries between roles and education",
      "Zero decorative gimmicks—every square millimeter is dedicated to credentials and metrics",
      "Prints cleanly in both grayscale and color with exact A4 pagination",
    ],
    recommendedSections: [
      "Centered Name & Contact Line",
      "Executive Summary (Optional for MBA/Consulting)",
      "Professional Experience (Reverse Chronological)",
      "Education & Honors",
      "Skills, Languages & Certifications",
    ],
    faqs: [
      {
        id: "classic-serif",
        question: "Are serif fonts like Georgia and Times New Roman ATS-friendly?",
        answer:
          "Yes. Standard serif fonts such as Georgia, Times New Roman, and their metric-compatible equivalents are natively supported by every major ATS parser.",
      },
      {
        id: "classic-finance",
        question: "Is the Classic template good for banking and consulting applications?",
        answer:
          "Yes. Its disciplined single-column hierarchy, crisp horizontal section rules, and right-aligned dates closely match the traditional format favored by finance and consulting recruiters.",
      },
      {
        id: "classic-pages",
        question: "Will my resume stay cleanly on one page?",
        answer:
          "ResumeBuildr's live A4 canvas shows exact page breaks as you type, and lets you adjust font sizes and margins in real time to fit cleanly on 1 or 2 pages.",
      },
    ],
  },
  {
    slug: "minimal",
    templateKey: "minimal",
    name: "Minimal",
    shortLabel: "Minimal",
    tagline: "Ultra-clean, space-efficient layout for maximum impact per page",
    category: "minimal",
    metaTitle: "Minimal ATS Resume Template - Clean One-Page Format | ResumeBuildr",
    metaDescription:
      "Build a crisp, space-efficient resume with the Minimal ATS template. Ideal for one-page resumes with high readability, live A4 preview, and free PDF export.",
    heroDescription:
      "When you want every word to breathe and fit rich experience cleanly onto one page without feeling cramped, the Minimal template strips away visual noise and lets structured typography, generous alignment, and measurable impact take the spotlight.",
    bestFor: [
      "Early-Career & New Grad Applicants",
      "Data Analysts & Scientists",
      "Product & Design Generalists",
      "One-Page Resume Conversions",
    ],
    layoutSpecs: {
      font: "Inter / Carlito / Arial (Compact sans-serif)",
      structure: "Ultra-clean single-column",
      idealLength: "1 A4 page",
      atsCompatibility: "Zero clutter, instant parsing on every ATS",
    },
    highlights: [
      "Space-efficient padding lets you fit 3-4 roles plus projects on a single crisp A4 page",
      "Clean typographic weight changes replace heavy borders and visual clutter",
      "Ideal for applicants trimming a two-page resume down to a punchy one-pager",
      "Passes all 5 instant ATS formatting checks out of the box",
    ],
    recommendedSections: [
      "Compact Contact Header",
      "Experience with Tight Action-Result Bullets",
      "Projects & Technical Stack",
      "Skills",
      "Education",
    ],
    faqs: [
      {
        id: "minimal-onepage",
        question: "Is the Minimal template best for a one-page resume?",
        answer:
          "Yes. Its compact header and refined vertical rhythm are specifically tuned to maximize readable content on a single A4 page without shrinking fonts below 10pt.",
      },
      {
        id: "minimal-grad",
        question: "Can students or career changers reorder Education above Experience?",
        answer:
          "Yes. Every section in ResumeBuildr supports drag-and-drop reordering, so you can place Education or Projects at the top whenever it tells your strongest story.",
      },
      {
        id: "minimal-ats",
        question: "Does minimal design hurt recruiter readability?",
        answer:
          "Quite the opposite—recruiters spend an average of 6-8 seconds on an initial scan. Minimal layouts eliminate visual friction and draw eyes straight to job titles, companies, and metrics.",
      },
    ],
  },
  {
    slug: "academic",
    templateKey: "academic",
    name: "Academic",
    shortLabel: "Academic",
    tagline: "LaTeX-inspired format built for research, ML & FAANG roles",
    category: "academic",
    metaTitle: "Academic & LaTeX-Style ATS Resume Template | ResumeBuildr",
    metaDescription:
      "Get the clean LaTeX academic CV look without writing TeX code. ATS-friendly template built for software engineers, ML researchers, and graduate applicants.",
    heroDescription:
      "Loved by computer science graduates, ML researchers, and FAANG engineering candidates, the Academic template delivers the crisp, dense precision of a classic LaTeX CV—with a live visual A4 editor instead of brittle TeX macros.",
    bestFor: [
      "Computer Science & Engineering Graduates",
      "Machine Learning & AI Researchers",
      "Big Tech / FAANG Engineering Candidates",
      "PhD, Fellowship & Research Applicants",
    ],
    layoutSpecs: {
      font: "Classic LaTeX-inspired serif typography",
      structure: "High-density single-column academic/technical CV",
      idealLength: "1 page (industry) or 2+ pages (academic CV)",
      atsCompatibility: "Clean UTF-8 PDF text layer—superior to many broken TeX builds",
    },
    highlights: [
      "Delivers the respected LaTeX resume aesthetic with zero compile errors or syntax headaches",
      "Dedicated emphasis on Education, Publications, Research Projects, and Technical Skills",
      "Generates clean, ligature-safe selectable PDF text that ATS parsers read accurately",
      "Supports custom sections for Publications, Teaching, Awards, and Open Source",
    ],
    recommendedSections: [
      "Header with GitHub, Google Scholar & LinkedIn",
      "Education (Degree, GPA, Relevant Coursework)",
      "Research & Engineering Experience",
      "Selected Projects & Publications",
      "Technical Skills & Awards",
    ],
    faqs: [
      {
        id: "academic-latex",
        question: "Why use this instead of compiling a LaTeX resume on Overleaf?",
        answer:
          "Many LaTeX PDFs introduce ligature or glyph-encoding quirks that cause ATS parsers to misread words. ResumeBuildr gives you the same clean LaTeX visual aesthetic while guaranteeing clean, ATS-parseable PDF text and instant drag-and-drop editing.",
      },
      {
        id: "academic-custom",
        question: "Can I add Publications, Research, or Teaching sections?",
        answer:
          "Yes. You can add custom sections or use Projects and Additional Info while keeping your layout 100% ATS-safe.",
      },
      {
        id: "academic-faang",
        question: "Is the Academic template good for software engineering internships?",
        answer:
          "Yes. Its clean education-first or project-rich structure is one of the most popular formats for CS internship and new-grad engineering applications.",
      },
    ],
  },
  {
    slug: "technical",
    templateKey: "professional-sample-1",
    name: "Technical",
    shortLabel: "Technical",
    tagline: "Structured engineering layout optimized for skills & systems impact",
    category: "technical",
    metaTitle: "Technical & Software Engineer ATS Resume Template | ResumeBuildr",
    metaDescription:
      "Download an ATS-ready software engineer resume template. Highlight languages, frameworks, system architecture, and quantified impact with live A4 PDF export.",
    heroDescription:
      "Built specifically for software, DevOps, QA, and cloud engineers, the Technical template pairs crisp role headers with scannable standard bullet points and grouped technical skill categories so engineering managers immediately see your stack and scale.",
    bestFor: [
      "Software & Systems Engineers",
      "DevOps, SRE & Cloud Architects",
      "QA Automation & SDET Engineers",
      "Data & Platform Engineers",
    ],
    layoutSpecs: {
      font: "Arial / Inter (Crisp technical sans-serif)",
      structure: "Single-column engineering-focused layout",
      idealLength: "1 to 2 A4 pages",
      atsCompatibility: "Optimized for technical keyword extraction & exact skill matching",
    },
    highlights: [
      "Categorized skills section separates Languages, Frameworks, Cloud, and Databases cleanly",
      "Standard round bullets keep latency, throughput, and scale metrics effortlessly scannable",
      "Project entries support live URLs, GitHub repositories, and dedicated tech stack tags",
      "Built-in ATS checker flags weak verbs and unquantified engineering bullets automatically",
    ],
    recommendedSections: [
      "Header with GitHub, LinkedIn & Portfolio",
      "Technical Skills (Grouped by Category)",
      "Engineering Experience with Impact Metrics",
      "Technical Projects & Open Source",
      "Education & Cloud Certifications",
    ],
    faqs: [
      {
        id: "tech-skills",
        question: "Where should Technical Skills appear on a software engineer resume?",
        answer:
          "For experienced engineers, placing categorized Technical Skills right under your Summary or Experience lets ATS keyword filters and engineering recruiters verify your stack within seconds.",
      },
      {
        id: "tech-import",
        question: "Can I import my current engineering resume PDF and switch to this template?",
        answer:
          "Yes. ResumeBuildr's AI parser automatically detects grouped skills, GitHub links, projects, and job timelines from PDF or DOCX uploads.",
      },
      {
        id: "tech-versions",
        question: "Can I save separate resume versions for Backend vs. Full-Stack roles?",
        answer:
          "Yes. Save role-specific snapshots with built-in Version History or duplicate resumes to tailor keywords for every job description.",
      },
    ],
  },
];

export const PUBLIC_TEMPLATE_BY_SLUG: Record<string, PublicTemplateEntry> = Object.fromEntries(
  PUBLIC_TEMPLATES.map((tpl) => [tpl.slug, tpl])
);

export const HOME_FAQS: Array<FaqItem & { category: "ai" | "ats" | "pricing" }> = [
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
      "Yes. Our server-side Chromium PDF engine renders the exact A4 pagination, margins, and typography shown in your live preview with zero watermarks.",
  },
  {
    id: "free-forever",
    category: "pricing",
    question: "Can I start using ResumeBuildr for free with no credit card required?",
    answer:
      "Yes. Start free with no credit card required to create resumes, import existing PDF or DOCX files, run instant ATS checks, publish recruiter share links, and export watermark-free A4 PDFs, with Plus and Pro upgrades available whenever you need higher monthly AI and resume limits.",
  },
  {
    id: "privacy-delete",
    category: "pricing",
    question: "Is my resume data private, and can I export or delete it anytime?",
    answer:
      "Your resumes are private by default unless you explicitly create a public share link (which you can revoke with one click). You can export full JSON backups anytime or permanently delete your account and all associated data directly from Account settings.",
  },
];

export function buildBreadcrumbSchema(items: BreadcrumbItem[]): Record<string, unknown> {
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

export function buildFaqSchema(items: FaqItem[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function buildHomeGraphSchema(): Record<string, unknown> {
  return {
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
        image: OG_IMAGES.home,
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
  };
}
