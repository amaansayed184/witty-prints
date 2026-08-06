import React from 'react';
import { Container, Button } from '../../../shared/components';
import { Link } from 'react-router-dom';
import { Gift, Copy, Check } from 'lucide-react';
import { offers } from '../../mock/offers';

export default function PromotionalBanner() {
  const [copiedCode, setCopiedCode] = React.useState(null);

  // Take the first offer (Diwali Promo)
  const activeOffer = offers[0];

  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  if (!activeOffer) return null;

  return (
    <section className="py-8" aria-label="Seasonal Promotion Banner">
      <Container clean>
        <div className={`relative overflow-hidden rounded-3xl p-8 sm:p-12 md:p-14 text-white bg-gradient-to-br ${activeOffer.bgGradient} shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-8 select-none`}>
          {/* Background shapes */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full blur-2xl pointer-events-none"></div>
          <div className="absolute -bottom-8 -left-8 w-60 h-60 bg-black/10 rounded-full blur-xl pointer-events-none"></div>
          
          <div className="space-y-4 max-w-xl relative z-10">
            <span className="inline-flex items-center gap-1.5 bg-white/15 border border-white/20 text-white font-display font-semibold text-xs px-3 py-1 rounded-full uppercase tracking-wider">
              <Gift className="w-3.5 h-3.5" />
              <span>{activeOffer.discount}</span>
            </span>
            <h3 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl text-white leading-tight">
              {activeOffer.title}
            </h3>
            <p className="text-xs sm:text-sm text-brand-100 font-sans leading-relaxed font-light">
              {activeOffer.subtitle}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row items-stretch sm:items-center gap-4 relative z-10 shrink-0">
            {/* Promo Code Copy Box */}
            <div className="bg-white/10 border border-white/10 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs">
              <div className="flex flex-col text-left">
                <span className="text-[9px] uppercase tracking-wider text-brand-300 font-semibold leading-none">Use Promo Code</span>
                <span className="font-mono font-bold text-white tracking-widest text-sm mt-1">{activeOffer.code}</span>
              </div>
              <button
                onClick={() => handleCopyCode(activeOffer.code)}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-all text-white active:scale-90"
                aria-label="Copy promotion code"
              >
                {copiedCode === activeOffer.code ? (
                  <Check className="w-4 h-4 text-emerald-300" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* CTA action */}
            <Link to={activeOffer.link} className="flex">
              <Button variant="secondary" size="lg" className="w-full justify-center">
                {activeOffer.cta}
              </Button>
            </Link>
          </div>

        </div>
      </Container>
    </section>
  );
}
