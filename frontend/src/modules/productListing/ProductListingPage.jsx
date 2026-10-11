import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import FestivalDecor from '../../festival/FestivalDecor';

import ShopByProduct from './components/ShopByProduct';
import ThemeSubGallery from './components/ThemeSubGallery';
import { SUB_GALLERIES } from './components/subGalleries';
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
    bannerImage: '/shop by product/bakra-eid-v2.webp',
    productLabel: 'Bakra Eid Outfits',
    stockCount: 21,
  },
  ramadan: {
    heading: 'Ramadan Eid Baby Outfits Shop By Product',
    bannerImage: '/shop by product/ramadan-eid-v2.webp',
    productLabel: 'Ramadan Eid Outfits',
    stockCount: 19,
  },
  navratri: {
    heading: 'Navratri Baby Outfits Shop By Product',
    bannerImage: '/shop by product/Navratri-1536x683.jpg',
    productLabel: 'Navratri Outfits',
    stockCount: 22,
  },
  'ganesh-chaturthi': {
    heading: 'Ganesh Chaturthi Baby Outfits Shop By Product',
    bannerImage: '/shop by product/ganesh chaturthi.jpg',
    productLabel: 'Ganesh Chaturthi Outfits',
    stockCount: 20,
  },
  'raksha-bandhan': {
    heading: 'Raksha Bandhan Baby Outfits Shop By Product',
    bannerImage: '/shop by product/raksha bandhan.png',
    productLabel: 'Raksha Bandhan Outfits',
    stockCount: 28,
  },
  'milad-un-nabi': {
    heading: 'Milad-un-Nabi Baby Outfits Shop By Product',
    bannerImage: '/shop by product/Milad-un-nabi.png',
    productLabel: 'Milad-un-Nabi Outfits',
    stockCount: 28,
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
  navratri: 'navratri',
  'ganesh-chaturthi': 'ganesh chaturthi',
  'raksha-bandhan': 'raksha bandhan',
  'milad-un-nabi': 'milad un nabi',
};

const PRODUCT_TYPES = [
  { id: 'onesie', label: 'Onesie', slug: 'onesie', file: 'newonesie.png' },
  { id: 'romper', label: 'Romper', slug: 'romper', file: 'newromper.png' },
  { id: 'sleep-suit', label: 'Sleep Suit', slug: 'sleep-suit', file: 'newsleepsuit.png' },
  { id: 't-shirt', label: 'Tshirt', slug: 't-shirt', file: 'newtshirt.png' },
];

// Occasions whose thumbnail folder doesn't have every PRODUCT_TYPES icon —
// Navratri's content has no Sleep Suit category at all (confirmed against
// both content/Navratri/ and public/thumnails for shop by product/navratri/,
// neither has one), so showing that tile would just 404.
const OCCASION_MISSING_CATEGORIES = {
  navratri: ['sleep-suit'],
};

// Generic fallback for festivals without dedicated local product-type photos.
const GENERIC_CATEGORY_SLIDES = [
  { id: 'onesie', label: 'Onesie', image: '/home page shop by category/Onesie-3-300x300.webp', slug: 'onesie' },
  { id: 'romper', label: 'Romper', image: '/home page shop by category/Romper-2-1-300x300.webp', slug: 'romper' },
  { id: 'sleep-suit', label: 'Sleep Suit', image: '/home page shop by category/Sleep-Suit-2-300x300.webp', slug: 'sleep-suit' },
  { id: 't-shirt', label: 'Tshirt', image: '/home page shop by category/T-Shirt-2-300x300.webp', slug: 't-shirt' },
];

function getCategorySlides(occasionSlug) {
  const folder = OCCASION_THUMB_FOLDERS[occasionSlug];
  if (!folder) return GENERIC_CATEGORY_SLIDES;
  const missing = OCCASION_MISSING_CATEGORIES[occasionSlug] || [];
  return PRODUCT_TYPES.filter((type) => !missing.includes(type.slug)).map((type) => ({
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
  navratri: 'Navratri',
  'ganesh-chaturthi': 'Ganesh Chaturthi',
  'raksha-bandhan': 'Raksha Bandhan',
  'milad-un-nabi': 'Milad-un-Nabi',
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
  // Cursor-based pagination (see backend api.js's fetchProductPage) has no
  // cheap "total page count" — only "here's a cursor for the next page".
  // pageIndex (0-based) tracks how far we've browsed forward; cursorStack[i]
  // holds the cursor that was resolved for reaching page i+2, so Previous
  // can re-fetch an already-known page instead of needing a page number.
  const [pageIndex, setPageIndex] = useState(0);
  const [cursorStack, setCursorStack] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  // Once we've actually walked off the end and bounced back (see
  // fetchNonEmptyPage below), remember which page that was. Bouncing back
  // re-fetches that page directly, which on its own always reports
  // hasMore:true again (a direct fetch of the real last page can't tell the
  // difference from a DynamoDB cursor alone — that's exactly why walking
  // forward was needed to find out) — this is what keeps the Next button
  // correctly hidden despite that re-fetch re-raising hasMore.
  const [confirmedLastPageIndex, setConfirmedLastPageIndex] = useState(null);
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
    'janmashtami', 'independence-day', 'new-year', 'fathers-day', 'bakrid', 'milad-un-nabi'
  ]);

  // Reset pagination when URL slugs change
  useEffect(() => {
    setPageIndex(0);
    setCursorStack([]);
    setConfirmedLastPageIndex(null);
  }, [categorySlug, subcategorySlug, slug]);

  const goToNextPage = () => setPageIndex((i) => i + 1);
  const goToPreviousPage = () => setPageIndex((i) => Math.max(0, i - 1));

  // Themes with a curated sub-gallery (see SUB_GALLERIES in ThemeSubGallery)
  // have no products of their own - visiting the theme shows a grid of
  // tiles instead, each drilling into its own subcategory route. Skip the
  // normal fetch entirely for that top-level view.
  const isSubGalleryRoot = !!SUB_GALLERIES[categorySlug] && !subcategorySlug;

  useEffect(() => {
    if (isSubGalleryRoot) {
      setLoading(false);
      setProductsList([]);
      return;
    }

    setLoading(true);
    setError(null);

    let fetchAction;

    setGroupedView(false);

    if (subcategorySlug && categorySlug) {
      // e.g. /categories/relationship/onesie  or  /categories/relationship/romper
      // The only genuinely-paginated view on this page — real DynamoDB
      // cursor pagination, see backend api.js's fetchProductPage. pageIndex
      // 0 = first page (no cursor); beyond that, cursorStack[pageIndex - 1]
      // holds the cursor resolved the last time we moved forward past it.
      const isFest = FESTIVAL_SLUGS.has(categorySlug.toLowerCase());
      const { categorySlug: normCat, search: catSearch } = getCategoryOptions(subcategorySlug);
      const activeCursor = pageIndex === 0 ? undefined : cursorStack[pageIndex - 1];
      const buildParams = (cursor) => ({
        categorySlug: normCat,
        ...(catSearch ? { search: catSearch } : {}),
        cursor,
        limit: 8,
        ...(isFest ? { festivalSlug: categorySlug } : {}),
      });

      // A cursor page's `hasMore` reflects "DynamoDB hasn't finished
      // scanning the table yet", not "more matches exist for this filter" —
      // the backend bounds a single request's raw-item scan (see
      // fetchProductPage's 25-batch cap), so a narrow category+festival
      // filter positioned early in table order can still report hasMore
      // after its real last page. Rather than show a dead-end empty grid
      // with a Next button that goes nowhere, keep advancing through empty
      // results here until real products turn up or hasMore genuinely goes
      // false — capped so a truly pathological case can't hang the page.
      const fetchNonEmptyPage = async (cursor, attemptsLeft) => {
        const res = await productService.getAllProducts(buildParams(cursor));
        if (res.products.length === 0 && res.pagination.hasMore && attemptsLeft > 0) {
          return fetchNonEmptyPage(res.pagination.nextCursor, attemptsLeft - 1);
        }
        return res;
      };

      fetchAction = fetchNonEmptyPage(activeCursor, 5)
        .then(res => {
          if (res.products.length === 0) {
            // Walked all the way off the end without finding another real
            // match (pageIndex was already advanced past the last real
            // page by the Next click that triggered this). Don't render an
            // empty grid for it — snap back to the last real page instead.
            setHasMore(false);
            setPageIndex(i => {
              const reverted = Math.max(0, i - 1);
              setConfirmedLastPageIndex(reverted);
              return reverted;
            });
            return null;
          }
          setHasMore(!!res.pagination.hasMore);
          if (res.pagination.nextCursor) {
            setCursorStack(prev => {
              const next = [...prev];
              next[pageIndex] = res.pagination.nextCursor;
              return next;
            });
          }
          return res.products;
        });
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
    } else {
      fetchAction = productService.getAllProducts({ limit: 100 }).then(res => res.products);
    }

    fetchAction
      .then(products => {
        // null is the "walked off the end, already snapping pageIndex back"
        // sentinel from the subcategory branch above — the reverted
        // pageIndex will trigger its own re-fetch, so leave the current
        // list alone rather than briefly flashing it empty.
        if (products === null) {
          setLoading(false);
          return;
        }
        setProductsList(products);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch listing products', err);
        setError(err);
        setLoading(false);
      });
  }, [categorySlug, subcategorySlug, slug, pageIndex, retryCount]);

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

  if (isSubGalleryRoot) {
    return <ThemeSubGallery themeSlug={categorySlug} />;
  }

  if (!loading && !error && productsList.length === 0) {
    return (
      <div className="min-h-[60vh] w-full flex flex-col items-center justify-center bg-white py-16 px-4 text-center font-sans">
        <div className="w-20 h-20 rounded-full bg-zinc-50 border border-zinc-100 flex items-center justify-center mb-6">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#a1a1aa" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
            <path d="M3 6h18" />
            <path d="M16 10a4 4 0 0 1-8 0" />
          </svg>
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-zinc-800 mb-2">
          No products in {festivalDisplayName(currentSlug)} yet
        </h2>
        <p className="text-zinc-500 text-sm mb-8 max-w-md">
          0 products available in this collection right now. We're working on adding some — check back soon.
        </p>
        <Link
          to="/"
          className="px-6 py-3 bg-[#5b3d8e] text-white rounded-xl text-sm font-semibold hover:bg-[#4a3075] transition-colors"
        >
          Back to Home
        </Link>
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
          currentPage={pageIndex + 1}
          hasMore={hasMore && pageIndex !== confirmedLastPageIndex}
          hasPrevious={pageIndex > 0}
          onNextPage={goToNextPage}
          onPreviousPage={goToPreviousPage}
        />
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-hidden">
      {/* ── Hero Banner ─────────────────────────────── */}
      <div className="w-full relative overflow-hidden bg-[#f0e8f8] leading-none">
        <FestivalDecor slot="listing" />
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
