import React, { useEffect, useRef } from 'react';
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
import gsap from 'gsap';
import FestivalDecor from '../../festival/FestivalDecor';

export default function HomePage() {
  const sectionsRef = useRef([]);

  useEffect(() => {
    // Stagger reveal on sections that are rendered on mount
    gsap.fromTo(sectionsRef.current.filter(Boolean),
      { y: 15, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.5, stagger: 0.15, ease: 'power2.out' }
    );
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
