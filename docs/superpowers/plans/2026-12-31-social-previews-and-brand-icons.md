# Social Link Previews & Unified Brand Icons Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Unify every favicon, touch icon, web manifest icon, and UI logo around the canonical `#5742CE` 3-bar `BrandMark`, and deliver crisp, WhatsApp-safe (< 200 KB), page-specific social link previews for all main site routes (`/`, `/pricing`, `/signup`, `/login`, `/terms`, `/privacy-policy`).

**Architecture:** All changes live in `resumeBuilderFrontend` and build on the existing Vite + `scripts/prerender-seo.mjs` static prerender pipeline deployed to Cloudflare Workers Static Assets (`wrangler.jsonc`). Two self-contained Node generator scripts (using local headless Chrome and zero new npm dependencies) produce deterministic raster icons/ICO and 1200×630 OG PNG cards from the exact `#5742CE` / `#182139` / `#F6F7FB` design tokens, and `scripts/prerender-seo.mjs` injects route-specific OG/Twitter/canonical/JSON-LD tags into every built route HTML.

**Tech Stack:** React 18, TypeScript, Vite 7, `react-helmet-async`, Node 24 (`node:test`), local Google Chrome headless (`--headless=new --screenshot`), Cloudflare Workers Static Assets.

**Spec:** [2026-12-31-social-previews-and-brand-icons-design.md](../specs/2026-12-31-social-previews-and-brand-icons-design.md)

## Global Constraints
- Frontend-only (`resumeBuilderFrontend/`); no backend changes and no runtime Cloudflare Worker.
- No new npm dependencies (use Node built-ins + local Google Chrome headless for asset generation and `node --test` for verification).
- Canonical brand mark matches `src/components/UI/BrandMark.tsx`: `#5742CE` rounded square with 3 white horizontal bars (`rx` rounded, top wide, middle medium, bottom short).
- All OG images must be valid PNGs at exact `1200×630` pixels and strictly `< 200 KB` (`204,800` bytes) so WhatsApp never drops thumbnails.
- All HTML/SEO meta tags must reference the new cache-busted filenames (`og-home.png`, `og-pricing.png`, `og-auth.png`); keep `public/og-image.png` refreshed as a copy of `og-home.png` for backwards compatibility only.
- Existing `npm run lint` (`tsc --noEmit`) and `npm run build` (`tsc && vite build && node scripts/prerender-seo.mjs`) must pass cleanly.

## Review Focus
1. **WhatsApp ~300 KB thumbnail limit:** An oversized PNG (> 200 KB) gets silently dropped by WhatsApp — pinned by strict `< 204,800` byte assertions in `scripts/__tests__/og-images.test.mjs`.
2. **Stale `og-image.png` leak in prerendered HTML:** Any route still pointing `og:image` or `twitter:image` at `/og-image.png` serves stale cached cards — pinned by per-route URL assertions in `scripts/__tests__/prerender-seo.test.mjs`.
3. **Missing or broken icon assets for Safari/iOS/PWA:** A typo or missing raster fallback breaks iOS bookmarks or Safari tabs — pinned by PNG IHDR dimension checks, ICO header validation, and manifest/HTML file-existence checks in `scripts/__tests__/brand-assets.test.mjs` and `scripts/__tests__/prerender-seo.test.mjs`.
4. **Unescaped `&` or malformed JSON-LD in prerendered routes (e.g. `"Pricing & Plans"`):** Breaks HTML attribute parsing or rich results — pinned by `JSON.parse()` validation and HTML attribute checks in `scripts/__tests__/prerender-seo.test.mjs`.
5. **Logo drift in Admin CMS:** Admin sidebar/mobile drawer still rendering `ShieldCheck` instead of `BrandMark` — pinned by source check in `scripts/__tests__/brand-assets.test.mjs`.

---

### Task 1: Unified Brand SVG, Favicons, Manifest Icons & Admin CMS Logo

**Files:**
- Create: `scripts/generate-brand-assets.mjs`
- Create: `scripts/__tests__/brand-assets.test.mjs`
- Modify: `public/logo.svg`
- Create: `public/favicon.ico`
- Create: `public/favicon-16x16.png`
- Create: `public/favicon-32x32.png`
- Create: `public/apple-touch-icon.png`
- Create: `public/icon-192.png`
- Create: `public/icon-512.png`
- Modify: `public/manifest.webmanifest`
- Modify: `src/components/Admin/AdminLayout.tsx`

**Interfaces:**
- Consumes: Canonical geometry & colors from `src/components/UI/BrandMark.tsx` (`#5742CE` fill, 3 white horizontal rounded rects matching 20×20 viewBox proportions).
- Produces:
  - `public/logo.svg` (canonical `#5742CE` rounded square + 3 white bars)
  - `public/favicon.ico` (valid ICO containing 16×16 and 32×32 PNG entries)
  - `public/favicon-16x16.png`, `public/favicon-32x32.png`, `public/apple-touch-icon.png` (180×180), `public/icon-192.png`, `public/icon-512.png`
  - `public/manifest.webmanifest` (`theme_color: "#5742CE"`, icons referencing `/logo.svg`, `/icon-192.png`, `/icon-512.png`)

- [ ] **Step 1: Write the failing brand-assets test**

Create `scripts/__tests__/brand-assets.test.mjs` using `node:test` and `node:assert/strict` with tests asserting:
1. `public/logo.svg` contains `#5742CE` (case-insensitive), 3 `#FFFFFF` horizontal `<rect>` bars, and does NOT contain `#2c3e50` or `#6366f1`.
2. Each raster icon exists and has a valid PNG signature (`89 50 4E 47 0D 0A 1A 0A`) with exact IHDR width/height:
   - `public/favicon-16x16.png` → `16×16`
   - `public/favicon-32x32.png` → `32×32`
   - `public/apple-touch-icon.png` → `180×180`
   - `public/icon-192.png` → `192×192`
   - `public/icon-512.png` → `512×512`
3. `public/favicon.ico` exists, starts with ICO header `00 00 01 00`, and declares `count === 2` images (16×16 and 32×32).
4. `public/manifest.webmanifest` parses as JSON, has `theme_color === "#5742CE"`, includes icons for `/logo.svg`, `/icon-192.png`, and `/icon-512.png`, and every icon `src` exists in `public/`.
5. `src/components/Admin/AdminLayout.tsx` imports and renders `BrandMark` (at least 2 usages: desktop sidebar + mobile drawer) and does not import `ShieldCheck`.

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test scripts/__tests__/brand-assets.test.mjs` (from `resumeBuilderFrontend/`)
Expected: FAIL (`logo.svg` still uses `#2c3e50`, raster favicons/ICO missing, `manifest.webmanifest` has `#2563eb`, `AdminLayout.tsx` still uses `ShieldCheck`).

- [ ] **Step 3: Replace `public/logo.svg` and create `scripts/generate-brand-assets.mjs`**

1. Update `public/logo.svg` to a crisp `64×64` viewBox SVG matching `BrandMark.tsx`: `#5742CE` rounded square (`rx="16"`) containing 3 white (`#FFFFFF`) horizontal rounded bars matching the exact proportional layout of `BrandMark.tsx` (bars at widths ~54%, ~40%, ~27%, centered vertically).
2. Create `scripts/generate-brand-assets.mjs` that:
   - Renders `public/logo.svg` via local headless Chrome (`--headless=new --screenshot --window-size=N,N --default-background-color=00000000`) to `favicon-16x16.png`, `favicon-32x32.png`, `icon-192.png`, `icon-512.png`, and renders `apple-touch-icon.png` (180×180, opaque `#5742CE` full-bleed background since iOS applies its own corner mask and renders transparency as black).
   - Packs `favicon-16x16.png` and `favicon-32x32.png` into a valid multi-resolution PNG-in-ICO `public/favicon.ico` (6-byte header + two 16-byte directory entries + PNG payloads).
3. Run `node scripts/generate-brand-assets.mjs` to generate all icon files.

- [ ] **Step 4: Update `public/manifest.webmanifest` and `src/components/Admin/AdminLayout.tsx`**

1. Update `public/manifest.webmanifest`: set `"theme_color": "#5742CE"`, refresh description to match the AI-first ATS resume builder, and list icons for `/logo.svg` (`sizes: "any"`, `type: "image/svg+xml"`), `/icon-192.png` (`192x192`, `image/png`), and `/icon-512.png` (`512x512`, `image/png`, `purpose: "any maskable"`).
2. Update `src/components/Admin/AdminLayout.tsx`: replace `ShieldCheck` icon boxes in both the desktop sidebar header and mobile drawer header with `<BrandMark size="sm" showText={false} />` and remove the unused `ShieldCheck` import.

- [ ] **Step 5: Run tests, visually inspect generated icons, and commit**

Run: `node --test scripts/__tests__/brand-assets.test.mjs && npm run lint`
Expected: All tests PASS, `tsc --noEmit` exits 0. Visually verify `public/icon-512.png` and `public/apple-touch-icon.png` with `read_file`.
Commit:
```bash
git add public/logo.svg public/favicon.ico public/favicon-16x16.png public/favicon-32x32.png public/apple-touch-icon.png public/icon-192.png public/icon-512.png public/manifest.webmanifest src/components/Admin/AdminLayout.tsx scripts/generate-brand-assets.mjs scripts/__tests__/brand-assets.test.mjs
git commit -m "feat: unify favicons, manifest icons, and Admin CMS logo with BrandMark"
```

---

### Task 2: WhatsApp-Safe Tailored OG Preview Cards

**Files:**
- Create: `scripts/generate-og-images.mjs`
- Create: `scripts/__tests__/og-images.test.mjs`
- Create: `public/og-home.png`
- Create: `public/og-pricing.png`
- Create: `public/og-auth.png`
- Modify: `public/og-image.png` (refreshed copy of `og-home.png` for backwards compatibility)

**Interfaces:**
- Consumes: Canonical `BrandMark` SVG geometry (`#5742CE` rounded square + 3 white bars) and palette (`#5742CE`, `#182139`, `#F6F7FB`, `#5B6478`).
- Produces:
  - `public/og-home.png` (1200×630 PNG, < 200 KB)
  - `public/og-pricing.png` (1200×630 PNG, < 200 KB)
  - `public/og-auth.png` (1200×630 PNG, < 200 KB)
  - `public/og-image.png` (1200×630 PNG, < 200 KB, byte-identical to `og-home.png`)

- [ ] **Step 1: Write the failing OG-images test**

Create `scripts/__tests__/og-images.test.mjs` using `node:test` and `node:assert/strict` asserting:
1. All 4 files exist: `public/og-home.png`, `public/og-pricing.png`, `public/og-auth.png`, `public/og-image.png`.
2. Every file has a valid PNG magic header, exact IHDR dimensions `1200×630`, and byte size strictly `< 204800` (200 KB) and `> 5000` (non-blank).
3. `og-home.png`, `og-pricing.png`, and `og-auth.png` have distinct SHA-256 digests (3 distinct route-tailored cards).
4. `og-image.png` has the exact same SHA-256 digest as `og-home.png`.

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test scripts/__tests__/og-images.test.mjs`
Expected: FAIL (`og-home.png`, `og-pricing.png`, `og-auth.png` do not exist; old `og-image.png` is ~800 KB > 200 KB).

- [ ] **Step 3: Create `scripts/generate-og-images.mjs` and generate all 4 OG PNGs**

Create `scripts/generate-og-images.mjs` rendering 3 distinct 1200×630 HTML templates via local headless Chrome (`--headless=new --window-size=1200,630 --hide-scrollbars --force-device-scale-factor=1`) using system Inter/SF Pro typography, clean flat vector/UI styling (so PNG compression stays naturally well under 120 KB), the exact `BrandMark` (`#5742CE`), and high-contrast composition readable even as a tiny WhatsApp thumbnail:
1. **`og-home.png`:** Top-left `BrandMark` + `ResumeBuildr` wordmark; headline `"Build ATS-Proof Resumes in Minutes"`; concise subtitle `"AI resume import · Live A4 editor · Instant ATS checks · Crisp PDF export"`; bottom pill `resumebuildr.org`; right side clean elevated A4 resume preview card with green `ATS 98/100` pill.
2. **`og-pricing.png`:** Top-left `BrandMark` + `ResumeBuildr`; badge `"Simple, Transparent Pricing"`; headline `"Start Free. Upgrade When You Need More."`; subtitle `"Unlimited resumes, Pro templates, AI resume imports & deep ATS checks"`; right side 3 clean stacked/side-by-side tier preview chips (`Free`, highlighted `#5742CE` `Pro`, `Plus`) with crisp feature checkmarks; `resumebuildr.org/pricing`.
3. **`og-auth.png`:** Clean centered/split editorial card with `BrandMark` + `ResumeBuildr`, headline `"Your Next Interview Starts With a Better Resume"`, concise subtitle `"ATS-optimized templates · AI parsing & scoring · Watermark-free A4 PDFs"`, and `resumebuildr.org` pill.
4. Copy `public/og-home.png` to `public/og-image.png`.

Run: `node scripts/generate-og-images.mjs`

- [ ] **Step 4: Run tests, visually inspect all 3 OG cards, and commit**

Run: `node --test scripts/__tests__/og-images.test.mjs`
Expected: PASS (all 4 files are 1200×630 PNGs and < 200 KB).
Visually inspect `public/og-home.png`, `public/og-pricing.png`, and `public/og-auth.png` via `read_file` to confirm layout, legibility, alignment, and zero clipping/overlap.
Commit:
```bash
git add public/og-home.png public/og-pricing.png public/og-auth.png public/og-image.png scripts/generate-og-images.mjs scripts/__tests__/og-images.test.mjs
git commit -m "feat: add lightweight WhatsApp-safe OG preview cards for main routes"
```

---

### Task 3: Per-Route Social Meta Tags, Prerendering (`/pricing` Included), `SEO.tsx`, `sitemap.xml` & `_headers`

**Files:**
- Modify: `index.html`
- Modify: `src/components/common/SEO.tsx`
- Modify: `src/pages/LandingPage.tsx`
- Modify: `src/pages/PricingPage.tsx`
- Modify: `src/pages/SignupPage.tsx`
- Modify: `src/pages/LoginPage.tsx`
- Modify: `src/pages/TermsPage.tsx`
- Modify: `src/pages/PrivacyPolicyPage.tsx`
- Modify: `scripts/prerender-seo.mjs`
- Modify: `public/sitemap.xml`
- Modify: `public/_headers`
- Create: `scripts/__tests__/prerender-seo.test.mjs`

**Interfaces:**
- Consumes: Icon assets from Task 1 (`logo.svg`, `favicon.ico`, `favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png`) and OG images from Task 2 (`og-home.png`, `og-pricing.png`, `og-auth.png`).
- Produces:
  - `OG_IMAGES` constant exported from `src/components/common/SEO.tsx`: `{ home: "${SITE_URL}/og-home.png", pricing: "${SITE_URL}/og-pricing.png", auth: "${SITE_URL}/og-auth.png" }`
  - Built static prerendered HTML files in `dist/`: `index.html`, `pricing/index.html`, `signup/index.html`, `login/index.html`, `terms/index.html`, `privacy-policy/index.html`

- [ ] **Step 1: Write the failing prerender & metadata test**

Create `scripts/__tests__/prerender-seo.test.mjs` using `node:test` and `node:assert/strict` asserting against the built `dist/` files, `public/sitemap.xml`, and `public/_headers`:
1. All 6 prerendered files exist in `dist/`: `index.html`, `pricing/index.html`, `signup/index.html`, `login/index.html`, `terms/index.html`, `privacy-policy/index.html`.
2. Each route's built HTML has exact matching `<title>`, `<link rel="canonical">`, `og:url`, `og:title`, `og:description`, `og:image`, `og:image:type="image/png"`, `og:image:width="1200"`, `og:image:height="630"`, `og:image:alt`, `twitter:image`, and `twitter:image:alt`:
   - `/` → `og:image` & `twitter:image` = `https://resumebuildr.org/og-home.png`
   - `/pricing` → `og:image` & `twitter:image` = `https://resumebuildr.org/og-pricing.png`, `<title>` contains `Pricing &amp; Plans`
   - `/signup`, `/login`, `/terms`, `/privacy-policy` → `og:image` & `twitter:image` = `https://resumebuildr.org/og-auth.png`
3. Zero prerendered HTML files reference stale `https://resumebuildr.org/og-image.png` in `og:image` or `twitter:image`.
4. Every prerendered HTML file includes all icon links (`/logo.svg`, `/favicon.ico`, `/favicon-32x32.png`, `/favicon-16x16.png`, `/apple-touch-icon.png`) and its `<script type="application/ld+json">` parses cleanly with `JSON.parse()`.
5. `public/sitemap.xml` includes `<loc>https://resumebuildr.org/pricing</loc>`.
6. `public/_headers` includes cache-control rules for `/og-home.png`, `/og-pricing.png`, `/og-auth.png`, `/favicon.ico`, `/apple-touch-icon.png`.

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test scripts/__tests__/prerender-seo.test.mjs`
Expected: FAIL (`dist/pricing/index.html` missing, `og-home.png` not referenced, missing icon links and sitemap entry).

- [ ] **Step 3: Update `index.html`, `src/components/common/SEO.tsx`, and the 6 main page `<SEO>` props**

1. Update `index.html`:
   - Refresh `<title>`, `description`, `og:title`, `og:description`, `twitter:title`, `twitter:description` to align with the AI-first ATS resume builder (`ResumeBuildr - AI-First ATS Resume Builder`).
   - Point `og:image`, `twitter:image`, and JSON-LD `SoftwareApplication.image` to `https://resumebuildr.org/og-home.png`; add `<meta property="og:image:type" content="image/png" />` and `<meta name="twitter:image:alt" content="ResumeBuildr - AI-First ATS Resume Builder" />`.
   - Add the complete icon link tags:
     - `<link rel="icon" type="image/svg+xml" href="/logo.svg" />`
     - `<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />`
     - `<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />`
     - `<link rel="shortcut icon" href="/favicon.ico" />`
     - `<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />`
2. Update `src/components/common/SEO.tsx`:
   - Export `OG_IMAGES = { home: `${SITE_URL}/og-home.png`, pricing: `${SITE_URL}/og-pricing.png`, auth: `${SITE_URL}/og-auth.png` } as const`.
   - Change `DEFAULT_OG_IMAGE` to `OG_IMAGES.home`.
   - Add `<meta property="og:image:type" content="image/png" />` inside `<Helmet>`.
3. Update `<SEO>` props in:
   - `src/pages/LandingPage.tsx` (`image={OG_IMAGES.home}`, `imageAlt="ResumeBuildr - AI-First ATS Resume Builder"`)
   - `src/pages/PricingPage.tsx` (`path="/pricing"`, `image={OG_IMAGES.pricing}`, `imageAlt="ResumeBuildr Pricing & Plans"`)
   - `src/pages/SignupPage.tsx` (`path="/signup"`, `image={OG_IMAGES.auth}`, `imageAlt="Create your ResumeBuildr account"`)
   - `src/pages/LoginPage.tsx` (`path="/login"`, `image={OG_IMAGES.auth}`, `imageAlt="Sign in to ResumeBuildr"`)
   - `src/pages/TermsPage.tsx` (`image={OG_IMAGES.auth}`, `imageAlt="ResumeBuildr Terms of Service"`)
   - `src/pages/PrivacyPolicyPage.tsx` (`image={OG_IMAGES.auth}`, `imageAlt="ResumeBuildr Privacy Policy"`)

- [ ] **Step 4: Update `scripts/prerender-seo.mjs`, `public/sitemap.xml`, and `public/_headers`**

1. Update `scripts/prerender-seo.mjs`:
   - Define `OG_HOME`, `OG_PRICING`, `OG_AUTH` constants using `SITE_URL`.
   - Add `image` and `imageAlt` fields to every route in `ROUTES`, and add the `/pricing` route (`dist/pricing/index.html`, title `"Pricing & Plans | ResumeBuildr"`, description `"Compare Free, Plus, and Pro plans on ResumeBuildr. Unlock unlimited resumes, Pro ATS templates, AI resume imports, and deep AI ATS checks."`, `image: OG_PRICING`, `imageAlt: "ResumeBuildr Pricing & Plans"`, JSON-LD `WebPage`).
   - Update `renderRouteHtml(template, routeConfig)` to also replace `og:image`, `og:image:alt`, `twitter:image`, and `twitter:image:alt` with escaped route values.
   - Update `/` `structuredData.SoftwareApplication.image` to `OG_HOME`.
2. Update `public/sitemap.xml`: add `<url>` entry for `https://resumebuildr.org/pricing` (`priority: 0.9`, `changefreq: weekly`) and update `<lastmod>` dates to `2026-12-31`.
3. Update `public/_headers`: add `Cache-Control: public, max-age=604800` rules for `/og-home.png`, `/og-pricing.png`, `/og-auth.png`, `/favicon.ico`, `/favicon-16x16.png`, `/favicon-32x32.png`, `/apple-touch-icon.png`, `/icon-192.png`, `/icon-512.png` (keeping existing `/og-image.png` and `/logo.svg` rules).

- [ ] **Step 5: Run full build, run all 3 test suites, and commit**

Run: `npm run lint && npm run build && node --test scripts/__tests__/brand-assets.test.mjs scripts/__tests__/og-images.test.mjs scripts/__tests__/prerender-seo.test.mjs`
Expected: `tsc --noEmit` exits 0, Vite + prerender builds all 6 routes cleanly, and all tests PASS.
Commit:
```bash
git add index.html src/components/common/SEO.tsx src/pages/LandingPage.tsx src/pages/PricingPage.tsx src/pages/SignupPage.tsx src/pages/LoginPage.tsx src/pages/TermsPage.tsx src/pages/PrivacyPolicyPage.tsx scripts/prerender-seo.mjs public/sitemap.xml public/_headers scripts/__tests__/prerender-seo.test.mjs
git commit -m "feat: add per-route social previews, prerender /pricing, and wire unified favicons"
```
