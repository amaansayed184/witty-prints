import React, { useRef, useState, useEffect } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation } from 'swiper/modules';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ProductCard, Container } from '../../../shared/components';
import productService from '../../../../services/product.service';
import { useNavigationStore } from '../../../shared/store/navigationStore';

import 'swiper/css';
import 'swiper/css/navigation';

export default function TrendingProducts({
  title = "Best Sellers",
  useSlider = false,
  // When supplied, renders these products directly instead of self-fetching
  // "trending" — used for the real Recently Viewed section, which reads
  // from local browsing history rather than a generic products query.
  products: providedProducts = null,
}) {
  const { setCartOpen } = useNavigationStore();
  const swiperRef = useRef(null);
  const [fetchedProducts, setFetchedProducts] = useState([]);
  const [loading, setLoading] = useState(providedProducts === null);

  useEffect(() => {
    if (providedProducts !== null) return;
    productService.getAllProducts({ limit: 5 })
      .then(res => {
        setFetchedProducts(res.products);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to load trending products', err);
        setLoading(false);
      });
  }, [providedProducts]);

  const products = providedProducts !== null ? providedProducts : fetchedProducts;

  const handleAddToCart = () => {
    setCartOpen(true);
  };

  const handlePrev = () => {
    if (swiperRef.current && swiperRef.current.swiper) {
      swiperRef.current.swiper.slidePrev();
    }
  };

  const handleNext = () => {
    if (swiperRef.current && swiperRef.current.swiper) {
      swiperRef.current.swiper.slideNext();
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-zinc-500 font-sans">
        Loading products...
      </div>
    );
  }

  if (products.length === 0) {
    return null;
  }

  return (
    <section className="pt-8 pb-10 bg-white" aria-label="Trending Products Collection">
      <Container className="space-y-6" clean>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between">
          <h2 className="font-sans font-bold text-2xl sm:text-3xl text-zinc-900 leading-tight">
            {title}
          </h2>
          
          {useSlider && (
            <div className="flex gap-2">
              <button 
                onClick={handlePrev}
                className="w-8 h-8 rounded-full bg-white shadow-sm border border-zinc-200 flex items-center justify-center text-zinc-600 hover:bg-zinc-50 transition-colors"
                aria-label="Previous slide"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button 
                onClick={handleNext}
                className="w-8 h-8 rounded-full bg-white shadow-sm border border-zinc-200 flex items-center justify-center text-zinc-650 hover:bg-zinc-50 transition-colors"
                aria-label="Next slide"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {useSlider ? (
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
            <Swiper
              ref={swiperRef}
              modules={[Autoplay, Navigation]}
              loop={products.length >= 4}
              speed={600}
              autoplay={{
                delay: 4000,
                disableOnInteraction: false,
              }}
              slidesPerView={2}
              spaceBetween={12}
              breakpoints={{
                768: {
                  slidesPerView: 3,
                  spaceBetween: 16,
                },
                1024: {
                  slidesPerView: 4,
                  spaceBetween: 20,
                }
              }}
              className="py-1"
            >
              {products.map((prod) => (
                <SwiperSlide key={prod.id}>
                  <div className="h-full">
                    <ProductCard 
                      product={prod}
                      onAddToCart={handleAddToCart}
                    />
                  </div>
                </SwiperSlide>
              ))}
            </Swiper>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 md:gap-5 max-w-7xl mx-auto px-4 sm:px-6">
            {products.map((prod) => (
              <ProductCard 
                key={prod.id} 
                product={prod}
                onAddToCart={handleAddToCart}
              />
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}
