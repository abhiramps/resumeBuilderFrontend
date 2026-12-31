import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;
const CROP_PAD = 16;

const DEFAULT_CHROME_PATHS = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

function findChromeBinary() {
  for (const candidate of DEFAULT_CHROME_PATHS) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error(
    'Google Chrome binary not found. Set CHROME_PATH or install Google Chrome.',
  );
}

const BRAND_MARK_SVG = `
<svg width="44" height="44" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="64" height="64" rx="16" fill="#5742CE" />
  <rect x="14.5" y="17" width="35" height="6" rx="3" fill="#FFFFFF" />
  <rect x="14.5" y="29" width="26.25" height="6" rx="3" fill="#FFFFFF" />
  <rect x="14.5" y="41" width="17.5" height="6" rx="3" fill="#FFFFFF" />
</svg>`;

const CHECK_SVG = (color = '#5742CE') => `
<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="8" cy="8" r="8" fill="${color}" fill-opacity="0.14"/>
  <path d="M5 8.2L7 10.2L11.2 6" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const SHARED_STYLES = `
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body {
    width: ${OG_WIDTH + CROP_PAD * 2}px;
    height: ${OG_HEIGHT + CROP_PAD * 2}px;
    overflow: hidden;
    background: #F6F7FB;
    color: #182139;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", "Segoe UI", Roboto, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .canvas {
    position: absolute;
    top: ${CROP_PAD}px;
    left: ${CROP_PAD}px;
    width: ${OG_WIDTH}px;
    height: ${OG_HEIGHT}px;
    background: #F6F7FB;
    overflow: hidden;
  }
  /* Crisp architectural grid lines (flat, compresses cleanly) */
  .grid-bg {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(to right, rgba(24, 33, 57, 0.04) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(24, 33, 57, 0.04) 1px, transparent 1px);
    background-size: 48px 48px;
  }
  .top-accent {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 8px;
    background: #5742CE;
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: 14px;
  }
  .brand-name {
    font-size: 28px;
    font-weight: 800;
    letter-spacing: -0.03em;
    color: #182139;
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 16px;
    border-radius: 999px;
    background: #EFEAFE;
    color: #5742CE;
    font-size: 16px;
    font-weight: 700;
    letter-spacing: -0.01em;
  }
  .domain-pill {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 12px 22px;
    border-radius: 12px;
    background: #182139;
    color: #FFFFFF;
    font-size: 20px;
    font-weight: 700;
    letter-spacing: -0.01em;
  }
  .domain-dot {
    width: 10px;
    height: 10px;
    border-radius: 999px;
    background: #5742CE;
  }
`;

function buildHomeHtml() {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  ${SHARED_STYLES}
  .layout {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: stretch;
    justify-content: space-between;
    height: 100%;
    padding: 58px 68px 54px;
    gap: 52px;
  }
  .left {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    width: 610px;
  }
  .headline {
    margin-top: 26px;
    font-size: 56px;
    font-weight: 800;
    line-height: 1.07;
    letter-spacing: -0.035em;
    color: #182139;
  }
  .headline span {
    color: #5742CE;
  }
  .subtitle {
    margin-top: 22px;
    font-size: 22px;
    line-height: 1.48;
    color: #5B6478;
    font-weight: 500;
  }
  .footer-row {
    display: flex;
    align-items: center;
    gap: 16px;
  }
  .meta-tag {
    font-size: 16px;
    font-weight: 600;
    color: #5B6478;
  }
  .right {
    position: relative;
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .paper {
    width: 396px;
    height: 500px;
    background: #FFFFFF;
    border: 2px solid #DFE3EE;
    border-radius: 18px;
    padding: 32px 30px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .ats-badge {
    position: absolute;
    top: 6px;
    right: -8px;
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 12px 20px;
    border-radius: 999px;
    background: #FFFFFF;
    border: 2px solid #10B981;
    color: #065F46;
    font-size: 18px;
    font-weight: 800;
    letter-spacing: -0.01em;
  }
  .ats-dot {
    width: 24px;
    height: 24px;
    border-radius: 999px;
    background: #10B981;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .paper-head {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-bottom: 16px;
    border-bottom: 2px solid #EEF0F6;
  }
  .paper-name {
    font-size: 22px;
    font-weight: 800;
    color: #182139;
    letter-spacing: -0.02em;
  }
  .paper-role {
    font-size: 14px;
    font-weight: 700;
    color: #5742CE;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  .section-title {
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.1em;
    color: #5742CE;
    text-transform: uppercase;
    margin-bottom: 10px;
  }
  .bar {
    height: 10px;
    border-radius: 5px;
    background: #E2E6F0;
    margin-bottom: 8px;
  }
  .bar.dark { background: #182139; height: 12px; width: 58%; margin-bottom: 10px; }
  .bar.w95 { width: 95%; }
  .bar.w84 { width: 84%; }
  .bar.w72 { width: 72%; }
  .bar.w60 { width: 60%; }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .chip {
    padding: 5px 11px;
    border-radius: 6px;
    background: #F1EEFD;
    color: #4632B8;
    font-size: 12px;
    font-weight: 700;
  }
</style>
</head>
<body>
  <div class="canvas">
    <div class="grid-bg"></div>
    <div class="top-accent"></div>
    <div class="layout">
      <div class="left">
        <div>
          <div class="brand">
            ${BRAND_MARK_SVG}
            <span class="brand-name">ResumeBuildr</span>
          </div>
          <h1 class="headline">Build <span>ATS-Proof</span> Resumes in Minutes</h1>
          <p class="subtitle">AI resume import &middot; Live A4 editor &middot; Instant ATS checks &middot; Crisp PDF export</p>
        </div>
        <div class="footer-row">
          <div class="domain-pill">
            <span class="domain-dot"></span>
            resumebuildr.org
          </div>
          <span class="meta-tag">Start free &middot; No watermark</span>
        </div>
      </div>

      <div class="right">
        <div class="ats-badge">
          <span class="ats-dot">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M3 7.2L5.7 9.9L11 4.3" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </span>
          ATS 98/100
        </div>
        <div class="paper">
          <div class="paper-head">
            <div class="paper-name">Alex Rivera</div>
            <div class="paper-role">Senior Software Engineer</div>
          </div>
          <div>
            <div class="section-title">Experience</div>
            <div class="bar dark"></div>
            <div class="bar w95"></div>
            <div class="bar w84"></div>
            <div class="bar w72"></div>
          </div>
          <div>
            <div class="section-title">Core Skills</div>
            <div class="chips">
              <span class="chip">TypeScript</span>
              <span class="chip">React</span>
              <span class="chip">Node.js</span>
              <span class="chip">PostgreSQL</span>
              <span class="chip">AWS</span>
            </div>
          </div>
          <div>
            <div class="section-title">Education</div>
            <div class="bar dark" style="width: 48%;"></div>
            <div class="bar w60"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

function buildPricingHtml() {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  ${SHARED_STYLES}
  .layout {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    height: 100%;
    padding: 52px 68px 48px;
  }
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .hero {
    margin-top: 18px;
  }
  .headline {
    font-size: 50px;
    font-weight: 800;
    line-height: 1.08;
    letter-spacing: -0.035em;
    color: #182139;
  }
  .headline span { color: #5742CE; }
  .subtitle {
    margin-top: 12px;
    font-size: 21px;
    color: #5B6478;
    font-weight: 500;
  }
  .tiers {
    display: flex;
    gap: 20px;
    margin-top: 26px;
  }
  .tier {
    flex: 1;
    background: #FFFFFF;
    border: 2px solid #DFE3EE;
    border-radius: 16px;
    padding: 22px 24px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .tier.featured {
    background: #5742CE;
    border-color: #5742CE;
    color: #FFFFFF;
  }
  .tier-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .tier-name {
    font-size: 24px;
    font-weight: 800;
    letter-spacing: -0.02em;
  }
  .tier-tag {
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 700;
    background: #EFEAFE;
    color: #5742CE;
  }
  .tier.featured .tier-tag {
    background: rgba(255, 255, 255, 0.2);
    color: #FFFFFF;
  }
  .tier-list {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 9px;
    font-size: 15px;
    font-weight: 600;
    color: #465066;
  }
  .tier.featured .tier-list {
    color: rgba(255, 255, 255, 0.94);
  }
  .tier-list li {
    display: flex;
    align-items: center;
    gap: 9px;
  }
  .bottom {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 22px;
  }
  .note {
    font-size: 16px;
    font-weight: 600;
    color: #5B6478;
  }
</style>
</head>
<body>
  <div class="canvas">
    <div class="grid-bg"></div>
    <div class="top-accent"></div>
    <div class="layout">
      <div class="header">
        <div class="brand">
          ${BRAND_MARK_SVG}
          <span class="brand-name">ResumeBuildr</span>
        </div>
        <div class="pill">Simple, Transparent Pricing</div>
      </div>

      <div class="hero">
        <h1 class="headline">Start Free. <span>Upgrade</span> When You Need More.</h1>
        <p class="subtitle">Unlimited resumes, Pro templates, AI resume imports &amp; deep ATS checks</p>
      </div>

      <div class="tiers">
        <div class="tier">
          <div class="tier-top">
            <span class="tier-name">Free</span>
            <span class="tier-tag">Starter</span>
          </div>
          <ul class="tier-list">
            <li>${CHECK_SVG('#5742CE')} ATS-optimized templates</li>
            <li>${CHECK_SVG('#5742CE')} Live A4 preview &amp; PDF</li>
            <li>${CHECK_SVG('#5742CE')} Instant ATS score checks</li>
          </ul>
        </div>
        <div class="tier">
          <div class="tier-top">
            <span class="tier-name">Plus</span>
            <span class="tier-tag">Job Search</span>
          </div>
          <ul class="tier-list">
            <li>${CHECK_SVG('#5742CE')} Multiple tailored resumes</li>
            <li>${CHECK_SVG('#5742CE')} Monthly AI PDF imports</li>
            <li>${CHECK_SVG('#5742CE')} AI ATS &amp; JD matching</li>
          </ul>
        </div>
        <div class="tier featured">
          <div class="tier-top">
            <span class="tier-name">Pro</span>
            <span class="tier-tag">Most Popular</span>
          </div>
          <ul class="tier-list">
            <li>${CHECK_SVG('#FFFFFF')} Unlimited resumes &amp; PDFs</li>
            <li>${CHECK_SVG('#FFFFFF')} 50 AI imports &amp; ATS checks</li>
            <li>${CHECK_SVG('#FFFFFF')} All Pro ATS templates</li>
          </ul>
        </div>
      </div>

      <div class="bottom">
        <div class="domain-pill">
          <span class="domain-dot"></span>
          resumebuildr.org/pricing
        </div>
        <span class="note">USD &amp; INR billing &middot; Cancel anytime</span>
      </div>
    </div>
  </div>
</body>
</html>`;
}

function buildAuthHtml() {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  ${SHARED_STYLES}
  .layout {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    height: 100%;
    padding: 56px 96px;
    gap: 24px;
  }
  .card {
    width: 100%;
    background: #FFFFFF;
    border: 2px solid #DFE3EE;
    border-radius: 24px;
    padding: 54px 68px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 22px;
  }
  .headline {
    font-size: 48px;
    font-weight: 800;
    line-height: 1.1;
    letter-spacing: -0.035em;
    color: #182139;
    max-width: 820px;
  }
  .headline span { color: #5742CE; }
  .subtitle {
    font-size: 21px;
    line-height: 1.45;
    color: #5B6478;
    font-weight: 500;
    max-width: 760px;
  }
  .highlights {
    display: flex;
    align-items: center;
    gap: 24px;
    margin-top: 6px;
  }
  .hl {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 700;
    color: #182139;
  }
</style>
</head>
<body>
  <div class="canvas">
    <div class="grid-bg"></div>
    <div class="top-accent"></div>
    <div class="layout">
      <div class="card">
        <div class="brand">
          ${BRAND_MARK_SVG}
          <span class="brand-name">ResumeBuildr</span>
        </div>
        <h1 class="headline">Your Next Interview Starts With a <span>Better Resume</span></h1>
        <p class="subtitle">ATS-optimized templates &middot; AI parsing &amp; scoring &middot; Watermark-free A4 PDFs</p>
        <div class="highlights">
          <span class="hl">${CHECK_SVG('#5742CE')} AI PDF/DOCX Import</span>
          <span class="hl">${CHECK_SVG('#5742CE')} Live A4 Editor</span>
          <span class="hl">${CHECK_SVG('#5742CE')} Version History</span>
        </div>
        <div class="domain-pill" style="margin-top: 8px;">
          <span class="domain-dot"></span>
          resumebuildr.org
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

function renderCard({ chromePath, html, outPath, tempDir, slug }) {
  const htmlPath = path.join(tempDir, `${slug}.html`);
  const rawPngPath = path.join(tempDir, `${slug}-raw.png`);
  const profileDir = path.join(tempDir, 'chrome-profile');
  fs.mkdirSync(profileDir, { recursive: true });
  fs.writeFileSync(htmlPath, html, 'utf8');

  // Render with non-zero CROP_PAD so macOS sips honors --cropOffset (0,0 defaults to center-crop)
  // and taller than needed so Chrome window chrome never trims the 630px canvas.
  const winW = OG_WIDTH + CROP_PAD * 2 + 64;
  const winH = OG_HEIGHT + CROP_PAD * 2 + 256;

  execFileSync(
    chromePath,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      `--user-data-dir=${profileDir}`,
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      `--window-size=${winW},${winH}`,
      `--screenshot=${rawPngPath}`,
      pathToFileURL(htmlPath).href,
    ],
    { stdio: 'pipe' },
  );

  execFileSync(
    'sips',
    [
      '--cropOffset',
      String(CROP_PAD),
      String(CROP_PAD),
      '-c',
      String(OG_HEIGHT),
      String(OG_WIDTH),
      rawPngPath,
      '--out',
      outPath,
    ],
    { stdio: 'pipe' },
  );
}

function main() {
  const chromePath = findChromeBinary();
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rb-og-images-'));

  try {
    const cards = [
      { slug: 'og-home', filename: 'og-home.png', html: buildHomeHtml() },
      { slug: 'og-pricing', filename: 'og-pricing.png', html: buildPricingHtml() },
      { slug: 'og-auth', filename: 'og-auth.png', html: buildAuthHtml() },
    ];

    for (const card of cards) {
      const outPath = path.join(PUBLIC_DIR, card.filename);
      renderCard({ chromePath, html: card.html, outPath, tempDir, slug: card.slug });
      const size = fs.statSync(outPath).size;
      console.log(`Generated public/${card.filename} (${OG_WIDTH}x${OG_HEIGHT}, ${(size / 1024).toFixed(1)} KB)`);
    }

    const legacyPath = path.join(PUBLIC_DIR, 'og-image.png');
    fs.copyFileSync(path.join(PUBLIC_DIR, 'og-home.png'), legacyPath);
    const legacySize = fs.statSync(legacyPath).size;
    console.log(`Updated public/og-image.png (copy of og-home.png, ${(legacySize / 1024).toFixed(1)} KB)`);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

main();
