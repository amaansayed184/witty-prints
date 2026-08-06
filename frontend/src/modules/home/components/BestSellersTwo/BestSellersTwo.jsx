import React, { useState, useEffect } from 'react';
import { ProductCard, Container } from '../../../shared/components';
import productService from '../../../../services/product.service';
import { useNavigationStore } from '../../../shared/store/navigationStore';
import { shuffle } from '../../../shared/utils/shuffle';

export default function BestSellersTwo() {
  const { setCartOpen } = useNavigationStore();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // No real "best seller" sales-data concept exists yet — this is a
    // curated/randomized selection for now (per the homepage rebuild
    // scope), not a fabricated "newest 4" claiming to be popularity-ranked.
    // Pulls a decent-sized pool so the sample isn't limited to the newest
    // handful, then picks 4 at random — refreshes on every page load.
    productService.getAllProducts({ limit: 100 })
      .then(res => {
        setProducts(shuffle(res.products).slice(0, 4));
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to load best sellers two products', err);
        setLoading(false);
      });
  }, []);

  const handleAddToCart = () => {
    setCartOpen(true);
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-zinc-500 font-sans">
        Loading best sellers...
      </div>
    );
  }

  if (products.length === 0) {
    return null;
  }

  return (
    <section className="pt-8 pb-10 bg-white" aria-label="Best Sellers Collection Part Two">
      <Container className="space-y-6" clean>
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="font-sans font-bold text-2xl sm:text-3xl text-zinc-900 leading-tight">
            Best Sellers
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 max-w-7xl mx-auto px-4 sm:px-6">
          {products.map((prod) => (
            <ProductCard 
              key={prod.id} 
              product={prod}
              onAddToCart={handleAddToCart}
            />
          ))}
        </div>
      </Container>
    </section>
  );
}
