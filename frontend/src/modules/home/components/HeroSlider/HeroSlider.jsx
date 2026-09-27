import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation, Pagination } from 'swiper/modules';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import FestivalDecor from '../../../../festival/FestivalDecor';
import { useFestival } from '../../../../festival/festivalContext';

import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

// `link` is optional — only slides that should be clickable carry one.
const bannerImages = [
  { src: "/hero pics/ganesh chaturthi.jpg", link: "/categories/ganesh-chaturthi" },
  { src: "/hero pics/Custpmize-baby-onesie-and-romper-1536x683.jpg" },
  { src: "/hero pics/Diwali-1536x683.jpg", link: "/categories/diwali" },
  { src: "/hero pics/Navratri-1536x683.jpg" },
  { src: "/hero pics/Birthday-1536x683.jpg" },
];

const HERO_CLASS = "w-full h-[180px] xs:h-[220px] sm:h-[320px] md:h-[420px] lg:h-[614px] overflow-hidden relative bg-zinc-100 select-none group";

export default function HeroSlider() {
  const swiperRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const { festival, pack } = useFestival();

  // While a festival theme is live and it names its own hero banner, the
  // hero freezes on just that banner instead of rotating - the point of
  // turning a festival on is to spotlight it, not bury it in the carousel.
  const festivalHero = festival && pack?.heroImage ? { src: pack.heroImage, link: pack.heroLink } : null;

  const handleMouseEnter = () => {
    if (swiperRef.current && swiperRef.current.swiper) {
      swiperRef.current.swiper.autoplay.stop();
    }
  };

  const handleMouseLeave = () => {
    if (swiperRef.current && swiperRef.current.swiper) {
      swiperRef.current.swiper.autoplay.start();
    }
  };

  if (festivalHero) {
    const image = (
      <img
        src={festivalHero.src}
        alt="Witty Prints Banner"
        className="w-full h-full object-cover object-center select-none"
        loading="eager"
        fetchPriority="high"
      />
    );
    return (
      <div className={HERO_CLASS}>
        {festivalHero.link ? (
          <Link to={festivalHero.link} className="block w-full h-full cursor-pointer">
            {image}
          </Link>
        ) : image}
        <FestivalDecor slot="hero" />
      </div>
    );
  }

  return (
    <div
      className={HERO_CLASS}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <Swiper
        ref={swiperRef}
        modules={[Autoplay, Navigation, Pagination]}
        loop={true}
        speed={600}
        autoplay={{
          delay: 4500,
          disableOnInteraction: false,
        }}
        onSlideChange={(swiper) => setActiveIndex(swiper.realIndex)}
        className="w-full h-full"
      >
        {bannerImages.map(({ src, link }, index) => {
          const image = (
            <img
              src={src}
              alt={`Witty Prints Banner ${index + 1}`}
              className={`w-full h-full object-cover object-center select-none ${link ? '' : 'pointer-events-none'}`}
              loading={index === 0 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : "low"}
            />
          );
          return (
            <SwiperSlide key={src}>
              {link ? (
                <Link to={link} className="block w-full h-full cursor-pointer">
                  {image}
                </Link>
              ) : image}
            </SwiperSlide>
          );
        })}
      </Swiper>

      {/* Navigation Arrows */}
      <button
        onClick={() => swiperRef.current?.swiper?.slidePrev()}
        className="absolute left-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/80 hover:bg-white shadow-md flex items-center justify-center text-zinc-650 hover:text-zinc-950 active:scale-95 transition-all z-10 opacity-0 group-hover:opacity-100 cursor-pointer hidden md:flex"
        aria-label="Previous Slide"
      >
        <ChevronLeft className="w-6 h-6" />
      </button>

      <button
        onClick={() => swiperRef.current?.swiper?.slideNext()}
        className="absolute right-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/80 hover:bg-white shadow-md flex items-center justify-center text-zinc-650 hover:text-zinc-950 active:scale-95 transition-all z-10 opacity-0 group-hover:opacity-100 cursor-pointer hidden md:flex"
        aria-label="Next Slide"
      >
        <ChevronRight className="w-6 h-6" />
      </button>

      <FestivalDecor slot="hero" />

      {/* Pagination Dots */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2 z-10">
        {bannerImages.map((_, index) => (
          <button
            key={index}
            onClick={() => swiperRef.current?.swiper?.slideToLoop(index)}
            className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
              activeIndex === index 
                ? 'bg-zinc-800 w-6 shadow-sm border border-zinc-850' 
                : 'bg-white border border-zinc-200 shadow-xs w-2.5 hover:bg-zinc-100'
            }`}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
