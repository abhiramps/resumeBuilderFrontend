import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const PUBLIC_DIR = path.join(ROOT, 'public');

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function readPngDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  assert.ok(buf.length >= 24, `${filePath} is too small to be a valid PNG`);
  assert.deepEqual(
    buf.subarray(0, 8),
    PNG_SIGNATURE,
    `${filePath} does not start with PNG signature`,
  );
  assert.equal(
    buf.subarray(12, 16).toString('ascii'),
    'IHDR',
    `${filePath} missing IHDR chunk`,
  );
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

test('public/logo.svg matches canonical #5742CE 3-bar BrandMark', () => {
  const svgPath = path.join(PUBLIC_DIR, 'logo.svg');
  assert.ok(fs.existsSync(svgPath), 'public/logo.svg must exist');

  const svg = fs.readFileSync(svgPath, 'utf8');
  assert.match(svg, /#5742ce/i, 'logo.svg must use canonical #5742CE fill');
  assert.doesNotMatch(svg, /#2c3e50/i, 'logo.svg must not contain legacy #2c3e50');
  assert.doesNotMatch(svg, /#6366f1/i, 'logo.svg must not contain legacy #6366f1');

  const whiteBarMatches = svg.match(/<rect\b[^>]*fill=["']#ffffff["'][^>]*>/gi) ?? [];
  assert.equal(
    whiteBarMatches.length,
    3,
    `logo.svg must have exactly 3 #FFFFFF <rect> bars, found ${whiteBarMatches.length}`,
  );
});

const EXPECTED_RASTER_ICONS = [
  ['favicon-16x16.png', 16, 16],
  ['favicon-32x32.png', 32, 32],
  ['apple-touch-icon.png', 180, 180],
  ['icon-192.png', 192, 192],
  ['icon-512.png', 512, 512],
  ['icon-512-maskable.png', 512, 512],
];

for (const [filename, expectedW, expectedH] of EXPECTED_RASTER_ICONS) {
  test(`public/${filename} is a valid ${expectedW}x${expectedH} PNG`, () => {
    const filePath = path.join(PUBLIC_DIR, filename);
    assert.ok(fs.existsSync(filePath), `public/${filename} must exist`);
    const { width, height } = readPngDimensions(filePath);
    assert.equal(width, expectedW, `${filename} width`);
    assert.equal(height, expectedH, `${filename} height`);
  });
}

test('public/favicon.ico is a valid multi-resolution ICO with 16x16 and 32x32 PNGs', () => {
  const icoPath = path.join(PUBLIC_DIR, 'favicon.ico');
  assert.ok(fs.existsSync(icoPath), 'public/favicon.ico must exist');

  const buf = fs.readFileSync(icoPath);
  assert.ok(buf.length >= 6 + 32, 'favicon.ico too small');
  assert.equal(buf.readUInt16LE(0), 0, 'ICO reserved word must be 0');
  assert.equal(buf.readUInt16LE(2), 1, 'ICO type must be 1 (icon)');

  const count = buf.readUInt16LE(4);
  assert.equal(count, 2, 'favicon.ico must contain 2 images (16x16 and 32x32)');

  const sizes = [];
  for (let i = 0; i < count; i += 1) {
    const entryOffset = 6 + i * 16;
    const w = buf.readUInt8(entryOffset) || 256;
    const h = buf.readUInt8(entryOffset + 1) || 256;
    const bytesInRes = buf.readUInt32LE(entryOffset + 8);
    const imageOffset = buf.readUInt32LE(entryOffset + 12);

    assert.ok(imageOffset + bytesInRes <= buf.length, `ICO entry ${i} payload out of bounds`);
    assert.deepEqual(
      buf.subarray(imageOffset, imageOffset + 8),
      PNG_SIGNATURE,
      `ICO entry ${i} must embed a valid PNG`,
    );
    sizes.push(`${w}x${h}`);
  }

  assert.deepEqual(sizes.sort(), ['16x16', '32x32']);
});

test('public/manifest.webmanifest uses #5742CE and references existing icons', () => {
  const manifestPath = path.join(PUBLIC_DIR, 'manifest.webmanifest');
  assert.ok(fs.existsSync(manifestPath), 'public/manifest.webmanifest must exist');

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.theme_color, '#5742CE');
  assert.ok(Array.isArray(manifest.icons), 'manifest.icons must be an array');

  const srcs = manifest.icons.map((icon) => icon.src);
  for (const requiredSrc of ['/logo.svg', '/icon-192.png', '/icon-512.png', '/icon-512-maskable.png']) {
    assert.ok(srcs.includes(requiredSrc), `manifest.icons must include ${requiredSrc}`);
  }

  const icon512 = manifest.icons.find((i) => i.src === '/icon-512.png');
  const icon512Maskable = manifest.icons.find((i) => i.src === '/icon-512-maskable.png');
  assert.equal(icon512?.purpose, 'any', 'transparent /icon-512.png must use purpose "any" only');
  assert.equal(
    icon512Maskable?.purpose,
    'maskable',
    'opaque /icon-512-maskable.png must use purpose "maskable"',
  );

  // Verify maskable icon is opaque RGB (PNG colorType 2, no alpha channel)
  const maskableBuf = fs.readFileSync(path.join(PUBLIC_DIR, 'icon-512-maskable.png'));
  assert.equal(
    maskableBuf.readUInt8(25),
    2,
    'icon-512-maskable.png must be opaque RGB (colorType 2) so launchers never show corner slivers',
  );

  assert.doesNotMatch(
    manifest.description || '',
    /unlimited\s+watermark-free\s+pdf/i,
    'manifest description must align with freemium Free/Plus/Pro tiers',
  );

  for (const icon of manifest.icons) {
    const rel = icon.src.replace(/^\//, '');
    assert.ok(
      fs.existsSync(path.join(PUBLIC_DIR, rel)),
      `Manifest icon ${icon.src} must exist in public/`,
    );
  }
});

test('AdminLayout.tsx uses BrandMark in desktop sidebar and mobile drawer without ShieldCheck', () => {
  const adminLayoutPath = path.join(ROOT, 'src/components/Admin/AdminLayout.tsx');
  const source = fs.readFileSync(adminLayoutPath, 'utf8');

  assert.match(source, /import\s+\{[^}]*\bBrandMark\b[^}]*\}\s+from\s+['"][^'"]*BrandMark['"]/);
  assert.doesNotMatch(source, /\bShieldCheck\b/, 'AdminLayout.tsx must not import or use ShieldCheck');

  const brandMarkUsages = source.match(/<BrandMark\b/g) ?? [];
  assert.ok(
    brandMarkUsages.length >= 2,
    `AdminLayout.tsx must render <BrandMark> at least twice (sidebar + drawer), found ${brandMarkUsages.length}`,
  );
});
