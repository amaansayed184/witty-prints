import React, { useState, useEffect } from 'react';

export default function StickyPurchaseBar({
  product,
  selectedColor,
  onAddToCart,
  onBuyNow,
}) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Toggle sticky bar when scrolled past 500px
      if (window.scrollY > 500) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-zinc-200 shadow-[0_-5px_20px_rgba(0,0,0,0.06)] py-3.5 px-4 sm:px-6 transition-all duration-300 transform font-sans ${
        isVisible ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 pointer-events-none'
      }`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        
        {/* Left Side: Thumbnail, Title, Prices (hidden on extra small screens for more CTA button space) */}
        <div className="flex items-center gap-3 min-w-0 select-none">
          <img
            src={selectedColor.featuredImage}
            alt={product.title}
            className="w-10 h-10 sm:w-12 sm:h-12 object-contain bg-zinc-50 border border-zinc-200 rounded-lg shrink-0"
          />
          <div className="flex flex-col min-w-0">
            <h4 className="text-xs sm:text-sm font-semibold text-zinc-900 truncate max-w-[200px] sm:max-w-[320px]">
              {product.title}
            </h4>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xs sm:text-sm font-black text-[#5e4da1]">
                ₹{product.price.toFixed(2)}
              </span>
              <span className="text-[10px] sm:text-xs text-zinc-400 line-through">
                ₹{product.originalPrice.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* Right Side: CTA Action Buttons */}
        <div className="flex gap-2 items-center shrink-0 max-sm:flex-1">
          <button
            onClick={onAddToCart}
            className="px-4 h-12 bg-white border border-[#5e4da1] text-[#5e4da1] rounded-xl text-xs sm:text-md font-semibold hover:bg-[#5e4da1]/5 transition-colors cursor-pointer max-sm:flex-1"
          >
            Add to Cart
          </button>
          <button
            onClick={onBuyNow}
            className="px-5 h-12 bg-[#5e4da1] hover:bg-[#4d3d91] text-white rounded-xl text-xs sm:text-md font-semibold shadow-md shadow-[#5e4da1]/15 transition-all cursor-pointer max-sm:flex-1"
          >
            Buy Now
          </button>
        </div>

      </div>
    </div>
  );
}
