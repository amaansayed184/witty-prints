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
 * `skipFirst` leaves the first child of the root alone (a hero that is already
 * on screen at load). Each element animates once, then every trace of the
 * effect is removed, so hover styles etc. behave as normal afterwards.
 * Skipped entirely for reduced motion.
 */
export default function useScrollTriggers(rootRef, { skipFirst = false } = {}) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!root || reduced || !('IntersectionObserver' in window)) return undefined;

    const seen = new WeakSet();
    const timers = new Set();
    const hero = skipFirst ? root.firstElementChild : null;
    const inHero = (el) => Boolean(hero && hero.contains(el));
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

    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        e.target.classList.remove('scroll-trigger--offscreen');
        settle(e.target);
      });
    }, { rootMargin: '0px 0px -50px 0px' });

    const mark = (el, order = 0) => {
      if (seen.has(el)) return;
      seen.add(el);
      if (order) el.style.setProperty('--animation-order', String(order));
      el.classList.add('scroll-trigger', 'scroll-trigger--offscreen');
      io.observe(el);
    };

    const scan = () => {
      root.querySelectorAll('h2').forEach((h) => {
        if (inHero(h) || inCarousel(h)) return;
        mark(h);
        const sub = h.nextElementSibling;
        if (sub && sub.tagName === 'P') mark(sub, 1);
      });
      root.querySelectorAll('.swiper').forEach((sw) => {
        if (!inHero(sw) && !inCarousel(sw.parentElement)) mark(sw, 1);
      });
      root.querySelectorAll('.grid').forEach((g) => {
        if (inHero(g) || inCarousel(g) || g.parentElement.closest('.grid')) return;
        const cols = Math.max(1, getComputedStyle(g).gridTemplateColumns.split(' ').length);
        [...g.children]
          .filter((c) => !c.hasAttribute('aria-hidden') && getComputedStyle(c).position !== 'absolute')
          .forEach((c, i) => mark(c, (i % cols) + 1));
      });
    };

    scan();
    // Cards and sections that arrive after the first render.
    let raf = 0;
    const mo = new MutationObserver(() => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; scan(); });
    });
    mo.observe(root, { childList: true, subtree: true });

    return () => {
      mo.disconnect();
      cancelAnimationFrame(raf);
      io.disconnect();
      timers.forEach(clearTimeout);
      root.querySelectorAll('.scroll-trigger').forEach(clean);
    };
  }, [rootRef, skipFirst]);
}
