import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const PUBLIC_DIR = path.join(ROOT, 'public');

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_OG_BYTES = 204_800; // 200 KB — safe margin under WhatsApp's ~300 KB limit
const MIN_OG_BYTES = 5_000;

function readPngInfo(filePath) {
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
    size: buf.length,
    sha256: crypto.createHash('sha256').update(buf).digest('hex'),
  };
}

const OG_FILES = ['og-home.png', 'og-pricing.png', 'og-auth.png', 'og-image.png'];

for (const filename of OG_FILES) {
  test(`public/${filename} is a valid 1200x630 PNG strictly under 200 KB`, () => {
    const filePath = path.join(PUBLIC_DIR, filename);
    assert.ok(fs.existsSync(filePath), `public/${filename} must exist`);
    const info = readPngInfo(filePath);
    assert.equal(info.width, 1200, `${filename} width must be 1200`);
    assert.equal(info.height, 630, `${filename} height must be 630`);
    assert.ok(
      info.size > MIN_OG_BYTES,
      `${filename} is suspiciously small (${info.size} bytes)`,
    );
    assert.ok(
      info.size < MAX_OG_BYTES,
      `${filename} exceeds 200 KB WhatsApp-safe budget (${info.size} bytes)`,
    );
  });
}

test('og-home.png, og-pricing.png, and og-auth.png are distinct; og-image.png matches og-home.png', () => {
  const digests = Object.fromEntries(
    OG_FILES.map((name) => [name, readPngInfo(path.join(PUBLIC_DIR, name)).sha256]),
  );

  assert.notEqual(digests['og-home.png'], digests['og-pricing.png'], 'home vs pricing must differ');
  assert.notEqual(digests['og-home.png'], digests['og-auth.png'], 'home vs auth must differ');
  assert.notEqual(digests['og-pricing.png'], digests['og-auth.png'], 'pricing vs auth must differ');
  assert.equal(
    digests['og-image.png'],
    digests['og-home.png'],
    'og-image.png must be byte-identical to og-home.png for backwards compatibility',
  );
});
