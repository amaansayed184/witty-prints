import { useEffect, useRef } from 'react';
import { SHOWN_KEY } from './shouldShow';
import './ImagePreloader.css';

// Full-screen picture preloader (design: handoff-witty-preloader). `config`
// says which pictures to use: { bgDesktop, bgMobile, logo, readyImages }.
// Mounted by ./Preloader.jsx; `onDone` tells it to unmount.
//
// Timing (tightened from the original design's 3.5s minimum, which kept people
// waiting on a fast connection): a short MIN_S so the logo and shine are seen and
// it never flashes, the bar creeping to 92% until the page is really ready (the
// DOM is up and the homepage banner has decoded - NOT the window "load" event,
// which also waits for fonts and every other file), then 100%; the UI fades, the
// overlay dissolves and zooms out, and it is removed at 1.05s. The page is only
// "released" at the moment the overlay starts dissolving - see releasePage().

const MIN_S = 2.0;          // never finish before this much 'preloader time' has passed
const HEAD_START_S = 0.8;   // time the visitor already waited before it appeared counts, up to this much
const LOADING_CAP = 0.92;   // the bar waits here until the page is ready
const MAX_S = 6;            // never trap anyone: stop waiting for the page after this
const DISSOLVE_AT_MS = 250; // after the bar completes: UI is out, overlay starts to dissolve
const REMOVE_AT_MS = 1050;
const SKIP_AFTER_S = 0.8;   // a tap/key may skip, but not by accident in the first moments
const SKIP_FADE_MS = 300;

function markShown() {
  try { sessionStorage.setItem(SHOWN_KEY, '1'); } catch { /* private mode */ }
}

export default function ImagePreloader({ config, onDone }) {
  const rootRef = useRef(null);
  const bgRef = useRef(null);
  const imgRef = useRef(null);
  const uiRef = useRef(null);
  const barRef = useRef(null);
  const tipRef = useRef(null);
  const trackRef = useRef(null);
  const pctRef = useRef(null);

  useEffect(() => {
    const html = document.documentElement;
    const el = rootRef.current;
    const bg = bgRef.current;
    const ui = uiRef.current;
    const img = imgRef.current;
    const bar = barRef.current;
    const tip = tipRef.current;
    const track = trackRef.current;
    const pct = pctRef.current;

    markShown();
    const prevOverflow = html.style.overflow;
    html.style.overflow = 'hidden';
    html.classList.add('wp-preloading');   // index.html normally set this already

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
    const timers = new Set();
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
    let raf = 0;
    // The visitor has already been waiting since the page started loading, so part of
    // that counts - but never so much that the logo and shine are only seen briefly.
    let T = Math.min(performance.now() / 1000, HEAD_START_S), p = 0, last = performance.now();
    let finished = false;      // the bar has completed (or a skip was requested)
    let released = false;
    let removed = false;
    let trackW = track.clientWidth;

    // ── readiness: the DOM is up, and (on the homepage) the banner that sits under
    //    this overlay has loaded and decoded, so lifting it never uncovers a
    //    half-painted page. Deliberately not window "load" / fonts: those wait for
    //    every image and third-party file and add seconds for no visible benefit.
    let imagesLeft = 0;
    if (window.location.pathname === '/') {
      (config.readyImages || []).forEach((src) => {
        imagesLeft += 1;
        const im = new Image();
        im.src = src;
        const done = () => { imagesLeft -= 1; };
        (im.decode ? im.decode() : Promise.resolve()).then(done, done);
      });
    }
    const isReady = () => document.readyState !== 'loading' && imagesLeft <= 0;

    // ── backdrop: fades in and slowly zooms once the picture is there
    let backdropShown = false;
    const showBackdrop = () => {
      if (backdropShown) return;
      backdropShown = true;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        bg.style.opacity = '1';
        if (!reduced) bg.style.transform = window.innerWidth < 700 ? 'scale(1.06)' : 'scale(1.1)';
        ui.style.opacity = '1';
        ui.style.transform = 'none';
        // The first real frame is up, so the instant-paint placeholder can go.
        document.getElementById('wp-preboot')?.remove();
      }));
    };
    if (img.complete && img.naturalWidth) showBackdrop();
    else img.addEventListener('load', showBackdrop, { once: true });
    later(showBackdrop, 600);

    // ── hand-off: only now does the page underneath start to move
    const releasePage = () => {
      if (released) return;
      released = true;
      html.classList.remove('wp-preloading');
      html.classList.add('wp-revealing');
      window.dispatchEvent(new Event('wp:preloader-release'));
      later(() => html.classList.remove('wp-revealing'), 1700);
    };
    const remove = () => {
      if (removed) return;
      removed = true;
      html.style.overflow = prevOverflow;
      document.getElementById('wp-preboot')?.remove();
      releasePage();
      onDone();
    };

    const finish = () => {
      ui.style.opacity = '0';
      ui.style.transform = 'translateY(-8px)';
      later(() => {
        releasePage();
        el.style.opacity = '0';
        el.style.transform = 'scale(1.06)';
        el.style.pointerEvents = 'none';
      }, DISSOLVE_AT_MS);
      later(remove, REMOVE_AT_MS);
    };

    const skip = () => {
      if (finished || T < SKIP_AFTER_S) return;
      finished = true;
      cancelAnimationFrame(raf);
      releasePage();
      el.style.transition = `opacity ${SKIP_FADE_MS}ms ease`;
      el.style.opacity = '0';
      el.style.pointerEvents = 'none';
      later(remove, SKIP_FADE_MS + 40);
    };
    window.addEventListener('pointerdown', skip);
    window.addEventListener('keydown', skip);

    // ── progress loop (the design's: eased toward min(cap, elapsed / MIN))
    const tick = (now) => {
      if (document.hidden) return;   // resumes from visibilitychange
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      T += dt;
      const ready = isReady() || T >= MAX_S;
      const cap = ready ? 1 : LOADING_CAP;
      const min = reduced ? 1 : MIN_S;
      p += (Math.min(cap, T / min) - p) * (1 - Math.exp(-dt * 8));
      const v = p > 0.997 ? 1 : p;
      bar.style.transform = `scaleX(${v})`;
      tip.style.transform = `translateX(${v * trackW}px)`;
      const n = Math.round(v * 100);
      pct.textContent = `${n}%`;
      el.setAttribute('aria-valuenow', String(n));
      if (v >= 1 && !finished) { finished = true; finish(); return; }
      raf = requestAnimationFrame(tick);
    };
    const onVisibility = () => {
      if (!document.hidden && !finished) { last = performance.now(); raf = requestAnimationFrame(tick); }
    };
    const onResize = () => { trackW = track.clientWidth; };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', onResize);
    raf = requestAnimationFrame(tick);

    // Anything that unmounts us early must still give the page back.
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
        window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      html.style.overflow = prevOverflow;
      html.classList.remove('wp-preloading', 'wp-revealing');
      if (!released) window.dispatchEvent(new Event('wp:preloader-release'));
      document.getElementById('wp-preboot')?.remove();
    };
    // Mounted once per preload; the shell unmounts it through onDone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      id="wp-preloader"
      ref={rootRef}
      role="progressbar"
      aria-label="Loading"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
    >
      <div className="wp-bg" ref={bgRef}>
        <picture>
          <source media="(min-aspect-ratio:1/1)" srcSet={config.bgDesktop} />
          <img ref={imgRef} src={config.bgMobile} alt="" decoding="async" />
        </picture>
      </div>
      <div className="wp-dim" />
      <div className="wp-ui" ref={uiRef}>
        <div className="wp-logo">
          <img src={config.logo} alt="Witty Prints" />
          <div className="wp-shine" />
        </div>
        <div className="wp-load">
          <div className="wp-track" ref={trackRef}>
            <div className="wp-bar" ref={barRef} />
            <div className="wp-tip" ref={tipRef} />
          </div>
          <span className="wp-pct" ref={pctRef}>0%</span>
        </div>
      </div>
    </div>
  );
}
