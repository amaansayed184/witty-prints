import React from 'react';
import ProductCard from '../../shared/components/ProductCard';
import { useNavigationStore } from '../../shared/store/navigationStore';

/**
 * BestSellersSection
 * Light-gray background section with centered heading
 * and a 4-column (desktop) / 2-column (mobile) product grid.
 */
export default function BestSellersSection({ products = [] }) {
  const { setCartOpen } = useNavigationStore();

  const handleAddToCart = () => {
    setCartOpen(true);
  };

  return (
    <section className="w-full bg-[#f5f5f5] py-12 pb-14 max-sm:py-8 max-sm:pb-10" aria-label="Best Sellers">
      <div className="max-w-[1280px] mx-auto px-6 max-sm:px-3">
        <h2 className="font-sans text-[22px] sm:text-[30px] font-extrabold text-[#1e1b24] text-center mb-8 tracking-tight max-sm:text-[20px] max-sm:mb-5">Best Sellers</h2>

        <div className="grid grid-cols-4 gap-5 max-lg:grid-cols-2 max-lg:gap-4 max-sm:grid-cols-2 max-sm:gap-2.5 max-[380px]:gap-2">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAddToCart={handleAddToCart}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
