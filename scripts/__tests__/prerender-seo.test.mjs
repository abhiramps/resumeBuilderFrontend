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
  },
  {
    route: '/pricing',
    file: 'pricing/index.html',
    canonical: `${SITE_URL}/pricing`,
    image: `${SITE_URL}/og-pricing.png`,
    titleContains: 'Pricing &amp; Plans',
  },
  {
    route: '/signup',
    file: 'signup/index.html',
    canonical: `${SITE_URL}/signup`,
    image: `${SITE_URL}/og-auth.png`,
    titleContains: 'Sign Up',
  },
  {
    route: '/login',
    file: 'login/index.html',
    canonical: `${SITE_URL}/login`,
    image: `${SITE_URL}/og-auth.png`,
    titleContains: 'Login',
  },
  {
    route: '/terms',
    file: 'terms/index.html',
    canonical: `${SITE_URL}/terms`,
    image: `${SITE_URL}/og-auth.png`,
    titleContains: 'Terms of Service',
  },
  {
    route: '/privacy-policy',
    file: 'privacy-policy/index.html',
    canonical: `${SITE_URL}/privacy-policy`,
    image: `${SITE_URL}/og-auth.png`,
    titleContains: 'Privacy Policy',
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
    `<meta\\s+${attrName}="${attrValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"\\s+content="([^"]+)"\\s*\\/?>`,
    'i',
  );
  const match = html.match(re);
  return match ? match[1] : null;
}

for (const spec of EXPECTED_ROUTES) {
  test(`dist/${spec.file} (${spec.route}) has valid per-route OG/Twitter tags, icons, and JSON-LD`, () => {
    const filePath = path.join(DIST_DIR, spec.file);
    assert.ok(fs.existsSync(filePath), `dist/${spec.file} must exist after build`);

    const html = fs.readFileSync(filePath, 'utf8');

    const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
    assert.ok(titleMatch, `${spec.file} missing <title>`);
    assert.ok(
      titleMatch[1].includes(spec.titleContains),
      `${spec.file} <title> "${titleMatch[1]}" must include "${spec.titleContains}"`,
    );

    const canonicalMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"\s*\/?>/i);
    assert.equal(canonicalMatch?.[1], spec.canonical, `${spec.file} canonical URL`);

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

    const ldMatch = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i);
    assert.ok(ldMatch, `${spec.file} missing JSON-LD script`);
    const parsedLd = JSON.parse(ldMatch[1]);
    assert.equal(parsedLd['@context'], 'https://schema.org', `${spec.file} JSON-LD @context`);

    assert.doesNotMatch(
      html,
      /100%\s*free|completely free,\s*forever|zero watermarks or paywalls|unlimited watermark-free|export unlimited pdfs/i,
      `${spec.file} must not contain contradictory "100% free" / "unlimited PDF" claims`,
    );
  });
}

test('wrangler.jsonc configures drop-trailing-slash so /pricing serves 200 without redirect', () => {
  const raw = fs.readFileSync(path.join(ROOT, 'wrangler.jsonc'), 'utf8');
  const config = JSON.parse(raw);
  assert.equal(
    config?.assets?.html_handling,
    'drop-trailing-slash',
    'wrangler.jsonc assets.html_handling must be "drop-trailing-slash"',
  );
});

test('public/sitemap.xml includes /pricing and all public routes', () => {
  const xml = fs.readFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), 'utf8');
  for (const spec of EXPECTED_ROUTES) {
    assert.ok(
      xml.includes(`<loc>${spec.canonical}</loc>`),
      `sitemap.xml must include <loc>${spec.canonical}</loc>`,
    );
  }
});

test('public/_headers defines cache rules for new OG cards and brand icons', () => {
  const headers = fs.readFileSync(path.join(PUBLIC_DIR, '_headers'), 'utf8');
  for (const asset of [
    '/og-home.png',
    '/og-pricing.png',
    '/og-auth.png',
    '/favicon.ico',
    '/apple-touch-icon.png',
    '/icon-512-maskable.png',
  ]) {
    assert.ok(headers.includes(asset), `_headers must include cache rule for ${asset}`);
  }
});
