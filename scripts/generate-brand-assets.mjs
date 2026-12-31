import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const LOGO_SVG_PATH = path.join(PUBLIC_DIR, 'logo.svg');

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

/**
 * Renders the brand SVG at an exact square pixel size using headless Chrome.
 * When `opaqueBg` is provided, fills the viewport with that color (used for
 * apple-touch-icon.png so iOS does not render transparent corners as black).
 */
function renderSvgToPng({ chromePath, svgMarkup, size, outPath, opaqueBg = null, tempDir }) {
  const htmlPath = path.join(tempDir, `render-${size}-${opaqueBg ? 'opaque' : 'alpha'}.html`);
  const rawPngPath = path.join(tempDir, `raw-${size}-${opaqueBg ? 'opaque' : 'alpha'}.png`);
  const bodyBg = opaqueBg ?? 'transparent';
  const pad = 16;
  const winW = Math.max(size + pad * 2 + 64, 512);
  const winH = Math.max(size + pad * 2 + 256, 512);
  const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body {
        width: ${winW}px;
        height: ${winH}px;
        overflow: hidden;
        background: ${bodyBg};
      }
      .frame {
        position: absolute;
        top: ${pad}px;
        left: ${pad}px;
        width: ${size}px;
        height: ${size}px;
      }
      svg {
        display: block;
        width: ${size}px;
        height: ${size}px;
      }
    </style>
  </head>
  <body><div class="frame">${svgMarkup}</div></body>
</html>`;

  fs.writeFileSync(htmlPath, html, 'utf8');

  const chromeProfileDir = path.join(tempDir, 'chrome-profile');
  fs.mkdirSync(chromeProfileDir, { recursive: true });

  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    `--user-data-dir=${chromeProfileDir}`,
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--window-size=${winW},${winH}`,
    `--screenshot=${rawPngPath}`,
  ];

  if (!opaqueBg) {
    args.push('--default-background-color=00000000');
  }

  args.push(pathToFileURL(htmlPath).href);

  execFileSync(chromePath, args, { stdio: 'pipe' });
  execFileSync(
    'sips',
    [
      '--cropOffset',
      String(pad),
      String(pad),
      '-c',
      String(size),
      String(size),
      rawPngPath,
      '--out',
      outPath,
    ],
    { stdio: 'pipe' },
  );
}

/**
 * Packs PNG buffers into a standard multi-resolution ICO binary (6-byte header +
 * 16-byte directory entries + raw PNG payloads).
 */
function buildIco(entries) {
  const headerSize = 6;
  const dirEntrySize = 16;
  let dataOffset = headerSize + entries.length * dirEntrySize;

  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // Type: 1 = ICO
  header.writeUInt16LE(entries.length, 4);

  const dirBuffers = [];
  const payloadBuffers = [];

  for (const { size, png } of entries) {
    const dir = Buffer.alloc(dirEntrySize);
    const dimByte = size >= 256 ? 0 : size;
    dir.writeUInt8(dimByte, 0); // Width
    dir.writeUInt8(dimByte, 1); // Height
    dir.writeUInt8(0, 2); // ColorCount (0 for truecolor PNG)
    dir.writeUInt8(0, 3); // Reserved
    dir.writeUInt16LE(1, 4); // Planes
    dir.writeUInt16LE(32, 6); // BitCount
    dir.writeUInt32LE(png.length, 8); // BytesInRes
    dir.writeUInt32LE(dataOffset, 12); // ImageOffset

    dirBuffers.push(dir);
    payloadBuffers.push(png);
    dataOffset += png.length;
  }

  return Buffer.concat([header, ...dirBuffers, ...payloadBuffers]);
}

function main() {
  if (!fs.existsSync(LOGO_SVG_PATH)) {
    throw new Error(`Missing canonical brand SVG at ${LOGO_SVG_PATH}`);
  }

  const chromePath = findChromeBinary();
  const svgMarkup = fs.readFileSync(LOGO_SVG_PATH, 'utf8');
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rb-brand-assets-'));

  try {
    const targets = [
      { filename: 'favicon-16x16.png', size: 16, opaqueBg: null },
      { filename: 'favicon-32x32.png', size: 32, opaqueBg: null },
      { filename: 'apple-touch-icon.png', size: 180, opaqueBg: '#5742CE' },
      { filename: 'icon-192.png', size: 192, opaqueBg: null },
      { filename: 'icon-512.png', size: 512, opaqueBg: null },
      { filename: 'icon-512-maskable.png', size: 512, opaqueBg: '#5742CE' },
    ];

    for (const target of targets) {
      const outPath = path.join(PUBLIC_DIR, target.filename);
      renderSvgToPng({
        chromePath,
        svgMarkup,
        size: target.size,
        outPath,
        opaqueBg: target.opaqueBg,
        tempDir,
      });
      const stat = fs.statSync(outPath);
      console.log(`Generated public/${target.filename} (${target.size}x${target.size}, ${stat.size} bytes)`);
    }

    const png16 = fs.readFileSync(path.join(PUBLIC_DIR, 'favicon-16x16.png'));
    const png32 = fs.readFileSync(path.join(PUBLIC_DIR, 'favicon-32x32.png'));
    const icoBuffer = buildIco([
      { size: 16, png: png16 },
      { size: 32, png: png32 },
    ]);
    const icoPath = path.join(PUBLIC_DIR, 'favicon.ico');
    fs.writeFileSync(icoPath, icoBuffer);
    console.log(`Generated public/favicon.ico (16x16 + 32x32, ${icoBuffer.length} bytes)`);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

main();
