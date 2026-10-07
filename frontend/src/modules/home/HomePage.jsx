import React, { useLayoutEffect, useRef } from 'react';
import HeroSlider from './components/HeroSlider/HeroSlider';
import CategorySection from './components/CategorySection/CategorySection';
import ThemeSection from './components/ThemeSection/ThemeSection';
import FestiveOffersBanner from './components/FestiveOffersBanner/FestiveOffersBanner';
import TrendingProducts from './components/TrendingProducts/TrendingProducts';
import MonthlyCampaign from './components/MonthlyCampaign/MonthlyCampaign';
import BestSellersTwo from './components/BestSellersTwo/BestSellersTwo';
import RecentlyViewedSection from './components/RecentlyViewedSection/RecentlyViewedSection';
import WhyParentsLoveUs from './components/WhyParentsLoveUs/WhyParentsLoveUs';
import Testimonials from './components/Testimonials/Testimonials';
import ContactFAQ from './components/ContactFAQ/ContactFAQ';
import WhatsAppButton from './components/WhatsAppButton/WhatsAppButton';
import FestivalDecor from '../../festival/FestivalDecor';
import './homeReveal.css';

export default function HomePage() {
  const sectionsRef = useRef([]);

  // Sections arrive as they scroll into view, each in its own style (see
  // homeReveal.css and the data-rv* attributes below); only the ones already on
  // screen at load animate then. Animating all twelve at mount kept a dozen
  // layers fading while the page was still fetching data and decoding images.
  // Transform/opacity only, each section drops its compositor layer once it has
  // settled, and it is skipped entirely for reduced-motion. If anything goes
  // wrong everything is simply shown.
  useLayoutEffect(() => {
    const els = sectionsRef.current.filter(Boolean);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!els.length || reduced || !('IntersectionObserver' in window)) return undefined;

    const timers = new Set();
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };

    const reveal = (el, delay = 0) => {
      el.style.setProperty('--rv-d', `${delay}ms`);
      el.classList.add('rv-in');
      // Once settled, give the layer back. `.rv-in` stays: it is what the
      // heading/card animations inside are keyed on, and it changes nothing visually.
      later(() => { el.classList.remove('rv'); el.style.removeProperty('--rv-d'); }, delay + 700);
    };

    els.forEach((el) => el.classList.add('rv'));
    const pending = new Set(els);
    let firstBatch = 0;
    const AHEAD = 1.4;  // reveal when a section is within 40% of a screen below the fold
    const MIN_H = 60;  // below this a section is still empty (data not in yet): nothing to show
    // Start while the section is still a little below the fold, so the motion is
    // already under way (and mostly done) by the time it scrolls into view.
    const onScreen = (el) => {
      const r = el.getBoundingClientRect();
      return r.height >= MIN_H && r.top < window.innerHeight * AHEAD && r.bottom > 0;
    };
    const tryReveal = (el) => {
      if (!pending.has(el) || !onScreen(el)) return;
      pending.delete(el);
      io.unobserve(el);
      ro?.unobserve(el);
      reveal(el, Math.min(firstBatch++, 3) * 60);
    };
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) tryReveal(e.target); }),
      { rootMargin: `0px 0px ${Math.round((AHEAD - 1) * 100)}% 0px` },
    );
    // Sections start empty and grow once their data arrives: re-check when that happens.
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver((entries) => entries.forEach((e) => tryReveal(e.target)));
    els.forEach((el) => { io.observe(el); ro?.observe(el); });

    // Safety net: a section that is still empty after this long (say, Recently
    // Viewed with no history) just stops waiting. Tall sections further down are
    // left to the observer - they must wait for the scroll, not for a clock.
    later(() => {
      pending.forEach((el) => {
        if (el.getBoundingClientRect().height >= MIN_H) return;
        pending.delete(el); io.unobserve(el); ro?.unobserve(el); reveal(el);
      });
    }, 8000);

    return () => {
      io.disconnect();
      ro?.disconnect();
      timers.forEach(clearTimeout);
      els.forEach((el) => { el.classList.remove('rv', 'rv-in'); el.style.removeProperty('--rv-d'); });
    };
  }, []);

  const addToRef = (el) => {
    if (el && !sectionsRef.current.includes(el)) {
      sectionsRef.current.push(el);
    }
  };

  return (
    <div className="space-y-12 pb-12 relative">
      
      {/* 1. Hero Spotlight Banner */}
      <div ref={addToRef} data-rv="zoomout">
        <HeroSlider />
      </div>

      {/* 2. Fast Navigation Categories */}
      <div ref={addToRef} data-rv="up" data-rvh="unfold">
        <CategorySection />
      </div>

      {/* 2.5 Shop By Theme */}
      <div ref={addToRef} className="!mt-0" data-rv="zoom" data-rvi="pop">
        <ThemeSection />
      </div>

      {/* 2.75 Festive Bundle Offers */}
      <div ref={addToRef} className="!mt-0" data-rv="up" data-rvi="up">
        <FestiveOffersBanner />
      </div>

      {/* 3. Trending Carousel/List */}
      <div ref={addToRef} className="!mt-0" data-rv="right" data-rvi="up">
        <TrendingProducts />
      </div>

      {/* 3.5 Monthly Milestone Campaign */}
      <div ref={addToRef} className="!mt-0" data-rv="zoom" data-rvh="unfold">
        <MonthlyCampaign />
      </div>

      {/* 3.75 Second Best Sellers Grid */}
      <div ref={addToRef} className="!mt-0" data-rv="left" data-rvh="unfold">
        <BestSellersTwo />
      </div>

      {/* 3.8 Recently Viewed — only renders once the visitor has real browsing history */}
      <div ref={addToRef} className="!mt-0" data-rv="fade">
        <RecentlyViewedSection />
      </div>

      {/* 3.85 Why Parents Love Us */}
      <div ref={addToRef} className="!mt-0" data-rv="fade" data-rvi="sides" data-rvh="unfold">
        <WhyParentsLoveUs />
      </div>

      {/* 9. Reviews Grid */}
      <div ref={addToRef} className="!mt-0" data-rv="up" data-rvi="pop">
        <Testimonials />
      </div>

      {/* 10. Contact + FAQ Section */}
      <div ref={addToRef} className="!mt-0" data-rv="fade" data-rvi="sides">
        <ContactFAQ />
      </div>

      {/* Floating WhatsApp chat button — fixed position, outside the
          stagger-reveal flow above */}
      <WhatsAppButton />
      <FestivalDecor slot="side" />

    </div>
  );
}
