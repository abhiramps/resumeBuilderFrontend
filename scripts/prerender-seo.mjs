import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, "../dist");
const SITE_URL = "https://resumebuildr.org";
const OG_HOME = `${SITE_URL}/og-home.png`;
const OG_PRICING = `${SITE_URL}/og-pricing.png`;
const OG_AUTH = `${SITE_URL}/og-auth.png`;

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
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
          },
          featureList: [
            "AI-powered PDF, DOCX, TXT, and JSON resume import",
            "On-demand AI layout & section enhancement",
            "Direct inline canvas editing with live A4 pagination",
            "Transparent 5-point ATS diagnostics with Fix jumps",
            "Watermark-free A4 PDF export",
            "Resume version history snapshots and rollback",
            "Shareable recruiter links with view analytics",
          ],
        },
        {
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "Can I start using ResumeBuildr for free?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Yes. Start free with no credit card required to create resumes, use ATS-optimized templates, run instant ATS checks, and export watermark-free PDFs, with Plus and Pro upgrades available for higher AI and resume limits.",
              },
            },
            {
              "@type": "Question",
              name: "Are ResumeBuildr templates ATS-friendly?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Yes. Every template is structured with clean semantic hierarchy, standard fonts, and selectable text so Applicant Tracking Systems (Workday, Greenhouse, Lever, Taleo) parse your experience accurately.",
              },
            },
            {
              "@type": "Question",
              name: "Can I export my resume as a PDF without watermarks?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Yes. ResumeBuildr generates clean, high-resolution, text-selectable A4 PDF files ready for job applications with zero watermarks.",
              },
            },
            {
              "@type": "Question",
              name: "Can I tailor multiple versions of my resume for different roles?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Yes. You can create multiple resumes, track changes with built-in version control, and import or export your resume data in JSON format at any time.",
              },
            },
          ],
        },
      ],
    },
    bodyHtml: `
      <main>
        <header>
          <nav aria-label="Primary">
            <a href="/">ResumeBuildr</a>
            <a href="#features">Features</a>
            <a href="#how-it-works">How It Works</a>
            <a href="/pricing">Pricing</a>
            <a href="#faq">FAQ</a>
            <a href="/login">Sign In</a>
            <a href="/signup">Get Started Free</a>
          </nav>
        </header>
        <section>
          <h1>Build ATS-Proof Resumes in Minutes</h1>
          <p>Create professional, ATS-optimized resumes with ResumeBuildr. Start free with real-time A4 preview, ATS-friendly templates, version control, AI parsing and ATS checks, and watermark-free PDF exports.</p>
          <a href="/signup">Start Building</a>
        </section>
        <section id="features">
          <h2>Everything You Need</h2>
          <ul>
            <li><strong>ATS-Optimized:</strong> Built specifically to pass Applicant Tracking Systems with clean parseable structure.</li>
            <li><strong>Real-Time Preview:</strong> See your changes instantly with live preview as you edit.</li>
            <li><strong>Multiple Templates:</strong> Choose from professional templates designed for modern roles.</li>
            <li><strong>Highly Customizable:</strong> Control fonts, colors, margins, and spacing.</li>
            <li><strong>PDF Export:</strong> Generate high-quality, print-ready watermark-free PDFs with one click.</li>
            <li><strong>Version Control:</strong> Track changes and revert to previous versions anytime.</li>
            <li><strong>Easy Sharing:</strong> Share your resume with recruiters via secure links.</li>
            <li><strong>Import/Export:</strong> Import existing resumes or export your data in JSON format.</li>
          </ul>
        </section>
        <section id="how-it-works">
          <h2>How ResumeBuildr Works</h2>
          <ol>
            <li><strong>Pick an ATS-Friendly Template:</strong> Choose from clean, single-column and modern layouts engineered for software engineers, designers, QA engineers, and academics.</li>
            <li><strong>Edit with Real-Time Preview:</strong> Add your experience, projects, skills, and education while watching your formatted resume update live.</li>
            <li><strong>Export Crisp PDFs or Share:</strong> Download watermark-free, print-ready A4 PDFs or generate a secure shareable link.</li>
          </ol>
        </section>
        <section id="faq">
          <h2>Frequently Asked Questions</h2>
          <h3>Can I start using ResumeBuildr for free?</h3>
          <p>Yes. Start free with no credit card required to create resumes, switch templates, run ATS checks, and export watermark-free PDFs, with Plus and Pro upgrades available whenever you need higher limits.</p>
          <h3>Are ResumeBuildr templates ATS-friendly?</h3>
          <p>Yes. Every template is structured with clean semantic hierarchy, standard fonts, and selectable text so Applicant Tracking Systems parse your experience accurately.</p>
          <h3>Can I export my resume as a PDF without watermarks?</h3>
          <p>Yes. ResumeBuildr generates clean, high-resolution, text-selectable A4 PDF files ready for job applications with zero watermarks.</p>
          <h3>Can I tailor multiple versions of my resume for different roles?</h3>
          <p>Yes. You can create multiple resumes, track changes with built-in version control, and import or export your resume data in JSON format at any time.</p>
        </section>
        <footer>
          <a href="/pricing">Pricing</a>
          <a href="/privacy-policy">Privacy Policy</a>
          <a href="/terms">Terms of Service</a>
        </footer>
      </main>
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
    structuredData: {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: "Pricing & Plans | ResumeBuildr",
      url: `${SITE_URL}/pricing`,
    },
    bodyHtml: `
      <main>
        <h1>Simple, transparent pricing</h1>
        <p>Compare Free, Plus, and Pro plans on ResumeBuildr. Start free and upgrade when you need unlimited resumes, Pro templates, AI imports, and deep AI ATS checks.</p>
        <a href="/signup">Get Started Free</a>
      </main>
    `,
  },
  {
    route: "/signup",
    outputFile: path.join(distDir, "signup", "index.html"),
    title: "Sign Up for Free | ResumeBuildr",
    description:
      "Create your free ResumeBuildr account to build ATS-friendly resumes with real-time preview and watermark-free PDF export. No credit card required.",
    canonical: `${SITE_URL}/signup`,
    image: OG_AUTH,
    imageAlt: "Create your ResumeBuildr account",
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
  {
    route: "/terms",
    outputFile: path.join(distDir, "terms", "index.html"),
    title: "Terms of Service | ResumeBuildr",
    description:
      "Read the ResumeBuildr terms of service governing your use of our free ATS resume builder.",
    canonical: `${SITE_URL}/terms`,
    image: OG_AUTH,
    imageAlt: "ResumeBuildr Terms of Service",
    structuredData: {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: "Terms of Service | ResumeBuildr",
      url: `${SITE_URL}/terms`,
    },
    bodyHtml: `
      <main>
        <h1>Terms of Service</h1>
        <p>Terms of Service for using ResumeBuildr (resumebuildr.org). You retain all rights to the resumes you create using our service.</p>
        <a href="/">Back to Home</a>
      </main>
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
    structuredData: {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: "Privacy Policy | ResumeBuildr",
      url: `${SITE_URL}/privacy-policy`,
    },
    bodyHtml: `
      <main>
        <h1>Privacy Policy</h1>
        <p>Privacy Policy for ResumeBuildr (resumebuildr.org). We do not sell, trade, or transfer your personal information to outside parties.</p>
        <a href="/">Back to Home</a>
      </main>
    `,
  },
];

function escapeAttr(str) {
  return str.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function renderRouteHtml(template, routeConfig) {
  let html = template;

  const safeTitle = escapeAttr(routeConfig.title);
  const safeDesc = escapeAttr(routeConfig.description);
  const safeCanonical = escapeAttr(routeConfig.canonical);
  const safeImage = escapeAttr(routeConfig.image || OG_HOME);
  const safeImageAlt = escapeAttr(routeConfig.imageAlt || routeConfig.title);

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta name="description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[\s\S]*?"\s*\/>/i,
    `<link rel="canonical" href="${safeCanonical}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta property="og:url" content="${safeCanonical}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+property="og:image"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta property="og:image" content="${safeImage}" />`
  );
  html = html.replace(
    /<meta\s+property="og:image:alt"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta property="og:image:alt" content="${safeImageAlt}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:url"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta name="twitter:url" content="${safeCanonical}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:image"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta name="twitter:image" content="${safeImage}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:image:alt"\s+content="[\s\S]*?"\s*\/>/i,
    `<meta name="twitter:image:alt" content="${safeImageAlt}" />`
  );

  // Replace JSON-LD script block
  html = html.replace(
    /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script type="application/ld+json">${JSON.stringify(routeConfig.structuredData)}</script>`
  );

  // Inject static SEO fallback markup inside #root (replaced by React on mount)
  const compactBody = routeConfig.bodyHtml.replace(/\n\s+/g, " ").trim();
  html = html.replace(
    /<div id="root"><\/div>/i,
    `<div id="root">${compactBody}</div>`
  );

  return html;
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
  console.log(`Prerendered SEO HTML: ${routeConfig.route} -> ${path.relative(distDir, routeConfig.outputFile)}`);
}
