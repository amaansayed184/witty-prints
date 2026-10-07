import { useEffect, useRef, useState } from 'react';
import { SHOWN_KEY } from './shouldShow';
import './BrandPreloader.css';

const MIN_MS = 1400;        // never flash past: wait at least this long
const MAX_MS = 4000;        // never trap anyone: stop waiting for the page after this
const SNAP_MS = 200;        // ease the last stretch up to 100%
const HOLD_MS = 150;        // let a full bar register before fading
const FADE_MS = 450;
const SKIP_FADE_MS = 250;   // any click/key: fade straight out

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => 1 - (1 - x) ** 3;

// Per-festival tones. The layout is shared; only the light and petals change.
const PALETTE = {
  dussehra: {
    glow: 'rgba(245, 170, 70, 0.5)',
    petals: ['#F59E0B', '#F97316', '#FBBF24', '#EA7A12'],
    barA: '#C46E34', barB: '#9D2800', track: 'rgba(157, 40, 0, 0.14)', cap: '#9E3521',
    caption: 'Happy Dussehra',
  },
  diwali: {
    glow: 'rgba(255, 190, 70, 0.5)',
    petals: ['#F59E0B', '#FBBF24', '#F97316', '#E8A317'],
    barA: '#E0A030', barB: '#B3791A', track: 'rgba(179, 121, 26, 0.16)', cap: '#B3791A',
    caption: 'Happy Diwali',
  },
};

// Fixed layout, so the screen looks the same every time. Columns: left %, size
// px, fall seconds, delay seconds (negative = already mid-fall at the first
// frame), sway seconds, sway px. Petals stay in the side margins, outside the
// centred logo / bar / caption column (which is 64vw wide on a phone), and the
// first six - the only ones a phone shows - sway little enough to keep clear.
const PETALS = [
  [3, 14, 9.5, -1.0, 3.2, 12], [97, 12, 11.0, -6.5, 2.8, 10], [7, 16, 8.5, -3.2, 3.6, 12],
  [93, 13, 10.5, -8.0, 3.0, 10], [10, 12, 11.5, -2.0, 2.6, 10], [90, 15, 9.0, -4.6, 3.4, 12],
  [16, 14, 8.8, -7.2, 3.8, 22], [84, 12, 10.2, -5.0, 3.1, 20], [22, 10, 12.0, -9.5, 2.9, 18],
  [78, 11, 9.8, -0.5, 3.3, 22],
];
const PETALS_PHONE = 6;

function markShown() {
  try { sessionStorage.setItem(SHOWN_KEY, '1'); } catch { /* private mode */ }
}

/**
 * Full-screen "brand and glow" preloader: the real logo fading in over soft
 * lamp-light with a few petals drifting behind it and a thin progress line -
 * a calm, brand-first alternative to the illustrated festival scenes. Pure
 * CSS motion (transform/opacity only); the bar follows real page loading.
 *
 * Mounted by ./Preloader.jsx for `?preloader=a`; `onDone` tells it to unmount.
 */
export default function BrandPreloader({ festival, onDone }) {
  const pal = PALETTE[festival] || PALETTE.dussehra;
  const rootRef = useRef(null);
  const fillRef = useRef(null);
  const liveRef = useRef(null);
  const [petalCount] = useState(() => (window.innerWidth < 600 ? PETALS_PHONE : PETALS.length));

  useEffect(() => {
    const root = rootRef.current;
    markShown();
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    let finished = false;
    let rafId = null, timer = null;

    const detach = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (timer) clearTimeout(timer);
      window.removeEventListener('load', onLoad);
      window.removeEventListener('pointerdown', skip, true);
      window.removeEventListener('keydown', skip, true);
      document.removeEventListener('visibilitychange', onVis);
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      detach();
      document.documentElement.style.overflow = prevOverflow;
      document.getElementById('wp-preboot')?.remove();
      onDone();
    };
    const fadeOut = (ms) => {
      if (rafId) cancelAnimationFrame(rafId);
      if (timer) clearTimeout(timer);
      root.style.transition = `opacity ${ms}ms ease`;
      void root.offsetHeight;
      root.style.opacity = '0';
      timer = setTimeout(finish, ms + 30);
    };

    let pageLoaded = document.readyState === 'complete';
    let fontsReady = !document.fonts;
    function onLoad() { pageLoaded = true; }
    if (!pageLoaded) window.addEventListener('load', onLoad, { once: true });
    document.fonts?.ready.then(() => { fontsReady = true; }, () => { fontsReady = true; });
    const loaded = () => pageLoaded && fontsReady;

    let skipping = false;
    function skip() {
      if (skipping || finished) return;
      skipping = true;
      fadeOut(SKIP_FADE_MS);
    }
    window.addEventListener('pointerdown', skip, true);
    window.addEventListener('keydown', skip, true);

    // Pause the clock while the tab is hidden, so the show isn't spent unseen.
    let hiddenAt = null, hiddenTotal = 0;
    function onVis() {
      if (document.hidden) hiddenAt = performance.now();
      else if (hiddenAt !== null) { hiddenTotal += performance.now() - hiddenAt; hiddenAt = null; }
    }
    document.addEventListener('visibilitychange', onVis);

    if (liveRef.current) liveRef.current.textContent = 'Loading';

    let phase = 'loading';
    let startTime = null, snapStart = 0, heldP = 0, holdStart = 0, firstFrame = true, lastP = -1;
    const tick = (now) => {
      if (startTime === null) startTime = now;
      const t = now - startTime - hiddenTotal;

      let p;
      if (phase === 'loading') {
        p = t <= MIN_MS ? 0.92 * ease(clamp01(t / MIN_MS)) : 0.92 + 0.06 * ease(clamp01((t - MIN_MS) / (MAX_MS - MIN_MS)));
        if (t >= MAX_MS || (t >= MIN_MS && loaded())) { phase = 'snapping'; snapStart = t; heldP = p; }
      } else if (phase === 'snapping') {
        const se = clamp01((t - snapStart) / SNAP_MS);
        p = heldP + (1 - heldP) * ease(se);
        if (se >= 1) { phase = 'holding'; holdStart = t; }
      } else {
        p = 1;
      }

      if (fillRef.current && Math.abs(p - lastP) > 0.002) { fillRef.current.style.transform = `scaleX(${p})`; lastP = p; }
      // The first drawn frame is a real one, so the instant-paint placeholder can go.
      if (firstFrame) { firstFrame = false; document.getElementById('wp-preboot')?.remove(); }

      if (phase === 'holding' && t - holdStart >= HOLD_MS) { fadeOut(FADE_MS); return; }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => { finished = true; detach(); document.documentElement.style.overflow = prevOverflow; };
    // Mounted once per preload; the shell unmounts it through onDone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={rootRef}
      className="wpb-root"
      style={{
        '--wpb-glow': pal.glow, '--wpb-bar-a': pal.barA, '--wpb-bar-b': pal.barB,
        '--wpb-track': pal.track, '--wpb-cap': pal.cap,
      }}
    >
      <div className="wpb-glow" aria-hidden="true" />
      <div className="wpb-petals" aria-hidden="true">
        {PETALS.slice(0, petalCount).map(([l, s, d, delay, sw, dx], i) => (
          <div
            key={l}
            className="wpb-fall"
            style={{ '--l': `${l}%`, '--s': `${s}px`, '--d': `${d}s`, '--delay': `${delay}s` }}
          >
            <div className="wpb-petal" style={{ '--c': pal.petals[i % pal.petals.length], '--sw': `${sw}s`, '--dx': `${dx}px` }} />
          </div>
        ))}
      </div>
      <div className="wpb-stack" aria-hidden="true">
        <img
          className="wpb-logo"
          src="/logos/Witty-prints-logo-scaled-1-1024x399.webp"
          width="1024"
          height="399"
          alt=""
          decoding="async"
        />
        <div className="wpb-bar"><div ref={fillRef} className="wpb-fill" /></div>
        <div className="wpb-cap">{pal.caption}</div>
      </div>
      <div ref={liveRef} role="status" aria-live="polite" className="sr-only" />
    </div>
  );
}
