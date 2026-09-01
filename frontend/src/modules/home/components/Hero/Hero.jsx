import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../shared/components';
import { Sparkles, ArrowRight, Calendar } from 'lucide-react';
import gsap from 'gsap';

export default function Hero() {
  const containerRef = useRef(null);
  const badgeRef = useRef(null);
  const titleRef = useRef(null);
  const descRef = useRef(null);
  const actionsRef = useRef(null);
  const imageCardRef = useRef(null);

  useEffect(() => {
    // GSAP entrance staggers
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    
    tl.fromTo(badgeRef.current, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4 })
      .fromTo(titleRef.current, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5 }, '-=0.25')
      .fromTo(descRef.current, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4 }, '-=0.25')
      .fromTo(actionsRef.current, { y: 15, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4 }, '-=0.25')
      .fromTo(imageCardRef.current, { scale: 0.95, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6 }, '-=0.35');
  }, []);

  return (
    <section 
      ref={containerRef}
      className="relative rounded-3xl bg-gradient-to-tr from-brand-900 via-brand-950 to-brand-850 text-white overflow-hidden p-8 sm:p-12 lg:p-16 shadow-xl shadow-brand-900/10 select-none flex flex-col lg:flex-row items-center gap-10"
      aria-label="Festival Hero Banner"
    >
      {/* Decorative Blurs */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-accent-500/15 rounded-full blur-3xl z-0 pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-brand-500/15 rounded-full blur-3xl z-0 pointer-events-none"></div>

      {/* Left Content Column */}
      <div className="flex-1 space-y-6 relative z-10 text-center lg:text-left">
        <span 
          ref={badgeRef}
          className="inline-flex items-center gap-1.5 bg-accent-500/20 border border-accent-500/30 text-accent-400 font-display font-semibold text-xs px-3.5 py-1.5 rounded-full uppercase tracking-wider opacity-0"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Ganesh Chaturthi Pre-Bookings Open</span>
        </span>
        
        <h1 
          ref={titleRef}
          className="font-display font-bold text-4xl sm:text-5xl lg:text-6xl text-white leading-[1.08] tracking-tight opacity-0"
        >
          Personalized Prints <br />
          <span className="text-accent-400">For Your Little Ganesha</span>
        </h1>
        
        <p 
          ref={descRef}
          className="text-xs sm:text-sm md:text-base text-brand-200 leading-relaxed font-sans font-light max-w-lg mx-auto lg:mx-0 opacity-0"
        >
          Celebrate this festival season with matching custom baby rompers, onesies, sleep suits, and family t-shirts. Crafted with love on ultra-soft combed cotton.
        </p>

        {/* CTA Buttons */}
        <div 
          ref={actionsRef}
          className="flex flex-wrap items-center justify-center lg:justify-start gap-3.5 pt-2 opacity-0"
        >
          <Link to="/categories/ganesh-chaturthi">
            <Button variant="secondary" size="lg" rightIcon={<ArrowRight className="w-4 h-4" />}>
              Shop Festive Catalog
            </Button>
          </Link>
          <Link to="/corporate">
            <Button variant="outline" size="lg" className="border-brand-700 bg-brand-900/50 hover:bg-brand-900/80 text-brand-100">
              Bulk B2B Orders
            </Button>
          </Link>
        </div>
      </div>

      {/* Right Column Visual Showcase */}
      <div 
        ref={imageCardRef}
        className="flex-1 w-full max-w-sm lg:max-w-none relative z-10 opacity-0"
      >
        <div className="bg-white/5 border border-white/10 p-4 rounded-3xl backdrop-blur-md shadow-2xl relative overflow-hidden group">
          <div className="bg-brand-900 rounded-2xl overflow-hidden aspect-4/3 flex items-center justify-center relative shadow-inner">
            <img 
              src="https://wittyprints-images-360168612248.s3.ap-south-1.amazonaws.com/products/GANESHCHATURTHI-ROMPER-2000-WHITE/white/main.jpg"
              alt="Ganesha Romper Collection" 
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            {/* Overlay Date Accent */}
            <div className="absolute bottom-3 left-3 bg-brand-950/80 border border-white/10 rounded-xl px-3 py-1.5 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-accent-400" />
              <span className="text-[10px] font-bold text-white uppercase tracking-wider font-sans">Campaign Launch: Sep 1</span>
            </div>
          </div>
        </div>
      </div>

    </section>
  );
}
