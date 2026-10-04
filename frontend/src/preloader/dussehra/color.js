// oklch() -> rgb()/rgba() strings, resolved in JS so the canvas never depends
// on a browser's canvas-side CSS Color 4 parser (Safari/older WebViews lag).
// Out-of-gamut colors are pulled in by reducing chroma (the same strategy CSS
// itself uses), not by per-channel clamping, which would shift hue.

const cache = new Map();

function toSrgb(L, C, hDeg) {
  const h = (hDeg * Math.PI) / 180;
  const a = C * Math.cos(h), b = C * Math.sin(h);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3, m = m_ ** 3, s = s_ ** 3;
  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bl = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  return [r, g, bl];
}

const inGamut = ([r, g, b]) => r >= -0.0005 && r <= 1.0005 && g >= -0.0005 && g <= 1.0005 && b >= -0.0005 && b <= 1.0005;
const gamma = (v) => {
  const c = Math.min(1, Math.max(0, v));
  return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
};

/** [r,g,b] 0-255 for an oklch color. */
export function oklchRgb(L, C, H) {
  let lin = toSrgb(L, C, H);
  if (!inGamut(lin)) {
    let lo = 0, hi = C;
    for (let i = 0; i < 14; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(toSrgb(L, mid, H))) lo = mid; else hi = mid;
    }
    lin = toSrgb(L, lo, H);
  }
  return lin.map((v) => Math.round(gamma(v) * 255));
}

/** ok(0.86, 0.14, 85) or ok(0.86, 0.14, 85, 0.6) -> "rgb(...)"/"rgba(...)". Memoized. */
export function ok(L, C, H, A = 1) {
  const key = `${L}|${C}|${H}|${A}`;
  let v = cache.get(key);
  if (v === undefined) {
    const [r, g, b] = oklchRgb(L, C, H);
    v = A >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${A})`;
    cache.set(key, v);
  }
  return v;
}

/** Same color with a different alpha, from a base [L,C,H]. */
export const oka = (base, A) => ok(base[0], base[1], base[2], A);
