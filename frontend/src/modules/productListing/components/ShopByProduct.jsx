import React, { useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * CategoryBanner
 * Full-width hero image with a "Shop By Product" heading and a carousel
 * of clickable product-type cards (Onesie, Romper, Sleep Suit, T-shirt…).
 * Matches the reference section titled
 * "Mother's Day Baby Outfits Shop By Product".
 */
export default function ShopByProduct({ heading = 'Shop By Product', slides = [], categorySlug = 'mothers-day' }) {
  const [current, setCurrent] = useState(0);
  const totalDots = Math.ceil(slides.length / 3); // 3 visible at a time on desktop
  const trackRef = useRef(null);

  const prev = () => setCurrent((c) => Math.max(0, c - 1));
  const next = () => setCurrent((c) => Math.min(totalDots - 1, c + 1));

  // Auto-advance every 4s
  useEffect(() => {
    if (slides.length <= 3) return;
    const id = setInterval(() => {
      setCurrent((c) => (c + 1) % totalDots);
    }, 4000);
    return () => clearInterval(id);
  }, [totalDots, slides.length]);

  return (
    <section className="w-full bg-[#f8f8f8] py-10 pb-5 max-sm:py-7 max-sm:pb-3">
      <h2 className="font-sans text-[24px] font-bold text-[#1e1b24] text-center mb-7 tracking-tight max-sm:text-[17px] max-sm:mb-[18px] max-sm:px-4">{heading}</h2>

      {/* Slider wrapper */}
      <div className="relative flex items-center max-w-[1280px] mx-auto px-[60px] max-sm:px-9">
        {/* Prev arrow */}
        <button
          onClick={prev}
          disabled={current === 0}
          className="absolute top-[40%] -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white border border-[#e4e4e4] flex items-center justify-center cursor-pointer text-[#333] shadow-sm transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed hover:enabled:bg-[#f0f0f0] max-sm:w-[30px] max-sm:h-[30px] left-3 max-sm:left-1"
          aria-label="Previous"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        {/* Track */}
        <div className="w-full overflow-hidden" aria-live="polite">
          <div
            ref={trackRef}
            className="flex transition-transform duration-[450ms] ease-[cubic-bezier(0.25,0.46,0.45,0.94)] will-change-transform"
            style={{ transform: `translateX(-${current * 100}%)` }}
          >
            {slides.map((slide) => (
              <Link
                key={slide.id}
                to={`/categories/${categorySlug}/${slide.slug}`}
                className="min-w-[33.333%] flex-[0_0_33.333%] flex flex-col items-center no-underline px-2.5 pb-4 gap-3 cursor-pointer max-sm:min-w-[50%] max-sm:flex-[0_0_50%]"
              >
                <div className="w-full aspect-square overflow-hidden bg-white rounded-none">
                  <img
                    src={slide.image}
                    alt={slide.label}
                    className="w-full h-full object-contain block transition-transform duration-400 ease-in-out hover:scale-[1.04]"
                    loading="lazy"
                  />
                </div>
                <span className="text-[16px] font-medium text-[#222] text-center font-sans tracking-normal max-sm:text-[13px]">{slide.label}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Next arrow */}
        <button
          onClick={next}
          disabled={current >= totalDots - 1}
          className="absolute top-[40%] -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white border border-[#e4e4e4] flex items-center justify-center cursor-pointer text-[#333] shadow-sm transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed hover:enabled:bg-[#f0f0f0] max-sm:w-[30px] max-sm:h-[30px] right-3 max-sm:right-1"
          aria-label="Next"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Dot indicators */}
      {totalDots > 1 && (
        <div className="flex justify-center gap-2 mt-5 pb-2">
          {Array.from({ length: totalDots }).map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              aria-label={`Go to slide group ${i + 1}`}
              className={`w-2.5 h-2.5 rounded-full border-none cursor-pointer transition-colors duration-250 ${current === i ? 'bg-[#222]' : 'bg-[#ccc]'}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
