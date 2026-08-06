import React from 'react';
import { Container } from '../../../shared/components';

const features = [
  {
    title: "Exclusive Festive Designs",
    description: "Celebrate every festival in style.",
    image: "/whyparantslovesus/exclusive-festival-culture.png"
  },
  {
    title: "Soft & Skin Friendly",
    description: "Gentle cotton, safe for baby’s skin.",
    image: "/whyparantslovesus/feather-super-skin-friendly.png"
  },
  {
    title: "Personalized Touch",
    description: "Add your baby’s name or photo.",
    image: "/whyparantslovesus/exclusive-festival-culture-1.png"
  },
  {
    title: "Trusted by Parents",
    description: "5,000+ happy families across India.",
    image: "/whyparantslovesus/customization-with-baby-name.png"
  }
];

export default function WhyParentsLoveUs() {
  return (
    <section 
      className="bg-gradient-to-r from-brand-800 via-brand-700 to-brand-800 text-white select-none flex items-center justify-center py-12 lg:py-0 lg:h-[364px]"
      aria-label="Why Parents Love Us"
    >
      <Container clean className="w-full">
        <div className="text-center space-y-1 mb-6 max-w-2xl mx-auto px-4">
          <h2 className="font-sans font-bold text-2xl sm:text-[32px] leading-tight">
            “Why Parents Love Us”
          </h2>
          <p className="font-sans text-sm sm:text-base text-brand-100 font-medium">
            Trusted by 5,000+ families across India
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto px-4 sm:px-6">
          {features.map((item, index) => (
            <div 
              key={index} 
              className="bg-white rounded-[16px] p-5 pb-6 flex flex-col items-center text-center justify-center min-h-[185px] shadow-lg border border-white/5"
            >
              <div className="flex flex-col items-center gap-3">
                {/* Image Icon Wrapper */}
                <div className="w-[72px] h-[72px] rounded-full bg-[#f0eef6] flex items-center justify-center overflow-hidden">
                  <img 
                    src={item.image} 
                    alt={item.title} 
                    className="w-12 h-12 object-contain pointer-events-none select-none"
                    loading="lazy"
                  />
                </div>

                <div className="space-y-1">
                  <h3 className="font-sans font-bold text-[#5e4da1] text-[15px] sm:text-[16px] leading-snug">
                    {item.title}
                  </h3>
                  <p className="font-sans text-[13px] text-zinc-500 leading-normal max-w-[220px] mx-auto">
                    {item.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
