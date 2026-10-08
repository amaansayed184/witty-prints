import { useLayoutEffect } from 'react';
import '../scrollTrigger.css';

const STEP_MS = 75;       // stagger between neighbours in a row
const ANIM_MS = 600;      // keep in step with scrollTrigger.css

/**
 * Marks the headings, cards and columns inside `rootRef` so they slide up and
 * fade in as they scroll into view (styles in scrollTrigger.css). Works on
 * content that arrives later too (products loaded after the page), so nothing
 * has to be tagged in the components themselves.
 *
 *  - every h2, and the paragraph right under it
 *  - the direct children of each top-level grid, staggered by their column
 *  - whole carousels (.swiper) as one block - slides are never animated
 *
 * Only <main> and <footer> inside the root are touched, and never anything in
 * the header/nav, a form, a dialog, something pinned to the screen (.fixed), or
 * a block tagged `data-no-scroll-anim` (e.g. the hero, already on screen at
 * load). Each element animates once, then every trace of the effect is removed,
 * so hover styles etc. behave as normal afterwards. `enabled: false` (checkout,
 * login...) and reduced motion switch it off entirely.
 */
// Never animate inside these.
const EXCLUDE = 'header, nav, form, dialog, [role="dialog"], [aria-modal="true"], .fixed, [data-no-scroll-anim], .swiper-slide';

export default function useScrollTriggers(rootRef, { enabled = true } = {}) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!root || !enabled || reduced || !('IntersectionObserver' in window)) return undefined;

    const seen = new WeakSet();
    const timers = new Set();
    const skip = (el) => Boolean(el.closest(EXCLUDE));
    const inCarousel = (el) => Boolean(el.closest('.swiper'));

    const clean = (el) => {
      el.classList.remove('scroll-trigger', 'scroll-trigger--offscreen');
      el.style.removeProperty('--animation-order');
    };
    const settle = (el) => {
      const order = Number(el.style.getPropertyValue('--animation-order')) || 0;
      const t = setTimeout(() => { timers.delete(t); clean(el); }, order * STEP_MS + ANIM_MS + 150);
      timers.add(t);
      el.addEventListener('animationend', (e) => { if (e.target === el) clean(el); }, { once: true });
    };

    // While a full-screen preloader covers the page (html.wp-preloading), nothing
    // is revealed: the elements wait, hidden, and play together the moment the
    // preloader starts to dissolve ('wp:preloader-release'), so the page animates
    // in as it is uncovered rather than finishing unseen behind it.
    const html = document.documentElement;
    const waiting = new Set();
    const io = new IntersectionObserver((entries) => {
      if (html.classList.contains('wp-preloading')) return;   // re-checked on release
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        waiting.delete(e.target);
        e.target.classList.remove('scroll-trigger--offscreen');
        settle(e.target);
      });
    }, { rootMargin: '0px 0px -50px 0px' });
    const onRelease = () => {
      // Observing again makes the observer report each element's current state.
      waiting.forEach((el) => { io.unobserve(el); io.observe(el); });
    };
    window.addEventListener('wp:preloader-release', onRelease);

    const mark = (el, order = 0) => {
      if (seen.has(el)) return;
      seen.add(el);
      if (order) el.style.setProperty('--animation-order', String(order));
      el.classList.add('scroll-trigger', 'scroll-trigger--offscreen');
      waiting.add(el);
      io.observe(el);
    };

    const scan = () => {
      root.querySelectorAll('main, footer').forEach((scope) => {
        scope.querySelectorAll('h2').forEach((h) => {
          if (seen.has(h) || skip(h) || inCarousel(h)) return;
          mark(h);
          const sub = h.nextElementSibling;
          if (sub && sub.tagName === 'P' && !seen.has(sub)) mark(sub, 1);
        });
        scope.querySelectorAll('.swiper').forEach((sw) => {
          if (!seen.has(sw) && !skip(sw) && !inCarousel(sw.parentElement)) mark(sw, 1);
        });
        scope.querySelectorAll('.grid').forEach((g) => {
          if (skip(g) || inCarousel(g) || g.parentElement.closest('.grid')) return;
          let cols = 0;
          [...g.children].forEach((c, i) => {
            if (seen.has(c) || c.hasAttribute('aria-hidden')) return;
            if (!cols) cols = Math.max(1, getComputedStyle(g).gridTemplateColumns.split(' ').length);
            if (getComputedStyle(c).position === 'absolute') return;
            mark(c, (i % cols) + 1);
          });
        });
      });
    };

    scan();
    // Cards and sections that arrive after the first render.
    let raf = 0;
    const mo = new MutationObserver((records) => {
      // Ignore churn outside the page itself (drawers opening, toasts...).
      if (raf || !records.some((r) => r.target.closest?.('main, footer'))) return;
      raf = requestAnimationFrame(() => { raf = 0; scan(); });
    });
    mo.observe(root, { childList: true, subtree: true });

    return () => {
      window.removeEventListener('wp:preloader-release', onRelease);
      mo.disconnect();
      cancelAnimationFrame(raf);
      io.disconnect();
      timers.forEach(clearTimeout);
      root.querySelectorAll('.scroll-trigger').forEach(clean);
    };
  }, [rootRef, enabled]);
}
