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

export default function HomePage() {
  const sectionsRef = useRef([]);

  // Sections ease in as they scroll into view; only the ones already on screen
  // at load animate then. (Animating all twelve at mount kept a dozen layers
  // fading while the page was still fetching data and decoding images.)
  // Transform/opacity only, and each section drops its compositor layer as soon
  // as it has settled. Skipped entirely for reduced-motion, and if anything
  // goes wrong everything is simply shown.
  useLayoutEffect(() => {
    const els = sectionsRef.current.filter(Boolean);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!els.length || reduced || !('IntersectionObserver' in window)) return undefined;

    const reveal = (el, delay = 0) => {
      el.style.transition = `opacity 500ms ease-out ${delay}ms, transform 500ms ease-out ${delay}ms`;
      el.style.opacity = '1';
      el.style.transform = 'translate3d(0, 0, 0)';
      const settle = () => {
        el.style.willChange = ''; el.style.transition = ''; el.style.transform = '';
        el.removeEventListener('transitionend', settle);
      };
      el.addEventListener('transitionend', settle);
    };

    els.forEach((el) => {
      el.style.opacity = '0';
      el.style.transform = 'translate3d(0, 16px, 0)';
      el.style.willChange = 'opacity, transform';
    });

    const pending = new Set(els);
    let firstBatch = 0;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting || !pending.has(entry.target)) return;
        pending.delete(entry.target);
        io.unobserve(entry.target);
        reveal(entry.target, Math.min(firstBatch++, 3) * 90);
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    els.forEach((el) => io.observe(el));

    // Safety net: never leave a section hidden.
    const showAll = setTimeout(() => {
      pending.forEach((el) => { el.style.opacity = ''; el.style.transform = ''; el.style.willChange = ''; });
      pending.clear();
    }, 6000);

    return () => {
      clearTimeout(showAll);
      io.disconnect();
      els.forEach((el) => { el.style.opacity = ''; el.style.transform = ''; el.style.transition = ''; el.style.willChange = ''; });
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
      <div ref={addToRef}>
        <HeroSlider />
      </div>

      {/* 2. Fast Navigation Categories */}
      <div ref={addToRef}>
        <CategorySection />
      </div>

      {/* 2.5 Shop By Theme */}
      <div ref={addToRef} className="!mt-0">
        <ThemeSection />
      </div>

      {/* 2.75 Festive Bundle Offers */}
      <div ref={addToRef} className="!mt-0">
        <FestiveOffersBanner />
      </div>

      {/* 3. Trending Carousel/List */}
      <div ref={addToRef} className="!mt-0">
        <TrendingProducts />
      </div>

      {/* 3.5 Monthly Milestone Campaign */}
      <div ref={addToRef} className="!mt-0">
        <MonthlyCampaign />
      </div>

      {/* 3.75 Second Best Sellers Grid */}
      <div ref={addToRef} className="!mt-0">
        <BestSellersTwo />
      </div>

      {/* 3.8 Recently Viewed — only renders once the visitor has real browsing history */}
      <div ref={addToRef} className="!mt-0">
        <RecentlyViewedSection />
      </div>

      {/* 3.85 Why Parents Love Us */}
      <div ref={addToRef} className="!mt-0">
        <WhyParentsLoveUs />
      </div>

      {/* 9. Reviews Grid */}
      <div ref={addToRef} className="!mt-0">
        <Testimonials />
      </div>

      {/* 10. Contact + FAQ Section */}
      <div ref={addToRef} className="!mt-0">
        <ContactFAQ />
      </div>

      {/* Floating WhatsApp chat button — fixed position, outside the
          stagger-reveal flow above */}
      <WhatsAppButton />
      <FestivalDecor slot="side" />

    </div>
  );
}
