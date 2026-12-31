import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";

export const SITE_URL = "https://resumebuildr.org";
export const SITE_NAME = "ResumeBuildr";
export const OG_IMAGES = {
  home: `${SITE_URL}/og-home.png`,
  pricing: `${SITE_URL}/og-pricing.png`,
  auth: `${SITE_URL}/og-auth.png`,
} as const;
export const DEFAULT_OG_IMAGE = OG_IMAGES.home;

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string[];
  image?: string;
  imageAlt?: string;
  url?: string;
  path?: string;
  useCompanyTitle?: boolean;
  noindex?: boolean;
  type?: "website" | "article";
  structuredData?: Record<string, unknown> | Record<string, unknown>[];
}

function normalizeCanonicalUrl(inputUrl?: string, path?: string, pathname?: string): string {
  if (inputUrl) {
    return inputUrl;
  }
  const rawPath = path ?? pathname ?? "/";
  if (!rawPath || rawPath === "/") {
    return `${SITE_URL}/`;
  }
  const cleanPath = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
  return `${SITE_URL}${cleanPath.replace(/\/+$/, "")}`;
}

function toAbsoluteUrl(assetUrl: string): string {
  if (assetUrl.startsWith("http://") || assetUrl.startsWith("https://")) {
    return assetUrl;
  }
  const cleanPath = assetUrl.startsWith("/") ? assetUrl : `/${assetUrl}`;
  return `${SITE_URL}${cleanPath}`;
}

function isNonProductionHost(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host !== "resumebuildr.org" &&
    host !== "www.resumebuildr.org"
  );
}

export const SEO = ({
  title,
  description,
  keywords,
  image = DEFAULT_OG_IMAGE,
  imageAlt = "ResumeBuildr - AI-First ATS Resume Builder",
  url,
  path,
  useCompanyTitle = true,
  noindex = false,
  type = "website",
  structuredData,
}: SEOProps) => {
  const location = useLocation();
  const canonicalUrl = normalizeCanonicalUrl(url, path, location.pathname);
  const absoluteImage = toAbsoluteUrl(image);

  const finalTitle = title
    ? useCompanyTitle
      ? `${title} | ${SITE_NAME}`
      : title
    : `${SITE_NAME} - Free ATS Resume Builder & Online CV Maker`;

  const defaultDescription =
    "Create professional, ATS-friendly resumes for free with ResumeBuildr. Real-time preview, developer-focused templates, version history, and unlimited PDF export.";
  const finalDescription = description || defaultDescription;

  const defaultKeywords = [
    "ResumeBuildr",
    "free resume builder",
    "ATS resume builder",
    "ATS-friendly resume templates",
    "software engineer resume builder",
    "free CV maker",
    "PDF resume export",
  ];
  const finalKeywords = keywords
    ? Array.from(new Set([...keywords, ...defaultKeywords])).join(", ")
    : defaultKeywords.join(", ");

  const shouldNoIndex = noindex || isNonProductionHost();
  const robotsContent = shouldNoIndex
    ? "noindex, nofollow"
    : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

  const schemas = structuredData
    ? Array.isArray(structuredData)
      ? structuredData
      : [structuredData]
    : [];

  return (
    <Helmet>
      <html lang="en" />
      <title>{finalTitle}</title>
      <meta name="description" content={finalDescription} />
      <meta name="keywords" content={finalKeywords} />
      <meta name="robots" content={robotsContent} />
      <link rel="canonical" href={canonicalUrl} />

      {/* Open Graph */}
      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="en_US" />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={finalTitle} />
      <meta property="og:description" content={finalDescription} />
      <meta property="og:image" content={absoluteImage} />
      <meta property="og:image:type" content="image/png" />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={imageAlt} />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={canonicalUrl} />
      <meta name="twitter:title" content={finalTitle} />
      <meta name="twitter:description" content={finalDescription} />
      <meta name="twitter:image" content={absoluteImage} />
      <meta name="twitter:image:alt" content={imageAlt} />

      {/* Structured Data */}
      {schemas.map((schema, index) => (
        <script key={index} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
};
