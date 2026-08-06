import React, { useState, useEffect } from 'react';
import TrendingProducts from '../TrendingProducts/TrendingProducts';
import { getRecentlyViewed } from '../../../shared/utils/recentlyViewed';

/**
 * Real "Recently Viewed" — backed by actual browsing history
 * (see recentlyViewed.js), not a relabeled generic products query.
 * Renders nothing for a first-time visitor with no view history yet.
 */
export default function RecentlyViewedSection({ excludeId = null, useSlider = true }) {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    setProducts(getRecentlyViewed(excludeId));
  }, [excludeId]);

  if (products.length === 0) return null;

  return <TrendingProducts title="Recently Viewed" useSlider={useSlider} products={products} />;
}
