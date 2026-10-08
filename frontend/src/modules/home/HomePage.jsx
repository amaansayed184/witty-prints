import React from 'react';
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
  return (
    <div className="space-y-12 pb-12 relative">
      
      {/* 1. Hero Spotlight Banner - already on screen at load, so no scroll-in animation */}
      <div data-no-scroll-anim className="hero-reveal">
        <HeroSlider />
      </div>

      {/* 2. Fast Navigation Categories */}
      <div>
        <CategorySection />
      </div>

      {/* 2.5 Shop By Theme */}
      <div className="!mt-0">
        <ThemeSection />
      </div>

      {/* 2.75 Festive Bundle Offers */}
      <div className="!mt-0">
        <FestiveOffersBanner />
      </div>

      {/* 3. Trending Carousel/List */}
      <div className="!mt-0">
        <TrendingProducts />
      </div>

      {/* 3.5 Monthly Milestone Campaign */}
      <div className="!mt-0">
        <MonthlyCampaign />
      </div>

      {/* 3.75 Second Best Sellers Grid */}
      <div className="!mt-0">
        <BestSellersTwo />
      </div>

      {/* 3.8 Recently Viewed — only renders once the visitor has real browsing history */}
      <div className="!mt-0">
        <RecentlyViewedSection />
      </div>

      {/* 3.85 Why Parents Love Us */}
      <div className="!mt-0">
        <WhyParentsLoveUs />
      </div>

      {/* 9. Reviews Grid */}
      <div className="!mt-0">
        <Testimonials />
      </div>

      {/* 10. Contact + FAQ Section */}
      <div className="!mt-0">
        <ContactFAQ />
      </div>

      {/* Floating WhatsApp chat button — fixed position, outside the
          stagger-reveal flow above */}
      <WhatsAppButton />
      <FestivalDecor slot="side" />

    </div>
  );
}
