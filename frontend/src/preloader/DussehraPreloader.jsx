import { useEffect, useRef, useState } from 'react';
import { createScene, computeLayout, TAIL_MS } from './dussehra/scene';
import { ok } from './dussehra/color';
import { SHOWN_KEY } from './shouldShow';

const MIN_MS = 2500;        // never flash past: loading phase lasts at least this long
const MAX_MS = 6000;        // never trap anyone: stop waiting for the page after this
const SNAP_MS = 250;        // ease the last stretch up to 100% so the bow reaches full draw smoothly
const SKIP_FADE_MS = 300;   // any click/key: fade straight out
const REDUCED_FADE_MS = 500;
const PIP_COUNT = 10;       // one per Ravan head

const GOLD = ok(0.86, 0.14, 85);
const ease = (x) => 1 - (1 - x) ** 3;
const clamp01 = (x) => Math.max(0, Math.min(1, x));

function markShown() {
  try { sessionStorage.setItem(SHOWN_KEY, '1'); } catch { /* private mode */ }
}

// Caprasimo + Figtree, swap-loaded and never awaited. index.html already adds
// this for returning visitors; a first-time visitor's preloader mounts later.
function ensureFonts() {
  if (document.querySelector('link[data-wp-preloader-fonts], link[href*="Caprasimo"]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.dataset.wpPreloaderFonts = '1';
  link.href = 'https://fonts.googleapis.com/css2?family=Caprasimo&family=Figtree:wght@400;600;700&display=swap';
  document.head.appendChild(link);
}

/**
 * Full-screen Dussehra preloader, "Ten heads. One arrow." - a first-person
 * archer at a Ram Leela ground draws the bow as the page loads, then the
 * arrow hits Ravan's effigy, the ten heads burst into fireworks, and a gold
 * light floods the screen to reveal the site. The scene itself lives in
 * ./dussehra/scene.js; this component owns timing, input and the text UI.
 *
 * Mounted by ./Preloader.jsx; `onDone` tells it to unmount.
 */
export default function DussehraPreloader({ onDone }) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const textRef = useRef(null);
  const statusRef = useRef(null);
  const pctRef = useRef(null);
  const barRef = useRef(null);
  const pipRefs = useRef([]);
  const liveRef = useRef(null);
  const [lay, setLay] = useState(() => computeLayout(window.innerWidth, window.innerHeight));
  const [reduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) { onDone(); return undefined; }

    markShown();
    ensureFonts();
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const lowEnd = (navigator.deviceMemory && navigator.deviceMemory <= 4) || window.innerWidth < 600;
    let lite = reduced || Boolean(lowEnd);
    let w = window.innerWidth, h = window.innerHeight;
    let scene = null;
    let rafId = null, timer = null;
    let finished = false;

    const build = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      scene = createScene(w, h, dpr, { lite, reduced });
      setLay(scene.layout);
    };

    // Anything that goes wrong here must never leave the page locked or hidden.
    const bail = () => {
      if (finished) return;
      finished = true;
      detach();
      document.documentElement.style.overflow = prevOverflow;
      document.getElementById('wp-preboot')?.remove();
      onDone();
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      detach();
      document.documentElement.style.overflow = prevOverflow;
      onDone();
    };

    let pageLoaded = document.readyState === 'complete';
    let fontsReady = !document.fonts;
    const onLoad = () => { pageLoaded = true; };
    if (!pageLoaded) window.addEventListener('load', onLoad, { once: true });
    document.fonts?.ready.then(() => { fontsReady = true; }, () => { fontsReady = true; });
    const loaded = () => pageLoaded && fontsReady;

    // ── input: any click / key skips straight to a quick fade ──
    let skipping = false;
    const skip = () => {
      if (skipping || finished) return;
      skipping = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (timer) clearTimeout(timer);
      root.style.transition = `opacity ${SKIP_FADE_MS}ms ease`;
      void root.offsetHeight;
      root.style.opacity = '0';
      timer = setTimeout(finish, SKIP_FADE_MS + 30);
    };
    window.addEventListener('pointerdown', skip, true);
    window.addEventListener('keydown', skip, true);

    const onResize = () => { try { build(); } catch { bail(); } };
    window.addEventListener('resize', onResize);

    // Pause the clock while the tab is hidden, so the show isn't spent unseen.
    let hiddenAt = null, hiddenTotal = 0;
    const onVis = () => {
      if (document.hidden) hiddenAt = performance.now();
      else if (hiddenAt !== null) { hiddenTotal += performance.now() - hiddenAt; hiddenAt = null; }
    };
    document.addEventListener('visibilitychange', onVis);

    function detach() {
      if (rafId) cancelAnimationFrame(rafId);
      if (timer) clearTimeout(timer);
      window.removeEventListener('load', onLoad);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointerdown', skip, true);
      window.removeEventListener('keydown', skip, true);
      document.removeEventListener('visibilitychange', onVis);
    }

    const announce = (txt) => { if (liveRef.current) liveRef.current.textContent = txt; };
    let lastPct = '', lastStatus = '', lastTextO = -1, lastFade = -1, lastAnnounced = -10;
    const pipO = new Array(PIP_COUNT).fill(-1);
    const applyUi = (ui) => {
      if (Math.abs(ui.fade - lastFade) > 0.002) { root.style.opacity = String(ui.fade); lastFade = ui.fade; }
      if (Math.abs(ui.textO - lastTextO) > 0.002) { if (textRef.current) textRef.current.style.opacity = String(ui.textO); lastTextO = ui.textO; }
      if (statusRef.current && ui.status !== lastStatus) { statusRef.current.textContent = ui.status; lastStatus = ui.status; }
      if (pctRef.current) {
        const t = ui.showPct ? ui.pct : '';
        if (t !== lastPct) { pctRef.current.textContent = t; lastPct = t; }
      }
      for (let i = 0; i < PIP_COUNT; i++) {
        const o = clamp01(ui.pips * PIP_COUNT - i);
        const el = pipRefs.current[i];
        if (el && Math.abs(o - pipO[i]) > 0.01) { el.style.opacity = o.toFixed(2); pipO[i] = o; }
      }
    };

    try {
      build();
    } catch {
      bail();
      return undefined;
    }

    // First paint is a real frame, so the instant-paint placeholder can go.
    const clearPreboot = () => document.getElementById('wp-preboot')?.remove();

    // ── reduced motion: one still night scene, a plain progress bar, cross-fade out ──
    if (reduced) {
      try { scene.drawStatic(ctx); } catch { bail(); return undefined; }
      clearPreboot();
      if (statusRef.current) statusRef.current.textContent = 'Loading';
      const start = performance.now();
      let fading = false;
      const poll = () => {
        const elapsed = performance.now() - start - hiddenTotal;
        const p = elapsed >= MIN_MS ? 1 : 0.94 * ease(clamp01(elapsed / MIN_MS));
        if (barRef.current) barRef.current.style.width = `${Math.round(p * 100)}%`;
        if (pctRef.current) pctRef.current.textContent = `${Math.round(p * 100)}%`;
        if (!fading && (elapsed >= MAX_MS || (elapsed >= MIN_MS && loaded()))) {
          fading = true;
          root.style.transition = `opacity ${REDUCED_FADE_MS}ms ease`;
          void root.offsetHeight;
          root.style.opacity = '0';
          timer = setTimeout(finish, REDUCED_FADE_MS + 30);
          return;
        }
        timer = setTimeout(poll, 100);
      };
      timer = setTimeout(poll, 100);
      announce('Loading');
      return () => { finished = true; detach(); document.documentElement.style.overflow = prevOverflow; };
    }

    // ── the show ──
    // loading -> snapping (ease to 100%) -> playing (aim, release, burn, reveal)
    let phase = 'loading';
    let startTime = null, snapStart = 0, heldP = 0, playStart = 0;
    let workFrames = 0, workSum = 0, firstFrame = true;

    const tick = (now) => {
      const workStart = performance.now();
      if (startTime === null) startTime = now;
      const t = now - startTime - hiddenTotal;

      let p, u = -1;
      if (phase === 'loading') {
        p = t <= MIN_MS ? 0.94 * ease(clamp01(t / MIN_MS)) : 0.94 + 0.05 * ease(clamp01((t - MIN_MS) / (MAX_MS - MIN_MS)));
        if (t >= MAX_MS || (t >= MIN_MS && loaded())) { phase = 'snapping'; snapStart = t; heldP = p; }
      } else if (phase === 'snapping') {
        const se = clamp01((t - snapStart) / SNAP_MS);
        p = heldP + (1 - heldP) * ease(se);
        if (se >= 1) { phase = 'playing'; playStart = t; }
      } else {
        p = 1;
        u = t - playStart;
      }

      let ui;
      try {
        ui = scene.draw(ctx, { t, p, u });
      } catch {
        bail();
        return;
      }
      applyUi(ui);
      if (firstFrame) { firstFrame = false; clearPreboot(); }

      const pctInt = Math.round(p * 100);
      if (pctInt - lastAnnounced >= 10 || pctInt === 100) { lastAnnounced = pctInt; announce(`Loading ${pctInt}%`); }

      // If the drawing itself is slow on this device, drop the glow sprites.
      if (!lite && workFrames < 20) {
        workSum += performance.now() - workStart;
        if (++workFrames === 20 && workSum / 20 > 14) { lite = true; scene.setLite(true); }
      }

      if (phase === 'playing' && u >= TAIL_MS) { finish(); return; }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => { finished = true; detach(); document.documentElement.style.overflow = prevOverflow; };
    // Mounted once per preload; the shell unmounts it through onDone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const heading = {
    fontFamily: "'Caprasimo', Georgia, serif",
    fontSize: lay.fs,
    lineHeight: 1.02,
    color: '#f5ead8',
    textWrap: 'balance',
    textShadow: `0 2px 24px ${ok(0.15, 0.05, 300, 0.5)}`,
    margin: 0,
    fontWeight: 400,
  };

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[999999] overflow-hidden"
      style={{
        // Same dusk gradient as the first canvas frame, so there is never a flash behind it.
        background: 'linear-gradient(180deg,#2a2651 0%,#652b63 42%,#c35c3d 66%,#dd9c53 78%,#dd9c53 100%)',
        fontFamily: "'Figtree', system-ui, sans-serif",
      }}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 block" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(ellipse at 50% 45%, transparent 55%, ${ok(0.1, 0.03, 300, 0.5)} 100%)` }}
      />
      <div
        ref={textRef}
        aria-hidden="true"
        className="pointer-events-none absolute flex flex-col items-start"
        style={{ left: lay.pad, top: lay.textTop, width: lay.textW, gap: 14 }}
      >
        <div
          style={{
            fontSize: 12, fontWeight: 600, letterSpacing: '.16em', textTransform: 'uppercase', whiteSpace: 'nowrap',
            color: ok(0.88, 0.12, 85), border: `1.5px solid ${ok(0.88, 0.12, 85, 0.7)}`, borderRadius: 999, padding: '5px 14px',
          }}
        >
          Dussehra Sale
        </div>
        <div style={heading}>Ten heads.<br />One arrow.</div>
        {reduced ? (
          <div className="relative" style={{ height: 6, width: 170, borderRadius: 999, background: ok(0.95, 0.03, 80, 0.2) }}>
            <div ref={barRef} className="absolute inset-y-0 left-0" style={{ width: '0%', borderRadius: 999, background: GOLD }} />
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 5 }}>
            {Array.from({ length: PIP_COUNT }, (_, i) => (
              <div key={i} className="relative" style={{ width: 16, height: 6, borderRadius: 999, background: ok(0.95, 0.03, 80, 0.2) }}>
                <div
                  ref={(el) => { pipRefs.current[i] = el; }}
                  className="absolute inset-0"
                  style={{ borderRadius: 999, background: GOLD, boxShadow: `0 0 8px ${ok(0.86, 0.14, 85, 0.8)}`, opacity: 0 }}
                />
              </div>
            ))}
          </div>
        )}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, fontSize: 15, color: ok(0.9, 0.05, 80) }}>
          <span ref={statusRef}>Stringing the bow</span>
          <span ref={pctRef} style={{ fontVariantNumeric: 'tabular-nums', color: GOLD }}>00%</span>
        </div>
      </div>
      <div ref={liveRef} role="status" aria-live="polite" className="sr-only" />
    </div>
  );
}
