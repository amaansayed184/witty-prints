import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import productService from '../../../services/product.service';
import { festivalProgress } from '../festivalTiers';

// The product "types" shown - one row mixes them, so a shopper sees different styles
// rather than ten of the same.
const TYPES = [
  { slug: 'romper', label: 'Romper' },
  { slug: 'onesie', label: 'Onesie' },
  { slug: 'sleep-suit', label: 'Sleep Suit' },
  { slug: 'tshirt', label: 'T-Shirt' },
];
const PER_TYPE = 2;      // at most this many of each type...
const MAX_ITEMS = 8;     // ...and this many in all
const FETCH_LIMIT = 24;  // the catalog API filters after paging, so ask for a page big enough to hit every type
const CACHE_MS = 10 * 60 * 1000;

let cache = null;        // survives leaving and re-opening the cart

async function loadByType() {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.lists;
  const lists = await Promise.all(
    TYPES.map((t) => productService
      .getAllProducts({ categorySlug: t.slug, limit: FETCH_LIMIT })
      .then((r) => r.products.filter((p) => p.slug && p.image))
      .catch(() => [])),
  );
  cache = { at: Date.now(), lists };
  return lists;
}

const inr = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const priceOf = (p) => p.salePrice ?? p.price;

/**
 * "Before You Check Out…": a swipeable row of suggestions in different product types,
 * skipping what is already in the cart and putting types the cart does not have yet
 * first. An item that would carry the cart over the next Festival Savings step is
 * tagged with what it unlocks. Each card opens the product page (size, colour and
 * personalisation are chosen there - these are made-to-order, so no blind quick-add).
 * Renders nothing if there is nothing to suggest or the catalog can't be reached.
 */
export default function BeforeYouCheckOut({ cartItems, subtotal }) {
  const [lists, setLists] = useState(null);   // null = loading
  const scroller = useRef(null);

  useEffect(() => {
    let alive = true;
    loadByType().then((l) => { if (alive) setLists(l); });
    return () => { alive = false; };
  }, []);

  const picks = useMemo(() => {
    if (!lists) return [];
    const inCart = new Set(cartItems.flatMap((i) => [i.productId, i.slug, i.id]).filter(Boolean));
    const isInCart = (p) => inCart.has(p.slug) || inCart.has(p.id);
    // Types the cart already holds go to the back of the queue.
    const order = TYPES.map((t, i) => ({ t, list: lists[i] || [], has: (lists[i] || []).some(isInCart) }))
      .sort((a, b) => Number(a.has) - Number(b.has));
    const out = [];
    for (let round = 0; round < PER_TYPE && out.length < MAX_ITEMS; round += 1) {
      order.forEach(({ t, list }) => {
        const p = list.filter((x) => !isInCart(x))[round];
        if (p && out.length < MAX_ITEMS) out.push({ ...p, typeLabel: t.label });
      });
    }
    return out;
  }, [lists, cartItems]);

  const { next, remaining } = festivalProgress(subtotal);

  if (lists && picks.length === 0) return null;

  const scrollBy = (dir) => scroller.current?.scrollBy({ left: dir * 280, behavior: 'smooth' });

  return (
    <section aria-labelledby="byco-title" className="mb-8">
      <div className="flex items-end justify-between gap-3 mb-3">
        <div className="min-w-0">
          <h2 id="byco-title" className="font-display font-bold text-xl sm:text-2xl text-brand-900 leading-tight flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500 shrink-0" />
            Before You Check Out…
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {next
              ? `Complete the set - ${inr(remaining)} more unlocks ${inr(next.off)} OFF`
              : 'Complete the set with more styles your little one will love'}
          </p>
        </div>
        <div className="hidden md:flex gap-2 shrink-0">
          <button type="button" onClick={() => scrollBy(-1)} aria-label="Previous suggestions" className="w-9 h-9 rounded-full border border-gray-300 bg-white grid place-items-center text-gray-600 hover:border-brand-500 hover:text-brand-600 transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button type="button" onClick={() => scrollBy(1)} aria-label="Next suggestions" className="w-9 h-9 rounded-full border border-gray-300 bg-white grid place-items-center text-gray-600 hover:border-brand-500 hover:text-brand-600 transition-colors">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div
        ref={scroller}
        className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 -mx-1 px-1 scrollbar-thin"
      >
        {lists === null
          ? Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="snap-start shrink-0 w-[160px] sm:w-[178px] rounded-xl border border-gray-200 bg-white overflow-hidden animate-pulse" aria-hidden="true">
                <div className="aspect-[4/5] bg-gray-100" />
                <div className="p-3 space-y-2"><div className="h-3 bg-gray-100 rounded" /><div className="h-3 w-2/3 bg-gray-100 rounded" /></div>
              </div>
            ))
          : picks.map((p) => {
              const price = priceOf(p);
              const unlocks = next && price >= remaining ? next.off : 0;
              return (
                <Link
                  key={p.id}
                  to={`/products/${p.slug}`}
                  className="group snap-start shrink-0 w-[160px] sm:w-[178px] rounded-xl border border-gray-200 bg-white overflow-hidden flex flex-col hover:border-brand-400 hover:shadow-md transition-all duration-200"
                >
                  <div className="relative aspect-[4/5] bg-gray-50 overflow-hidden">
                    <img src={p.image} alt={p.name} loading="lazy" decoding="async" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    <span className="absolute top-2 left-2 rounded-full bg-white/95 text-brand-800 text-[10px] font-bold uppercase tracking-wide px-2 py-1 shadow-sm">
                      {p.typeLabel}
                    </span>
                  </div>
                  <div className="p-3 flex flex-col gap-1.5 flex-1">
                    <span className="text-[13px] font-semibold text-gray-800 leading-snug line-clamp-2">{p.name}</span>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-sm font-extrabold text-gray-900">{inr(price)}</span>
                      {p.salePrice != null && p.price > p.salePrice && (
                        <span className="text-xs text-gray-400 line-through">{inr(p.price)}</span>
                      )}
                    </div>
                    {unlocks > 0 && (
                      <span className="self-start rounded-md bg-green-50 text-green-700 border border-green-200 text-[10px] font-bold px-1.5 py-0.5">
                        Unlocks {inr(unlocks)} OFF
                      </span>
                    )}
                    <span className="mt-auto pt-1 text-xs font-bold text-brand-600 group-hover:text-brand-800 transition-colors">
                      Choose size &amp; add →
                    </span>
                  </div>
                </Link>
              );
            })}
      </div>
    </section>
  );
}
