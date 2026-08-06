import React from 'react';
import ProductCard from '../../shared/components/ProductCard';
import { useNavigationStore } from '../../shared/store/navigationStore';

export default function RelatedProducts({ products = [] }) {
  const { setCartOpen } = useNavigationStore();

  const handleAddToCart = () => {
    setCartOpen(true);
  };

  if (products.length === 0) return null;

  return (
    <section className="w-full bg-white mt-12 pb-8" aria-label="Related Products">
      <div className="max-w-[1280px] mx-auto border-t border-zinc-200 pt-8">
        <h2 className="font-sans text-[26px] sm:text-[30px] font-extrabold text-[#1e1b24] text-center mb-8 tracking-tight">
          Related Products
        </h2>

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
