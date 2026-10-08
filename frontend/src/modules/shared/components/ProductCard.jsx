import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Search, GitCompare, Heart, Star } from 'lucide-react';
import { useNavigationStore } from '../store/navigationStore';
import { useFestivalBadge } from '../../../festival/festivalContext';

// A second "hover" photo is only ever shown by a pointer that can hover, so
// touch devices never download it (it would double the card's image requests).
const CAN_HOVER = typeof window === 'undefined' || !window.matchMedia || window.matchMedia('(hover: hover)').matches;

export default function ProductCard({
  product,
  className = '',
}) {
  const { addToCart, toggleWishlist, wishlist } = useNavigationStore();
  const isWishlisted = wishlist.includes(product.id);
  const festivalBadge = useFestivalBadge(product);

  const handleAddToCart = (e) => {
    e.preventDefault();
    addToCart(product);
  };

  const handleToggleWishlist = (e) => {
    e.preventDefault();
    toggleWishlist(product.id);
  };

  const { id, name, price, salePrice, image, tag, rating = 0, slug } = product;
  const hoverImage = CAN_HOVER ? product.hoverImage : undefined;

  // Render Star Rating
  const renderStars = () => {
    const stars = [];
    const filledStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;

    for (let i = 1; i <= 5; i++) {
      if (i <= filledStars) {
        stars.push(
          <Star key={i} className="w-3.5 h-3.5 text-[#facc15] fill-[#facc15]" />
        );
      } else if (i === filledStars + 1 && hasHalfStar) {
        // Render half filled star
        stars.push(
          <div key={i} className="relative flex items-center justify-center">
            <Star className="w-3.5 h-3.5 text-zinc-300" />
            <div className="absolute inset-y-0 left-0 overflow-hidden w-[50%] flex items-center">
              <Star className="w-3.5 h-3.5 text-[#facc15] fill-[#facc15]" />
            </div>
          </div>
        );
      } else {
        stars.push(
          <Star key={i} className="w-3.5 h-3.5 text-zinc-300" />
        );
      }
    }
    return stars;
  };

  return (
    <div 
      className={`group bg-white border border-zinc-200/60 rounded-[16px] shadow-sm hover:shadow-md active:scale-[0.985] transition-all duration-300 flex flex-col relative overflow-hidden select-none ${className}`}
    >
      {/* Product Image Section */}
      <div className="w-full aspect-square relative overflow-hidden bg-[#eaeaea] flex items-center justify-center rounded-t-[16px]">
        {festivalBadge && <span className="fest-badge fest-badge-corner">{festivalBadge}</span>}
        <Link to={`/products/${slug || id}`} className="w-full h-full flex items-center justify-center">
          <div className="relative w-full h-full">
            <img 
              src={image} 
              alt={name} 
              className={`w-full h-full object-cover transition-all duration-500 ${
                hoverImage ? 'group-hover:opacity-0' : 'group-hover:scale-105'
              }`}
              loading="lazy"
              decoding="async"
            />
            {hoverImage && (
              <img 
                src={hoverImage} 
                alt={`${name} Hover`} 
                className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-all duration-500"
                loading="lazy"
                decoding="async"
              />
            )}
          </div>
        </Link>

        {/* Promotion / Highlight Tag */}
        {tag && (
          <span 
            className="absolute top-3 left-3 bg-[#5e72a6] text-white text-[11px] font-bold px-2 py-0.5 rounded-[4px] shadow-xs select-none"
          >
            {tag}
          </span>
        )}

        {/* Desktop: Quick Actions Hover Vertical Panel */}
        <div className="hidden sm:flex flex-col gap-2 bg-white py-2.5 px-1.5 rounded-[10px] shadow-md absolute right-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-x-2 group-hover:translate-x-0 z-10">
          {/* Add to Cart */}
          <button
            onClick={handleAddToCart}
            className="w-8 h-8 rounded-full bg-white flex items-center justify-center hover:bg-zinc-50 border border-zinc-100/55 transition-colors cursor-pointer text-zinc-750 hover:text-brand-600"
            aria-label="Add to cart"
          >
            <ShoppingCart className="w-4 h-4" />
          </button>
          
          {/* Quick View */}
          <Link
            to={`/products/${slug || id}`}
            className="w-8 h-8 rounded-full bg-white flex items-center justify-center hover:bg-zinc-50 border border-zinc-100/55 transition-colors cursor-pointer text-zinc-750 hover:text-brand-600"
            aria-label="Quick view"
          >
            <Search className="w-4 h-4" />
          </Link>
          
          {/* Compare */}
          <button
            className="w-8 h-8 rounded-full bg-white flex items-center justify-center hover:bg-zinc-50 border border-zinc-100/55 transition-colors cursor-pointer text-zinc-750 hover:text-brand-600"
            aria-label="Compare product"
          >
            <GitCompare className="w-4 h-4" />
          </button>
          
          {/* Wishlist */}
          <button
            onClick={handleToggleWishlist}
            className="w-8 h-8 rounded-full bg-white flex items-center justify-center hover:bg-zinc-50 border border-zinc-100/55 transition-colors cursor-pointer text-zinc-750 hover:text-brand-600"
            aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          >
            <Heart className={`w-4 h-4 ${isWishlisted ? 'text-red-500 fill-red-500' : 'text-zinc-750'}`} />
          </button>
        </div>

        {/* Mobile: Grouped Cart (top) & Heart (bottom) inside a vertical pill container at top-right */}
        <div className="sm:hidden absolute top-3 right-3 bg-white rounded-[20px] shadow-md border border-zinc-200/50 flex flex-col items-center py-1 px-1 z-10 gap-0.5">
          <button
            onClick={handleAddToCart}
            className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-zinc-700 active:scale-90 transition-transform"
            aria-label="Add to cart"
          >
            <ShoppingCart className="w-[15px] h-[15px]" />
          </button>
          
          <div className="w-5 border-t border-zinc-150" />
          
          <button
            onClick={handleToggleWishlist}
            className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-zinc-700 active:scale-90 transition-transform"
            aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          >
            <Heart className={`w-[15px] h-[15px] ${isWishlisted ? 'text-red-500 fill-red-500' : ''}`} />
          </button>
        </div>
      </div>

      {/* Product Details Section */}
      <div className="p-4 flex flex-col justify-between flex-1">
        <div>
          {/* Title */}
          <Link to={`/products/${slug || id}`} className="block">
            <h3 className="font-sans font-medium text-[14px] sm:text-[15px] text-zinc-800 line-clamp-2 leading-tight tracking-normal min-h-[38px] hover:text-brand-600 transition-colors">
              {name}
            </h3>
          </Link>

          {/* Rating */}
          <div className="flex items-center gap-0.5 mt-2">
            {renderStars()}
          </div>
        </div>

        {/* Pricing */}
        <div className="flex items-center gap-1.5 font-sans mt-3">
          {salePrice ? (
            <>
              <span className="text-zinc-450 line-through text-[13px] sm:text-[14px]">
                ₹{price.toFixed(2)}
              </span>
              <span className="text-[#5e4da1] font-bold text-[14px] sm:text-[15px] md:text-[16px]">
                ₹{salePrice.toFixed(2)}
              </span>
            </>
          ) : (
            <span className="text-[#5e4da1] font-bold text-[14px] sm:text-[15px] md:text-[16px]">
              ₹{price.toFixed(2)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
