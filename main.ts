// Cutest Cat Photo Contest — entry program.
// Draws an original vector-style illustration of a ginger kitten in a warm,
// cozy scene, entirely with code (no external assets, no network), and writes
// it as a 1024x1024 PNG to the output directory.
import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { deflateSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));

function outputDir(): string {
  const env = process.env.MAKEFUN_OUTPUT_DIR;
  if (!env) return join(ROOT, "out");
  if (env.startsWith("/")) return env;
  return resolve(ROOT, env);
}

// ---------------------------------------------------------------------------
// Tiny software renderer: an RGBA framebuffer plus shape helpers.
// ---------------------------------------------------------------------------
const W = 1024;
const H = 1024;
const buf = Buffer.alloc(W * H * 4);

type RGBA = [number, number, number, number];

function hex(h: string): RGBA {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

function setPx(x: number, y: number, c: RGBA): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  const a = c[3] / 255;
  buf[i] = Math.round(c[0] * a + buf[i] * (1 - a));
  buf[i + 1] = Math.round(c[1] * a + buf[i + 1] * (1 - a));
  buf[i + 2] = Math.round(c[2] * a + buf[i + 2] * (1 - a));
  buf[i + 3] = 255;
}

function fillCircle(cx: number, cy: number, r: number, c: RGBA): void {
  const r2 = r * r;
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) setPx(x, y, c);
    }
  }
}

function fillEllipse(cx: number, cy: number, rx: number, ry: number, c: RGBA): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) setPx(x, y, c);
    }
  }
}

function fillRect(x0: number, y0: number, x1: number, y1: number, c: RGBA): void {
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, Math.ceil(y1)); y++) {
    for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, Math.ceil(x1)); x++) {
      setPx(x, y, c);
    }
  }
}

// Filled triangle via barycentric edge test.
function fillTriangle(
  ax: number, ay: number, bx: number, by: number, cx: number, cy: number, c: RGBA,
): void {
  const minX = Math.floor(Math.min(ax, bx, cx));
  const maxX = Math.ceil(Math.max(ax, bx, cx));
  const minY = Math.floor(Math.min(ay, by, cy));
  const maxY = Math.ceil(Math.max(ay, by, cy));
  const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const w0 = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d;
      const w1 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d;
      const w2 = 1 - w0 - w1;
      if (w0 >= 0 && w1 >= 0 && w2 >= 0) setPx(x, y, c);
    }
  }
}

// Thick line drawn as a chain of small circles.
function thickLine(x0: number, y0: number, x1: number, y1: number, w: number, c: RGBA): void {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(len / (w / 3)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    fillCircle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w / 2, c);
  }
}

// Quadratic bezier stroke (thick line along the curve).
function quadCurve(
  x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, w: number, c: RGBA,
): void {
  let px = x0;
  let py = y0;
  const steps = 40;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const x = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
    const y = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
    thickLine(px, py, x, y, w, c);
    px = x;
    py = y;
  }
}

// ---------------------------------------------------------------------------
// The scene: a warm room, a rug, and one very cute ginger kitten.
// ---------------------------------------------------------------------------
const CREAM = hex("#FFF3DF");
const WALL_TOP = hex("#FFE3B8");
const WALL_BOT = hex("#FFD2A0");
const FLOOR = hex("#E8B07E");
const RUG = hex("#F7C6C7");
const RUG_EDGE = hex("#E89B9E");
const GINGER = hex("#F6A55C");
const GINGER_DARK = hex("#E08A3C");
const GINGER_LIGHT = hex("#FBC27F");
const BELLY = hex("#FDEBCF");
const PINK = hex("#F49AC1");
const PINK_DARK = hex("#E87AAD");
const EYE = hex("#5B3A29");
const NOSE = hex("#E86A8A");
const WHISKER = hex("#8A6A52");
const YARN = hex("#E85D75");
const YARN_DARK = hex("#C94A61");
const HEART = hex("#F27D9D");
const LEAF = hex("#7FB069");

// Vertical gradient wall.
for (let y = 0; y < 700; y++) {
  const t = y / 700;
  const c: RGBA = [
    Math.round(WALL_TOP[0] * (1 - t) + WALL_BOT[0] * t),
    Math.round(WALL_TOP[1] * (1 - t) + WALL_BOT[1] * t),
    Math.round(WALL_TOP[2] * (1 - t) + WALL_BOT[2] * t),
    255,
  ];
  fillRect(0, y, W, y + 1, c);
}
// Floor.
fillRect(0, 700, W, H, FLOOR);
// Soft sun glow, top right.
for (let r = 260; r > 0; r -= 4) {
  fillCircle(880, 130, r, [255, 236, 180, Math.round(10 * (1 - r / 260)) + 4]);
}
fillCircle(880, 130, 62, hex("#FFE9A8"));
fillCircle(880, 130, 48, hex("#FFF3C4"));

// Rug.
fillEllipse(512, 880, 400, 110, RUG_EDGE);
fillEllipse(512, 872, 375, 98, RUG);
fillEllipse(512, 872, 300, 74, hex("#FBD9DA"));

// Yarn ball (left of the kitten).
fillCircle(240, 838, 62, YARN_DARK);
fillCircle(236, 834, 58, YARN);
quadCurve(190, 800, 240, 830, 292, 806, 5, YARN_DARK);
quadCurve(186, 838, 240, 862, 296, 840, 5, YARN_DARK);
quadCurve(196, 872, 240, 846, 288, 874, 5, YARN_DARK);
// Loose yarn thread curling toward the kitten.
quadCurve(296, 862, 360, 900, 420, 880, 5, YARN_DARK);

// ---- Kitten ----
// Tail curling up on the right side (drawn first, behind the body).
quadCurve(700, 800, 800, 780, 812, 660, 34, GINGER);
quadCurve(700, 800, 800, 780, 812, 660, 22, GINGER_LIGHT);
// Small dark cap only at the very tip.
fillCircle(812, 652, 15, GINGER_DARK);
fillCircle(812, 650, 10, GINGER);

// Body (sitting, pear-shaped).
fillEllipse(512, 700, 185, 165, GINGER);
// Belly patch.
fillEllipse(512, 730, 120, 115, BELLY);
// Back stripes (on the sides of the body, not across the belly).
quadCurve(372, 640, 396, 622, 430, 632, 13, GINGER_DARK);
quadCurve(594, 632, 628, 622, 652, 640, 13, GINGER_DARK);
quadCurve(386, 716, 412, 700, 442, 712, 11, GINGER_DARK);
quadCurve(582, 712, 612, 700, 638, 716, 11, GINGER_DARK);

// Front paws.
fillEllipse(448, 838, 52, 40, GINGER);
fillEllipse(576, 838, 52, 40, GINGER);
fillEllipse(448, 842, 40, 26, BELLY);
fillEllipse(576, 842, 40, 26, BELLY);
// Toe lines.
thickLine(448, 822, 448, 858, 4, GINGER_DARK);
thickLine(576, 822, 576, 858, 4, GINGER_DARK);

// Head.
fillCircle(512, 470, 175, GINGER);
// Cheek fluff: two small side tufts.
fillCircle(352, 520, 42, GINGER);
fillCircle(672, 520, 42, GINGER);

// Ears.
fillTriangle(392, 360, 430, 250, 492, 330, GINGER);
fillTriangle(632, 360, 594, 250, 532, 330, GINGER);
fillTriangle(412, 340, 434, 272, 474, 322, PINK);
fillTriangle(612, 340, 590, 272, 550, 322, PINK);
// Ear tuft tips.
fillTriangle(424, 262, 430, 250, 442, 268, GINGER_DARK);
fillTriangle(600, 262, 594, 250, 582, 268, GINGER_DARK);

// Forehead stripes.
quadCurve(470, 318, 480, 300, 496, 316, 10, GINGER_DARK);
quadCurve(512, 306, 512, 292, 512, 308, 10, GINGER_DARK);
quadCurve(528, 316, 544, 300, 554, 318, 10, GINGER_DARK);

// ---- Face: big round eyes, the cuteness engine ----
// Eye whites are skipped: big dark glossy eyes read cuter at this scale.
fillCircle(448, 470, 46, EYE);
fillCircle(576, 470, 46, EYE);
// Big white sparkles.
fillCircle(432, 452, 16, hex("#FFFFFF"));
fillCircle(560, 452, 16, hex("#FFFFFF"));
fillCircle(462, 484, 7, hex("#FFFFFF"));
fillCircle(590, 484, 7, hex("#FFFFFF"));

// Tiny pink nose.
fillTriangle(496, 540, 528, 540, 512, 556, NOSE);
// Mouth: little "w".
quadCurve(512, 556, 496, 566, 484, 556, 5, EYE);
quadCurve(512, 556, 528, 566, 540, 556, 5, EYE);
// Blush.
fillEllipse(400, 540, 26, 16, [244, 154, 193, 110]);
fillEllipse(624, 540, 26, 16, [244, 154, 193, 110]);

// Whiskers.
thickLine(392, 520, 300, 500, 4, WHISKER);
thickLine(392, 540, 302, 540, 4, WHISKER);
thickLine(392, 560, 304, 580, 4, WHISKER);
thickLine(632, 520, 724, 500, 4, WHISKER);
thickLine(632, 540, 722, 540, 4, WHISKER);
thickLine(632, 560, 720, 580, 4, WHISKER);

// Floating hearts (warmth + charm).
function heart(cx: number, cy: number, s: number): void {
  fillCircle(cx - s * 0.35, cy - s * 0.2, s * 0.42, HEART);
  fillCircle(cx + s * 0.35, cy - s * 0.2, s * 0.42, HEART);
  fillTriangle(cx - s * 0.72, cy - s * 0.05, cx + s * 0.72, cy - s * 0.05, cx, cy + s * 0.85, HEART);
}
heart(180, 300, 34);
heart(850, 420, 26);
heart(120, 560, 22);
heart(905, 250, 20);

// A tiny butterfly near the kitten's ear (fresh moment, not a pose seen 100x).
// Big rounded upper wings, smaller lower wings, slim body, little antennae.
fillEllipse(676, 284, 26, 20, hex("#B388EB"));
fillEllipse(724, 284, 26, 20, hex("#B388EB"));
fillEllipse(678, 314, 18, 13, hex("#D3B8F5"));
fillEllipse(722, 314, 18, 13, hex("#D3B8F5"));
fillEllipse(700, 300, 7, 22, hex("#7E57C2"));
quadCurve(698, 280, 690, 268, 682, 262, 3, EYE);
quadCurve(702, 280, 710, 268, 718, 262, 3, EYE);
fillCircle(682, 260, 4, EYE);
fillCircle(718, 260, 4, EYE);

// A few blades of grass / tiny flowers on the rug edge for warmth.
fillCircle(150, 930, 8, PINK_DARK);
fillCircle(880, 940, 8, PINK_DARK);
fillCircle(905, 920, 6, hex("#FFFFFF"));

// ---------------------------------------------------------------------------
// PNG encoder (pure stdlib: zlib deflate + hand-rolled CRC32).
// ---------------------------------------------------------------------------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    for (let x = 0; x < W; x++) {
      const si = (y * W + x) * 4;
      const di = y * (1 + W * 3) + 1 + x * 3;
      raw[di] = buf[si];
      raw[di + 1] = buf[si + 1];
      raw[di + 2] = buf[si + 2];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const outDir = outputDir();
mkdirSync(outDir, { recursive: true });
const png = encodePNG();
writeFileSync(join(outDir, "entry.png"), png);
console.log(`wrote ${join(outDir, "entry.png")} (${png.length} bytes, ${W}x${H})`);
