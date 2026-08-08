import React, { useState } from 'react';
import ProductCard from '../../shared/components/ProductCard';
import { useNavigationStore } from '../../shared/store/navigationStore';
import { ITEMS_PER_PAGE } from '../mock/listingProducts';

/**
 * FeaturedCollection
 * Renders the product grid with options for:
 * - WooCommerce sorting dropdown.
 * - Standard 4-column layout on desktop, 3-column on tablet, and 2-column on mobile.
 * - Dynamic pagination for subcategories or "Load More" controls for category landing views.
 */
export default function FeaturedCollection({
  products = [],
  title = "Featured Collection",
  isSubcategory = false,
  currentPage = 1,
  hasMore = false,
  hasPrevious = false,
  onNextPage = () => {},
  onPreviousPage = () => {},
}) {
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
  const { setCartOpen } = useNavigationStore();

  const visibleProducts = isSubcategory ? products : products.slice(0, visibleCount);
  // Cursor-based pagination (see ProductListingPage.jsx) has no cheap way to
  // report a grand total across the whole result set, only "how many are on
  // this page" — showing a fabricated total would be the same class of bug
  // as the dashboard's invented growth percentages (see PROJECT_STATUS.md),
  // so this only ever states what's actually known: this page's count.
  const loadMoreAvailable = !isSubcategory && visibleCount < products.length;
  const totalShown = visibleProducts.length;

  const handleLoadMore = () => {
    setVisibleCount((c) => Math.min(c + ITEMS_PER_PAGE, products.length));
  };

  const handleAddToCart = () => setCartOpen(true);

  return (
    <section className="w-full bg-white py-12 pb-16 max-sm:py-8 max-sm:pb-12" aria-label="Featured Collection">
      <div className="max-w-[1280px] mx-auto px-6 max-sm:px-3">
        
        {/* Title */}
        <h2 className={`font-sans text-[20px] sm:text-[28px] font-extrabold text-[#1e1b24] mb-4 tracking-tight max-sm:mb-3.5 max-sm:text-[20px] ${isSubcategory ? 'text-left border-b border-zinc-100 pb-3' : 'text-center'}`}>
          {title}
        </h2>

        {/* Controls row */}
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <span className="text-[13px] text-zinc-400 font-sans max-sm:text-[12px]">
            {isSubcategory ? (
              `Showing ${totalShown} result${totalShown === 1 ? '' : 's'}${currentPage > 1 ? ` — page ${currentPage}` : ''}`
            ) : (
              `Showing 1–${totalShown} of ${products.length} results`
            )}
          </span>

          <div className="flex items-center gap-3">
            {/* Sorting Dropdown */}
            <select className="bg-white border border-zinc-200 rounded-md px-3 py-1.5 text-xs text-zinc-600 font-sans focus:outline-none focus:border-[#5e4da1] cursor-pointer">
              <option value="menu_order">Default sorting</option>
              <option value="popularity">Sort by popularity</option>
              <option value="rating">Sort by average rating</option>
              <option value="date">Sort by latest</option>
              <option value="price">Sort by price: low to high</option>
              <option value="price-desc">Sort by price: high to low</option>
            </select>
          </div>
        </div>

        {/* Product grid - 4 cols on desktop, 3 cols on tablet, 2 cols on mobile */}
        <div className="grid grid-cols-4 max-lg:grid-cols-3 max-sm:grid-cols-2 gap-5 max-lg:gap-4 max-sm:gap-2.5 max-[380px]:gap-2">
          {visibleProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAddToCart={handleAddToCart}
            />
          ))}
        </div>

        {/* Pagination / Load More */}
        {isSubcategory ? (
          (hasPrevious || hasMore) && (
            // Cursor-based pagination only ever knows "is there a next page"
            // (a DynamoDB cursor, not a page count) — Previous/Next instead
            // of numbered page buttons is inherent to that, not a shortcut;
            // Previous re-fetches using a cursor already resolved from
            // browsing forward, so it's still exact, just not instant-jump.
            <div className="mt-12 flex justify-center items-center gap-3 select-none font-sans">
              {hasPrevious && (
                <button
                  onClick={onPreviousPage}
                  className="h-8 px-4 rounded-lg border border-zinc-200 bg-white flex items-center justify-center text-xs font-semibold text-zinc-600 hover:border-zinc-400 cursor-pointer"
                >
                  ← Previous
                </button>
              )}
              <span className="text-xs font-semibold text-zinc-500">Page {currentPage}</span>
              {hasMore && (
                <button
                  onClick={onNextPage}
                  className="h-8 px-4 rounded-lg border border-zinc-200 bg-white flex items-center justify-center text-xs font-semibold text-zinc-600 hover:border-zinc-400 cursor-pointer"
                >
                  Next →
                </button>
              )}
            </div>
          )
        ) : (
          loadMoreAvailable && (
            <div className="mt-10 flex justify-center">
              <button
                onClick={handleLoadMore}
                className="py-3 px-10 border border-zinc-300 bg-white rounded-md font-sans text-[14px] font-medium text-zinc-600 cursor-pointer transition-all duration-200 hover:border-zinc-400 hover:text-black hover:bg-[#f8f8f8] max-sm:py-[11px] max-sm:px-7 max-sm:text-[13px] max-sm:w-full max-sm:max-w-[280px]"
              >
                Load more products
              </button>
            </div>
          )
        )}

      </div>
    </section>
  );
}
