// Diwali preloader — particle/animation math.
//
// A careful, from-scratch port of the "rangoli" (isC) branch of renderVals()
// in the design reference (handoff/design-ref/Preloader v2.dc.html) — the
// design system's own dc-runtime and support.js are NOT used; this is the
// same maths re-expressed as plain functions that return arrays of circles
// (drawn on <canvas> by draw.js) plus a handful of scalar values (drawn as
// DOM text by Preloader.jsx). Diya/lanterns/night branches are dropped per
// the handoff README ("ignore diya / lanterns / night").
//
// Colors are the exact oklch() strings from the spec - canvas 2D supports
// oklch() fillStyle/strokeStyle directly in every evergreen browser this
// site targets (verified against real Chrome before writing this).
export const GOLD = 'oklch(0.86 0.14 85)';
export const MARIGOLD = 'oklch(0.76 0.17 58)';
export const RANI_PINK = 'oklch(0.7 0.19 355)';
export const SAGE = '#ccdbb2';
export const CREAM = 'oklch(0.96 0.04 90)';
export const PALETTE = [GOLD, RANI_PINK, MARIGOLD, SAGE, CREAM];

export const BG_GRADIENT_STOPS = ['oklch(0.34 0.11 20)', 'oklch(0.2 0.08 15)', 'oklch(0.12 0.04 10)'];
export const LIFT_COLOR = 'oklch(0.8 0.15 75)';
export const DIYA_BODY = '#643312';
export const FLAME_STOPS = ['#fffbe9', 'oklch(0.9 0.12 90)', 'oklch(0.78 0.17 65)', 'oklch(0.64 0.2 40)'];
export const HALO_INNER = 'oklch(0.9 0.12 85)';
export const HALO_OUTER = 'oklch(0.78 0.16 65)';

// Exit timing (README: "~1.6s exit"), matched exactly to the reference.
export const EXIT_MS = 1600;
// Grace window the reference calls P - here it's a "reach 100%" snap instead
// of a dead pause (see Preloader.jsx's state machine).
export const SNAP_MS = 200;

export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const ease = (x) => 1 - Math.pow(1 - x, 3);
export function pop(x) {
  x = clamp01(x);
  if (!x) return 0;
  return 1 + 2.9 * Math.pow(x - 1, 3) + 1.9 * Math.pow(x - 1, 2);
}
const frac = (x) => x - Math.floor(x);
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return frac(x); };
function ring(n, off = -Math.PI / 2) {
  return Array.from({ length: n }, (_, i) => off + (i / n) * Math.PI * 2);
}

// A dot to be filled on canvas: x,y in real viewport px; z = diameter px;
// c = fillStyle; glow = shadowBlur radius (0 = none); o = opacity (0-1).
const dot = (x, y, z, c, glow, o) => ({ x, y, z, c, glow, o });

/**
 * Computes everything needed to draw one frame.
 *
 * @param t        ms elapsed since the preloader mounted - drives all the
 *                 continuous motion (twinkle, sway, shimmer, ray spin).
 * @param p        0-1 loading progress (already eased - see Preloader.jsx).
 * @param e        0-1 exit progress (0 outside the exit phase).
 * @param w,h      real viewport size in CSS px.
 * @param reducedMotion  true = skip all particles/rings-fly-out/fireworks;
 *                 caller then also skips calling this per-frame and instead
 *                 renders one static frame with p=1, e=0.
 */
export function computeFrame({ t, p, e, w, h }) {
  const live = 1 - e;
  const ee = ease(e);
  const diag = Math.hypot(w, h);
  const portrait = h > w;
  // The rangoli/diya/rays composition is authored at a fixed 440x580 size,
  // then uniformly scaled to fit the real viewport - same formula as the
  // reference, so it fills nicely from phones up to capped-size laptops.
  const sc = Math.min((w / 440) * (portrait ? 0.98 : 1), (h / 580) * (portrait ? 0.9 : 0.84), 1.6);
  const cx0 = w / 2, cy0 = h / 2; // 440x580 box's own center, in real px
  const toReal = (lx, ly) => [cx0 + (lx - 220) * sc, cy0 + (ly - 290) * sc];

  const f = Math.sin(t / 90) * 0.05 + Math.sin(t / 37) * 0.03;
  const flameScaleX = 0.9 + p * 0.2 + f, flameScaleY = 0.9 + p * 0.2 - f;
  const flameRotateDeg = Math.sin(t / 170) * 4;

  const [fpx, fpy] = toReal(220, 202); // flame / rays / halo anchor
  const [diyaX, diyaY] = toReal(220, 220); // diya body anchor (rangoli variant)
  const [cx, cy] = toReal(220, 220); // rangoli ring center
  const rot = t * 0.00014;

  const bokeh = [];
  const back = [];

  // Ambient bokeh - 10 big soft blurred lights, drifting very slightly.
  // Drawn as their own soft radial-gradient blobs (draw.js's fillBokeh), not
  // the solid-circle-plus-glow treatment everything else below uses.
  for (let i = 0; i < 10; i++) {
    const x = rnd(i + 200) * w;
    const y = (rnd(i + 300) * 100 + Math.sin(t / 3000 + i) * 4) / 100 * h;
    const z = (140 + rnd(i + 400) * 220) * Math.max(sc, 0.8);
    const c = [GOLD, RANI_PINK, MARIGOLD, SAGE, GOLD][i % 5];
    const o = (0.14 + 0.2 * rnd(i + 500)) * (0.4 + 0.6 * p) * live;
    bokeh.push(dot(x, y, z, c, 0, o));
  }

  // Twinkling stars.
  for (let i = 0; i < 40; i++) {
    const z = 1.5 + rnd(i + 7) * 2.5;
    const tw = 0.5 + 0.5 * Math.sin(t / (260 + rnd(i + 3) * 500) + i * 2.1);
    const c = i % 6 === 0 ? GOLD : CREAM;
    const o = (0.2 + 0.8 * tw) * (0.35 + 0.65 * p) * live;
    back.push(dot(rnd(i) * w, rnd(i + 99) * (portrait ? 0.62 : 0.72) * h, z, c, z > 3 ? 8 : 0, o));
  }

  // Small background fireworks, roughly every ~2s, only while still loading.
  if (e === 0) {
    const PERIOD = 2000;
    for (let k = 0; k < 3; k++) {
      const loc = (t + (k * PERIOD) / 3) / PERIOD;
      const n = Math.floor(loc), u = frac(loc), seed = n * 3 + k;
      const xp = portrait ? 12 + rnd(seed) * 76 : (seed % 2 ? 70 + rnd(seed) * 24 : 6 + rnd(seed) * 24);
      const yp = portrait ? 5 + rnd(seed + 50) * 16 : 8 + rnd(seed + 50) * 34;
      const c = [GOLD, RANI_PINK, MARIGOLD, SAGE][seed % 4], c2 = [RANI_PINK, GOLD, SAGE, MARIGOLD][seed % 4];
      const bx = (xp / 100) * w, by = (yp / 100) * h;
      if (u < 0.22) {
        const q = u / 0.22;
        back.push(dot(bx, by + (1 - ease(q)) * h * 0.3, 4, CREAM, 10, 0.9));
      } else {
        const q = (u - 0.22) / 0.78, R = (60 + rnd(seed + 9) * 40) * Math.max(sc, 0.8);
        ring(16, rnd(seed) * Math.PI * 2).forEach((a, j) => {
          const r = ease(q) * R * (j % 2 ? 1 : 0.7), cc = j % 2 ? c : c2;
          back.push(dot(bx + r * Math.cos(a), by + r * Math.sin(a) + q * q * 22, 4.5 * (1 - q * 0.5), cc, 8, (1 - q) * (0.5 + 0.5 * p)));
        });
      }
    }
  }

  // The rangoli itself: 5 concentric rings, counter-rotating, popping in.
  const art = [];
  const cfg = [
    [6, 38, 30, RANI_PINK],
    [12, 72, 22, GOLD],
    [18, 104, 16, SAGE],
    [30, 136, 9, MARIGOLD],
    [42, 162, 4, CREAM],
  ];
  const TOTAL = 108;
  let idx = 0;
  cfg.forEach(([n, r0, z, c], ri) => {
    ring(n, -Math.PI / 2 + rot * (ri % 2 ? -1 : 1)).forEach((a) => {
      const i = idx++;
      const r = r0 * sc * (1 + ee * 2.4);
      const s = pop((p * (TOTAL + 8) - i) / 6);
      const glow = ri < 3 && s > 0.5 ? 14 : 0;
      art.push(dot(cx + r * Math.cos(a), cy + r * Math.sin(a), z * s * (1 - e * 0.4) * sc, c, glow, live));
    });
  });

  // 16 rotating light rays behind the diya.
  const rays = Array.from({ length: 16 }, (_, i) => ({
    angle: i * 22.5 + t * 0.012,
    len: (80 + 50 * (0.5 + 0.5 * Math.sin(t / 480 + i * 1.3))) * (0.5 + 0.5 * p) * 1.3 * sc,
  }));
  const raysOpacity = (0.25 + 0.35 * p) * clamp01(1 - e * 2);
  const haloOpacity = (0.4 + 0.5 * p) * (0.9 + 0.1 * Math.sin(t / 300)) * clamp01(1 - e * 2);
  const diyaOpacity = 1 - clamp01(e * 3);

  // Rising glowing embers.
  const embers = [];
  for (let i = 0; i < 20; i++) {
    const per = 5000 + rnd(i) * 4000;
    const q = frac(t / per + rnd(i + 20));
    const z = 2 + rnd(i + 60) * 4;
    const c = [GOLD, MARIGOLD, RANI_PINK, CREAM][i % 4];
    const x = (rnd(i + 40) * 100 + Math.sin(q * 9 + i) * 2) / 100 * w;
    const y = (1.04 - q) * h;
    embers.push(dot(x, y, z, c, z * 3, Math.sin(q * Math.PI) * (0.35 + 0.65 * p) * live));
  }

  // Marigold garland (toran) across the top, lighting up from both ends in.
  const garland = [];
  {
    const N = Math.max(10, Math.round(w / 34)) + 1;
    const sag = Math.min(64, h * 0.07);
    const z = 15 * Math.min(Math.max(sc, 0.8), 1.3);
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      const lit = clamp01(p * 1.15 * (N / 2) - Math.min(i, N - 1 - i));
      const x = u * w, y = 4 + sag * 4 * u * (1 - u) + Math.sin(t / 900 + u * 6) * 2;
      const c = i % 5 === 2 ? RANI_PINK : i % 2 ? GOLD : MARIGOLD;
      garland.push(dot(x, y, z, c, lit > 0.5 ? 14 : 0, (0.5 + 0.5 * lit) * live));
      if (i % 3 === 1) garland.push(dot(x, y + z * 1.05, z * 0.55, SAGE, 0, 0.9 * live));
      if (i < N - 1) {
        const u2 = (i + 0.5) / (N - 1);
        garland.push(dot(u2 * w, 4 + sag * 4 * u2 * (1 - u2) + Math.sin(t / 900 + u2 * 6) * 2, z * 0.35, GOLD, 0, live));
      }
    }
  }

  // Exit: rings already fly outward above (via `ee`); here, the firework
  // finale and the confetti splash, both centered on real screen-space
  // coordinates derived from the flame's position.
  const finale = [];
  if (e > 0 && e < 1) {
    ring(36).forEach((a, i) => {
      const r = ee * (0.18 + (i % 3) * 0.1) * diag;
      const c = PALETTE[i % 5];
      finale.push(dot(fpx + r * Math.cos(a), fpy + r * Math.sin(a) + e * e * 40, (7 - (i % 3) * 1.5) * (1 - e * 0.5), c, 12, 1 - e));
    });
    const e2 = clamp01((e - 0.12) / 0.7);
    if (e2 > 0 && e2 < 1) {
      [[0.18, 0.28], [0.82, 0.3], [0.5, 0.14]].forEach(([bx, by], b) => {
        ring(16, b).forEach((a, i) => {
          const r = ease(e2) * 0.14 * diag;
          const c = PALETTE[(i + b) % 5];
          finale.push(dot(bx * w + r * Math.cos(a), by * h + r * Math.sin(a) + e2 * e2 * 30, 5, c, 10, 1 - e2));
        });
      });
    }
  }

  // The reference scales a 60px seed circle by this factor via CSS
  // transform:scale(); here we just compute the final radius directly
  // (half of 60px times the same scale factor).
  const flood = { x: fpx, y: fpy, r: 30 * ((Math.pow(e, 2.3) * diag) / 26) };
  // Everything except the flood fades out over the last 28% of the exit -
  // the flood itself stays fully opaque, so it reads as "light washing over
  // the fading scene" rather than a hard cut.
  const sceneOpacity = e < 0.72 ? 1 : 1 - (e - 0.72) / 0.28;
  // Warm ambient wash behind the whole composition.
  const lift = p * live;

  return {
    bokeh, back, art, garland, embers, finale,
    rays, raysOpacity, haloOpacity, diyaOpacity, lift,
    fpx, fpy, diyaX, diyaY,
    flameScaleX, flameScaleY, flameRotateDeg,
    flood, sceneOpacity,
    shimmer: 100 - frac(t / 2400) * 200,
    pctText: `${String(Math.round(p * 100)).padStart(2, '0')}%`,
    pctWidth: p * 100,
    textOpacity: 1 - clamp01(e * 3),
  };
}

/** A single static frame for prefers-reduced-motion: no rings-fly-out, no
 * particles/fireworks, just the rangoli sitting still, fully bloomed. */
export function computeStaticFrame({ w, h }) {
  const portrait = h > w;
  const sc = Math.min((w / 440) * (portrait ? 0.98 : 1), (h / 580) * (portrait ? 0.9 : 0.84), 1.6);
  const cx0 = w / 2, cy0 = h / 2;
  const toReal = (lx, ly) => [cx0 + (lx - 220) * sc, cy0 + (ly - 290) * sc];
  const [fpx, fpy] = toReal(220, 202);
  const [diyaX, diyaY] = toReal(220, 220);
  const [cx, cy] = toReal(220, 220);
  const cfg = [
    [6, 38, 30, RANI_PINK],
    [12, 72, 22, GOLD],
    [18, 104, 16, SAGE],
    [30, 136, 9, MARIGOLD],
    [42, 162, 4, CREAM],
  ];
  const art = [];
  cfg.forEach(([n, r0, z, c], ri) => {
    ring(n).forEach((a) => {
      art.push(dot(cx + r0 * sc * Math.cos(a), cy + r0 * sc * Math.sin(a), z * sc, c, ri < 3 ? 14 : 0, 1));
    });
  });
  return {
    bokeh: [], back: [], art, garland: [], embers: [], finale: [],
    rays: [], raysOpacity: 0.4, haloOpacity: 0.6, diyaOpacity: 1, lift: 0.3,
    fpx, fpy, diyaX, diyaY,
    flameScaleX: 1, flameScaleY: 1, flameRotateDeg: 0,
    flood: { x: fpx, y: fpy, r: 0 }, sceneOpacity: 1,
    shimmer: 0, pctText: '100%', pctWidth: 100, textOpacity: 1,
  };
}
