import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Star, X, ShoppingCart } from 'lucide-react';
import { useNavigationStore } from '../../shared/store/navigationStore';
import productService, { resolveUrl } from '../../../services/product.service';
import { wishlistAPI } from '../../../services/api';
import EmptyState from '../components/EmptyState';

function discountTag(basePrice, salePrice) {
  if (!basePrice || !salePrice || salePrice >= basePrice) return null;
  return `-${Math.round(((basePrice - salePrice) / basePrice) * 100)}%`;
}

export default function WishlistPage() {
  const { wishlist, isLoggedIn, removeFromWishlist, addToCart } = useNavigationStore();
  const [wishlistItems, setWishlistItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (wishlist.length === 0) {
      setWishlistItems([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    // Logged in: the backend's own wishlist records are authoritative and
    // already scoped to this user, so this is correct no matter how large
    // the catalog gets. Fetching all products and filtering client-side
    // (the guest fallback below) silently drops anything outside whatever
    // page size is requested — that's exactly what broke this for a
    // 600+ product catalog: the count was right, the list was empty.
    if (isLoggedIn) {
      wishlistAPI.getWishlist()
        .then(res => {
          const items = (res.items || []).map(w => ({
            id: w.productId,
            slug: w.slug,
            name: w.name,
            price: w.basePrice,
            salePrice: w.salePrice,
            image: resolveUrl(w.featuredImage || ''),
            rating: w.rating || 0,
            tag: discountTag(w.basePrice, w.salePrice),
          }));
          setWishlistItems(items);
          setLoading(false);
        })
        .catch(err => {
          console.error('Failed to load wishlist items from API', err);
          setLoading(false);
        });
      return;
    }

    // Guest: no backend record to read yet, so fall back to matching
    // against the catalog client-side. limit is generous (well above the
    // current catalog size) rather than the old 100-item cap, but this
    // path is still inherently best-effort until login syncs it for real.
    productService.getAllProducts({ limit: 1000 })
      .then(res => {
        const items = res.products.filter(p => wishlist.includes(p.id));
        setWishlistItems(items);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to load wishlist items from API', err);
        setLoading(false);
      });
  }, [wishlist, isLoggedIn]);

  if (loading) {
    return (
      <div className="py-12 text-center text-zinc-500 font-sans">
        Loading wishlist items...
      </div>
    );
  }

  if (wishlistItems.length === 0) {
    return (
      <EmptyState
        message="Your wishlist is empty."
        buttonLabel="Browse Products"
        buttonTo="/categories"
      />
    );
  }

  // Helper to render star ratings
  const renderStars = (rating = 0) => {
    const stars = [];
    const filledStars = Math.floor(rating);
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Star
          key={i}
          className={`w-3.5 h-3.5 ${
            i <= filledStars ? 'text-[#facc15] fill-[#facc15]' : 'text-gray-200'
          }`}
        />
      );
    }
    return stars;
  };

  return (
    <div className="w-full">
      <h2 className="text-xl font-bold text-gray-900 mb-6 uppercase tracking-wide">
        Your Products Wishlist
      </h2>

      {/* ── Desktop View (Table) ────────────────────────────────────────── */}
      <div className="hidden md:block overflow-x-auto border border-gray-200 rounded-[6px]">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-600 uppercase tracking-wider">
              <th className="py-3.5 px-4 w-12"></th>
              <th className="py-3.5 px-4 w-20"></th>
              <th className="py-3.5 px-4">Product Name</th>
              <th className="py-3.5 px-4 w-32">Unit Price</th>
              <th className="py-3.5 px-4 w-32">Stock Status</th>
              <th className="py-3.5 px-4 w-40 text-right"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {wishlistItems.map((item) => (
              <tr key={item.id} className="hover:bg-gray-50/50 transition-colors group">
                {/* Remove */}
                <td className="py-4 px-4">
                  <button
                    onClick={() => removeFromWishlist(item.id)}
                    className="w-7 h-7 rounded-full bg-gray-50 hover:bg-red-50 text-gray-400 hover:text-red-500 flex items-center justify-center transition-colors"
                    aria-label="Remove item"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </td>

                {/* Image + Discount Badge */}
                <td className="py-4 px-4">
                  <div className="relative w-16 h-16 rounded-[4px] border border-gray-100 overflow-hidden bg-gray-50 flex items-center justify-center shrink-0">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                    {item.tag && (
                      <span className="absolute top-1 left-1 bg-red-500 text-white text-[9px] font-bold px-1 rounded-[2px] shadow-xs">
                        {item.tag}
                      </span>
                    )}
                  </div>
                </td>

                {/* Name & Stars */}
                <td className="py-4 px-4">
                  <Link
                    to={`/products/${item.slug || item.id}`}
                    className="font-medium text-sm text-gray-800 hover:text-[#5b3d8e] transition-colors line-clamp-2 leading-tight"
                  >
                    {item.name}
                  </Link>
                  <div className="flex items-center gap-0.5 mt-1.5">
                    {renderStars(item.rating)}
                  </div>
                </td>

                {/* Prices */}
                <td className="py-4 px-4">
                  <div className="flex flex-col">
                    {item.salePrice ? (
                      <>
                        <span className="text-xs text-gray-400 line-through">
                          ₹{item.price.toFixed(2)}
                        </span>
                        <span className="text-sm font-bold text-[#5b3d8e]">
                          ₹{item.salePrice.toFixed(2)}
                        </span>
                      </>
                    ) : (
                      <span className="text-sm font-bold text-gray-800">
                        ₹{item.price.toFixed(2)}
                      </span>
                    )}
                  </div>
                </td>

                {/* Stock status */}
                <td className="py-4 px-4">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-xs font-semibold bg-green-50 text-green-700 border border-green-100">
                    In Stock
                  </span>
                </td>

                {/* Action button */}
                <td className="py-4 px-4 text-right">
                  <button
                    onClick={() => addToCart(item)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#5b3d8e] hover:bg-[#4a3075] text-white text-xs font-semibold rounded-[4px] transition-colors duration-200"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>Add to Cart</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Mobile View (Cards) ────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 md:hidden">
        {wishlistItems.map((item) => (
          <div
            key={item.id}
            className="border border-gray-200 rounded-[8px] p-4 bg-white relative flex flex-col gap-3 shadow-xs"
          >
            {/* Remove button absolute top-right */}
            <button
              onClick={() => removeFromWishlist(item.id)}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-gray-50 hover:bg-red-50 text-gray-400 hover:text-red-500 flex items-center justify-center transition-colors"
              aria-label="Remove item"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex gap-4">
              {/* Product Image */}
              <div className="relative w-20 h-20 rounded-[6px] border border-gray-100 overflow-hidden bg-gray-50 flex items-center justify-center shrink-0">
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-full h-full object-cover"
                />
                {item.tag && (
                  <span className="absolute top-1 left-1 bg-red-500 text-white text-[9px] font-bold px-1 rounded-[2px] shadow-xs">
                    {item.tag}
                  </span>
                )}
              </div>

              {/* Product Info */}
              <div className="flex-1 min-w-0 pr-6">
                <Link
                  to={`/products/${item.slug || item.id}`}
                  className="font-semibold text-sm text-gray-800 hover:text-[#5b3d8e] transition-colors line-clamp-2 leading-tight"
                >
                  {item.name}
                </Link>
                <div className="flex items-center gap-0.5 mt-1.5">
                  {renderStars(item.rating)}
                </div>

                {/* Price block */}
                <div className="mt-2">
                  {item.salePrice ? (
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-xs text-gray-400 line-through">
                        ₹{item.price.toFixed(2)}
                      </span>
                      <span className="text-sm font-bold text-[#5b3d8e]">
                        ₹{item.salePrice.toFixed(2)}
                      </span>
                    </div>
                  ) : (
                    <span className="text-sm font-bold text-gray-800">
                      ₹{item.price.toFixed(2)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Stock status & CTA button */}
            <div className="flex items-center justify-between border-t border-gray-100 pt-3 mt-1">
              <span className="text-xs font-semibold text-green-700 bg-green-50 px-2 py-0.5 rounded-[4px] border border-green-100">
                In Stock
              </span>
              <button
                onClick={() => addToCart(item)}
                className="inline-flex items-center gap-1.5 px-4 h-9 bg-[#5b3d8e] hover:bg-[#4a3075] text-white text-xs font-semibold rounded-[4px] transition-colors duration-200"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Add to Cart</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
