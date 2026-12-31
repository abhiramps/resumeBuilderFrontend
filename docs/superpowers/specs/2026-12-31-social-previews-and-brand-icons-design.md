# Social Link Previews & Unified Brand Icons — Short Design

**Date:** 2026-12-31  
**Scope:** Small change (frontend-only, `resumeBuilderFrontend`)

## Intent & Why
Make shared links to ResumeBuildr's main site pages render crisp, page-specific, WhatsApp-compatible social cards, and make every favicon, touch icon, manifest icon, and UI brand mark match the current purple 3-bar `BrandMark` (`#5742CE`).

## Goals
- Replace the outdated `public/logo.svg` (slate paper + checkmark) with the canonical `#5742CE` rounded-square 3-bar mark from `BrandMark.tsx`.
- Ship complete cross-browser/device icon assets (`logo.svg`, `favicon.ico`, `favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`) and update `index.html` and `public/manifest.webmanifest` (`theme_color: "#5742CE"`).
- Replace the `ShieldCheck` badge in `AdminLayout.tsx` (desktop sidebar & mobile drawer) with `BrandMark` so every screen uses one logo.
- Upgrade link previews for all main site routes (`/`, `/pricing`, `/signup`, `/login`, `/terms`, `/privacy-policy`) with tailored, WhatsApp-safe (< 200 KB, 1200×630) OG images (`og-home.png`, `og-pricing.png`, `og-auth.png`) using fresh filenames to bust social scraper caches.
- Prerender `/pricing` alongside existing static routes in `scripts/prerender-seo.mjs`, update `public/sitemap.xml`, `public/_headers`, `index.html`, and `SEO.tsx` (adding `og:image:type` and per-route `image` / `imageAlt`).

## Non-Goals & Anti-Goals
- **Non-goal:** Per-resume dynamic previews for `/public/:slug` (explicitly deferred; shared resume links keep generic branding).
- **Non-goal:** Adding a runtime Cloudflare Worker or modifying backend endpoints.
- **Anti-goal:** Shipping OG images > 300 KB (WhatsApp silently drops thumbnails above ~300 KB) or reusing `og-image.png` as the primary meta target (stale social caches).

## Constraints
- Frontend deploys to Cloudflare Workers Static Assets (`wrangler.jsonc`); `npm run build` runs `tsc && vite build && node scripts/prerender-seo.mjs`.
- All OG images must be 1200×630, valid PNG/JPEG, and strictly under 200 KB.
- Keep `og-image.png` updated (matching `og-home.png`) as a backward-compatible fallback for any external links referencing `/og-image.png`, while pointing all HTML meta tags to the new cache-busted filenames.

## Approaches Considered
- **Approach A (Selected): Build-time prerendered HTML + tailored lightweight OG cards.** Extends `scripts/prerender-seo.mjs` to cover `/pricing`, replaces all icons/favicons from one SVG source, and pairs each main route with a < 200 KB branded OG card. Chosen for instant Cloudflare edge delivery (no cold-start timeouts on WhatsApp's crawler) and zero extra runtime infrastructure.
- **Approach B (Rejected): Cloudflare Worker `HTMLRewriter` edge proxy.** Would inject live CMS prices into `/pricing` OG tags at request time, but adds a runtime Worker layer and API round-trip latency for static main pages.

## Decisions & Builder Calls
- **User decided:** Approach A (build-time prerendering for main site pages only) + matching all logos/favicons to `BrandMark`.
- **Builder calls (open to feedback):**
  - Generate icons and 1200×630 OG cards reproducibly via a Node script (headless Chrome + `sips` / pure-Node ICO packer) so colors (`#5742CE`, `#182139`, `#F6F7FB`), typography (`Inter`), and the `BrandMark` geometry match the live UI pixel-for-pixel.
  - Keep `public/og-image.png` refreshed to match `og-home.png` for backwards compatibility while referencing `og-home.png`, `og-pricing.png`, and `og-auth.png` in HTML/SEO tags for instant cache-busting.
  - Align `SEO.tsx` and `prerender-seo.mjs` copy with the current AI-first ATS resume builder & Free/Plus/Pro tiers (removing outdated "100% free" / "developer-only" copy on Pricing/Home cards where appropriate).
