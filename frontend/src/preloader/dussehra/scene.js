// Dussehra preloader scene: "Ten heads. One arrow."
//
// A canvas port of the design reference's renderVals() (every position, easing
// curve, timing and colour comes from there). Static art (sky, hills, temple,
// ground, crowd, effigy body, head) is drawn once into offscreen canvases and
// composited each frame; only genuinely moving things are drawn live. Glows use
// a pre-rendered radial sprite with 'lighter' compositing - never shadowBlur.

import { ok } from './color';

// ── timeline (ms, measured from the moment loading hits 100%) ──────────────
export const AIM = 450;        // string trembles, "Steady..."
export const FLY = 420;        // release -> arrow reaches the effigy's navel
export const BURN = 2300;      // Ravan Dahan
export const REVEAL = 900;     // gold flood + fade
export const TAIL_MS = AIM + FLY + BURN * 0.7 + REVEAL; // total after loading ends

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const cl = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => 1 - (1 - x) ** 3;
const frac = (x) => x - Math.floor(x);
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ── palette (all resolved to rgb strings once) ─────────────────────────────
const G = ok(0.86, 0.14, 85), SF = ok(0.76, 0.17, 55), K = ok(0.68, 0.21, 358);
const W = ok(0.97, 0.04, 90), SG = ok(0.85, 0.08, 125);
const PAL = [G, K, SF, W, SG, ok(0.72, 0.15, 45)];
const INK = ok(0.21, 0.06, 310), INK_T = ok(0.21, 0.06, 316);
const TEXT = '#201e1d';
const MAROON = ok(0.46, 0.17, 15), MAROON_D = ok(0.34, 0.13, 15), GOLD_S = ok(0.84, 0.13, 82);
const SKIN = ok(0.76, 0.12, 65), ROD = ok(0.62, 0.08, 75);
const ACC500 = '#d67f48', ACC600 = '#b2622d', ACC700 = '#8c491a', SAGE = '#8fa073';
const CROWD_BACK = ok(0.2, 0.05, 312), CROWD_FRONT = ok(0.13, 0.035, 300);
const RIM = [0.74, 0.15, 55];
const PHONE_COOL = ok(0.9, 0.05, 235), PHONE_WARM = ok(0.85, 0.1, 65);
const BULB_COLORS = [G, K, SF, SG, W];
const WHEEL_LIGHTS = [G, K, W];
const TONGUE_BASE = ok(0.92, 0.12, 88), TONGUE_MID = ok(0.76, 0.18, 55), TONGUE_TIP = ok(0.62, 0.21, 32, 0);
const EMBER_COLORS = [G, SF, W];

// ── tiny canvas helpers ────────────────────────────────────────────────────
function makeCanvas(wCss, hCss, scale) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(wCss * scale));
  c.height = Math.max(1, Math.ceil(hCss * scale));
  const x = c.getContext('2d');
  x.scale(scale, scale);
  return { c, x };
}

// Rounded rect with independent elliptical corners (CSS border-radius), scaled
// down exactly like CSS does when adjacent radii overflow a side.
function ellRect(ctx, x, y, w, h, [tlx, tly, trx, try_, brx, bry, blx, bly]) {
  const f = Math.min(1,
    w / Math.max(1e-6, tlx + trx), w / Math.max(1e-6, blx + brx),
    h / Math.max(1e-6, tly + bly), h / Math.max(1e-6, try_ + bry));
  tlx *= f; tly *= f; trx *= f; try_ *= f; brx *= f; bry *= f; blx *= f; bly *= f;
  ctx.beginPath();
  ctx.moveTo(x + tlx, y);
  ctx.lineTo(x + w - trx, y);
  if (trx > 0 && try_ > 0) ctx.ellipse(x + w - trx, y + try_, trx, try_, 0, -Math.PI / 2, 0);
  ctx.lineTo(x + w, y + h - bry);
  if (brx > 0 && bry > 0) ctx.ellipse(x + w - brx, y + h - bry, brx, bry, 0, 0, Math.PI / 2);
  ctx.lineTo(x + blx, y + h);
  if (blx > 0 && bly > 0) ctx.ellipse(x + blx, y + h - bly, blx, bly, 0, Math.PI / 2, Math.PI);
  ctx.lineTo(x, y + tly);
  if (tlx > 0 && tly > 0) ctx.ellipse(x + tlx, y + tly, tlx, tly, 0, Math.PI, Math.PI * 1.5);
  ctx.closePath();
}
const R = (r) => [r, r, r, r, r, r, r, r];                       // uniform px radius
const R4 = (tl, tr, br, bl) => [tl, tl, tr, tr, br, br, bl, bl];  // per-corner px radius

function fillRR(ctx, x, y, w, h, radii, fill) {
  ellRect(ctx, x, y, w, h, radii);
  ctx.fillStyle = fill;
  ctx.fill();
}

// CSS-style box with an inside border (box-sizing: border-box).
function borderedRR(ctx, x, y, w, h, radii, fill, border, bw) {
  fillRR(ctx, x, y, w, h, radii, border);
  const inner = radii.map((r) => Math.max(0, r - bw));
  fillRR(ctx, x + bw, y + bw, w - 2 * bw, h - 2 * bw, inner, fill);
}

function ellipsePath(ctx, cx, cy, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(0, rx), Math.max(0, ry), 0, 0, TAU);
}

// Arc band between two concentric ellipses over an angle range (CSS single-side border).
function arcBand(ctx, cx, cy, rx, ry, thick, a0, a1, fill) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, a0, a1);
  ctx.ellipse(cx, cy, Math.max(0, rx - thick), Math.max(0, ry - thick), 0, a1, a0, true);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

const rgba0 = (rgb) => rgb.replace('rgb(', 'rgba(').replace(')', ',0)');
const rgbaA = (rgb, a) => rgb.replace('rgb(', 'rgba(').replace(')', `,${a})`);

// Soft round glow sprite per colour, drawn additively.
const glowCache = new Map();
function glowSprite(color) {
  let s = glowCache.get(color);
  if (!s) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, rgbaA(color, 0.95));
    g.addColorStop(0.35, rgbaA(color, 0.4));
    g.addColorStop(1, rgba0(color));
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    glowCache.set(color, c);
    s = c;
  }
  return s;
}

function dot(ctx, x, y, d, color, alpha) {
  if (alpha <= 0.003 || d <= 0.05) return;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, d / 2, 0, TAU);
  ctx.fill();
}

function glow(ctx, x, y, d, color, alpha) {
  if (alpha <= 0.003 || d <= 0.5) return;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  ctx.drawImage(glowSprite(color), x - d / 2, y - d / 2, d, d);
  ctx.globalCompositeOperation = 'source-over';
}

// ── layout (identical branch structure to the reference) ───────────────────
export function computeLayout(w, h) {
  const portrait = h > w * 1.05;
  const diag = Math.hypot(w, h);
  const cu = Math.max(0.6, Math.min(1.25, Math.min(w, h) / 700));
  let hz, ex, ey, es, bx, by, bs, wx, wR, sunX, moonX, moonY, tmX, tmY;
  if (portrait) {
    hz = 0.7 * h; ex = 0.54 * w; ey = 0.75 * h; es = Math.min((0.42 * h) / 470, (0.8 * w) / 320);
    bx = 0.4 * w; by = 0.9 * h; bs = Math.min(w / 390, h / 780) * 1.05;
    wR = 0.085 * h; wx = 0.1 * w; sunX = 0.3 * w; moonX = 0.86 * w; moonY = 0.29 * h; tmX = 0.82 * w; tmY = hz - 0.035 * h;
  } else {
    hz = 0.76 * h; ex = 0.64 * w; ey = hz + 0.05 * h; es = Math.min((0.68 * h) / 470, (0.5 * w) / 320);
    bx = 0.13 * w; by = 0.85 * h; bs = Math.min(w / 1000, h / 625) * 1.35;
    wR = 0.13 * h; wx = 0.9 * w; sunX = 0.42 * w; moonX = 0.93 * w; moonY = 0.13 * h; tmX = 0.2 * w; tmY = hz - 0.055 * h;
  }
  const E = (lx, ly) => [ex + (lx - 130) * es, ey + (ly - 500) * es];
  const [Tx, Ty] = E(130, 292);
  const th = Math.atan2(Ty - by, Tx - bx);
  const pad = Math.max(22, Math.min(64, 0.05 * w));
  const sag = Math.min(42, h * 0.06);
  return {
    w, h, portrait, diag, cu, hz, ex, ey, es, bx, by, bs, wx, wR, sunX, moonX, moonY, tmX, tmY,
    E, Tx, Ty, th, thDeg: th / DEG, cs: Math.cos(th), sn: Math.sin(th),
    pad, sag, textTop: pad + sag + 14,
    textW: portrait ? w - 2 * pad : Math.min(460, 0.42 * w),
    fs: portrait ? Math.min(42, w * 0.11) : Math.min(68, Math.max(38, w * 0.05)),
  };
}

// ── static art: the effigy body, in effigy-local coordinates (260 x 500 box) ─
const BODY_X0 = -70, BODY_Y0 = -70, BODY_W = 400, BODY_H = 590;

function drawBody(x) {
  fillRR(x, -34, 98, 340, 6, R(3), ROD);
  fillRR(x, 70, 60, 6, 440, R(3), ROD);
  fillRR(x, 184, 60, 6, 440, R(3), ROD);

  // Skirt: trapezoid, striped saffron / burnt orange / gold.
  x.save();
  x.beginPath();
  x.moveTo(58 + 0.17 * 144, 330); x.lineTo(58 + 0.83 * 144, 330); x.lineTo(202, 470); x.lineTo(58, 470);
  x.closePath(); x.clip();
  for (let sx = 58; sx < 202; sx += 17) {
    x.fillStyle = ACC500; x.fillRect(sx, 330, 11, 140);
    x.fillStyle = ACC600; x.fillRect(sx + 11, 330, 2, 140);
    x.fillStyle = GOLD_S; x.fillRect(sx + 13, 330, 4, 140);
  }
  x.restore();

  fillRR(x, 52, 456, 156, 14, R(7), SAGE);
  fillRR(x, 52, 456, 156, 3, R4(7, 7, 0, 0), '#ccdbb2');
  fillRR(x, 90, 468, 32, 20, R4(12, 12, 6, 6), ok(0.32, 0.08, 30));
  fillRR(x, 138, 468, 32, 20, R4(12, 12, 6, 6), ok(0.32, 0.08, 30));
  fillRR(x, 116, 118, 28, 30, R(0), SKIN);

  // Torso with an inset bottom shade.
  fillRR(x, 82, 156, 96, 178, R4(20, 20, 8, 8), ok(0.38, 0.15, 15));
  fillRR(x, 82, 156, 96, 168, R4(20, 20, 0, 0), MAROON);

  borderedRR(x, 96, 176, 68, 64, [34, 32 * 1.0, 34, 32, 30, 28, 30, 28], GOLD_S, MAROON_D, 3);
  borderedRR(x, 113, 192, 34, 34, R(17), SAGE, MAROON_D, 3);

  // Necklaces: bottom-side borders of two ellipses.
  arcBand(x, 88 + 42, 160 + 23, 42, 23, 4, 30 * DEG, 150 * DEG, ok(0.9, 0.1, 88));
  arcBand(x, 84 + 46, 166 + 28, 46, 28, 3, 30 * DEG, 150 * DEG, ok(0.62, 0.21, 358));

  // Navel ring: the arrow's target.
  x.beginPath(); x.arc(130, 292, 9.5, 0, TAU); x.lineWidth = 3; x.strokeStyle = G; x.stroke();
  dot(x, 130, 292, 6, G, 1);

  // Belt jewellery.
  fillRR(x, 76, 316, 108, 18, R(9), GOLD_S);
  x.fillStyle = ok(0.42, 0.15, 15);
  for (let k = 0; k < 9; k++) { x.beginPath(); x.arc(76 + 6 + 12 * k, 316 + 9, 2.8, 0, TAU); x.fill(); }

  borderedRR(x, 54, 138, 152, 32, R(16), GOLD_S, MAROON_D, 3);

  // Left arm + shield.
  x.save();
  x.translate(66, 166); x.rotate(24 * DEG); x.translate(-14, -14);
  fillRR(x, 0, 0, 28, 118, R(14), MAROON);
  fillRR(x, 0, 70, 28, 10, R(5), SAGE);
  const sg = x.createRadialGradient(14, 122, 0, 14, 122, 36 * 1.414);
  const stops = [[0, G], [0.16, G], [0.16, MAROON], [0.3, MAROON], [0.3, G], [0.36, G], [0.36, ACC700], [1, ACC700]];
  stops.forEach(([o, c]) => sg.addColorStop(o, c));
  x.beginPath(); x.arc(14, 122, 36, 0, TAU); x.fillStyle = sg; x.fill();
  x.beginPath(); x.arc(14, 122, 34, 0, TAU); x.lineWidth = 4; x.strokeStyle = G; x.stroke();
  x.restore();

  // Right arm + sword.
  x.save();
  x.translate(194, 166); x.rotate(-150 * DEG); x.translate(-14, -14);
  fillRR(x, 0, 0, 28, 112, R(14), MAROON);
  fillRR(x, 0, 68, 28, 10, R(5), SAGE);
  fillRR(x, 2, 96, 24, 24, R(12), SKIN);
  fillRR(x, -6, 110, 40, 7, R(4), G);
  const bg = x.createLinearGradient(10, 0, 19, 0);
  bg.addColorStop(0, ok(0.92, 0.02, 250)); bg.addColorStop(1, ok(0.75, 0.03, 250));
  fillRR(x, 10, 116, 9, 118, R4(2, 2, 9, 9), bg);
  x.restore();
}

// ── static art: one Ravan head (46 x 54 box, crown above) ──────────────────
const HEAD_X0 = -12, HEAD_Y0 = -40, HEAD_W = 70, HEAD_H = 102;

function drawHead(x) {
  const cg = x.createLinearGradient(0, -24, 0, 6);
  cg.addColorStop(0, ok(0.9, 0.12, 88)); cg.addColorStop(1, ok(0.74, 0.14, 70));
  fillRR(x, 8, -24, 30, 30, R4(15, 15, 4, 4), cg);
  fillRR(x, 19, -33, 8, 13, [4, 6.5, 4, 6.5, 2.4, 3.9, 2.4, 3.9], G);
  fillRR(x, 16, -19, 14, 14, R(7), ok(0.95, 0.05, 90));
  fillRR(x, 18, -17, 10, 10, R(5), K);
  fillRR(x, -5, 24, 8, 11, R(5), G);
  fillRR(x, 43, 24, 8, 11, R(5), G);

  fillRR(x, 0, 0, 46, 54, [16, 16, 16, 16, 22, 22, 22, 22], ok(0.66, 0.13, 50));
  const fg = x.createLinearGradient(0, 0, 0, 50);
  fg.addColorStop(0, ok(0.85, 0.1, 80)); fg.addColorStop(1, ok(0.76, 0.12, 65));
  fillRR(x, 0, 0, 46, 50, [16, 16, 16, 16, 20, 20, 20, 20], fg);

  fillRR(x, 21, 3, 4, 11, R(2), ok(0.55, 0.2, 25));
  [[6, 13, 16], [25, 13, -16]].forEach(([bx, by, rot]) => {
    x.save(); x.translate(bx + 7.5, by + 2); x.rotate(rot * DEG); x.translate(-7.5, -2);
    fillRR(x, 0, 0, 15, 4, R(2), TEXT); x.restore();
  });
  ellipsePath(x, 14, 23.5, 6, 4.5); x.fillStyle = ok(0.97, 0.02, 90); x.fill();
  ellipsePath(x, 32, 23.5, 6, 4.5); x.fill();
  [[5, 29, -10], [22, 29, 10]].forEach(([ax, ay, rot]) => {
    x.save(); x.translate(ax + 9.5, ay + 6.5); x.rotate(rot * DEG);
    arcBand(x, 0, 0, 9.5, 6.5, 4, 30 * DEG, 150 * DEG, TEXT); x.restore();
  });
  fillRR(x, 19, 43, 8, 4, R4(0, 0, 4, 4), ok(0.4, 0.14, 20));
}

// Same alpha mask, solid black - lets "brightness < 1" be an exact alpha blend.
function blackOf(src) {
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const x = c.getContext('2d');
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = '#000';
  x.fillRect(0, 0, c.width, c.height);
  return c;
}

// ── scene factory ──────────────────────────────────────────────────────────
export function createScene(w, h, dpr, opts = {}) {
  let lite = Boolean(opts.lite);
  const reduced = Boolean(opts.reduced);
  const L = computeLayout(w, h);
  const { cu, hz, E, es, ex, ey } = L;
  const sc = dpr; // layer pixel density

  // Sky (dusk) + night overlay: two full-viewport gradients, composited by alpha.
  const sky = makeCanvas(w, h, sc);
  {
    const g = sky.x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, ok(0.32, 0.08, 285)); g.addColorStop(0.42, ok(0.42, 0.12, 330));
    g.addColorStop(0.66, ok(0.64, 0.15, 40)); g.addColorStop(0.78, ok(0.8, 0.13, 72)); g.addColorStop(1, ok(0.8, 0.13, 72));
    sky.x.fillStyle = g; sky.x.fillRect(0, 0, w, h);
  }
  const night = makeCanvas(w, h, sc);
  {
    const g = night.x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, ok(0.13, 0.05, 285)); g.addColorStop(0.5, ok(0.17, 0.06, 300)); g.addColorStop(0.78, ok(0.3, 0.1, 345)); g.addColorStop(1, ok(0.3, 0.1, 345));
    night.x.fillStyle = g; night.x.fillRect(0, 0, w, h);
  }

  // Land: far hills, temple body, ground - everything that never moves.
  const land = makeCanvas(w, h, sc);
  {
    const x = land.x;
    const hill = (left, width, top, height, base, edge) => {
      const cx = left + width / 2, cy = top + height / 2;
      x.save(); ellipsePath(x, cx, cy, width / 2, height / 2); x.clip();
      x.fillStyle = edge; x.fillRect(left, top, width, height);
      ellipsePath(x, cx, cy + 2, width / 2, height / 2); x.fillStyle = base; x.fill();
      x.restore();
    };
    hill(-0.12 * w, 0.58 * w, hz - 0.06 * h, 0.6 * h, ok(0.27, 0.07, 320), ok(0.46, 0.1, 340, 0.55));
    hill(0.36 * w, 0.82 * w, hz - 0.04 * h, 0.6 * h, ok(0.25, 0.07, 318), ok(0.46, 0.1, 340, 0.5));

    // Temple (flag + door glow are drawn live, on top).
    x.save(); x.translate(L.tmX, L.tmY); x.scale(cu * 0.95, cu * 0.95);
    fillRR(x, -20, -14, 40, 16, R4(3, 3, 0, 0), INK_T);
    fillRR(x, -13, -48, 26, 38, [13, 27.4, 13, 27.4, 2.6, 3.8, 2.6, 3.8], INK_T);
    ellipsePath(x, 0, -50.5, 3, 4.5); x.fillStyle = INK_T; x.fill();
    fillRR(x, -0.75, -72, 1.5, 20, R(0), INK_T);
    x.restore();

    // Ground: elliptical crest, gradient fill, 2px lit rim.
    const gx = -0.2 * w, gw = 1.4 * w, gr = Math.min(70, h);
    const ground = (offset) => {
      x.beginPath();
      x.moveTo(gx, hz + gr + offset);
      x.ellipse(gx + gw / 2, hz + gr + offset, gw / 2, gr, 0, Math.PI, TAU);
      x.lineTo(gx + gw, h); x.lineTo(gx, h); x.closePath();
    };
    ground(0); x.fillStyle = ok(0.42, 0.1, 335, 0.5); x.fill();
    const gg = x.createLinearGradient(0, hz, 0, h);
    gg.addColorStop(0, ok(0.2, 0.06, 308)); gg.addColorStop(1, ok(0.14, 0.04, 300));
    ground(2); x.fillStyle = gg; x.fill();
  }

  // Effigy body + head sprites (drawn at the on-screen scale, capped for memory).
  const bodySc = Math.min(2.2, es * dpr * 1.05);
  const bodyLit = makeCanvas(BODY_W, BODY_H, bodySc);
  bodyLit.x.translate(-BODY_X0, -BODY_Y0);
  drawBody(bodyLit.x);
  const bodyDark = blackOf(bodyLit.c);

  const headSc = Math.min(4, Math.max(1.5, es * 1.35 * dpr * 1.1));
  const headLit = makeCanvas(HEAD_W, HEAD_H, headSc);
  headLit.x.translate(-HEAD_X0, -HEAD_Y0);
  drawHead(headLit.x);
  const headDark = blackOf(headLit.c);

  // Crowd: silhouettes baked into a bottom band, split so phones can sit between rows.
  const bandH = Math.ceil(150 * cu);
  const bandY = h - bandH;
  const layers = {
    backFill: makeCanvas(w, bandH, sc), backRim: makeCanvas(w, bandH, sc),
    mid: makeCanvas(w, bandH, sc),
    frontFill: makeCanvas(w, bandH, sc), frontRim: makeCanvas(w, bandH, sc),
  };
  const phones = [];
  {
    const person = (x, px, s, top) => {
      x.beginPath(); x.arc(px, top + s / 2 - bandY, s / 2, 0, TAU); x.fill();
      ellRect(x, px - s * 1.1, top + s * 0.82 - bandY, s * 2.2, h - (top + s * 0.82), R4(s, s, 0, 0)); x.fill();
    };
    const bake = (fillLayer, rimLayer, color, list) => {
      fillLayer.x.fillStyle = color;
      rimLayer.x.fillStyle = oka(RIM, 1);
      list.forEach(([px, s, top]) => { person(fillLayer.x, px, s, top); person(rimLayer.x, px, s, top); });
      rimLayer.x.globalCompositeOperation = 'destination-out';
      rimLayer.x.save(); rimLayer.x.translate(0, 2 * cu);
      list.forEach(([px, s, top]) => person(rimLayer.x, px, s, top));
      rimLayer.x.restore();
      rimLayer.x.globalCompositeOperation = 'source-over';
    };
    const back = [], front = [];
    const n1 = Math.ceil(w / (30 * cu)) + 1;
    for (let i = 0; i < n1; i++) {
      const s = (19 + rnd(i + 500) * 7) * cu;
      back.push([i * 30 * cu + rnd(i + 510) * 8, s, h - 66 * cu - rnd(i + 520) * 7 * cu]);
    }
    const n2 = Math.ceil(w / (42 * cu)) + 1;
    for (let i = 0; i < n2; i++) {
      const s = (26 + rnd(i + 600) * 8) * cu;
      const px = i * 42 * cu + 16 * cu + rnd(i + 610) * 10;
      const top = h - 34 * cu - rnd(i + 620) * 6 * cu;
      if (i === Math.floor(n2 * 0.62)) front.push([px, s * 0.62, top - s * 1.55]);
      front.push([px, s, top]);
      if (rnd(i + 700) < 0.34) {
        const pw = 0.42 * s, ph = 0.72 * s, pxx = px + 0.75 * s, pyy = top - 1.25 * s;
        phones.push({
          thr: rnd(i + 710) * 0.8, fq: rnd(i + 720) * 0.6 + 0.1,
          x: pxx - pw / 2, y: pyy, w: pw, h: ph,
        });
        const m = layers.mid.x;
        m.save();
        m.translate(px + 0.42 * s + 0.15 * s, top - 0.6 * s + 1.4 * s - bandY); m.rotate(14 * DEG);
        fillRR(m, -0.15 * s, -1.4 * s, 0.3 * s, 1.4 * s, R(999), CROWD_FRONT);
        m.restore();
        fillRR(m, pxx - pw / 2, pyy - bandY, pw, ph, R(3), CROWD_FRONT);
      }
    }
    bake(layers.backFill, layers.backRim, CROWD_BACK, back);
    bake(layers.frontFill, layers.frontRim, CROWD_FRONT, front);
  }

  const stars = Array.from({ length: 60 }, (_, i) => ({
    x: rnd(i) * w, y: rnd(i + 99) * hz * 0.82, z: 1.2 + rnd(i + 7) * 2.2,
    sp: 300 + rnd(i + 3) * 600, ph: i * 2.1,
  }));

  // Pre-rolled randoms for the head bursts, crackers and embers (no per-frame allocation).
  const ORDER = [3, 7, 1, 9, 0, 5, 2, 8, 4, 6];
  const heads = [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((k, i) => {
    const ak = Math.abs(k);
    return {
      i, k, ak, x: 130 + k * 37, y: k === 0 ? 92 : 100 + ak * 4, s: k === 0 ? 1.3 : 1 - ak * 0.035,
      li: 0.26 + ORDER[i] * 0.03,
      ddy: -(150 + rnd(i + 40) * 90), ddx: (rnd(i + 60) - 0.5) * 70, drot: (rnd(i + 50) - 0.5) * 160,
    };
  });
  const headsById = heads.slice();                 // index = head id (reference order)
  heads.sort((m, n) => n.ak - m.ak);               // paint order: outermost first, centre head on top

  const wheelR = L.wR;

  const ui = { fade: 1, textO: 1, status: 'Stringing the bow', pct: '00%', pips: 0, showPct: true };

  // ── per-frame draw ───────────────────────────────────────────────────────
  function draw(ctx, st) {
    const t = st.t, p = st.p, u = st.u;
    const a = cl(u / AIM), fl = cl((u - AIM) / FLY), b = cl((u - AIM - FLY) / BURN);
    const fd = cl((u - AIM - FLY - BURN * 0.7) / REVEAL);
    const released = u >= AIM, impacted = u >= AIM + FLY;
    const { Tx, Ty, bx, by, bs, thDeg, cs, sn, diag } = L;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);

    // Sky + night.
    ctx.drawImage(sky.c, 0, 0, w, h);
    ctx.globalAlpha = 0.12 + 0.72 * p;
    ctx.drawImage(night.c, 0, 0, w, h);
    ctx.globalAlpha = 1;

    // Stars.
    const starO = cl(p * 1.6 - 0.4) * (1 - fd);
    if (starO > 0.003) {
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const tw = 0.5 + 0.5 * Math.sin(t / s.sp + s.ph);
        dot(ctx, s.x, s.y, s.z, W, tw * starO);
        if (!lite && s.z > 2.8) glow(ctx, s.x, s.y, s.z * 4.5, W, tw * starO * 0.5);
      }
      ctx.globalAlpha = 1;
    }

    // Moon (lit crescent on the left, dark crescent on the right).
    const moonO = cl(p * 1.6 - 0.5) * (1 - fd);
    if (moonO > 0.003) {
      const md = 34 * cu, mr = md / 2;
      ctx.globalAlpha = moonO;
      if (!lite) glow(ctx, L.moonX, L.moonY, md * 2.6, ok(0.95, 0.04, 90), moonO * 0.45);
      ctx.globalAlpha = moonO;
      ctx.save();
      ctx.beginPath(); ctx.arc(L.moonX, L.moonY, mr, 0, TAU); ctx.clip();
      ctx.fillStyle = ok(0.2, 0.06, 295); ctx.fillRect(L.moonX - mr, L.moonY - mr, md, md);
      ctx.beginPath(); ctx.arc(L.moonX - 9 * cu, L.moonY, mr, 0, TAU);
      ctx.fillStyle = ok(0.95, 0.04, 90); ctx.fill();
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    // Sun, sinking as loading progresses.
    {
      const sunY = hz - 0.17 * h + p * 0.27 * h, m = Math.min(w, h);
      const halo = 0.7 * m, sunD = 0.26 * m;
      let g = ctx.createRadialGradient(L.sunX, sunY, 0, L.sunX, sunY, halo * 0.7071);
      g.addColorStop(0, ok(0.88, 0.13, 75, 0.7)); g.addColorStop(0.35, ok(0.75, 0.16, 50, 0.25)); g.addColorStop(0.65, ok(0.75, 0.16, 50, 0)); g.addColorStop(1, ok(0.75, 0.16, 50, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(L.sunX, sunY, halo / 2, 0, TAU); ctx.fill();
      const cy = sunY - sunD / 2 + 0.4 * sunD;
      g = ctx.createRadialGradient(L.sunX, cy, 0, L.sunX, cy, sunD * 0.781);
      g.addColorStop(0, ok(0.97, 0.06, 92)); g.addColorStop(0.55, ok(0.86, 0.14, 72)); g.addColorStop(1, ok(0.76, 0.17, 52));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(L.sunX, sunY, sunD / 2, 0, TAU); ctx.fill();
    }

    // Fireworks behind the scenery (loading phase only).
    if (p > 0.25 && !impacted && !reduced) {
      const Pf = 1700;
      for (let k = 0; k < 2; k++) {
        const loc = (t + (k * Pf) / 2) / Pf, n = Math.floor(loc), uu = frac(loc), seed = n * 2 + k + 900;
        const xp = L.portrait ? 0.12 + rnd(seed) * 0.76 : (seed % 2 ? 0.76 + rnd(seed) * 0.2 : 0.3 + rnd(seed) * 0.16);
        const yp = L.portrait ? 0.24 + rnd(seed + 5) * 0.12 : 0.3 + rnd(seed + 5) * 0.2;
        const bx0 = xp * w, by0 = yp * h;
        const cc = [G, K, SG, SF][seed % 4], c2 = [W, G, K, G][seed % 4];
        if (uu < 0.25) {
          const qq = uu / 0.25, y = by0 + (1 - ease(qq)) * (hz - by0);
          dot(ctx, bx0, y, 3 * cu, W, 0.8);
          if (!lite) glow(ctx, bx0, y, 14 * cu, cc, 0.8);
        } else {
          const qq = (uu - 0.25) / 0.75, Rr = (34 + rnd(seed + 9) * 22) * cu;
          for (let j = 0; j < 18; j++) {
            const an = (j / 18) * TAU + seed, r = ease(qq) * Rr * (j % 2 ? 1 : 0.7), col = j % 2 ? cc : c2;
            const px = bx0 + r * Math.cos(an), py = by0 + r * Math.sin(an) + qq * qq * 16;
            dot(ctx, px, py, 3.5 * cu * (1 - qq * 0.5), col, (1 - qq) * 0.85);
            if (!lite) glow(ctx, px, py, 10 * cu, col, (1 - qq) * 0.5);
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    // Ferris wheel.
    {
      const wy = hz - wheelR * 0.98, rotW = t * 0.008;
      const legH = hz + 0.02 * h - wy, legLen = Math.hypot(0.55 * wheelR, legH);
      const legAng = Math.atan2(0.55 * wheelR, legH);
      ctx.save(); ctx.translate(L.wx, wy);
      ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineCap = 'butt';
      ctx.lineWidth = 3;
      [legAng, -legAng].forEach((ang) => {
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-Math.sin(ang) * legLen, Math.cos(ang) * legLen); ctx.stroke();
      });
      ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, wheelR - 1.25, 0, TAU); ctx.stroke();
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) {
        const an = (i * 30 + rotW) * DEG, cx = Math.cos(an) * wheelR, cy = Math.sin(an) * wheelR;
        ctx.beginPath(); ctx.moveTo(-cx, -cy); ctx.lineTo(cx, cy); ctx.stroke();
      }
      const gz = Math.max(6, wheelR * 0.12);
      for (let i = 0; i < 8; i++) {
        const an = (i * 45 + rotW + 15) * DEG;
        fillRR(ctx, wheelR * Math.cos(an) - gz / 2, wheelR * Math.sin(an) + 1, gz, gz * 0.8, R4(2, 2, 5, 5), INK);
      }
      for (let i = 0; i < 18; i++) {
        const an = (i * 20 + rotW) * DEG, cc = WHEEL_LIGHTS[i % 3];
        const on = cl(p * 18 - i), tw = 0.6 + 0.4 * Math.sin(t / 200 + i);
        const lx = wheelR * Math.cos(an), ly = wheelR * Math.sin(an), o = (0.25 + 0.75 * on) * tw;
        dot(ctx, lx, ly, 5, cc, o);
        if (!lite && on > 0.5) glow(ctx, lx, ly, 16, cc, o * 0.7);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    // Hills + temple + ground, then the temple's live bits.
    ctx.drawImage(land.c, 0, 0, w, h);
    {
      ctx.save(); ctx.translate(L.tmX, L.tmY); ctx.scale(cu * 0.95, cu * 0.95);
      ctx.save(); ctx.translate(1, -67.5); ctx.transform(1, Math.tan(Math.sin(t / 220) * 10 * DEG), 0, 1, 0, 0);
      ctx.beginPath(); ctx.moveTo(0, -4.5); ctx.lineTo(14, 0); ctx.lineTo(0, 4.5); ctx.closePath();
      ctx.fillStyle = ok(0.74, 0.17, 55); ctx.fill(); ctx.restore();
      fillRR(ctx, -3, -10, 6, 8, R4(3, 3, 0, 0), G);
      if (!lite) glow(ctx, 0, -6, 22, G, 0.7);
      ctx.restore();
    }

    // Burn maths (needed by the fire glow, effigy, rim light, crowd).
    const burnH = ease(cl((b - 0.04) / 0.5)), burnP = impacted ? 1 - cl((b - 0.86) / 0.12) : 0;
    const c = (cl((b - 0.58) / 0.34)) ** 2;
    const frontY = 500 - burnH * 390;
    const bright = impacted ? 1 + 0.3 * cl(b * 5) * (1 - c) - 0.5 * c : 1;
    const fireO = burnP * (0.3 + 0.7 * burnH);

    // Fire glow behind the effigy.
    if (fireO > 0.003) {
      const [gx, gy] = E(130, 340), D = 760 * es;
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, D * 0.7071);
      g.addColorStop(0, ok(0.8, 0.17, 60, 0.75)); g.addColorStop(0.35, ok(0.65, 0.19, 35, 0.3)); g.addColorStop(0.65, ok(0.65, 0.19, 35, 0)); g.addColorStop(1, ok(0.65, 0.19, 35, 0));
      ctx.globalAlpha = fireO; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gx, gy, D / 2, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    }

    // ── effigy ──
    ctx.save();
    ctx.translate(ex, ey); ctx.scale(es, es); ctx.translate(-130, -500);
    fillRR(ctx, -60, 490, 380, 30, R4(12, 12, 4, 4), ok(0.26, 0.05, 45));
    fillRR(ctx, -60, 490, 380, 4, R4(12, 12, 0, 0), ok(0.6, 0.12, 62));
    fillRR(ctx, -40, 500, 12, 60, R(0), ok(0.22, 0.04, 45));
    fillRR(ctx, 288, 500, 12, 60, R(0), ok(0.22, 0.04, 45));

    const bodyO = 1 - cl((b - 0.82) / 0.12);
    if (bodyO > 0.003) {
      ctx.save();
      ctx.translate(130, 500); ctx.translate(0, c * 90); ctx.rotate(-c * 7 * DEG); ctx.translate(-130, -500);
      ctx.globalAlpha = bodyO;
      ctx.drawImage(bodyLit.c, BODY_X0, BODY_Y0, BODY_W, BODY_H);
      if (bright > 1.003) {
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = bodyO * (bright - 1);
        ctx.drawImage(bodyLit.c, BODY_X0, BODY_Y0, BODY_W, BODY_H); ctx.globalCompositeOperation = 'source-over';
      } else if (bright < 0.997) {
        ctx.globalAlpha = bodyO * (1 - bright);
        ctx.drawImage(bodyDark, BODY_X0, BODY_Y0, BODY_W, BODY_H);
      }
      // Flames climbing the body.
      if (burnP > 0.003) {
        const fTop = frontY - 14, fH = 514 - frontY;
        const fg = ctx.createLinearGradient(0, fTop + fH, 0, fTop);
        fg.addColorStop(0, ok(0.93, 0.11, 88, 0.85)); fg.addColorStop(0.35, ok(0.8, 0.17, 62, 0.7));
        fg.addColorStop(0.75, ok(0.64, 0.21, 35, 0.4)); fg.addColorStop(1, ok(0.64, 0.21, 35, 0));
        ctx.globalAlpha = bodyO * burnP;
        ellRect(ctx, 56, fTop, 148, fH, [74, fH * 0.3, 74, fH * 0.3, 44.4, fH * 0.1, 44.4, fH * 0.1]);
        ctx.fillStyle = fg; ctx.fill();
        const cvis = cl(burnH * 5);
        for (let i = 0; i < 22; i++) {
          const row = i % 2, k = Math.floor(i / 2);
          const hg = Math.max(0, (34 + 22 * Math.sin(t / 70 + i * 1.7) + rnd(i + 80) * 24) * (row ? 0.6 : 1) * burnP * cvis);
          if (hg < 1) continue;
          const wd = 16 + rnd(i + 90) * 14;
          const tl = 58 + k * 14.4 - wd / 2 + row * 7, tt = frontY - hg + 10 + row * 40 * burnH;
          ctx.save();
          ctx.translate(tl + wd / 2, tt + hg); ctx.rotate(Math.sin(t / 120 + i) * 8 * DEG);
          const tg = ctx.createLinearGradient(0, 0, 0, -hg);
          tg.addColorStop(0, TONGUE_BASE); tg.addColorStop(0.55, TONGUE_MID); tg.addColorStop(1, TONGUE_TIP);
          ctx.globalAlpha = bodyO;
          ellRect(ctx, -wd / 2, -hg, wd, hg, [wd * 0.5, hg * 0.64, wd * 0.5, hg * 0.64, wd * 0.5, hg * 0.36, wd * 0.5, hg * 0.36]);
          ctx.fillStyle = tg; ctx.fill();
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    // Ten heads (centre first in the sort, so the middle head sits on top).
    const lvx = bx - Tx, lvy = by - Ty, ln = Math.hypot(lvx, lvy) || 1;
    const lookX = (lvx / ln) * 2.4, lookY = (lvy / ln) * 2.2;
    for (let n = 0; n < heads.length; n++) {
      const hd = heads[n];
      const lp = cl((b - hd.li) / 0.14), gone = b >= hd.li + 0.14;
      if (gone) continue;
      const bob = Math.sin(t / 650 + hd.i * 0.9) * 2.2 * (1 - cl(b * 4));
      const shake = impacted && lp === 0 ? Math.sin(t / 22 + hd.i * 3) * 1.8 * cl(b * 6) : 0;
      const dy = ease(lp) * hd.ddy, dx = lp * hd.ddx, dr = lp * hd.drot;
      const hb = lp > 0 ? 1.25 : bright;
      ctx.save();
      ctx.translate(hd.x + dx + shake, hd.y + bob + dy); ctx.rotate(dr * DEG); ctx.scale(hd.s, hd.s);
      ctx.drawImage(headLit.c, HEAD_X0 - 23, HEAD_Y0 - 27, HEAD_W, HEAD_H);
      if (hb > 1.003) {
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = hb - 1;
        ctx.drawImage(headLit.c, HEAD_X0 - 23, HEAD_Y0 - 27, HEAD_W, HEAD_H); ctx.globalCompositeOperation = 'source-over';
      } else if (hb < 0.997) {
        ctx.globalAlpha = 1 - hb;
        ctx.drawImage(headDark, HEAD_X0 - 23, HEAD_Y0 - 27, HEAD_W, HEAD_H);
      }
      ctx.globalAlpha = 1;
      // Pupils track the archer; clipped to the whites.
      [[8, 12], [26, 12]].forEach(([ex0, ew]) => {
        ctx.save();
        ctx.beginPath(); ctx.ellipse(-23 + ex0 + ew / 2, -27 + 19 + 4.5, ew / 2, 4.5, 0, 0, TAU); ctx.clip();
        ctx.beginPath(); ctx.arc(-23 + ex0 + 3.5 + lookX + 2.5, -27 + 19 + 2 + lookY + 2.5, 2.5, 0, TAU);
        ctx.fillStyle = TEXT; ctx.fill(); ctx.restore();
      });
      ctx.restore();
    }

    // Head bursts, crackers, embers - drawn in screen space over the effigy.
    ctx.restore(); // leaves the effigy transform
    if (impacted) {
      const Rr = Math.max(es, 0.55) * 1.5;
      for (let n = 0; n < 10; n++) {
        const hd = headsById[n];
        if (!(b >= hd.li + 0.14)) continue;
        const be = cl((b - hd.li - 0.14) / 0.34);
        if (be >= 1) continue;
        const [fx, fy] = E(hd.x + hd.ddx, hd.y + hd.ddy), c1 = PAL[hd.i % 6], c2 = PAL[(hd.i + 2) % 6];
        const core = 34 * cu * (1 - cl(be * 3));
        dot(ctx, fx, fy, core, W, 1 - cl(be * 3));
        if (!lite) glow(ctx, fx, fy, core * 3, G, (1 - cl(be * 3)) * 0.8);
        for (let j = 0; j < 26; j++) {
          const an = (j / 26) * TAU + hd.i, r = ease(be) * (58 + (j % 2) * 28) * Rr, cc = j % 2 ? c1 : c2;
          const px = fx + r * Math.cos(an), py = fy + r * Math.sin(an) + be * be * 34 * cu;
          dot(ctx, px, py, (5.5 - (j % 2) * 1.5) * cu * (1 - be * 0.5), cc, 1 - be);
          if (!lite) glow(ctx, px, py, 14 * cu, cc, (1 - be) * 0.45);
        }
      }
      for (let i = 0; i < 30; i++) {
        const tp = 0.04 + rnd(i + 100) * 0.5, qq = (b - tp) / 0.15;
        if (qq <= 0 || qq >= 1) continue;
        const [cx, cy] = E(70 + rnd(i + 110) * 120, 170 + rnd(i + 120) * 300);
        if (qq < 0.25) {
          dot(ctx, cx, cy, 16 * cu * (1 - qq * 4), W, 1);
          if (!lite) glow(ctx, cx, cy, 40 * cu * (1 - qq * 4), W, 0.8);
        }
        for (let j = 0; j < 9; j++) {
          const an = (j / 9) * TAU + i, r = ease(qq) * (18 + rnd(i + j) * 18) * Math.max(es, 0.6) * 1.3, cc = PAL[(i + j) % 6];
          dot(ctx, cx + r * Math.cos(an), cy + r * Math.sin(an), 4 * cu, cc, 1 - qq);
        }
      }
      const emberCount = lite ? 20 : 40;
      for (let i = 0; i < emberCount; i++) {
        const [sx, sy] = E(60 + rnd(i + 200) * 140, 150 + rnd(i + 210) * 330);
        const qq = frac(b * 1.8 + rnd(i + 300)), cc = EMBER_COLORS[i % 3], z = (2 + rnd(i + 220) * 3) * cu;
        const o = Math.sin(qq * Math.PI) * cl((b - 0.05) * 8) * (1 - cl((b - 0.8) / 0.15));
        const ex2 = sx + Math.sin(qq * 6 + i) * 12, ey2 = sy - qq * 0.32 * h;
        dot(ctx, ex2, ey2, z, cc, o);
        if (!lite) glow(ctx, ex2, ey2, z * 5, cc, o * 0.6);
      }
      ctx.globalAlpha = 1;
    }

    // Arrow: trail, in flight, stuck in the navel.
    const q = fl * (0.75 + 0.25 * fl);
    const S0x = bx + bs * 71 * cs, S0y = by + bs * 71 * sn;
    const tipX = S0x + (Tx - S0x) * q, tipY = S0y + (Ty - S0y) * q;
    if (released) {
      const trailO = impacted ? 1 - cl(b / 0.15) : 1;
      const len = Math.hypot(tipX - S0x, tipY - S0y);
      if (trailO > 0.003 && len > 1) {
        const g = ctx.createLinearGradient(S0x, S0y, tipX, tipY);
        g.addColorStop(0, ok(0.95, 0.08, 85, 0)); g.addColorStop(1, ok(0.95, 0.08, 85, 0.9));
        ctx.globalAlpha = trailO * 0.25; ctx.strokeStyle = G; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(S0x, S0y); ctx.lineTo(tipX, tipY); ctx.stroke();
        ctx.globalAlpha = trailO; ctx.strokeStyle = g; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(S0x, S0y); ctx.lineTo(tipX, tipY); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    if (released && !impacted) {
      ctx.save(); ctx.translate(tipX, tipY); ctx.rotate(L.th); ctx.scale(bs * (1 - 0.64 * q), bs * (1 - 0.64 * q));
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 14 * 1.414);
      g.addColorStop(0, ok(0.97, 0.06, 90)); g.addColorStop(0.7, ok(0.86, 0.14, 85, 0)); g.addColorStop(1, ok(0.86, 0.14, 85, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.fill();
      ctx.translate(-248, 0); drawArrow(ctx, true);
      ctx.restore();
    }
    const stuckO = impacted ? 1 - cl((b - 0.56) / 0.08) : 0;
    if (stuckO > 0.003) {
      const quiver = Math.sin(b * 90) * 5 * (1 - cl(b / 0.2));
      ctx.save(); ctx.translate(Tx, Ty); ctx.rotate((thDeg + quiver) * DEG); ctx.scale(bs * 0.36, bs * 0.36);
      ctx.globalAlpha = stuckO; ctx.translate(-222, 0); drawArrow(ctx, false);
      ctx.restore(); ctx.globalAlpha = 1;
    }

    // Fairy lights across the top.
    {
      const N = Math.max(10, Math.round(w / 40)) + 1, sag = Math.min(42, h * 0.06);
      for (let i = 0; i < N; i++) {
        const uu = i / (N - 1), bxx = uu * w, byy = 3 + sag * 4 * uu * (1 - uu) + Math.sin(t / 1100 + uu * 5) * 2;
        const cc = BULB_COLORS[i % 5], tw = 0.55 + 0.45 * Math.sin(t / 260 + i * 1.9);
        const o = tw * (1 - fd);
        dot(ctx, bxx, byy + 6 * cu, 7 * cu, cc, o);
        if (!lite) glow(ctx, bxx, byy + 6 * cu, 7 * cu * 3.6, cc, o * 0.7);
        for (let k = 1; k < 4; k++) {
          const u2 = (i + k / 4) / (N - 1);
          if (u2 <= 1) dot(ctx, u2 * w, 3 + sag * 4 * u2 * (1 - u2) + Math.sin(t / 1100 + u2 * 5) * 2, 1.6, INK, 0.8);
        }
      }
      ctx.globalAlpha = 1;
    }

    // Crowd: back row, phones, front row - rim-lit by the fire.
    const rimA = 0.15 + 0.65 * fireO;
    ctx.drawImage(layers.backFill.c, 0, bandY, w, bandH);
    ctx.globalAlpha = rimA; ctx.drawImage(layers.backRim.c, 0, bandY, w, bandH); ctx.globalAlpha = 1;
    ctx.drawImage(layers.mid.c, 0, bandY, w, bandH);
    for (let i = 0; i < phones.length; i++) {
      const ph = phones[i];
      const flashQ = impacted ? Math.max(0, 1 - Math.abs(b - ph.fq) * 25) : 0;
      const lit = cl((p - ph.thr) * 6), o = Math.max(lit, flashQ);
      if (o < 0.01) continue;
      const col = flashQ > 0 ? W : impacted ? PHONE_WARM : PHONE_COOL;
      ctx.globalAlpha = o;
      fillRR(ctx, ph.x + 1.5, ph.y + 1.5, ph.w - 3, ph.h - 3, R(2), col);
      if (!lite) glow(ctx, ph.x + ph.w / 2, ph.y + ph.h / 2, 22 + 50 * flashQ, col, o * 0.6);
    }
    ctx.globalAlpha = 1;
    ctx.drawImage(layers.frontFill.c, 0, bandY, w, bandH);
    ctx.globalAlpha = rimA; ctx.drawImage(layers.frontRim.c, 0, bandY, w, bandH); ctx.globalAlpha = 1;

    // The bow, in the archer's hands.
    {
      let d;
      if (!released) d = p * 0.97 + a * 0.03 + (a > 0 ? Math.sin(t / 16) * 0.012 : 0);
      else { const v = cl((u - AIM) / 650); d = -0.08 * Math.sin(v * 40) * (1 - v); }
      const dd = Math.max(d, 0), tx = 34 + 18 * dd, ty = 112 - 6 * dd, RX = tx / 0.293, RY = ty / 0.707;
      const nx = -tx - 125 * d;
      const rec = released ? -16 * Math.sin(cl((u - AIM) / 320) * Math.PI) : 0;
      ctx.save();
      ctx.translate(bx, by); ctx.rotate(L.th); ctx.scale(bs, bs); ctx.translate(rec, 0);
      // Limb: dark band + thin gold edge, between the +-45 degree diagonals.
      arcBand(ctx, -RX, 0, RX, RY, 12, -45 * DEG, 45 * DEG, ok(0.36, 0.09, 38));
      arcBand(ctx, -RX, 0, RX, RY, 4, -45 * DEG, 45 * DEG, ok(0.6, 0.12, 58));
      const tassel = -thDeg + Math.sin(t / 300) * 8;
      [-ty, ty].forEach((tyy) => {
        ctx.strokeStyle = ok(0.95, 0.04, 88); ctx.lineWidth = 1.6; ctx.lineCap = 'butt';
        ctx.beginPath(); ctx.moveTo(-tx, tyy); ctx.lineTo(nx, 0); ctx.stroke();
        dot(ctx, -tx, tyy, 12, G, 1);
        ctx.save(); ctx.translate(-tx, tyy); ctx.rotate(tassel * DEG);
        fillRR(ctx, -1, 4, 2, 18, R(0), K); ctx.restore();
      });
      ctx.globalAlpha = 1;
      // Grip: maroon / gold bands.
      ctx.save(); ellRect(ctx, -12, -22, 16, 44, R(8)); ctx.clip();
      for (let yy = 22, i = 0; yy > -22; yy -= 8, i++) {
        ctx.fillStyle = ok(0.4, 0.14, 18); ctx.fillRect(-12, yy - 6, 16, 6);
        ctx.fillStyle = G; ctx.fillRect(-12, yy - 8, 16, 2);
      }
      ctx.restore();
      if (!released) {
        ctx.save(); ctx.translate(nx, 0);
        fillRR(ctx, -2, -3, 8, 6, R(3), ok(0.3, 0.05, 40));
        ctx.save(); ctx.translate(0, 0); drawArrow(ctx, true, 4); ctx.restore();
        const glint = a > 0 ? 0.6 + 0.4 * Math.sin(t / 60) : p * 0.4;
        if (!lite) glow(ctx, 238, 0, 34, ok(0.97, 0.06, 90), glint);
        ctx.restore();
      }
      ctx.restore();
    }

    // Reveal: white impact flash, then the gold light flood.
    if (impacted) {
      const flashO = (1 - cl(b / 0.07)) * 0.9;
      if (flashO > 0.003) {
        const fD = 0.5 * diag;
        const g = ctx.createRadialGradient(Tx, Ty, 0, Tx, Ty, fD * 0.7071);
        g.addColorStop(0, ok(0.99, 0.03, 90)); g.addColorStop(0.3, ok(0.92, 0.1, 85, 0.6)); g.addColorStop(0.65, ok(0.92, 0.1, 85, 0)); g.addColorStop(1, ok(0.92, 0.1, 85, 0));
        ctx.globalAlpha = flashO; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(Tx, Ty, fD / 2, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      }
    }
    const flood = (fd ** 2.2 * diag) / 26;
    if (fd > 0.0005 || impacted) {
      const rad = 30 * flood;
      if (rad > 0.5) {
        const g = ctx.createRadialGradient(Tx, Ty, 0, Tx, Ty, rad * 1.4142);
        g.addColorStop(0, ok(0.99, 0.03, 90)); g.addColorStop(0.4, ok(0.93, 0.09, 88)); g.addColorStop(0.75, ok(0.85, 0.13, 76)); g.addColorStop(1, ok(0.77, 0.16, 58));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(Tx, Ty, rad, 0, TAU); ctx.fill();
      }
    }

    // UI state for the DOM overlay.
    ui.fade = fd < 0.7 ? 1 : 1 - (fd - 0.7) / 0.3;
    ui.textO = 1 - cl(fd * 3);
    ui.showPct = !released;
    ui.pips = p;
    ui.pct = `${String(Math.round(p * 100)).padStart(2, '0')}%`;
    let status = 'Taking aim';
    if (impacted) status = 'Shubh Vijayadashami';
    else if (released) status = 'Release';
    else if (a > 0) status = 'Steady…';
    else if (p < 0.3) status = 'Stringing the bow';
    else if (p < 0.62) status = 'Nocking the arrow';
    ui.status = status;
    return ui;
  }

  // A quiet still frame: night scene, effigy, no particles, no motion.
  function drawStatic(ctx) {
    return draw(ctx, { t: 0, p: 0.6, u: -1 });
  }

  return { layout: L, draw, drawStatic, ui, setLite: (v) => { lite = Boolean(v); } };
}

const oka = (base, A) => ok(base[0], base[1], base[2], A);

// One arrow, tail at the local origin (+4), shaft 224 long, head at ~x=222..248.
function drawArrow(ctx, withHead) {
  const sg = ctx.createLinearGradient(4, 0, 228, 0);
  sg.addColorStop(0, ok(0.6, 0.09, 68)); sg.addColorStop(1, ok(0.76, 0.1, 80));
  fillRR(ctx, 4, -2, 224, 4, R(2), sg);
  ctx.fillStyle = K;
  ctx.beginPath(); ctx.moveTo(6, -13); ctx.lineTo(6 + 46 * 0.62, -13); ctx.lineTo(6 + 46, -2); ctx.lineTo(6 + 46 * 0.18, -2); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(6 + 46 * 0.18, 2); ctx.lineTo(6 + 46, 2); ctx.lineTo(6 + 46 * 0.62, 13); ctx.lineTo(6, 13); ctx.closePath(); ctx.fill();
  if (withHead) {
    const hg = ctx.createLinearGradient(222, 0, 248, 0);
    hg.addColorStop(0, ok(0.8, 0.12, 85)); hg.addColorStop(1, ok(0.97, 0.04, 90));
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.moveTo(222, -9); ctx.lineTo(248, 0); ctx.lineTo(222, 9); ctx.lineTo(222 + 26 * 0.22, 0); ctx.closePath(); ctx.fill();
  }
}
