import React, { useRef } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation } from 'swiper/modules';
import { Star, ChevronLeft, ChevronRight } from 'lucide-react';
import { Container } from '../../../shared/components';

import 'swiper/css';
import 'swiper/css/navigation';

const reviews = [
  {
    name: "Humera Begum",
    text: "The quality of romper and the is so good worth the price😇",
    rating: 5,
    image: "https://lh3.googleusercontent.com/a/ACg8ocIhQzP0Yc5fHW1KuiBbSNQ-tlq66U85m6bDkhVqST9KyA9d-Q=w40-h40-c-rp-mo-br100"
  },
  {
    name: "Nehu QueenA",
    text: "Expencive editor",
    rating: 5,
    image: "https://lh3.googleusercontent.com/a-/ALV-UjWYr6sMwU8JEXzliyZtxJ28QAFJQcMCXCPcL-qRVJYVhf7UMJg=w40-h40-c-rp-mo-br100"
  },
  {
    name: "SHAIK ARBAAS",
    text: "Love a lot the way of service be on time with perfection",
    rating: 5,
    image: "https://lh3.googleusercontent.com/a-/ALV-UjXsttFtpCe8YeH__TAuG_mCutLpIpXFl7m19rnAXgEsgfmV_csIPA=w40-h40-c-rp-mo-br100"
  },
  {
    name: "Mazher Qurashi",
    text: "Thank you so much, iam heartly happy for the romper and watch print",
    rating: 5,
    image: "https://lh3.googleusercontent.com/a-/ALV-UjU2kiyvwpo_JYsYp5MeoAtKlAfZcZH7u8YwR4ypAFUJMjXTJGKm=w40-h40-c-rp-mo-br100"
  },
  {
    name: "sk anwar",
    text: "Very beautiful prints at witty hubs .. nice atmosphere and  bro was a polite man...thanks to witty hubs",
    rating: 5,
    image: "https://lh3.googleusercontent.com/a-/ALV-UjXR7pe81hOnagW1Z62fW2kfIhMXhw513FHCpwwJQFFzWDS3FRyg=w40-h40-c-rp-mo-br100"
  },
  {
    name: "Khan",
    text: "This workshop is perfect i will be a regular customer Guys Dw",
    rating: 5,
    image: "https://lh3.googleusercontent.com/a/ACg8ocKKCQSvhyWHwZOW8T0AOsP9CPGFicdZ_RyN6G6VZUHU3t0lYg=w40-h40-c-rp-mo-br100"
  },
  {
    name: "fazal Ssss",
    text: "Excellent service",
    rating: 5,
    image: "https://lh3.googleusercontent.com/a/ACg8ocJG17pc0N-A0BANRbGZZvb9CLARZMxK54dv1btXMqKXm8U6pg=w40-h40-c-rp-mo-br100"
  },
  {
    name: "Mohammed Azharuddin",
    text: "Masha Allah Awesome creativity..",
    rating: 5,
    image: "https://lh3.googleusercontent.com/a-/ALV-UjWPGypBmJ7RxWW-0YHn14kNGNRHgfAmyUaolZm3uduNCbtY8iMA=w40-h40-c-rp-mo-br100"
  },
  {
    name: "Huda Hameed",
    text: "The quality is very good , and the design is so perfect.. Masha'Allah..Allahumma barik.. jazak'allah khair",
    rating: 5,
    image: "https://lh3.googleusercontent.com/a/ACg8ocJFQU684zD47oNc_m2ydTEpnJpzci3M0Kt-dDL2MxWaIx6bsw=w40-h40-c-rp-mo-br100"
  }
];

function ReviewCard({ review, index }) {
  const { name, text, image } = review;
  const [imgError, setImgError] = React.useState(false);

  // Fallback colors for name initials
  const fallbackColors = [
    'bg-emerald-600',
    'bg-blue-600',
    'bg-purple-600',
    'bg-rose-600',
    'bg-amber-600',
    'bg-indigo-600',
    'bg-teal-600',
  ];
  const bgClass = fallbackColors[index % fallbackColors.length];

  return (
    <div className="bg-[#f5f5f5] rounded-[10px] p-5 flex flex-col gap-3 min-h-[220px] text-left select-none border border-zinc-200/10">

      {/* Top Header Row */}
      <div className="flex items-center justify-between w-full">
        <div className="flex items-center gap-3">
          {/* User Avatar */}
          <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-sans font-bold text-base overflow-hidden shrink-0 ${bgClass}`}>
            {!imgError && image ? (
              <img
                src={image}
                alt={name}
                className="w-full h-full object-cover"
                onError={() => setImgError(true)}
                loading="lazy"
              />
            ) : (
              name.charAt(0).toUpperCase()
            )}
          </div>
          {/* User Details */}
          <div className="flex flex-col">
            <span className="font-sans font-bold text-zinc-900 text-[16px] leading-tight">
              {name}
            </span>
            <span className="font-sans text-[11.5px] text-zinc-400">
              1 year ago
            </span>
          </div>
        </div>

        {/* Google Icon */}
        <div className="shrink-0">
          <img
            src="https://cdn.trustindex.io/assets/platform/Google/icon.svg"
            alt="Google"
            className="w-6 h-auto object-contain"
            loading="lazy"
          />
        </div>
      </div>

      {/* Stars and Verified Badge */}
      <div className="flex items-center gap-1.5 mt-0.5">
        <div className="flex items-center gap-0.5">
          {[...Array(5)].map((_, idx) => (
            <Star key={idx} className="w-3.5 h-3.5 text-[#facc15] fill-[#facc15]" />
          ))}
        </div>
        {/* Blue Verified Check */}
        <svg className="w-4 h-4 text-[#1a73e8]" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
        </svg>
      </div>

      {/* Description Text */}
      <p className="font-sans text-[15px] text-zinc-700 leading-snug line-clamp-3">
        {text}
      </p>

    </div>
  );
}

export default function Testimonials() {
  const swiperRef = useRef(null);

  const handlePrev = () => {
    if (swiperRef.current && swiperRef.current.swiper) {
      swiperRef.current.swiper.slidePrev();
    }
  };

  const handleNext = () => {
    if (swiperRef.current && swiperRef.current.swiper) {
      swiperRef.current.swiper.slideNext();
    }
  };

  return (
    <section className="bg-white" aria-label="Customer Reviews">
      <Container clean>

        {/* Header Block */}
        <div className="flex flex-col items-center justify-center text-center space-y-2 mb-10 select-none">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-brand-950 leading-tight">
            Loved by parents across India
          </h2>

          <div className="flex gap-0.5">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="w-5 h-5 text-[#facc15] fill-[#facc15]" />
            ))}
          </div>

          <p className="font-sans text-sm text-zinc-500">
            Rated <span className="font-bold text-zinc-700">4.8 / 5</span> based on <span className="font-bold text-zinc-700">57 reviews</span>
          </p>

          {/* Google Word Logo */}
          <div className="flex items-center justify-center font-sans font-semibold text-[26px] tracking-tight leading-none mt-1">
            <span className="text-[#4285F4]">G</span>
            <span className="text-[#EA4335]">o</span>
            <span className="text-[#FBBC05]">o</span>
            <span className="text-[#4285F4]">g</span>
            <span className="text-[#34A853]">l</span>
            <span className="text-[#EA4335]">e</span>
          </div>
        </div>

        {/* Swiper Slider Row */}
        <div className="relative w-full px-10 lg:px-14 py-2">

          {/* Left Navigation Arrow */}
          <button 
            onClick={handlePrev}
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white shadow-md flex items-center justify-center text-zinc-400 hover:text-zinc-700 transition-colors absolute left-1 sm:left-2 md:left-6 top-1/2 -translate-y-1/2 z-10 cursor-pointer border border-zinc-100"
            aria-label="Previous review"
          >
            <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          {/* Swiper Body */}
          <Swiper
            ref={swiperRef}
            modules={[Autoplay, Navigation]}
            loop={true}
            speed={800}
            autoplay={{
              delay: 3000,
              disableOnInteraction: false,
            }}
            slidesPerView={1}
            spaceBetween={16}
            breakpoints={{
              640: {
                slidesPerView: 1,
                spaceBetween: 20,
              },
              768: {
                slidesPerView: 2,
                spaceBetween: 20,
              },
              1024: {
                slidesPerView: 3,
                spaceBetween: 20,
              },
              1280: {
                slidesPerView: 4,
                spaceBetween: 20,
              },
            }}
            className=""
          >
            {reviews.map((r, index) => (
              <SwiperSlide key={index}>
                <ReviewCard review={r} index={index} />
              </SwiperSlide>
            ))}
          </Swiper>

          {/* Right Navigation Arrow */}
          <button 
            onClick={handleNext}
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white shadow-md flex items-center justify-center text-zinc-400 hover:text-zinc-700 transition-colors absolute right-1 sm:right-2 md:right-6 top-1/2 -translate-y-1/2 z-10 cursor-pointer border border-zinc-100"
            aria-label="Next review"
          >
            <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

        </div>

      </Container>
    </section>
  );
}
