const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
import apiRequest from './api';

const MEDIA_DOMAIN = BASE_URL.replace(/\/api\/v1\/?$/, '');

/**
 * Resolves a relative media path into a fully qualified absolute URL using the backend host.
 * @param {string} url - The URL or relative path.
 * @returns {string} Absolute media path.
 */
function resolveUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  const normalizedPath = url.startsWith('/') ? url : `/${url}`;
  return `${MEDIA_DOMAIN}${normalizedPath}`;
}

/**
 * Normalizes category slugs to match the backend catalog taxonomy.
 * Handles plural/hyphen aliases only — every category (including romper)
 * is its own real category in the rebuilt catalog now, matching the admin
 * panel's category dropdown ('onesie'/'romper'/'sleep-suit'/'tshirt').
 */
export function normalizeCategorySlug(cSlug) {
  if (!cSlug) return null;
  const normalized = cSlug.toLowerCase().trim();
  if (normalized === 't-shirt' || normalized === 't-shirts' || normalized === 'tshirt' || normalized === 'tshirts') {
    return 'tshirt';
  }
  if (normalized === 'onesies') {
    return 'onesie';
  }
  if (normalized === 'sleep-suits') {
    return 'sleep-suit';
  }
  if (normalized === 'rompers') {
    return 'romper';
  }
  return normalized;
}

/**
 * Returns the correct { categorySlug, search? } query options for a given UI slug.
 *
 * @param {string} cSlug - Raw slug from the URL.
 * @returns {{ categorySlug: string, search?: string }}
 */
export function getCategoryOptions(cSlug) {
  if (!cSlug) return { categorySlug: cSlug };
  return { categorySlug: normalizeCategorySlug(cSlug) };
}

/**
 * Maps backend product data models into frontend list card format.
 * Backend returns flat fields: name, basePrice, salePrice, etc.
 * @param {object} p - Backend product.
 * @returns {object} Frontend product list model.
 */
function mapProductListItem(p) {
  const basePrice = p.basePrice || 0;
  const salePrice = p.salePrice || null;

  // Extract first product image or use featuredImage
  let image = '';
  if (p.featuredImage) {
    image = resolveUrl(p.featuredImage);
  } else if (p.images && p.images.length > 0) {
    image = resolveUrl(p.images[0]);
  } else if (p.colors && typeof p.colors === 'object') {
    const firstColor = Object.values(p.colors)[0];
    image = firstColor?.featuredImage || '';
  }

  let hoverImage = null;
  if (p.images && p.images.length > 1) {
    hoverImage = resolveUrl(p.images[1]);
  }

  let tag = null;
  if (basePrice && salePrice && salePrice < basePrice) {
    const pct = Math.round(((basePrice - salePrice) / basePrice) * 100);
    tag = `-${pct}%`;
  }

  return {
    id: p.id || p.productId,
    name: p.name || p.title || '',
    price: basePrice,
    salePrice,
    image,
    hoverImage,
    tag,
    rating: p.rating || 0,
    description: p.shortDescription || '',
    slug: p.slug,
    festival: p.festival || null,
    category: p.category || null,
  };
}

/**
 * Maps backend product data models into frontend details page format.
 * Backend returns: { product: { name, slug, basePrice, salePrice, variants: [{color, images}], ... } }
 * @param {object} p - Backend product object.
 * @returns {object} Frontend product details model.
 */
function mapProductDetails(p) {
  const basePrice = p.basePrice || 0;
  const salePrice = p.salePrice || null;

  let discount = null;
  if (basePrice && salePrice && salePrice < basePrice) {
    const pct = Math.round(((basePrice - salePrice) / basePrice) * 100);
    discount = `${pct}% OFF`;
  }

  // Map variants from backend (array of { color, images, sku, stock }) into colors object
  const colors = {};
  if (p.variants && Array.isArray(p.variants)) {
    p.variants.forEach(v => {
      const colorSlug = (v.color || '').toLowerCase().replace(/\s+/g, '-');
      colors[colorSlug] = {
        name: v.color || 'Default',
        colorCode: v.colorCode || getColorCode(v.color || ''),
        featuredImage: v.images && v.images[0] ? resolveUrl(v.images[0]) : '',
        galleryImages: v.images ? v.images.map(img => resolveUrl(img)) : [],
      };
    });
  }

  // If product has colors as array (from CSV), build color entries with placeholder images
  if (Object.keys(colors).length === 0 && p.colors && Array.isArray(p.colors)) {
    p.colors.forEach(c => {
      const colorSlug = c.toLowerCase().replace(/\s+/g, '-');
      colors[colorSlug] = {
        name: c,
        colorCode: getColorCode(c),
        featuredImage: '',
        galleryImages: [],
      };
    });
  }

  // If colors is a string (from some CSV formats)
  if (Object.keys(colors).length === 0 && typeof p.colors === 'string') {
    const colorList = p.colors.split('|').map(c => c.trim()).filter(Boolean);
    colorList.forEach(c => {
      const colorSlug = c.toLowerCase().replace(/\s+/g, '-');
      colors[colorSlug] = {
        name: c,
        colorCode: getColorCode(c),
        featuredImage: '',
        galleryImages: [],
      };
    });
  }

  // Extract flat sizes list (from product fields or variants)
  const sizesSet = new Set();
  const defaultSizes = ['0-3 Months', '3-6 Months', '6-9 Months', '9-12 Months', '12-18 Months'];
  if (p.variants && Array.isArray(p.variants)) {
    p.variants.forEach(v => {
      if (v.sizes && Array.isArray(v.sizes)) {
        v.sizes.forEach(s => sizesSet.add(typeof s === 'string' ? s : (s.sizeName || s)));
      }
    });
  }
  if (sizesSet.size === 0 && Array.isArray(p.sizes)) p.sizes.forEach(s => sizesSet.add(s));
  const sizes = sizesSet.size > 0 ? Array.from(sizesSet) : defaultSizes;

  return {
    id: p.id || p.productId,
    slug: p.slug,
    title: p.name || p.title || '',
    category: p.category || '',
    subcategory: p.subCategory || p.category || '',
    description: p.longDescription || p.shortDescription || '',
    price: salePrice || basePrice,
    originalPrice: basePrice,
    discount,
    stock: p.stock || 50,
    rating: p.rating || 0,
    reviewsCount: p.reviewCount || 0,
    badges: p.tags || ['Best Seller', '100% Cotton', 'Customizable'],
    features: [
      { icon: 'cotton', title: '100% Organic Cotton', desc: 'Breathable, premium interlock fabric.' },
      { icon: 'skin', title: 'Infant Safe Inks', desc: 'Eco-friendly, chemical-free dyes.' },
      { icon: 'fit', title: 'Snap Closures', desc: 'YKK nickel-free snap buttons for easy diaper changes.' },
      { icon: 'wash', title: 'Washable & Durable', desc: 'No-crack, stretchable printing.' }
    ],
    deliveryInfo: {
      dispatchTime: 'Dispatched in 2-3 working days',
      shippingCost: 'Free delivery on prepaid orders above ₹999',
      shippingMethods: 'Bluedart, Delhivery, & Express carriers'
    },
    colors,
    sizes,
    specs: [
      { label: 'Material', value: '105% organic cotton interlock' },
      { label: 'Care Instructions', value: 'Machine wash warm, tumble dry low, do not iron on print' },
      { label: 'Closure', value: 'Snap buttons' },
      { label: 'Fit Type', value: 'Regular fit' },
      { label: 'Country of Origin', value: 'India' }
    ],
    personalization: p.personalization || []
  };
}

/**
 * Map common color names to hex codes for swatch display
 */
function getColorCode(colorName) {
  const map = {
    'black': '#000000',
    'white': '#FFFFFF',
    'cream': '#FFFDD0',
    'red': '#FF0000',
    'blue': '#0000FF',
    'sky blue': '#87CEEB',
    'pink': '#FFC0CB',
    'orange': '#FFA500',
    'green': '#008000',
    'yellow': '#FFFF00',
    'purple': '#800080',
    'gold': '#FFD700',
    'navy': '#000080',
    'grey': '#808080',
    'brown': '#A52A2A',
    'maroon': '#800000',
  };
  return map[colorName.toLowerCase().trim()] || '#CCCCCC';
}

/**
 * Product API Service.
 * Orchestrates calls to the backend REST endpoints and converts datasets to frontend UI formats.
 */
class ProductService {
  /**
   * Fetch all products matching options.
   * @param {object} [options={}] - Filters, search queries, pagination.
   * @returns {Promise<object>} Map containing products array and pagination.
   */
  async getAllProducts(options = {}) {
    const queryParams = new URLSearchParams();
    if (options.festivalSlug) queryParams.append('festivalSlug', options.festivalSlug);
    if (options.categorySlug) {
      const normalizedCat = normalizeCategorySlug(options.categorySlug);
      if (normalizedCat) queryParams.append('categorySlug', normalizedCat);
    }
    if (options.search) queryParams.append('search', options.search);
    if (options.sortBy) queryParams.append('sortBy', options.sortBy);
    if (options.page) queryParams.append('page', options.page.toString());
    if (options.cursor) queryParams.append('cursor', options.cursor);
    if (options.limit) queryParams.append('limit', options.limit.toString());

    const queryString = queryParams.toString();
    const endpoint = `/products${queryString ? `?${queryString}` : ''}`;

    const response = await apiRequest(endpoint);
    const products = response.products || [];
    return {
      products: products.map(p => mapProductListItem(p)),
      pagination: response.pagination || { total: products.length, page: 1, limit: 20, totalPages: 1 },
    };
  }

  /**
   * Fetch a single product by its database ID.
   * @param {string} id - Product ID.
   * @returns {Promise<object>} Formatted product details.
   */
  async getProductById(id) {
    const response = await apiRequest(`/products/id/${id}`);
    return mapProductDetails(response.product || response);
  }

  /**
   * Fetch a single product by its unique URL slug, falling back to an
   * ID lookup for callers that pass an ID where a slug is expected.
   * @param {string} slug - Product slug.
   * @returns {Promise<object>} Formatted product details.
   */
  async getProductBySlug(slug) {
    try {
      const response = await apiRequest(`/products/slug/${slug}`, { silent: true });
      return mapProductDetails(response.product || response);
    } catch {
      const response = await apiRequest(`/products/id/${slug}`);
      return mapProductDetails(response.product || response);
    }
  }

  /**
   * Fetch all products under a specific festival collection slug.
   * @param {string} festivalSlug - Festival slug.
   * @returns {Promise<Array<object>>} Formatted products array.
   */
  async getProductsByFestival(festivalSlug) {
    // Without an explicit limit this silently capped at the backend's
    // default of 20 — a real bug (not just "unpaginated"), since a
    // festival can have 100+ products and the caller here has no way to
    // page through the rest. 200 comfortably covers the current catalog
    // size (max 112 per festival/category); real pagination is a bigger,
    // separate DB-layer fix tracked in DATABASE.md.
    const response = await apiRequest(`/products/festival/${festivalSlug}?limit=200`);
    return (response.products || []).map(p => mapProductListItem(p));
  }

  /**
   * Fetch all products under a specific product category slug.
   * @param {string} categorySlug - Category slug.
   * @returns {Promise<Array<object>>} Formatted products array.
   */
  async getProductsByCategory(categorySlug) {
    const normalizedCat = normalizeCategorySlug(categorySlug);
    const response = await apiRequest(`/products/category/${normalizedCat}?limit=200`);
    return (response.products || []).map(p => mapProductListItem(p));
  }

  /**
   * Search products by keywords.
   * @param {string} query - Keyword query.
   * @returns {Promise<Array<object>>} Formatted products array.
   */
  /**
   * Fetch the real, admin-managed theme list ("Shop by Theme" on the homepage).
   * @returns {Promise<Array<{slug, name, image}>>}
   */
  async getThemes() {
    const response = await apiRequest('/themes');
    return (response.themes || []).map(t => ({
      slug: t.slug, name: t.name, image: resolveUrl(t.bannerImage || ''),
    }));
  }

  /**
   * Fetch the real category list ("Shop by Category" on the homepage).
   * @returns {Promise<Array<{slug, name, image, productCount}>>}
   */
  async getCategories() {
    const response = await apiRequest('/categories');
    return (response.categories || []).map(c => ({
      slug: c.slug, name: c.name, image: resolveUrl(c.image || ''), productCount: c.productCount || 0,
    }));
  }

  async searchProducts(query) {
    // The real, working search endpoint is GET /search (handleSearch in
    // api.js) — /products/search doesn't exist as a route at all (it falls
    // through to the single-product-by-id handler, which 404s on the
    // literal string "search", silently swallowed into an empty result by
    // the caller). This was never noticed because nothing surfaced the error.
    const response = await apiRequest(`/search?q=${encodeURIComponent(query)}`);
    return (response.products || []).map(p => mapProductListItem(p));
  }
}

export default new ProductService();
export { resolveUrl };
