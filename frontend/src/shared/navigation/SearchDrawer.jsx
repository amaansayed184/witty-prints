import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNavigationStore } from '../../modules/shared/store/navigationStore';
import { useSearchStore } from '../../modules/search/store/searchStore';
import { searchProducts } from '../../modules/search/services/searchService';
import { Search, Clock, Flame, ChevronRight, Star, Loader2 } from 'lucide-react';
import gsap from 'gsap';

const POPULAR_SEARCHES = ['Diwali', 'Eid', 'Birthday', 'Navratri', 'Raksha Bandhan'];

export default function SearchDrawer() {
  const { isSearchOpen, setSearchOpen } = useNavigationStore();
  const {
    query,
    setQuery,
    results,
    setResults,
    loading,
    setLoading,
    recentSearches,
    addRecentSearch
  } = useSearchStore();

  const navigate = useNavigate();
  const drawerRef = useRef(null);
  const backdropRef = useRef(null);
  const contentRef = useRef(null);
  const inputRef = useRef(null);

  // Keyboard navigation active index
  const [activeIndex, setActiveIndex] = useState(-1);

  // ── GSAP open / close animation ──────────────────────────────────────────
  useEffect(() => {
    if (isSearchOpen) {
      document.body.style.overflow = 'hidden';
      gsap.to(backdropRef.current, { opacity: 1, duration: 0.25, ease: 'power2.out' });
      gsap.to(drawerRef.current, { x: 0, duration: 0.35, ease: 'power3.out' });
      
      // Auto-focus input after transition completes
      setTimeout(() => {
        if (inputRef.current) inputRef.current.focus();
      }, 100);
    } else {
      document.body.style.overflow = 'unset';
      if (drawerRef.current) gsap.to(drawerRef.current, { x: '100%', duration: 0.3, ease: 'power3.in' });
      if (backdropRef.current) gsap.to(backdropRef.current, { opacity: 0, duration: 0.25, ease: 'power2.in' });
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isSearchOpen]);

  // ── Live Search with Debounce (250ms) ──────────────────────────────────
  useEffect(() => {
    // Reset active index on query change
    setActiveIndex(-1);

    if (query.trim().length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const delayDebounce = setTimeout(async () => {
      try {
        const matches = await searchProducts(query);
        setResults(matches);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(delayDebounce);
  }, [query, setResults, setLoading]);

  // ── Helpers ──────────────────────────────────────────────────────────────
  const handleClose = useCallback(() => {
    setSearchOpen(false);
  }, [setSearchOpen]);

  const handleSelectProduct = useCallback((product) => {
    addRecentSearch(query || product.festival || product.name);
    handleClose();
    navigate(`/products/${product.slug || product.id}`);
  }, [query, addRecentSearch, handleClose, navigate]);

  // ── Keyboard Navigation ────────────────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isSearchOpen) return;

      if (e.key === 'Escape') {
        setSearchOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (prev < results.length - 1 ? prev + 1 : prev));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (prev > 0 ? prev - 1 : -1));
      } else if (e.key === 'Enter') {
        if (activeIndex >= 0 && activeIndex < results.length) {
          e.preventDefault();
          const selectedProduct = results[activeIndex];
          handleSelectProduct(selectedProduct);
        } else if (query.trim().length >= 2) {
          // If no item is selected, save the current text search as recent
          addRecentSearch(query);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchOpen, results, activeIndex, query, setSearchOpen, addRecentSearch, handleSelectProduct]);

  const handleTermClick = (term) => {
    setQuery(term);
    if (inputRef.current) inputRef.current.focus();
  };

  // Helper to render star ratings
  const renderStars = (rating = 0) => {
    const stars = [];
    const filledStars = Math.floor(rating);
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Star
          key={i}
          className={`w-3 h-3 ${
            i <= filledStars ? 'text-[#facc15] fill-[#facc15]' : 'text-gray-200'
          }`}
        />
      );
    }
    return stars;
  };

  if (!isSearchOpen) return null;

  const showRecentAndPopular = query.trim().length < 2;
  const showNoResults = query.trim().length >= 2 && !loading && results.length === 0;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Search Products"
    >
      {/* Backdrop */}
      <div
        ref={backdropRef}
        onClick={handleClose}
        className="fixed inset-0 bg-black/50 opacity-0"
      />

      {/* Drawer panel */}
      <div
        ref={drawerRef}
        className="relative w-full max-w-[420px] bg-white h-full shadow-2xl flex flex-col translate-x-full z-10"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-150">
          <h2 className="text-lg font-bold text-gray-900">Search Catalog</h2>
          <button
            onClick={handleClose}
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 transition-colors"
          >
            <span className="text-lg leading-none">&times;</span>
            <span>Close</span>
          </button>
        </div>

        {/* Input Bar */}
        <div className="px-6 py-4 bg-gray-50/50 border-b border-gray-150 relative flex items-center">
          <div className="relative w-full">
            <input
              ref={inputRef}
              type="text"
              placeholder="Search for products..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full h-11 pl-11 pr-11 bg-white border border-gray-300 focus:border-[#5b3d8e] focus:ring-1 focus:ring-[#5b3d8e] rounded-[30px] font-sans text-sm text-gray-900 placeholder-gray-400 outline-none transition-all"
            />
            <Search className="absolute left-4 top-3.5 w-4 h-4 text-gray-400" />
            
            {/* Loading Indicator or clear button */}
            <div className="absolute right-4 top-3.5 flex items-center gap-1.5">
              {loading ? (
                <Loader2 className="w-4 h-4 text-[#5b3d8e] animate-spin" />
              ) : query && (
                <button
                  onClick={() => setQuery('')}
                  className="text-gray-400 hover:text-gray-600 font-bold text-xs"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Body content */}
        <div ref={contentRef} className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* 1. Empty Input View: Popular & Recent Searches */}
          {showRecentAndPopular && (
            <>
              {recentSearches.length > 0 && (
                <div className="space-y-3">
                  <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Recent Searches</span>
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        onClick={() => handleTermClick(term)}
                        className="bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs px-3 py-1.5 rounded-[4px] transition-colors font-medium cursor-pointer"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-orange-500" />
                  <span>Popular Searches</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {POPULAR_SEARCHES.map((term) => (
                    <button
                      key={term}
                      onClick={() => handleTermClick(term)}
                      className="bg-purple-50/50 hover:bg-purple-50 text-[#5b3d8e] border border-purple-100 text-xs px-3 py-1.5 rounded-[4px] transition-colors font-semibold cursor-pointer"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* 2. No Results State */}
          {showNoResults && (
            <div className="py-12 flex flex-col items-center justify-center text-center gap-3">
              <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center border border-gray-150">
                <Search className="w-7 h-7 text-gray-400" />
              </div>
              <h3 className="font-bold text-gray-800 text-sm">No products found</h3>
              <p className="text-xs text-gray-500 leading-none">Try another keyword.</p>
            </div>
          )}

          {/* 3. Search Results */}
          {!showRecentAndPopular && !showNoResults && (
            <div className="space-y-4">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest block">
                Found {results.length} products
              </span>
              <div className="flex flex-col gap-2.5">
                {results.map((prod, idx) => {
                  const isHovered = activeIndex === idx;
                  return (
                    <div
                      key={prod.id}
                      onClick={() => handleSelectProduct(prod)}
                      className={`flex gap-3.5 items-center p-2 rounded-[8px] border transition-all cursor-pointer ${
                        isHovered
                          ? 'border-[#5b3d8e] bg-purple-50/30'
                          : 'border-gray-200/60 hover:border-gray-300 hover:bg-gray-50/40'
                      }`}
                    >
                      {/* Product Image */}
                      <div className="w-14 h-14 rounded-[4px] bg-gray-50 overflow-hidden border border-gray-150 flex-shrink-0 relative">
                        <img
                          src={prod.image}
                          alt={prod.name}
                          className="w-full h-full object-cover"
                        />
                        {prod.tag && (
                          <span className="absolute top-0.5 left-0.5 bg-red-500 text-white text-[8px] font-bold px-1 rounded-[1px]">
                            {prod.tag}
                          </span>
                        )}
                      </div>

                      {/* Info & Price */}
                      <div className="flex-1 min-w-0">
                        {prod.festival && (
                          <span className="text-[9px] font-bold text-[#c9a227] uppercase tracking-wide block mb-0.5">
                            {prod.festival}
                          </span>
                        )}
                        <h4 className="text-xs font-semibold text-gray-800 line-clamp-1 leading-tight mb-1">
                          {prod.name}
                        </h4>
                        
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {prod.salePrice ? (
                            <>
                              <span className="text-[10px] text-gray-400 line-through">
                                ₹{prod.price.toFixed(2)}
                              </span>
                              <span className="text-xs font-bold text-[#5b3d8e]">
                                ₹{prod.salePrice.toFixed(2)}
                              </span>
                            </>
                          ) : (
                            <span className="text-xs font-bold text-gray-800">
                              ₹{prod.price.toFixed(2)}
                            </span>
                          )}
                        </div>

                        {prod.rating > 0 && (
                          <div className="flex items-center gap-0.5 mt-1 select-none">
                            {renderStars(prod.rating)}
                          </div>
                        )}
                      </div>

                      <ChevronRight className={`w-4 h-4 shrink-0 transition-transform ${
                        isHovered ? 'text-[#5b3d8e] translate-x-0.5' : 'text-gray-300'
                      }`} />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
