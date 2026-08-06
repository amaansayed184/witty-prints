import React, { useState, useEffect } from 'react';
import { ProductCard, SectionTitle, Container } from '../../../shared/components';
import productService from '../../../../services/product.service';
import { useNavigationStore } from '../../../shared/store/navigationStore';

export default function FeaturedProducts() {
  const { setCartOpen } = useNavigationStore();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    productService.getAllProducts({ limit: 4 })
      .then(res => {
        setProducts(res.products);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to load featured products', err);
        setError(err);
        setLoading(false);
      });
  }, []);

  const handleAddToCart = () => {
    setCartOpen(true);
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-zinc-500 font-sans">
        Loading featured products...
      </div>
    );
  }

  if (error || products.length === 0) {
    return null; // hide section if no products or failed
  }

  return (
    <section className="py-8" aria-label="Featured Products Collection">
      <Container className="space-y-8" clean>
        <SectionTitle 
          title="New Personalized Prints" 
          subtitle="Featured Catalog"
          accent
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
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
