// Canvas drawing helpers for the Diwali preloader. Kept as small, allocation-
// light functions called directly from the rAF loop in Preloader.jsx - no
// React re-renders happen per frame, only these direct canvas calls.
import { BG_GRADIENT_STOPS, DIYA_BODY, FLAME_STOPS } from './engine';

// A solid dot, optionally with a soft glow. The glow is a second, larger
// radial-gradient fill UNDER the solid circle (same cheap technique as
// fillBokeh below) rather than ctx.shadowBlur - shadowBlur forces a real blur
// pass per draw call, and with 100+ glowing dots on screen at once that alone
// was the single biggest cost in this whole animation (measured: ~37fps with
// it, ~65fps - a solid 60fps - without, on the same machine). Visually the
// two are very close for dots this small.
export function fillCircle(ctx, x, y, z, color, glow, o, lite) {
  if (o <= 0 || z <= 0) return;
  ctx.globalAlpha = o;
  const r = z / 2;
  if (glow && !lite) {
    const outer = r + glow;
    const g = ctx.createRadialGradient(x, y, 0, x, y, outer);
    const core = Math.min(0.92, r / outer);
    g.addColorStop(0, color);
    g.addColorStop(core, color);
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, outer, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// Bokeh: a soft blob via its own radial gradient (opaque center -> transparent
// at 70%), not a shadow blur - matches the reference and is cheaper too.
export function fillBokeh(ctx, x, y, z, color, o) {
  if (o <= 0 || z <= 0) return;
  ctx.globalAlpha = o;
  ctx.shadowBlur = 0;
  const g = ctx.createRadialGradient(x, y, 0, x, y, z / 2);
  g.addColorStop(0, color);
  g.addColorStop(0.7, 'transparent');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, z / 2, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBackground(ctx, w, h) {
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  const cx = w * 0.5, cy = h * 0.4;
  const r = Math.max(w, h) * 0.72;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, BG_GRADIENT_STOPS[0]);
  g.addColorStop(0.48, BG_GRADIENT_STOPS[1]);
  g.addColorStop(1, BG_GRADIENT_STOPS[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

export function drawLift(ctx, w, h, opacity) {
  if (opacity <= 0) return;
  ctx.globalAlpha = opacity;
  ctx.shadowBlur = 0;
  const cx = w * 0.5, cy = h * 0.45;
  const r = Math.max(w, h) * 0.42;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, `oklch(0.8 0.15 75 / .35)`);
  g.addColorStop(0.6, 'transparent');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
}

export function drawHalo(ctx, x, y, opacity) {
  if (opacity <= 0) return;
  ctx.globalAlpha = opacity;
  ctx.shadowBlur = 0;
  const r = 140;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, 'oklch(0.9 0.12 85 / .9)');
  g.addColorStop(0.3, 'oklch(0.78 0.16 65 / .35)');
  g.addColorStop(0.68, 'transparent');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function drawRays(ctx, x, y, rays, opacity, lite) {
  if (opacity <= 0 || lite) return;
  ctx.globalAlpha = opacity;
  ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  rays.forEach(({ angle, len }) => {
    const rad = (angle * Math.PI) / 180;
    const tx = x + Math.cos(rad) * len, ty = y + Math.sin(rad) * len;
    const g = ctx.createLinearGradient(x, y, tx, ty);
    g.addColorStop(0, 'oklch(0.9 0.12 85 / .9)');
    g.addColorStop(1, 'transparent');
    ctx.strokeStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(tx, ty);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
}

// The diya: a small dark body with a gold rim, and a flickering flame above.
export function drawDiya(ctx, bx, by, fx, fy, scaleX, scaleY, rotateDeg, opacity, lite) {
  if (opacity <= 0) return;
  ctx.globalAlpha = opacity;
  ctx.shadowBlur = 0;

  ctx.fillStyle = DIYA_BODY;
  ctx.beginPath();
  ctx.arc(bx, by, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'oklch(0.86 0.14 85)';
  ctx.stroke();

  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate((rotateDeg * Math.PI) / 180);
  ctx.scale(scaleX, scaleY);
  if (!lite) {
    ctx.shadowColor = 'oklch(0.85 0.15 80)';
    ctx.shadowBlur = 18;
  }
  const grad = ctx.createLinearGradient(0, -22, 0, 6);
  grad.addColorStop(0, FLAME_STOPS[0]);
  grad.addColorStop(0.3, FLAME_STOPS[1]);
  grad.addColorStop(0.65, FLAME_STOPS[2]);
  grad.addColorStop(1, FLAME_STOPS[3]);
  ctx.fillStyle = grad;
  ctx.beginPath();
  // A simple teardrop/flame silhouette, drawn with the tip up.
  ctx.moveTo(0, -22);
  ctx.bezierCurveTo(8, -10, 8, 2, 0, 8);
  ctx.bezierCurveTo(-8, 2, -8, -10, 0, -22);
  ctx.fill();
  ctx.restore();
  ctx.shadowBlur = 0;
}

export function drawFlood(ctx, x, y, r) {
  if (r <= 0) return;
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, '#fffbe9');
  g.addColorStop(0.4, 'oklch(0.92 0.1 88)');
  g.addColorStop(0.75, 'oklch(0.84 0.14 75)');
  g.addColorStop(1, 'oklch(0.76 0.17 58)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
