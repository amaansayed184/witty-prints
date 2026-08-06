import React from 'react';

const OFFERS = [
  { emoji: '🛍️', threshold: '₹1,199', discount: '₹100 OFF' },
  { emoji: '🛍️', threshold: '₹1,799', discount: '₹200 OFF' },
  { emoji: '🛍️', threshold: '₹2,399', discount: '₹300 OFF' },
];

/**
 * FestiveBundleOffers
 * Deep-purple gradient section showing tiered coupon offers.
 * Matches the "Festive Bundle Offers" section on the reference page.
 */
export default function FestiveBundleOffers({ offers = OFFERS }) {
  return (
    <section className="w-full bg-gradient-to-br from-[#3d2d8c] via-[#5e4da1] to-[#7c6bc7] py-12 px-6 max-sm:py-9 max-sm:px-4" aria-label="Festive Bundle Offers">
      <div className="max-w-[680px] mx-auto text-center">
        <h2 className="font-sans text-[20px] sm:text-[28px] font-extrabold text-white tracking-tight mb-7 max-sm:mb-5 max-sm:text-[20px]">Festive Bundle Offers</h2>

        <div className="flex flex-col gap-3">
          {offers.map((offer, idx) => (
            <div key={idx} className="bg-white rounded-xl py-[18px] px-6 flex items-center justify-center gap-2.5 font-sans text-[15px] font-medium text-[#333] shadow-sm transition-shadow duration-200 hover:shadow-md max-sm:py-3.5 max-sm:px-4 max-sm:text-[13px]">
              <span className="text-[20px] shrink-0 max-sm:text-[17px]" aria-hidden="true">
                {offer.emoji}
              </span>
              <span className="font-sans">
                Shop for {offer.threshold} &amp; Get{' '}
                <strong className="text-[#e05c1a] font-bold">{offer.discount}</strong>
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
