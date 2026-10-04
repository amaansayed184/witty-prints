import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { Container } from '../../../shared/components';
import productService from '../../../../services/product.service';
import { useFestival } from '../../../../festival/festivalContext';
import FestivalDecor from '../../../../festival/FestivalDecor';

// Real "9 Days Navratri Outfit Set" products (backend/scripts/pipeline/
// import-navratri.js), one per category — replaces what used to be 3
// hardcoded fake products (fake ids that matched no real route, invented
// festival.wittyprints.in — the old WordPress domain — image URLs, and a
// "-20%" tag that didn't even match its own hardcoded price math). This
// section is meant to be manually swapped to whichever bundle is the
// current month's real campaign — Navratri's slugs are hardcoded here for
// that same reason the old stub was hardcoded, just with real data instead
// of invented data.
const CAMPAIGN_PRODUCT_SLUGS = ['navratri-onesie-2100', 'navratri-romper-2100', 'navratri-tshirt-2100'];

/* Compact campaign card — matches reference WooCommerce mini-card style.
   `festive` adds a delicate ring in the active festival's colour (from the
   panel's --fest-ring) - the card's own layout and the product data it shows
   are unchanged either way. */
function CampaignCard({ product, festive }) {
  const { slug, name, price, salePrice, image, tag, rating } = product;

  return (
    <Link
      to={`/product/${slug}`}
      className={`group w-[46%] shrink-0 snap-start lg:w-auto lg:shrink lg:snap-none bg-white rounded-[14px] shadow-[0_1px_6px_rgba(0,0,0,0.07)] hover:shadow-[0_3px_12px_rgba(0,0,0,0.11)] transition-shadow duration-250 flex flex-col overflow-hidden select-none${festive ? ' ring-1 ring-[color:var(--fest-ring)]' : ''}`}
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
  const [products, setProducts] = useState([]);
  const { pack } = useFestival();
  // A pack opts in to restyling this panel by supplying `campaign` colours
  // ({ panel, ring, eyebrow, heading }); without them the panel keeps its
  // Default look even if the pack still contributes decoration slots.
  const camp = pack?.campaign || null;
  const festive = Boolean(camp);
  const bannerImage = pack?.celebrateImage || '/hero pics/Celebrate-every-month.webp';
  const bannerAlt = pack?.celebrateImage
    ? (pack.celebrateAlt || 'Celebrate This Festival - Customize Now')
    : 'Celebrate Every Month - Customize Now';

  useEffect(() => {
    let cancelled = false;
    Promise.all(CAMPAIGN_PRODUCT_SLUGS.map((slug) => productService.getProductBySlug(slug)))
      .then((results) => {
        if (cancelled) return;
        setProducts(results.filter(Boolean).map((p) => {
          const discount = p.originalPrice > p.price
            ? `-${Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)}%`
            : null;
          return {
            slug: p.slug,
            name: p.title,
            price: p.originalPrice,
            salePrice: p.price,
            image: p.colors?.white?.featuredImage || '',
            tag: discount,
            rating: p.rating,
          };
        }));
      })
      .catch((err) => {
        // Real products failed to load — show nothing rather than fall back
        // to fake data (see the file header on why that's the one thing not
        // to do here again).
        console.error('MonthlyCampaign: failed to load campaign products', err);
      });
    return () => { cancelled = true; };
  }, []);

  if (products.length === 0) return null;

  return (
    <section className="py-8 sm:py-10 bg-white" aria-label="Monthly Milestone Campaign">
      <Container clean>
        <div className="grid grid-cols-1 lg:grid-cols-[0.7fr_1fr] gap-4 items-stretch max-w-7xl mx-auto px-4 sm:px-6 lg:h-[600px]">

          {/* Left Column: Image Banner */}
          <div className="w-full h-[490px] sm:h-[420px] lg:h-full rounded-[20px] overflow-hidden shadow-xs flex">
            <img
              src={bannerImage}
              alt={bannerAlt}
              className="w-full h-full object-cover select-none pointer-events-none"
            />
          </div>

          {/* Right Column: Promotional Offer & Product Grid */}
          <div
            className={`relative overflow-hidden rounded-[22px] px-6 py-7 sm:px-9 sm:py-8 flex flex-col justify-center items-center gap-5 shadow-xs${festive ? ' bg-[color:var(--fest-panel)]' : ' bg-[#FAF6F0]'}`}
            style={festive ? { '--fest-panel': camp.panel, '--fest-ring': camp.ring, '--fest-eyebrow': camp.eyebrow } : undefined}
          >
            <FestivalDecor slot="campaignCorners" />

            {/* Offer + Heading */}
            <div className="relative text-center select-none space-y-2.5">
              <span className={`font-sans font-semibold text-[13px] sm:text-[14px] uppercase tracking-widest block${festive ? ' text-[color:var(--fest-eyebrow)]' : ' text-[#5e4da1]'}`}>
                ₹300 OFF TODAY! SHOP ₹2,399+
              </span>
              {festive ? (
                <h2
                  className="font-sans font-bold text-[22px] sm:text-[26px] md:text-[28px] leading-tight bg-clip-text text-transparent"
                  style={{ backgroundImage: camp.heading }}
                >
                  Personalize your style &amp; save big
                </h2>
              ) : (
                <h2 className="font-sans font-semibold text-[22px] sm:text-[26px] md:text-[28px] text-zinc-900 leading-tight">
                  Personalize your style &amp; save big
                </h2>
              )}
              <FestivalDecor slot="divider" className="-mt-1 mb-0 !w-[160px] sm:!w-[200px]" />
            </div>

            {/* Compact Product Cards Row - a scrollable, ~2-cards-plus-a-peek
                strip on mobile (bigger cards than the old 3-up grid, which
                left this whole section looking mostly-empty on phones); a
                plain 3-column grid again from lg up, unchanged. */}
            <div className="relative flex gap-3 overflow-x-auto scrollbar-thin snap-x snap-mandatory pb-1 w-full lg:grid lg:grid-cols-3 lg:gap-2.5 lg:overflow-visible lg:pb-0 lg:snap-none">
              {products.map((prod) => (
                <CampaignCard key={prod.slug} product={prod} festive={festive} />
              ))}
            </div>

          </div>

        </div>
      </Container>
    </section>
  );
}

