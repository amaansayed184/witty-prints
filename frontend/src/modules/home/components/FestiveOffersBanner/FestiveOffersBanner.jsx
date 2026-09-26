import React from 'react';
import FestivalDecor from '../../../../festival/FestivalDecor';
import { useFestival } from '../../../../festival/festivalContext';

const BagIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0 select-none pointer-events-none">
    {/* Handle */}
    <path d="M9 7V5C9 3.34315 10.3431 2 12 2C13.6569 2 15 3.34315 15 5V7" stroke="#0284c7" strokeWidth="2.5" strokeLinecap="round" />
    {/* Bag Body */}
    <path d="M4 9C4 7.89543 4.89543 7 6 7H18C19.1046 7 20 7.89543 20 9V18C20 19.6569 18.6569 21 18 21H6C5.34315 21 4 19.6569 4 18V9Z" fill="#38bdf8" />
    {/* Tag/Pocket on the right */}
    <path d="M13 11H17C17.5523 11 18 11.4477 18 12V15C18 15.5523 17.5523 16 17 16H13C12.4477 16 12 15.5523 12 15V12C12 11.4477 12.4477 11 13 11Z" fill="#fb923c" />
  </svg>
);

export default function FestiveOffersBanner() {
  const { pack } = useFestival();
  const festive = Boolean(pack);
  const bundleOffers = [
    { text: "Shop for ₹1,199 & Get ", discount: "₹100 OFF" },
    { text: "Shop for ₹1,799 & Get ", discount: "₹200 OFF" },
    { text: "Shop for ₹2,399 & Get ", discount: "₹300 OFF" }
  ];

  return (
    <section className={`w-full bg-gradient-to-r from-[#4d3a91] via-[#5e4da1] to-[#4d3a91] md:h-[208px] py-8 md:py-0 flex items-center select-none${festive ? ' relative overflow-hidden' : ''}`} aria-label="Festive Bundle Offers">
      <FestivalDecor slot="offers" />
      <div className={`max-w-7xl mx-auto px-6 flex flex-col items-center justify-center gap-6 w-full h-full${festive ? ' relative z-10' : ''}`}>
        {/* Title */}
        <h3 className="font-sans font-bold text-2xl md:text-[32px] text-white text-center leading-tight tracking-wide">
          {pack?.offersTitle || 'Festive Bundle Offers'}
        </h3>

        {/* Offers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 w-full max-w-5xl">
          {bundleOffers.map((offer, index) => (
            <div
              key={index}
              className="bg-white rounded-[12px] px-8 py-4 flex items-center justify-center gap-4 shadow-sm"
            >
              {/* Shopping Bag Icon */}
              <BagIcon />

              {/* Offer Text */}
              <span className="font-sans text-[15px] sm:text-[16px] md:text-[18px] text-zinc-800 leading-tight sm:whitespace-nowrap">
                {offer.text}
                <span className="text-[#c2410c]">{offer.discount}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
