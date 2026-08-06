import React, { useState, useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';

import ShopByProduct from './components/ShopByProduct';
import UrgencyBanner from './components/UrgencyBanner';
import BestSellersSection from './components/BestSellersSection';
import FestiveBundleOffers from './components/FestiveBundleOffers';
import FeaturedCollection from './components/FeaturedCollection';
import WhyParentsLoveUs from '../home/components/WhyParentsLoveUs/WhyParentsLoveUs';
import Testimonials from '../home/components/Testimonials/Testimonials';
import TrendingProducts from '../home/components/TrendingProducts/TrendingProducts';
import RecentlyViewedSection from '../home/components/RecentlyViewedSection/RecentlyViewedSection';
import productService, { getCategoryOptions } from '../../services/product.service';
import { shuffle } from '../shared/utils/shuffle';

// Slug → display label mapping
const FESTIVAL_META = {
  'mothers-day': {
    heading: "Mother's Day Baby Outfits Shop By Product",
    bannerImage: '/shop by product/mothers day.png',
    productLabel: "Mother's Day Outfits",
    stockCount: 17,
  },
  diwali: {
    heading: 'Diwali Baby Outfits Shop By Product',
    bannerImage: '/hero pics/Diwali-1536x683.jpg',
    productLabel: 'Diwali Outfits',
    stockCount: 23,
  },
  relationship: {
    heading: 'Relationship Baby Outfits Shop By Product',
    bannerImage: '/shop by product/relationship.png',
    productLabel: 'Relationship Outfits',
    stockCount: 28,
  },
  bakrid: {
    heading: 'Bakra Eid Baby Outfits Shop By Product',
    bannerImage: '/shop by product/bakra eid.png',
    productLabel: 'Bakra Eid Outfits',
    stockCount: 21,
  },
  ramadan: {
    heading: 'Ramadan Eid Baby Outfits Shop By Product',
    bannerImage: '/shop by product/ramdan eid.png',
    productLabel: 'Ramadan Eid Outfits',
    stockCount: 19,
  },
};

// Occasion slug → thumbnail subfolder name under
// `public/thumnails for shop by product/`. Only the 4 festivals with real
// per-occasion product photography have an entry here; every other slug
// falls back to GENERIC_CATEGORY_SLIDES (external placeholder images).
const OCCASION_THUMB_FOLDERS = {
  bakrid: 'bakra eid',
  ramadan: 'ramadan eid',
  'mothers-day': 'mothers day',
  relationship: 'relationship',
};

const PRODUCT_TYPES = [
  { id: 'onesie', label: 'Onesie', slug: 'onesie', file: 'newonesie.png' },
  { id: 'romper', label: 'Romper', slug: 'romper', file: 'newromper.png' },
  { id: 'sleep-suit', label: 'Sleep Suit', slug: 'sleep-suit', file: 'newsleepsuit.png' },
  { id: 't-shirt', label: 'Tshirt', slug: 't-shirt', file: 'newtshirt.png' },
];

// Generic fallback for festivals without dedicated local product-type photos.
const GENERIC_CATEGORY_SLIDES = [
  { id: 'onesie', label: 'Onesie', image: 'https://festival.wittyprints.in/wp-content/uploads/2025/08/Onesie-3.webp', slug: 'onesie' },
  { id: 'romper', label: 'Romper', image: 'https://festival.wittyprints.in/wp-content/uploads/2025/08/Romper-2-1.webp', slug: 'romper' },
  { id: 'sleep-suit', label: 'Sleep Suit', image: 'https://festival.wittyprints.in/wp-content/uploads/2025/08/Sleep-Suit-2.webp', slug: 'sleep-suit' },
  { id: 't-shirt', label: 'Tshirt', image: 'https://festival.wittyprints.in/wp-content/uploads/2025/08/T-Shirt-2.webp', slug: 't-shirt' },
];

function getCategorySlides(occasionSlug) {
  const folder = OCCASION_THUMB_FOLDERS[occasionSlug];
  if (!folder) return GENERIC_CATEGORY_SLIDES;
  return PRODUCT_TYPES.map((type) => ({
    id: type.id,
    label: type.label,
    slug: type.slug,
    image: `/thumnails for shop by product/${folder}/${type.file}`,
  }));
}

// Display label for a festival slug when grouping a category's products by
// festival (e.g. "All Rompers" grouped into "Relationship" / "Bakra Eid" /
// "Ramadan Eid" / "Mother's Day" sections). Falls back to a generic
// title-cased version of the slug for any festival not listed here.
const FESTIVAL_DISPLAY_NAMES = {
  relationship: 'Relationship',
  bakrid: 'Bakra Eid',
  ramadan: 'Ramadan Eid',
  'mothers-day': "Mother's Day",
};

function festivalDisplayName(slug) {
  if (!slug) return 'Other';
  return FESTIVAL_DISPLAY_NAMES[slug] || slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

// Groups a flat product list by festival, preserving first-seen festival
// order (rather than resorting alphabetically) so the grouping reads
// naturally regardless of API response order.
function groupByFestival(products) {
  const order = [];
  const groups = new Map();
  for (const p of products) {
    const key = p.festival || 'other';
    if (!groups.has(key)) { groups.set(key, []); order.push(key); }
    groups.get(key).push(p);
  }
  return order.map(key => ({ festival: key, label: festivalDisplayName(key), products: groups.get(key) }));
}

function getFestivalMeta(slug) {
  return (
    FESTIVAL_META[slug] || {
      heading: 'Shop By Product',
      bannerImage: '/hero pics/Navratri-1536x683.jpg',
      productLabel: 'Festival Outfits',
      stockCount: 17,
    }
  );
}

function formatTitle(categorySlug, subcategorySlug) {
  const formatWord = (word) => {
    if (!word) return '';
    return word
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  };

  const catName = formatWord(categorySlug);
  const subcatName = formatWord(subcategorySlug);

  if (subcatName && catName) {
    return `${subcatName} ${catName}`;
  }
  return catName || 'Products';
}

/**
 * ProductListingPage
 * Renders for /categories/* and /theme/* routes.
 * Integrates with the backend Product APIs.
 */
export default function ProductListingPage() {
  const { categorySlug, subcategorySlug, slug } = useParams();
  const [productsList, setProductsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [retryCount, setRetryCount] = useState(0);
  // True when browsing a real category (e.g. /categories/romper) across
  // every festival at once — the product grid renders as festival-grouped
  // sections instead of one flat grid in this case (Phase 5 spec: "All
  // Rompers... grouped correctly by festival").
  const [groupedView, setGroupedView] = useState(false);

  const isSubcategory = !!subcategorySlug;
  const currentSlug = subcategorySlug || categorySlug || slug || 'festival';
  const meta = getFestivalMeta(currentSlug);

  // Load the correct local banner image dynamically
  const heroBanner = meta.bannerImage || '/hero pics/Navratri-1536x683.jpg';

  // Set of known festival slugs
  const FESTIVAL_SLUGS = new Set([
    'relationship', 'diwali', 'ganesh-chaturthi', 'eid-al-fitr', 'mothers-day', 
    'navratri', 'birthday', 'raksha-bandhan', 'christmas', 'ramadan', 'eid', 
    'janmashtami', 'independence-day', 'new-year', 'fathers-day', 'bakrid'
  ]);

  // Reset page to 1 when URL slugs change
  useEffect(() => {
    setCurrentPage(1);
  }, [categorySlug, subcategorySlug, slug]);

  useEffect(() => {
    setLoading(true);
    setError(null);

    let fetchAction;

    setGroupedView(false);

    if (subcategorySlug && categorySlug) {
      // e.g. /categories/relationship/onesie  or  /categories/relationship/romper
      const isFest = FESTIVAL_SLUGS.has(categorySlug.toLowerCase());
      const { categorySlug: normCat, search: catSearch } = getCategoryOptions(subcategorySlug);
      if (isFest) {
        fetchAction = productService.getAllProducts({
          festivalSlug: categorySlug,
          categorySlug: normCat,
          ...(catSearch ? { search: catSearch } : {}),
          page: currentPage,
          limit: 8
        }).then(res => {
          setTotalPages(res.pagination.totalPages || 1);
          setTotalItems(res.pagination.totalItems || 0);
          return res.products;
        });
      } else {
        fetchAction = productService.getAllProducts({
          categorySlug: normCat,
          ...(catSearch ? { search: catSearch } : {}),
          page: currentPage,
          limit: 8
        }).then(res => {
          setTotalPages(res.pagination.totalPages || 1);
          setTotalItems(res.pagination.totalItems || 0);
          return res.products;
        });
      }
    } else if (categorySlug) {
      // e.g. /categories/relationship  or  /categories/romper
      const isFest = FESTIVAL_SLUGS.has(categorySlug.toLowerCase());
      if (isFest) {
        fetchAction = productService.getProductsByFestival(categorySlug);
      } else {
        // A real category browsed on its own (not scoped to one festival)
        // spans every festival that has that category — group the results
        // instead of showing one mixed flat grid.
        setGroupedView(true);
        const { categorySlug: normCat, search: catSearch } = getCategoryOptions(categorySlug);
        if (catSearch) {
          fetchAction = productService.getAllProducts({ categorySlug: normCat, search: catSearch, limit: 100 })
            .then(res => res.products);
        } else {
          fetchAction = productService.getProductsByCategory(normCat);
        }
      }
      setTotalPages(1);
    } else if (slug) {
      // e.g. /theme/relationship
      const isFest = FESTIVAL_SLUGS.has(slug.toLowerCase());
      if (isFest) {
        fetchAction = productService.getProductsByFestival(slug);
      } else {
        setGroupedView(true);
        const { categorySlug: normCat, search: catSearch } = getCategoryOptions(slug);
        if (catSearch) {
          fetchAction = productService.getAllProducts({ categorySlug: normCat, search: catSearch, limit: 100 })
            .then(res => res.products);
        } else {
          fetchAction = productService.getProductsByCategory(normCat);
        }
      }
      setTotalPages(1);
    } else {
      fetchAction = productService.getAllProducts({ limit: 100 }).then(res => res.products);
      setTotalPages(1);
    }

    fetchAction
      .then(products => {
        setProductsList(products);
        if (!isSubcategory) {
          setTotalItems(products.length);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch listing products', err);
        setError(err);
        setLoading(false);
      });
  }, [categorySlug, subcategorySlug, slug, currentPage, retryCount]);

  // Stable per productsList load — recomputing on every render (e.g. while
  // paginating elsewhere on the page) would visually reshuffle this section
  // for no reason.
  const bestSellersSample = useMemo(() => shuffle(productsList).slice(0, 4), [productsList]);

  if (loading) {
    return (
      <div className="min-h-[60vh] w-full flex items-center justify-center bg-white py-12 text-zinc-500 font-sans">
        Loading products list...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[60vh] w-full flex flex-col items-center justify-center bg-white py-12 space-y-4 font-sans">
        <h2 className="text-xl font-bold text-zinc-800">Couldn't load products</h2>
        <p className="text-zinc-500 text-sm">Something went wrong reaching the catalog. Please try again.</p>
        <button
          onClick={() => setRetryCount((c) => c + 1)}
          className="px-4 py-2 bg-[#5b3d8e] text-white rounded-xl text-sm font-semibold hover:bg-[#4a3075] transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  if (isSubcategory) {
    const subcatTitle = formatTitle(categorySlug, subcategorySlug);
    return (
      <div className="w-full overflow-x-hidden bg-white">
        <FeaturedCollection
          products={productsList}
          title={subcatTitle}
          isSubcategory={true}
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
        />
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-hidden">
      {/* ── Hero Banner ─────────────────────────────── */}
      <div className="w-full relative overflow-hidden bg-[#f0e8f8] leading-none">
        <img
          src={heroBanner}
          alt={meta.heading}
          className="w-full h-auto block object-cover"
          loading="eager"
        />
      </div>

      {/* ── Shop By Product Slider ───────────────────── */}
      <ShopByProduct heading={meta.heading} slides={getCategorySlides(currentSlug)} categorySlug={currentSlug} />

      {/* ── Urgency Banner ──────────────────────────── */}
      <UrgencyBanner
        stockCount={meta.stockCount}
        productLabel={meta.productLabel}
        initialSeconds={64660}
      />

      {/* ── Best Sellers ────────────────────────────── */}
      <BestSellersSection products={bestSellersSample} />

      {/* ── Festive Bundle Offers ───────────────────── */}
      <FestiveBundleOffers />

      {/* ── Featured Collection (main product grid) ───
          Grouped into one section per festival when browsing a real
          category across all festivals (e.g. /categories/romper); a
          single flat grid otherwise (already scoped to one festival). */}
      {groupedView ? (
        groupByFestival(productsList).map((group) => (
          <FeaturedCollection key={group.festival} products={group.products} title={group.label} />
        ))
      ) : (
        <FeaturedCollection products={productsList} />
      )}

      {/* ── Why Parents Love Us ──────────────────────── */}
      <div className="w-full">
        <WhyParentsLoveUs />
      </div>

      {/* ── Customer Reviews ─────────────────────────── */}
      <div className="w-full py-12">
        <Testimonials />
      </div>

      {/* ── Recently Viewed (real browsing history — hidden if empty) ── */}
      <div className="w-full">
        <RecentlyViewedSection />
      </div>

      {/* ── Trending ──────────────────────────────────── */}
      <div className="w-full pb-16">
        <TrendingProducts title="Trending" useSlider={true} />
      </div>
    </div>
  );
}
