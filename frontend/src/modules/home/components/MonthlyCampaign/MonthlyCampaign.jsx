import React from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { Container } from '../../../shared/components';

const monthlyPromoProducts = [
  {
    id: 'eid-onesie',
    name: '9 days Navratri Outfit Customize Onesie',
    price: 5000.00,
    salePrice: 4250.00,
    image: 'https://festival.wittyprints.in/wp-content/uploads/2026/07/White-Onesie__Bakreid-Designs-6-1-1024x1024.jpg',
    tag: '-20%',
    rating: 0,
  },
  {
    id: 'eid-romper',
    name: '9 days Navratri Outfit Customize Sleep Suit',
    price: 5000.00,
    salePrice: 4250.00,
    image: 'https://festival.wittyprints.in/wp-content/uploads/2026/07/White-Romper__Bakreid-Designs-6-1-1024x1024.jpg',
    tag: '-20%',
    rating: 0,
  },
  {
    id: 'eid-sleepsuit',
    name: '9 days Navratri Outfit Customize T shirt',
    price: 5000.00,
    salePrice: 4250.00,
    image: 'https://festival.wittyprints.in/wp-content/uploads/2026/07/White-Sleep-Suit__Bakreid-Designs-6-1-1024x1024.jpg',
    tag: '-20%',
    rating: 0,
  },
];

/* Compact campaign card — matches reference WooCommerce mini-card style */
function CampaignCard({ product }) {
  const { id, name, price, salePrice, image, tag, rating } = product;

  return (
    <Link
      to={`/products/${id}`}
      className="group bg-white rounded-[14px] shadow-[0_1px_6px_rgba(0,0,0,0.07)] hover:shadow-[0_3px_12px_rgba(0,0,0,0.11)] transition-shadow duration-250 flex flex-col overflow-hidden select-none"
    >
      {/* Image */}
      <div className="relative w-full aspect-square bg-[#f4f4f4] flex items-center justify-center overflow-hidden">
        <img
          src={image}
          alt={name}
          className="w-full h-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        {/* Discount badge */}
        {tag && (
          <span className="absolute top-2 left-2 bg-[#5e4da1] text-white text-[10px] font-semibold px-1.5 py-0.5 rounded-[5px] leading-none">
            {tag}
          </span>
        )}
      </div>

      {/* Details */}
      <div className="px-2.5 py-2.5 flex flex-col gap-1.5">
        {/* Title — max 2 lines */}
        <p className="font-sans text-[12px] sm:text-[13px] font-semibold text-zinc-800 line-clamp-2 leading-snug">
          {name}
        </p>

        {/* Star Rating */}
        <div className="flex gap-0.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={`w-2.5 h-2.5 ${i < Math.round(rating) ? 'text-amber-400 fill-amber-400' : 'text-zinc-300'}`}
            />
          ))}
        </div>

        {/* Pricing */}
        <div className="flex items-baseline gap-1.5 flex-wrap">
          <span className="text-zinc-400 line-through text-[11px] font-medium">
            ₹{price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </span>
          <span className="text-[#5e4da1] font-semibold text-[13px] sm:text-[14px]">
            ₹{salePrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function MonthlyCampaign() {

  return (
    <section className="py-8 sm:py-10 bg-white" aria-label="Monthly Milestone Campaign">
      <Container clean>
        <div className="grid grid-cols-1 lg:grid-cols-[0.7fr_1fr] gap-4 items-stretch max-w-7xl mx-auto px-4 sm:px-6 lg:h-[600px]">

          {/* Left Column: Image Banner */}
          <div className="w-full h-[490px] sm:h-[420px] lg:h-full rounded-[20px] overflow-hidden shadow-xs flex">
            <img
              src="/hero pics/Celebrate-every-month.webp"
              alt="Celebrate Every Month - Customize Now"
              className="w-full h-full object-cover select-none pointer-events-none"
            />
          </div>

          {/* Right Column: Promotional Offer & Product Grid */}
          <div className="bg-[#FAF6F0] rounded-[22px] px-6 py-7 sm:px-9 sm:py-8 flex flex-col justify-center items-center gap-5 shadow-xs">

            {/* Offer + Heading */}
            <div className="text-center select-none space-y-2.5">
              <span className="text-[#5e4da1] font-sans font-semibold text-[13px] sm:text-[14px] uppercase tracking-widest block">
                ₹300 OFF TODAY! SHOP ₹2,399+
              </span>
              <h2 className="font-sans font-semibold text-[22px] sm:text-[26px] md:text-[28px] text-zinc-900 leading-tight">
                Personalize your style &amp; save big
              </h2>
            </div>

            {/* Compact Product Cards Row */}
            <div className="grid grid-cols-3 gap-2.5 w-full">
              {monthlyPromoProducts.map((prod) => (
                <CampaignCard key={prod.id} product={prod} />
              ))}
            </div>

          </div>

        </div>
      </Container>
    </section>
  );
}

