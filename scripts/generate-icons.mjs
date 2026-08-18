/**
 * Generates raster favicons for the Hattrick Lineup Assistant:
 *  - src/app/favicon.ico   (PNG-compressed ICO with 16/32/48/256 px entries)
 *  - src/app/apple-icon.png (180x180)
 *
 * Design: top-down football pitch on an emerald gradient with white markings.
 * Rendered with 4x4 supersampling for smooth edges; no external dependencies.
 */
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// ---------- Color helpers ----------
const lerp = (a, b, t) => a + (b - a) * t;

function backgroundColor(t) {
  // Vertical gradient #10b981 -> #047857
  return [lerp(0x10, 0x04, t), lerp(0xb9, 0x78, t), lerp(0x81, 0x57, t)];
}

// ---------- Pitch geometry (unit space 0..1) ----------
const M = 0.11; // pitch margin
const LINE_W = 0.032; // marking line width

function inRect(x, y, x0, y0, x1, y1) {
  return x >= x0 && x <= x1 && y >= y0 && y <= y1;
}

function onRectOutline(x, y, x0, y0, x1, y1, w) {
  const inside = inRect(x, y, x0, y0, x1, y1);
  const shrunk = inRect(x, y, x0 + w, y0 + w, x1 - w, y1 - w);
  return inside && !shrunk;
}

/** Returns white coverage 0..1 for pitch markings at unit coord (x, y). */
function markingCoverage(x, y) {
  const w = LINE_W;
  // Outer boundary
  if (onRectOutline(x, y, M, M, 1 - M, 1 - M, w)) return 1;
  // Center line (vertical)
  if (inRect(x, y, 0.5 - w / 2, M, 0.5 + w / 2, 1 - M)) return 1;
  // Center circle
  const dx = x - 0.5;
  const dy = y - 0.5;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (Math.abs(dist - 0.17) <= w / 2) return 1;
  // Center spot
  if (dist <= 0.035) return 1;
  // Penalty boxes (left & right), vertically centered
  const boxH = 0.42;
  const boxD = 0.16;
  const goalH = 0.2;
  const goalD = 0.07;
  for (const side of ['left', 'right']) {
    const x0 = side === 'left' ? M : 1 - M - boxD;
    if (onRectOutline(x, y, x0, 0.5 - boxH / 2, x0 + boxD, 0.5 + boxH / 2, w)) return 1;
    const gx0 = side === 'left' ? M : 1 - M - goalD;
    if (onRectOutline(x, y, gx0, 0.5 - goalH / 2, gx0 + goalD, 0.5 + goalH / 2, w)) return 1;
  }
  return 0;
}

/** Full pixel color at unit coord (x, y). */
function samplePixel(x, y) {
  const [r, g, b] = backgroundColor(y);
  // Vertical grass stripes
  const stripe = Math.floor(x * 8) % 2 === 0 ? 1.0 : 0.93;
  let pr = r * stripe;
  let pg = g * stripe;
  let pb = b * stripe;
  const white = markingCoverage(x, y);
  if (white > 0) {
    pr = lerp(pr, 255, white * 0.96);
    pg = lerp(pg, 255, white * 0.96);
    pb = lerp(pb, 255, white * 0.96);
  }
  return [pr, pg, pb];
}

/** Render an SxS RGBA buffer with 4x4 supersampling. */
function render(size) {
  const buf = Buffer.alloc(size * size * 4);
  const SS = 4;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const ux = (x + (sx + 0.5) / SS) / size;
          const uy = (y + (sy + 0.5) / SS) / size;
          const [sr, sg, sb] = samplePixel(ux, uy);
          r += sr;
          g += sg;
          b += sb;
        }
      }
      const n = SS * SS;
      const idx = (y * size + x) * 4;
      buf[idx] = Math.round(r / n);
      buf[idx + 1] = Math.round(g / n);
      buf[idx + 2] = Math.round(b / n);
      buf[idx + 3] = 255;
    }
  }
  return buf;
}

// ---------- PNG encoder ----------
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([len, typeAndData, crc]);
}

function encodePNG(size, rgba) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // filter: none
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- ICO container ----------
function encodeICO(pngsBySize) {
  const entries = [...pngsBySize.entries()];
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(entries.length, 4);

  const dirParts = [];
  const dataParts = [];
  let offset = 6 + entries.length * 16;
  for (const [size, png] of entries) {
    const dir = Buffer.alloc(16);
    dir[0] = size >= 256 ? 0 : size;
    dir[1] = size >= 256 ? 0 : size;
    dir[2] = 0; // colors
    dir[3] = 0; // reserved
    dir.writeUInt16LE(1, 4); // planes
    dir.writeUInt16LE(32, 6); // bpp
    dir.writeUInt32LE(png.length, 8);
    dir.writeUInt32LE(offset, 12);
    dirParts.push(dir);
    dataParts.push(png);
    offset += png.length;
  }
  return Buffer.concat([header, ...dirParts, ...dataParts]);
}

// ---------- Main ----------
const appDir = join(ROOT, 'src', 'app');
mkdirSync(appDir, { recursive: true });

const icoSizes = [16, 32, 48, 256];
const pngsBySize = new Map(icoSizes.map((size) => [size, encodePNG(size, render(size))]));
writeFileSync(join(appDir, 'favicon.ico'), encodeICO(pngsBySize));
console.log(`✓ favicon.ico (${icoSizes.join('/')} px)`);

const appleIconSize = 180;
writeFileSync(join(appDir, 'apple-icon.png'), encodePNG(appleIconSize, render(appleIconSize)));
console.log(`✓ apple-icon.png (${appleIconSize} px)`);
