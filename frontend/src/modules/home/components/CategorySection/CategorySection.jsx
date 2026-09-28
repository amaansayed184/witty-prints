import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CategoryCard, Container } from '../../../shared/components';
import productService from '../../../../services/product.service';
import FestivalDecor from '../../../../festival/FestivalDecor';
import { useFestival } from '../../../../festival/festivalContext';

export default function CategorySection() {
  const { pack } = useFestival();
  const festive = Boolean(pack);
  const [categories, setCategories] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    productService.getCategories()
      .then(setCategories)
      .catch((err) => console.error('Failed to load categories', err))
      .finally(() => setLoaded(true));
  }, []);

  const totalItems = categories.length;
  const [visibleItems, setVisibleItems] = useState(5);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [isSliding, setIsSliding] = useState(false);
  const trackRef = useRef(null);
  const transitionTimeoutRef = useRef(null);

  // Responsive items per view - only matters for the md+ (tablet/desktop)
  // arrow-driven carousel below; mobile gets its own plain scrollable row
  // (see the `md:hidden` block in the JSX) since it never reads this value.
  useEffect(() => {
    const handleResize = () => {
      setVisibleItems(window.innerWidth >= 1024 ? 5 : 3);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Clone items for infinite scroll
  const clonedCategories = [
    ...categories.slice(-visibleItems),
    ...categories,
    ...categories.slice(0, visibleItems)
  ];

  const slideToIndex = currentIndex + visibleItems;

  const nextSlide = () => {
    if (isSliding) return;
    setIsSliding(true);
    setCurrentIndex(prev => prev + 1);
    setTimeout(() => setIsSliding(false), 550);
  };

  const prevSlide = () => {
    if (isSliding) return;
    setIsSliding(true);
    setCurrentIndex(prev => prev - 1);
    setTimeout(() => setIsSliding(false), 550);
  };

  const jumpTo = (index) => {
    if (isSliding) return;
    setIsSliding(true);
    setCurrentIndex(index);
    setTimeout(() => setIsSliding(false), 550);
  };

  // Handle wrap-around effect
  useEffect(() => {
    if (totalItems === 0) return; // nothing loaded yet — nothing to wrap around
    if (currentIndex >= totalItems) {
      transitionTimeoutRef.current = setTimeout(() => {
        setIsTransitioning(false);
        setCurrentIndex(0);
      }, 500);
    } else if (currentIndex < 0) {
      transitionTimeoutRef.current = setTimeout(() => {
        setIsTransitioning(false);
        setCurrentIndex(totalItems - 1);
      }, 500);
    }

    return () => {
      if (transitionTimeoutRef.current) clearTimeout(transitionTimeoutRef.current);
    };
  }, [currentIndex, totalItems]);

  // Turn transition back on after jump
  useEffect(() => {
    if (!isTransitioning) {
      // Force repaint — the read itself (not its value) is the point: it
      // forces the browser to flush layout before the transition re-enables.
      void document.body.offsetHeight;
      setIsTransitioning(true);
    }
  }, [isTransitioning]);

  // Real, admin-managed data — nothing to show once there's genuinely
  // nothing there, rather than falling back to fabricated placeholder categories.
  if (loaded && categories.length === 0) return null;

  return (
    <section className=" pb-2 bg-white animate-fade-in" aria-label="Shop by Category">
      <Container className="space-y-8" clean>
        <div className={`relative${festive ? ' pt-[70px] sm:pt-[92px] lg:pt-[108px]' : ''}`}>
          <FestivalDecor slot="categoryDiya" />
          <h2 className="font-sans font-bold text-2xl sm:text-3xl text-zinc-900 text-center leading-tight">
            Shop By Category
          </h2>
          <FestivalDecor slot="divider" className="-mt-5 mb-0" />
        </div>

        {/* Mobile: a plain, natively swipeable row - the arrow/dot carousel
            below is driven entirely by a JS transform, with no touch-scroll
            of its own, so a finger swipe did nothing on a phone. */}
        <div className="flex gap-3 overflow-x-auto scrollbar-thin snap-x snap-mandatory px-4 pb-1 md:hidden">
          {categories.map((cat) => (
            <div key={cat.slug} className="w-[42%] shrink-0 snap-start">
              <CategoryCard category={cat} />
            </div>
          ))}
        </div>

        {/* Carousel Wrapper (tablet/desktop) */}
        <div className="hidden md:block relative px-7 sm:px-16 max-w-7xl mx-auto">
          {/* Navigation Arrows */}
          <button
            onClick={prevSlide}
            className="absolute left-0 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 rounded-full border border-zinc-200 bg-white shadow-sm flex items-center justify-center text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 active:scale-95 transition-all z-10 cursor-pointer"
            aria-label="Previous Slide"
          >
            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          
          <button
            onClick={nextSlide}
            className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 rounded-full border border-zinc-200 bg-white shadow-sm flex items-center justify-center text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 active:scale-95 transition-all z-10 cursor-pointer"
            aria-label="Next Slide"
          >
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          {/* Viewport */}
          <div className="overflow-hidden">
            <div
              ref={trackRef}
              className={`flex ${isTransitioning ? 'transition-transform duration-500 ease-in-out' : ''}`}
              style={{
                transform: `translateX(-${slideToIndex * (100 / visibleItems)}%)`,
              }}
            >
              {clonedCategories.map((cat, idx) => (
                <div
                  key={`${cat.slug}-${idx}`}
                  className="px-2.5 sm:px-3.5 shrink-0"
                  style={{
                    width: `${100 / visibleItems}%`,
                  }}
                >
                  <CategoryCard category={cat} />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Pagination Dots (tablet/desktop carousel only) */}
        <div className="hidden md:flex justify-center items-center gap-2 mt-4 select-none">
          {categories.map((_, idx) => {
            const activeDotIndex = ((currentIndex % totalItems) + totalItems) % totalItems;
            return (
              <button
                key={idx}
                onClick={() => jumpTo(idx)}
                className={`w-2 h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  activeDotIndex === idx
                    ? 'bg-zinc-850 border border-zinc-850'
                    : 'border border-zinc-300 bg-transparent hover:border-zinc-500'
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            );
          })}
        </div>
      </Container>
    </section>
  );
}
