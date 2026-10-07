import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useFestival } from './festivalContext';
import './smoothCursor.css';

// A cursor that glides toward the mouse instead of jumping to it, drawn with the
// active festival's own artwork (`pack.cursor`: { normal, link, hot, glow }).
// Mouse/pen on a hover-capable screen only: phones, touch and anyone who asked
// for reduced motion keep the normal (CSS image) cursor, and so does everything
// until the artwork has loaded and the mouse has moved. Festival-only, so the
// Default look is untouched.

const CLICKABLE = "a[href], button, [role='button'], summary, select, label[for], input[type='checkbox'], input[type='radio'], input[type='submit'], input[type='button'], .cursor-pointer";
const DISABLED = ":disabled, [aria-disabled='true'], .cursor-not-allowed";
const TEXT = "input:not([type='checkbox'], [type='radio'], [type='button'], [type='submit'], [type='range'], [type='file'], [type='color']), textarea, [contenteditable='true']";
const OFF_ROUTES = /^\/(checkout|order-success)/;   // keep payment screens exactly native

const SPRITE_EASE = 0.42;   // per 16.7ms frame: quick, so aiming stays precise
const HALO_EASE = 0.14;     // slower, so the glow trails behind
const easeFor = (base, dt) => 1 - (1 - base) ** (dt / 16.667);

export default function SmoothCursor() {
  const { pack } = useFestival();
  const cfg = pack?.cursor;
  const { pathname } = useLocation();
  const off = OFF_ROUTES.test(pathname);
  const posRef = useRef(null);
  const haloRef = useRef(null);
  const normalRef = useRef(null);
  const linkRef = useRef(null);

  useEffect(() => {
    if (!cfg || off) return undefined;
    const mq = window.matchMedia?.bind(window);
    if (!mq || !mq('(hover: hover) and (pointer: fine)').matches || mq('(prefers-reduced-motion: reduce)').matches) return undefined;

    const root = document.documentElement;
    const pos = posRef.current;
    const halo = haloRef.current;
    const layers = [pos, halo];

    let ready = false;
    let shown = false;
    let tx = 0, ty = 0, sx = 0, sy = 0, hx = 0, hy = 0;
    let raf = 0, last = 0;
    let alive = true;

    // Only take over once both pictures are decoded, so there is never a moment
    // with no cursor at all.
    Promise.all([normalRef.current, linkRef.current].map((img) => img.decode().then(() => true, () => false)))
      .then((oks) => { ready = alive && oks.every(Boolean); });

    const loop = (now) => {
      const dt = Math.min(now - last, 64);
      last = now;
      const ks = easeFor(SPRITE_EASE, dt);
      const kh = easeFor(HALO_EASE, dt);
      sx += (tx - sx) * ks; sy += (ty - sy) * ks;
      hx += (tx - hx) * kh; hy += (ty - hy) * kh;
      pos.style.transform = `translate3d(${sx}px, ${sy}px, 0)`;
      halo.style.transform = `translate3d(${hx}px, ${hy}px, 0)`;
      const settled = Math.abs(tx - sx) < 0.05 && Math.abs(ty - sy) < 0.05 && Math.abs(tx - hx) < 0.05 && Math.abs(ty - hy) < 0.05;
      raf = settled ? 0 : requestAnimationFrame(loop);   // idle costs nothing
    };
    const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };

    const show = () => {
      shown = true;
      sx = hx = tx; sy = hy = ty;
      pos.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      halo.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      layers.forEach((l) => l.classList.add('is-on'));
      root.classList.add('sc-active');
    };
    const hide = () => {
      shown = false;
      layers.forEach((l) => l.classList.remove('is-on', 'is-down'));
      root.classList.remove('sc-active');
    };
    const flag = (name, on) => layers.forEach((l) => l.classList.toggle(name, on));

    const onMove = (e) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      tx = e.clientX; ty = e.clientY;
      if (!shown) { if (!ready) return; show(); }
      kick();
    };
    const onOver = (e) => {
      const t = e.target instanceof Element ? e.target : null;
      const text = Boolean(t?.closest(TEXT));
      const c = !text && t ? t.closest(CLICKABLE) : null;
      flag('is-text', text);
      flag('is-link', Boolean(c) && !c.matches(DISABLED));
    };
    const onDown = (e) => {
      if (e.pointerType === 'touch') { hide(); return; }
      flag('is-down', true);
    };
    const onUp = () => flag('is-down', false);
    // Pointer leaves the page (or goes into an iframe such as the payment
    // sheet): hand the cursor back to the browser.
    const onOut = (e) => { if (!e.relatedTarget || e.relatedTarget.tagName === 'IFRAME') hide(); };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerover', onOver, { passive: true });
    document.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('pointercancel', onUp, { passive: true });
    document.addEventListener('mouseout', onOut, { passive: true });
    window.addEventListener('blur', hide);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
      document.removeEventListener('mouseout', onOut);
      window.removeEventListener('blur', hide);
      hide();
    };
  }, [cfg, off]);

  if (!cfg || off) return null;
  const [hotX, hotY] = cfg.hot;
  const spot = { left: -hotX, top: -hotY };
  return (
    <>
      <div ref={haloRef} className="sc-halo" aria-hidden="true" style={{ '--sc-glow': cfg.glow }}>
        <div className="sc-halo-body" />
      </div>
      <div ref={posRef} className="sc-pos" aria-hidden="true">
        <div className="sc-body">
          <img ref={normalRef} className="sc-img sc-img--normal" src={cfg.normal} alt="" width="32" height="32" style={spot} draggable="false" />
          <img ref={linkRef} className="sc-img sc-img--link" src={cfg.link} alt="" width="32" height="32" style={spot} draggable="false" />
        </div>
      </div>
    </>
  );
}
