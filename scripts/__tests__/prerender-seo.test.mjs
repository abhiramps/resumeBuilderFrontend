import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const DIST_DIR = path.join(ROOT, 'dist');
const PUBLIC_DIR = path.join(ROOT, 'public');

const SITE_URL = 'https://resumebuildr.org';

const EXPECTED_ROUTES = [
  {
    route: '/',
    file: 'index.html',
    canonical: `${SITE_URL}/`,
    image: `${SITE_URL}/og-home.png`,
    titleContains: 'ResumeBuildr',
    inSitemap: true,
  },
  {
    route: '/resume-templates',
    file: 'resume-templates/index.html',
    canonical: `${SITE_URL}/resume-templates`,
    image: `${SITE_URL}/og-home.png`,
    titleContains: 'ATS-Friendly Resume Templates',
    inSitemap: true,
  },
  {
    route: '/resume-templates/professional',
    file: 'resume-templates/professional/index.html',
    canonical: `${SITE_URL}/resume-templates/professional`,
    image: `${SITE_URL}/og-home.png`,
    titleContains: 'Professional ATS Resume Template',
    inSitemap: true,
  },
  {
    route: '/resume-templates/modern',
    file: 'resume-templates/modern/index.html',
    canonical: `${SITE_URL}/resume-templates/modern`,
    image: `${SITE_URL}/og-home.png`,
    titleContains: 'Modern ATS-Friendly Resume Template',
    inSitemap: true,
  },
  {
    route: '/resume-templates/classic',
    file: 'resume-templates/classic/index.html',
    canonical: `${SITE_URL}/resume-templates/classic`,
    image: `${SITE_URL}/og-home.png`,
    titleContains: 'Classic ATS Resume Template',
    inSitemap: true,
  },
  {
    route: '/resume-templates/minimal',
    file: 'resume-templates/minimal/index.html',
    canonical: `${SITE_URL}/resume-templates/minimal`,
    image: `${SITE_URL}/og-home.png`,
    titleContains: 'Minimal ATS Resume Template',
    inSitemap: true,
  },
  {
    route: '/resume-templates/academic',
    file: 'resume-templates/academic/index.html',
    canonical: `${SITE_URL}/resume-templates/academic`,
    image: `${SITE_URL}/og-home.png`,
    titleContains: 'Academic',
    inSitemap: true,
  },
  {
    route: '/resume-templates/technical',
    file: 'resume-templates/technical/index.html',
    canonical: `${SITE_URL}/resume-templates/technical`,
    image: `${SITE_URL}/og-home.png`,
    titleContains: 'Technical',
    inSitemap: true,
  },
  {
    route: '/ats-resume-checker',
    file: 'ats-resume-checker/index.html',
    canonical: `${SITE_URL}/ats-resume-checker`,
    image: `${SITE_URL}/og-home.png`,
    titleContains: 'Free ATS Resume Checker',
    inSitemap: true,
  },
  {
    route: '/ai-resume-builder',
    file: 'ai-resume-builder/index.html',
    canonical: `${SITE_URL}/ai-resume-builder`,
    image: `${SITE_URL}/og-home.png`,
    titleContains: 'AI Resume Builder',
    inSitemap: true,
  },
  {
    route: '/ats-resume-guide',
    file: 'ats-resume-guide/index.html',
    canonical: `${SITE_URL}/ats-resume-guide`,
    image: `${SITE_URL}/og-home.png`,
    titleContains: 'Complete ATS Resume Guide',
    inSitemap: true,
  },
  {
    route: '/pricing',
    file: 'pricing/index.html',
    canonical: `${SITE_URL}/pricing`,
    image: `${SITE_URL}/og-pricing.png`,
    titleContains: 'Pricing &amp; Plans',
    inSitemap: true,
  },
  {
    route: '/terms',
    file: 'terms/index.html',
    canonical: `${SITE_URL}/terms`,
    image: `${SITE_URL}/og-auth.png`,
    titleContains: 'Terms of Service',
    inSitemap: true,
  },
  {
    route: '/privacy-policy',
    file: 'privacy-policy/index.html',
    canonical: `${SITE_URL}/privacy-policy`,
    image: `${SITE_URL}/og-auth.png`,
    titleContains: 'Privacy Policy',
    inSitemap: true,
  },
  {
    route: '/signup',
    file: 'signup/index.html',
    canonical: `${SITE_URL}/signup`,
    image: `${SITE_URL}/og-auth.png`,
    titleContains: 'Sign Up',
    inSitemap: false,
  },
  {
    route: '/login',
    file: 'login/index.html',
    canonical: `${SITE_URL}/login`,
    image: `${SITE_URL}/og-auth.png`,
    titleContains: 'Login',
    inSitemap: false,
  },
];

const REQUIRED_ICON_HREFS = [
  '/logo.svg',
  '/favicon.ico',
  '/favicon-32x32.png',
  '/favicon-16x16.png',
  '/apple-touch-icon.png',
];

function extractMeta(html, attrName, attrValue) {
  const re = new RegExp(
    `<meta\\s+${attrName}="${attrValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"\\s+content="([^"]+)"(?:\\s+data-rh="true")?\\s*\\/?>`,
    'i',
  );
  const match = html.match(re);
  return match ? match[1] : null;
}

for (const spec of EXPECTED_ROUTES) {
  test(`dist/${spec.file} (${spec.route}) has valid Helmet data-rh tags, OG/Twitter, icons, and JSON-LD`, () => {
    const filePath = path.join(DIST_DIR, spec.file);
    assert.ok(fs.existsSync(filePath), `dist/${spec.file} must exist after build`);

    const html = fs.readFileSync(filePath, 'utf8');

    const titleMatch = html.match(/<title\s+data-rh="true">([\s\S]*?)<\/title>/i);
    assert.ok(titleMatch, `${spec.file} missing <title data-rh="true">`);
    assert.ok(
      titleMatch[1].includes(spec.titleContains),
      `${spec.file} <title> "${titleMatch[1]}" must include "${spec.titleContains}"`,
    );

    const canonicalMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"\s+data-rh="true"\s*\/?>/i);
    assert.equal(canonicalMatch?.[1], spec.canonical, `${spec.file} canonical URL must have data-rh="true"`);

    const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"\s+data-rh="true"\s*\/?>/i);
    assert.ok(descMatch?.[1], `${spec.file} description must have data-rh="true"`);

    assert.equal(extractMeta(html, 'property', 'og:url'), spec.canonical, `${spec.file} og:url`);
    assert.equal(extractMeta(html, 'property', 'og:title'), titleMatch[1], `${spec.file} og:title`);
    assert.ok(extractMeta(html, 'property', 'og:description'), `${spec.file} og:description`);
    assert.equal(extractMeta(html, 'property', 'og:image'), spec.image, `${spec.file} og:image`);
    assert.equal(
      extractMeta(html, 'property', 'og:image:type'),
      'image/png',
      `${spec.file} og:image:type`,
    );
    assert.equal(extractMeta(html, 'property', 'og:image:width'), '1200', `${spec.file} og:image:width`);
    assert.equal(extractMeta(html, 'property', 'og:image:height'), '630', `${spec.file} og:image:height`);
    assert.ok(extractMeta(html, 'property', 'og:image:alt'), `${spec.file} og:image:alt`);

    assert.equal(extractMeta(html, 'name', 'twitter:url'), spec.canonical, `${spec.file} twitter:url`);
    assert.equal(extractMeta(html, 'name', 'twitter:title'), titleMatch[1], `${spec.file} twitter:title`);
    assert.ok(extractMeta(html, 'name', 'twitter:description'), `${spec.file} twitter:description`);
    assert.equal(extractMeta(html, 'name', 'twitter:image'), spec.image, `${spec.file} twitter:image`);
    assert.ok(extractMeta(html, 'name', 'twitter:image:alt'), `${spec.file} twitter:image:alt`);

    assert.notEqual(
      extractMeta(html, 'property', 'og:image'),
      `${SITE_URL}/og-image.png`,
      `${spec.file} must not reference stale og-image.png`,
    );
    assert.notEqual(
      extractMeta(html, 'name', 'twitter:image'),
      `${SITE_URL}/og-image.png`,
      `${spec.file} must not reference stale og-image.png`,
    );

    for (const href of REQUIRED_ICON_HREFS) {
      assert.ok(
        html.includes(`href="${href}"`),
        `${spec.file} missing icon link href="${href}"`,
      );
      const rel = href.replace(/^\//, '');
      assert.ok(fs.existsSync(path.join(PUBLIC_DIR, rel)), `public/${rel} must exist`);
    }

    const ldMatch = html.match(/<script\s+type="application\/ld\+json"\s+data-rh="true">([\s\S]*?)<\/script>/i);
    assert.ok(ldMatch, `${spec.file} missing JSON-LD script with data-rh="true"`);
    const parsedLd = JSON.parse(ldMatch[1]);
    assert.equal(parsedLd['@context'], 'https://schema.org', `${spec.file} JSON-LD @context`);

    assert.doesNotMatch(
      html,
      /100%\s*free|completely free,\s*forever|zero watermarks or paywalls|unlimited watermark-free|export unlimited pdfs/i,
      `${spec.file} must not contain contradictory "100% free" / "unlimited PDF" claims`,
    );
  });
}

test('wrangler.jsonc configures drop-trailing-slash so non-root routes serve 200 without redirect', () => {
  const raw = fs.readFileSync(path.join(ROOT, 'wrangler.jsonc'), 'utf8');
  const config = JSON.parse(raw);
  assert.equal(
    config?.assets?.html_handling,
    'drop-trailing-slash',
    'wrangler.jsonc assets.html_handling must be "drop-trailing-slash"',
  );
});

test('sitemap.xml includes all indexable public routes and excludes utility auth pages', () => {
  for (const xmlPath of [path.join(PUBLIC_DIR, 'sitemap.xml'), path.join(DIST_DIR, 'sitemap.xml')]) {
    const xml = fs.readFileSync(xmlPath, 'utf8');
    for (const spec of EXPECTED_ROUTES) {
      if (spec.inSitemap) {
        assert.ok(
          xml.includes(`<loc>${spec.canonical}</loc>`),
          `${path.relative(ROOT, xmlPath)} must include <loc>${spec.canonical}</loc>`,
        );
      } else {
        assert.ok(
          !xml.includes(`<loc>${spec.canonical}</loc>`),
          `${path.relative(ROOT, xmlPath)} must exclude auth route <loc>${spec.canonical}</loc>`,
        );
      }
    }
  }
});

test('public/robots.txt disallows private app routes and points to sitemap', () => {
  const robots = fs.readFileSync(path.join(PUBLIC_DIR, 'robots.txt'), 'utf8');
  for (const disallowed of ['/dashboard', '/editor', '/templates', '/admin', '/auth']) {
    assert.ok(robots.includes(`Disallow: ${disallowed}`), `robots.txt must disallow ${disallowed}`);
  }
  assert.ok(
    robots.includes(`Sitemap: ${SITE_URL}/sitemap.xml`),
    'robots.txt must reference production sitemap.xml',
  );
});

test('public/_headers defines cache rules and noindex headers for staging and private routes', () => {
  const headers = fs.readFileSync(path.join(PUBLIC_DIR, '_headers'), 'utf8');
  for (const rule of [
    'https://dev.resumebuildr.org/*',
    'https://*.workers.dev/*',
    '/public/*',
    '/admin/*',
    '/templates',
    'X-Robots-Tag: noindex, nofollow',
    '/og-home.png',
    '/og-pricing.png',
    '/og-auth.png',
    '/favicon.ico',
    '/apple-touch-icon.png',
    '/icon-512-maskable.png',
  ]) {
    assert.ok(headers.includes(rule), `_headers must include rule for ${rule}`);
  }
});
