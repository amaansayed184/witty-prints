import { useEffect, useRef, useState } from 'react';
import {
  computeFrame, computeStaticFrame, ease, clamp01,
  EXIT_MS, SNAP_MS,
} from './engine';
import {
  fillCircle, fillBokeh, drawBackground, drawLift, drawHalo, drawRays, drawDiya, drawFlood,
} from './draw';
import { shouldShowPreloader, SHOWN_KEY } from './shouldShow';
import apiRequest from '../services/api';
import { isKnownFestival } from '../festival/registry';

const MIN_MS = 2500; // README: 2.5s minimum
const MAX_MS = 6000; // README: 6s maximum
const REDUCED_FADE_MS = 500;
// The gold flood is fully opaque and (by design) far larger than the
// viewport by the time the exit's particle timeline finishes - without this,
// removing the preloader then is an instant hard cut from "solid gold" to
// "homepage". A short CSS fade on the whole overlay, holding that last frame
// as a static image while it eases to transparent, turns it into the "light
// washes over the scene, then reveals the site" the design actually wants.
const SETTLE_MS = 550;
// A genuinely first-time visitor has no cached festival yet, so the
// synchronous check can't tell "show" from "skip" - ask the live endpoint
// directly, but only wait this long: it's the exact visitor "show
// immediately" matters most for, so a slow/failed check must give up
// quickly rather than popping the whole overlay in long after the real
// page has already settled.
const LIVE_CHECK_TIMEOUT_MS = 700;

function markShown() {
  try { sessionStorage.setItem(SHOWN_KEY, '1'); } catch { /* private mode */ }
}

/**
 * Full-screen Diwali "rangoli bloom" preloader (see festival's ROADMAP/
 * memory: handoff/README.md from the design zip). Ported by hand from the
 * design reference's renderVals() - the .dc.html runtime/support.js are not
 * used; this is plain React + one <canvas>.
 *
 * Renders nothing at all (not even a DOM node) unless Diwali is the cached
 * live festival (or being previewed) and it hasn't already played this
 * session - Default and every other festival are completely unaffected.
 */
export default function Preloader() {
  const [initialCall] = useState(shouldShowPreloader);
  const [active, setActive] = useState(initialCall === 'show');
  const canvasRef = useRef(null);
  const barRef = useRef(null);
  const pctRef = useRef(null);
  const headingRef = useRef(null);
  const sceneRef = useRef(null);
  const liveRegionRef = useRef(null);
  const rootRef = useRef(null);

  // A genuinely first-time visitor has no cached festival yet, so the
  // synchronous check above can only say "unknown" - ask the live endpoint,
  // racing it against a short timeout. If it answers "diwali" in time, the
  // preloader activates a little later than a returning visitor's (who gets
  // it from paint zero), but still well before the homepage's own, heavier
  // data-loading would otherwise have shown real content.
  useEffect(() => {
    if (initialCall !== 'unknown') return undefined;
    let cancelled = false;
    Promise.race([
      apiRequest('/site/festival').then((r) => (isKnownFestival(r?.festival) ? r.festival : null)),
      new Promise((resolve) => setTimeout(() => resolve(null), LIVE_CHECK_TIMEOUT_MS)),
    ])
      .then((festival) => {
        if (cancelled || festival !== 'diwali') return;
        try { if (sessionStorage.getItem(SHOWN_KEY)) return; } catch { /* ignore */ }
        setActive(true);
      })
      .catch(() => { /* stay hidden - same as any other "couldn't tell" case */ });
    return () => { cancelled = true; };
  }, [initialCall]);

  useEffect(() => {
    // index.html's inline script only ever shows #wp-preboot when it made
    // the same "Diwali, not yet played" call this component just made from
    // React state - but on the (overwhelmingly more common) Default path,
    // it's still sitting in the DOM hidden. Clear it either way so no
    // visitor carries a dead node for the rest of the page's life.
    document.getElementById('wp-preboot')?.remove();
    if (!active) return undefined;
    markShown();

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

    // Lock scroll while visible.
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = window.innerWidth, h = window.innerHeight;
    function resize() {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    let pageLoaded = document.readyState === 'complete';
    const onLoad = () => { pageLoaded = true; };
    if (!pageLoaded) window.addEventListener('load', onLoad, { once: true });

    let rafId = null;
    let removeTimer = null;

    const finish = () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('load', onLoad);
      document.documentElement.style.overflow = prevOverflow;
      if (rafId) cancelAnimationFrame(rafId);
      setActive(false);
    };

    const announce = (pct) => {
      if (liveRegionRef.current) liveRegionRef.current.textContent = `Loading ${pct}%`;
    };

    if (reducedMotion) {
      // Static rangoli, no particles, one draw, plain timed fade-out.
      const vals = computeStaticFrame({ w, h });
      drawBackground(ctx, w, h);
      drawLift(ctx, w, h, vals.lift);
      vals.art.forEach((d) => fillCircle(ctx, d.x, d.y, d.z, d.c, d.glow, d.o, true));
      drawHalo(ctx, vals.fpx, vals.fpy, vals.haloOpacity);
      drawDiya(ctx, vals.diyaX, vals.diyaY, vals.fpx, vals.fpy, 1, 1, 0, 1, true);
      if (barRef.current) barRef.current.style.width = '100%';
      if (pctRef.current) pctRef.current.textContent = '100%';
      announce(100);

      let settled = false;
      const tryExit = () => {
        if (settled) return;
        settled = true;
        if (sceneRef.current) {
          sceneRef.current.style.transition = `opacity ${REDUCED_FADE_MS}ms ease`;
          sceneRef.current.style.opacity = '0';
        }
        removeTimer = setTimeout(finish, REDUCED_FADE_MS + 30);
      };
      const start = performance.now();
      const poll = () => {
        const elapsed = performance.now() - start;
        if (elapsed >= MAX_MS || (elapsed >= MIN_MS && pageLoaded)) { tryExit(); return; }
        removeTimer = setTimeout(poll, 100);
      };
      removeTimer = setTimeout(poll, 100);
      return () => {
        window.removeEventListener('resize', resize);
        window.removeEventListener('load', onLoad);
        document.documentElement.style.overflow = prevOverflow;
        if (removeTimer) clearTimeout(removeTimer);
      };
    }

    // Adaptive quality: measures how long THIS component's own drawing work
    // takes each frame (not the gap between frames, which is dominated by
    // vsync/compositing and isn't something drawing less can fix). If the
    // first ~20 frames of actual work average past a real budget, drop the
    // glow gradients for the rest of this play.
    let lite = false;
    let workFrameCount = 0, workTimeSum = 0;

    let phase = 'loading'; // loading -> snapping -> exiting -> done
    let startTime = null, snapStart = 0, exitStart = 0, heldP = 0;
    let lastAnnounced = -10;

    const tick = (now) => {
      const workStart = performance.now();
      if (startTime === null) startTime = now;
      const t = now - startTime;

      let p = 0, e = 0;
      if (phase === 'loading') {
        const elapsed = t;
        p = elapsed <= MIN_MS
          ? 0.94 * ease(clamp01(elapsed / MIN_MS))
          : 0.94 + 0.05 * ease(clamp01((elapsed - MIN_MS) / (MAX_MS - MIN_MS)));
        const minReached = elapsed >= MIN_MS, maxReached = elapsed >= MAX_MS;
        if (maxReached || (minReached && pageLoaded)) { phase = 'snapping'; snapStart = now; heldP = p; }
      } else if (phase === 'snapping') {
        const se = clamp01((now - snapStart) / SNAP_MS);
        p = heldP + (1 - heldP) * se;
        if (se >= 1) { phase = 'exiting'; exitStart = now; }
      } else if (phase === 'exiting') {
        p = 1;
        e = clamp01((now - exitStart) / EXIT_MS);
      }

      const vals = computeFrame({ t, p, e, w, h });
      ctx.clearRect(0, 0, w, h);
      const so = vals.sceneOpacity;

      // Paint order mirrors the reference: background, bokeh, stars/
      // fireworks, rays+halo, rangoli, diya, garland/embers/finale, flood.
      drawBackground(ctx, w, h);
      drawLift(ctx, w, h, vals.lift * so);
      vals.bokeh.forEach((d) => fillBokeh(ctx, d.x, d.y, d.z, d.c, d.o * so));
      vals.back.forEach((d) => fillCircle(ctx, d.x, d.y, d.z, d.c, d.glow, d.o * so, lite));
      drawHalo(ctx, vals.fpx, vals.fpy, vals.haloOpacity * so);
      drawRays(ctx, vals.fpx, vals.fpy, vals.rays, vals.raysOpacity * so, lite);
      vals.art.forEach((d) => fillCircle(ctx, d.x, d.y, d.z, d.c, d.glow, d.o * so, lite));
      drawDiya(ctx, vals.diyaX, vals.diyaY, vals.fpx, vals.fpy, vals.flameScaleX, vals.flameScaleY, vals.flameRotateDeg, vals.diyaOpacity * so, lite);
      vals.garland.forEach((d) => fillCircle(ctx, d.x, d.y, d.z, d.c, d.glow, d.o * so, lite));
      vals.embers.forEach((d) => fillCircle(ctx, d.x, d.y, d.z, d.c, d.glow, d.o * so, lite));
      vals.finale.forEach((d) => fillCircle(ctx, d.x, d.y, d.z, d.c, d.glow, d.o * so, lite));
      drawFlood(ctx, vals.flood.x, vals.flood.y, vals.flood.r);

      if (barRef.current) barRef.current.style.width = `${vals.pctWidth}%`;
      if (pctRef.current) pctRef.current.textContent = vals.pctText;
      if (headingRef.current) headingRef.current.style.backgroundPosition = `${vals.shimmer}% 0`;
      if (sceneRef.current) sceneRef.current.style.opacity = String(vals.textOpacity);

      const roundedPct = Math.round(p * 100);
      if (roundedPct - lastAnnounced >= 10 || roundedPct === 100) { lastAnnounced = roundedPct; announce(roundedPct); }

      if (!lite && workFrameCount < 20) {
        workTimeSum += performance.now() - workStart;
        workFrameCount++;
        if (workFrameCount === 20 && workTimeSum / 20 > 12) lite = true;
      }

      if (phase === 'exiting' && e >= 1) {
        // The exit's particle/flood timeline just finished drawing its last
        // frame above (full flood, everything else faded out). Stop
        // animating and hand off to a plain CSS fade of that frame instead
        // of unmounting immediately - see SETTLE_MS.
        phase = 'settling';
        if (rootRef.current) {
          rootRef.current.style.transition = `opacity ${SETTLE_MS}ms ease`;
          // Force layout so the transition engages before opacity changes,
          // rather than possibly being coalesced with the style write above.
          void rootRef.current.offsetHeight;
          rootRef.current.style.opacity = '0';
        }
        removeTimer = setTimeout(finish, SETTLE_MS + 30);
        return;
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('load', onLoad);
      document.documentElement.style.overflow = prevOverflow;
      if (rafId) cancelAnimationFrame(rafId);
      if (removeTimer) clearTimeout(removeTimer);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[999999]"
      style={{ background: '#170208' }}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 block" />
      <div
        ref={sceneRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-3 bottom-[8%] flex flex-col items-center gap-3 text-center"
        style={{ fontFamily: "'Figtree', system-ui, sans-serif" }}
      >
        <span
          className="rounded-full px-3.5 py-1 text-[11px] tracking-[.16em] uppercase"
          style={{ color: 'oklch(0.88 0.12 85)', border: '1.5px solid oklch(0.88 0.12 85 / .7)' }}
        >
          Festive Sale
        </span>
        <div
          ref={headingRef}
          className="text-[32px] sm:text-[42px] leading-tight"
          style={{
            fontFamily: "'Caprasimo', system-ui, serif",
            backgroundImage: 'linear-gradient(100deg, oklch(0.84 0.14 80) 0%, oklch(0.84 0.14 80) 38%, #fffbe9 50%, oklch(0.84 0.14 80) 62%, oklch(0.84 0.14 80) 100%)',
            backgroundSize: '250% 100%',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
            filter: 'drop-shadow(0 0 14px oklch(0.8 0.15 70 / .55))',
          }}
        >
          Shubh Deepavali
        </div>
        <div className="flex items-center gap-3">
          <div className="relative h-[6px] w-[170px] rounded-full" style={{ background: 'oklch(0.95 0.03 80 / .16)' }}>
            <div
              ref={barRef}
              className="absolute inset-y-0 left-0 rounded-full"
              style={{
                width: '0%',
                background: 'linear-gradient(90deg, oklch(0.86 0.14 85), oklch(0.76 0.17 58), oklch(0.7 0.19 355))',
                boxShadow: '0 0 12px oklch(0.8 0.16 60 / .8)',
              }}
            />
          </div>
          <div
            ref={pctRef}
            className="min-w-[42px] text-[14px] tracking-[.08em]"
            style={{ color: '#fff2eb', fontVariantNumeric: 'tabular-nums' }}
          >
            00%
          </div>
        </div>
      </div>
      <div ref={liveRegionRef} role="status" aria-live="polite" className="sr-only" />
    </div>
  );
}
