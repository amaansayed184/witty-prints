import { useEffect, useRef } from 'react';
import { SHOWN_KEY } from './shouldShow';
import './LogoPreloader.css';

// Logo preloader (design: handoff-witty-logo-preloader): backdrop picture, the
// logo with a shine across its letters, no bar, no text. `config` says which
// pictures: { bgDesktop, bgMobile, logo, readyImages }. Mounted by ./Preloader.jsx;
// `onDone` tells it to unmount.
//
// Timeline (the design's, with the visitor's wait so far counted toward the
// minimum): backdrop + logo fade in over ~0.7s; once MIN_S has passed AND the page
// is ready, the logo fades/zooms out, 250ms later the overlay dissolves (0.8s), and
// it is removed at 1.2s. The page is only "released" when the overlay starts to
// dissolve, so the site's own animations play as it is uncovered - see releasePage().

const MIN_S = 2.6;            // minimum "preloader time" (design value)
const HEAD_START_S = 0.8;     // time already waited before it appeared counts, up to this much
const MAX_WAIT_S = 3;         // hard stop this long after the minimum, so it never blocks the site
const DISSOLVE_AT_MS = 250;
const REMOVE_AT_MS = 1200;
const SKIP_AFTER_MS = 800;    // a tap/key may skip, but not by accident in the first moments
const SKIP_FADE_MS = 300;

function markShown() {
  try { sessionStorage.setItem(SHOWN_KEY, '1'); } catch { /* private mode */ }
}

export default function LogoPreloader({ config, onDone }) {
  const rootRef = useRef(null);
  const bgRef = useRef(null);
  const imgRef = useRef(null);
  const logoRef = useRef(null);

  useEffect(() => {
    const html = document.documentElement;
    const el = rootRef.current;
    const bg = bgRef.current;
    const img = imgRef.current;
    const logo = logoRef.current;

    markShown();
    const prevOverflow = html.style.overflow;
    html.style.overflow = 'hidden';
    html.classList.add('wp-preloading');   // index.html normally set this already

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
    const timers = new Set();
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
    const mountedAt = performance.now();
    let fin = false, released = false, removed = false, minDone = false;

    // Ready = the DOM is up and (on the homepage) the banner under this overlay has
    // loaded and decoded - not window "load", which also waits for every other file.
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

    // Two animation-frame hops so the first frame is painted before transitions start.
    let shown = false;
    const show = () => {
      if (shown) return;
      shown = true;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        bg.style.opacity = '1';
        bg.style.transform = 'scale(1)';
        logo.style.opacity = '1';
        logo.style.transform = 'scale(1)';
        document.getElementById('wp-preboot')?.remove();   // first real frame is up
      }));
    };
    if (img.complete && img.naturalWidth) show();
    else { img.addEventListener('load', show, { once: true }); later(show, 600); }

    // The page underneath only starts to move now (see useScrollTriggers + handoff.css).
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

    let poll = 0;
    const finish = () => {
      if (fin) return;
      fin = true;
      clearInterval(poll);
      logo.style.opacity = '0';
      logo.style.transform = 'scale(1.06)';
      later(() => {
        releasePage();
        el.style.opacity = '0';
        el.style.transform = 'scale(1.05)';
        el.style.pointerEvents = 'none';
      }, DISSOLVE_AT_MS);
      later(remove, REMOVE_AT_MS);
    };
    const go = () => { if (minDone && isReady()) finish(); };

    const minMs = Math.max(0, (reduced ? 1 : MIN_S) * 1000 - Math.min(mountedAt, HEAD_START_S * 1000));
    later(() => { minDone = true; go(); }, minMs);
    later(finish, minMs + MAX_WAIT_S * 1000);
    poll = setInterval(go, 100);   // cheap readiness check; no animation loop

    const skip = () => {
      if (fin || performance.now() - mountedAt < SKIP_AFTER_MS) return;
      fin = true;
      clearInterval(poll);
      releasePage();
      el.style.transition = `opacity ${SKIP_FADE_MS}ms ease`;
      el.style.opacity = '0';
      el.style.pointerEvents = 'none';
      later(remove, SKIP_FADE_MS + 40);
    };
    window.addEventListener('pointerdown', skip);
    window.addEventListener('keydown', skip);

    // Anything that unmounts us early must still give the page back.
    return () => {
      clearInterval(poll);
      timers.forEach(clearTimeout);
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
      html.style.overflow = prevOverflow;
      html.classList.remove('wp-preloading', 'wp-revealing');
      if (!released) window.dispatchEvent(new Event('wp:preloader-release'));
      document.getElementById('wp-preboot')?.remove();
    };
    // Mounted once per preload; the shell unmounts it through onDone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mask = { WebkitMaskImage: `url(${config.logo})`, maskImage: `url(${config.logo})` };
  return (
    <div id="wp-preloader-logo" ref={rootRef} role="status" aria-label="Loading">
      <div className="wpl-bg" ref={bgRef}>
        <picture>
          <source media="(min-aspect-ratio:1/1)" srcSet={config.bgDesktop} />
          <img ref={imgRef} src={config.bgMobile} alt="" decoding="async" />
        </picture>
      </div>
      <div className="wpl-dim" />
      <div className="wpl-logo" ref={logoRef}>
        <div className="wpl-mark">
          <img src={config.logo} alt="Witty Prints" />
          <div className="wpl-shinemask" style={mask}><div className="wpl-shine" /></div>
        </div>
      </div>
    </div>
  );
}
