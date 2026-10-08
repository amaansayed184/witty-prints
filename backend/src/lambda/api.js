const fs = require('fs');
const path = require('path');
const { getItem, putItem, deleteItem, updateItem, incrementItem, queryByPK, queryGSI1, queryGSI1Page, queryGSI2, queryGSI3, queryGSI3Exact, MAIN_TABLE, CART_TABLE } = require('./query');
const { getUserId, requireAdmin } = require('./authz');
const razorpay = require('./razorpay');
const { sendOrderConfirmationEmail } = require('./email');
const addressService = require('./domain/addressService');
const { parseBody, pickProfileUpdate } = require('./domain/fieldAllowlist');
const customerService = require('./domain/customerService');
const accountStatusService = require('./domain/accountStatusService');
const festival = require('./festival');
const { S3Client, PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

const s3 = new S3Client({ region: process.env.AWS_REGION });
const CUSTOMER_UPLOADS_BUCKET = process.env.CUSTOMER_UPLOADS_BUCKET;

// ── Delegate handlers from separate Lambda files ──
const { handler: authHandler } = require('./auth');
const { handler: imageUploadHandler } = require('./imageUpload');
const { handler: bulkUploadHandler } = require('./bulkUpload');

// ── Response helpers ──
const { resolveOrigin } = require('./cors');

// Reassigned per-invocation at the top of exports.handler — respond()/error()
// below close over this binding, so every response in a given invocation
// picks up that invocation's resolved origin. See cors.js for why a single
// static origin is no longer enough.
let headers = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': process.env.SITE_URL,
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
};

const respond = (statusCode, body) => ({
  statusCode,
  headers,
  body: JSON.stringify(body),
});

const error = (statusCode, message) => respond(statusCode, { error: message });

// ═══════════════════════════════════════════════════════════════
// WALLET / REWARDS HELPERS
// ═══════════════════════════════════════════════════════════════

const REWARD_POINTS_PER_RUPEE = 1;   // 1 point per ₹1 spent
const WALLET_MAX_PERCENTAGE = 20;     // Max 20% of order can be paid with wallet

// Whole-module kill switch (see ROADMAP_MVP.md A.7 / SECURITY.md) — the
// existing redemption path has an unresolved double-spend race, so the
// entire module (earning + redemption + account balance exposure) is
// switched off for the MVP launch rather than surgically disabling just
// the risky part. Must match the frontend's VITE_WALLET_ENABLED.
const WALLET_ENABLED = process.env.WALLET_ENABLED === 'true';

async function getWallet(userId) {
  const wallet = await getItem(MAIN_TABLE, { PK: `WALLET#${userId}`, SK: 'META' });
  return wallet || { balance: 0, lifetimeEarned: 0 };
}

async function addWalletTransaction(userId, amount, type, referenceType, referenceId) {
  const txId = `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
  await putItem(MAIN_TABLE, {
    PK: `WALLET#${userId}`,
    SK: `TXN#${txId}`,
    entityType: 'WALLET_TXN',
    GSI3PK: `USER#${userId}`,
    GSI3SK: `TXN#${txId}`,
    txId, userId, amount, type, referenceType, referenceId,
    createdAt: new Date().toISOString(),
  });
}

async function updateWalletBalance(userId, amount) {
  // amount positive = credit, negative = debit
  const wallet = await getWallet(userId);
  const newBalance = Math.max(0, (wallet.balance || 0) + amount);
  const newLifetime = (wallet.lifetimeEarned || 0) + (amount > 0 ? amount : 0);
  await putItem(MAIN_TABLE, {
    PK: `WALLET#${userId}`,
    SK: 'META',
    entityType: 'WALLET',
    GSI3PK: `USER#${userId}`,
    GSI3SK: 'WALLET#META',
    userId,
    balance: newBalance,
    lifetimeEarned: newLifetime,
    updatedAt: new Date().toISOString(),
  });
  return newBalance;
}

async function rewardPointsForOrder(userId, total) {
  const points = Math.round(total * REWARD_POINTS_PER_RUPEE * 0.05); // 5% cashback
  if (points > 0) {
    await updateWalletBalance(userId, points);
    await addWalletTransaction(userId, points, 'credit', 'order_reward', `ORDER_REWARD`);
  }
}

// ── Router ──
exports.handler = async (event) => {
  headers = { ...headers, 'Access-Control-Allow-Origin': resolveOrigin(event) };
  const { httpMethod, path, queryStringParameters, body } = event;
  const pathSegments = path.replace(/^\/(?:api\/)?v1\/?/, '').split('/').filter(Boolean);

  try {
    if (httpMethod === 'OPTIONS') return respond(200, {});

    // ── PRODUCTS ──
    if (pathSegments[0] === 'products') {
      if (httpMethod === 'GET' && pathSegments.length === 1) {
        return await handleListProducts(queryStringParameters || {});
      }
      // /products/slug/{slug} — product detail page
      if (httpMethod === 'GET' && pathSegments.length === 3 && pathSegments[1] === 'slug') {
        return await handleGetProduct(pathSegments[2]);
      }
      // /products/id/{id} — product detail by database ID
      if (httpMethod === 'GET' && pathSegments.length === 3 && pathSegments[1] === 'id') {
        return await handleGetProduct(pathSegments[2]);
      }
      // /products/festival/{slug} — filter by festival
      if (httpMethod === 'GET' && pathSegments.length === 3 && pathSegments[1] === 'festival') {
        return await handleListProducts({ ...(queryStringParameters || {}), festival: pathSegments[2] });
      }
      // /products/category/{slug} — filter by category
      if (httpMethod === 'GET' && pathSegments.length === 3 && pathSegments[1] === 'category') {
        return await handleListProducts({ ...(queryStringParameters || {}), category: pathSegments[2] });
      }
      // /products/{id} — deprecated, kept for backward compat
      if (httpMethod === 'GET' && pathSegments.length === 2) {
        return await handleGetProduct(pathSegments[1]);
      }
      // /products/{id}/reviews — list (public) or add (login required)
      if (pathSegments.length === 3 && pathSegments[2] === 'reviews') {
        if (httpMethod === 'GET') return await handleListReviews(pathSegments[1]);
        if (httpMethod === 'POST') {
          const userId = await getUserId(event);
          if (!userId) return error(401, 'Authentication required');
          return await handleAddReview(pathSegments[1], userId, body);
        }
      }
    }

    // ── CATEGORIES ──
    if (pathSegments[0] === 'categories' && httpMethod === 'GET') {
      return await handleListCategories();
    }

    // ── THEMES ──
    if (pathSegments[0] === 'themes') {
      if (httpMethod === 'GET' && pathSegments.length === 1) return await handleListThemes();
      if (httpMethod === 'GET' && pathSegments.length === 2) return await handleGetTheme(pathSegments[1]);
    }

    // ── SITE FESTIVAL (public) - which festival theme the storefront wears ──
    if (pathSegments[0] === 'site' && pathSegments[1] === 'festival' && pathSegments.length === 2 && httpMethod === 'GET') {
      return await handleGetActiveFestival();
    }

    // ── CART ──
    if (pathSegments[0] === 'cart') {
      const userId = await getUserId(event);
      if (!userId) return error(401, 'Authentication required');
      if (httpMethod === 'GET') return await handleGetCart(userId);
      if (httpMethod === 'POST') return await handleAddToCart(userId, body);
      if (httpMethod === 'PUT') return await handleUpdateCart(userId, body);
      if (httpMethod === 'DELETE') return await handleClearCart(userId);
    }

    // ── GUEST DATA MERGE (called once right after login/register — folds
    // whatever the browser had in its logged-out cart/wishlist into the
    // account's real, server-side cart/wishlist) ──
    if (pathSegments[0] === 'merge-guest-data' && httpMethod === 'POST') {
      const userId = await getUserId(event);
      if (!userId) return error(401, 'Authentication required');
      return await handleMergeGuestData(userId, body);
    }

    // ── CHECKOUT ──
    if (pathSegments[0] === 'checkout') {
      if (httpMethod === 'POST' && pathSegments.length === 1) {
        const userId = await getUserId(event);
        if (!userId) return error(401, 'Authentication required');
        return await handleCheckout(body, event, userId);
      }
      if (pathSegments[1] === 'verify') {
        return await handleVerifyPayment(body, event);
      }
    }

    // ── COUPONS (customer-facing preview — no discount is actually
    // applied until checkout re-evaluates the same coupon server-side) ──
    if (pathSegments[0] === 'coupons' && pathSegments[1] === 'validate' && httpMethod === 'POST') {
      const userId = await getUserId(event);
      if (!userId) return error(401, 'Authentication required');
      const { code, subtotal } = JSON.parse(body);
      const result = await evaluateCoupon(code, Number(subtotal) || 0);
      if (!result.valid) return error(400, result.reason);
      return respond(200, {
        valid: true, code: result.coupon.code,
        discount: result.discount, freeShipping: result.freeShipping,
      });
    }

    // ── ORDERS ──
    if (pathSegments[0] === 'orders') {
      const userId = await getUserId(event);
      if (!userId) return error(401, 'Authentication required');
      if (httpMethod === 'GET' && pathSegments.length === 1) return await handleListOrders(userId, queryStringParameters);
      if (httpMethod === 'GET' && pathSegments.length === 2) return await handleGetOrder(userId, pathSegments[1]);
      if (httpMethod === 'POST' && pathSegments.length === 3 && pathSegments[2] === 'cancel') {
        return await handleCancelOrder(userId, pathSegments[1]);
      }
    }

    // ── ACCOUNT ──
    if (pathSegments[0] === 'account') {
      const userId = await getUserId(event);
      if (!userId) return error(401, 'Authentication required');

      // NOTE: these top-level GET/PUT checks must be scoped to
      // pathSegments.length === 1 — previously they had no length check
      // at all, so they silently swallowed every /account/addresses[...]
      // request too (a GET always returned the profile instead of the
      // address list; a PUT to /account/addresses/:id wrote address
      // fields onto the PROFILE record instead of updating the address).
      // That bug was never noticed because the frontend that would have
      // exercised it was still using mock data until this session.
      if (pathSegments.length === 1) {
        if (httpMethod === 'GET') return await handleGetAccount(userId);
        if (httpMethod === 'PUT') return await handleUpdateAccount(userId, body);
      }

      if (pathSegments[1] === 'addresses') {
        if (pathSegments.length === 2) {
          if (httpMethod === 'GET') return await handleListAddresses(userId);
          if (httpMethod === 'POST') return await handleAddAddress(userId, body);
        }
        if (pathSegments.length === 3 && pathSegments[2] === 'preference' && httpMethod === 'PUT') {
          return await handleUpdateAddressPreference(userId, body);
        }
        if (pathSegments.length === 3 && pathSegments[2] !== 'preference') {
          if (httpMethod === 'PUT') return await handleUpdateAddress(userId, pathSegments[2], body);
          if (httpMethod === 'DELETE') return await handleDeleteAddress(userId, pathSegments[2]);
        }
      }

      // Customer photo-upload personalization (the "upload a photo" field
      // on a product page). Private bucket, presigned URLs only — see the
      // CUSTOMER_UPLOADS_BUCKET note in witty-prints-stack.ts.
      if (pathSegments[1] === 'photo-upload-url' && pathSegments.length === 2 && httpMethod === 'POST') {
        return await handleGetPhotoUploadUrl(userId, body);
      }
      if (pathSegments[1] === 'photo-view' && pathSegments.length === 2 && httpMethod === 'GET') {
        return await handleGetPhotoViewUrl(userId, queryStringParameters, false);
      }

      // Server-side recently-viewed tracking (complements the client-side
      // localStorage tracking, which works for anonymous visitors too, but
      // can't sync across devices or be seen by admin's customer-360 view).
      if (pathSegments[1] === 'recently-viewed' && pathSegments.length === 2) {
        if (httpMethod === 'POST') return await handleRecordProductView(userId, body);
        if (httpMethod === 'GET') return await handleGetRecentlyViewed(userId);
      }
    }

    // ── SEARCH ──
    if (pathSegments[0] === 'search' && httpMethod === 'GET') {
      return await handleSearch(queryStringParameters);
    }

    // ── WISHLIST ──
    if (pathSegments[0] === 'wishlist') {
      const userId = await getUserId(event);
      if (!userId) return error(401, 'Authentication required');
      if (httpMethod === 'GET') return await handleGetWishlist(userId);
      if (httpMethod === 'POST') return await handleAddToWishlist(userId, body);
      if (httpMethod === 'DELETE' && pathSegments[1]) return await handleRemoveFromWishlist(userId, pathSegments[1]);
    }

    // ── AUTH ──
    if (pathSegments[0] === 'auth' && httpMethod === 'POST') {
      return await authHandler(event);
    }

    // ── ADMIN (specific sub-routes first, then general) ──
    // Every admin path — including the sub-routes delegated to bulkUpload.js
    // and imageUpload.js — is gated here in one place, before any of them run.
    if (pathSegments[0] === 'admin') {
      const admin = await requireAdmin(event);
      if (admin.error) return error(admin.error, admin.message);

      // These specific sub-routes are handled by dedicated Lambda files
      if (pathSegments[1] === 'bulk-upload') {
        return await bulkUploadHandler(event);
      }
      if (pathSegments[1] === 'images') {
        return await imageUploadHandler(event);
      }
      // Everything else goes to handleAdminRoute
      return await handleAdminRoute(pathSegments.slice(1), httpMethod, body, queryStringParameters, event);
    }

    // ── TRACK ORDER (public, no auth required) ──
    if (pathSegments[0] === 'track-order' && httpMethod === 'POST') {
      return await handleTrackOrder(body);
    }

    // ── SITEMAP ──
    if (pathSegments[0] === 'sitemap.xml' && httpMethod === 'GET') {
      return await handleSitemap();
    }

    return error(404, 'Route not found');
  } catch (err) {
    console.error('API Error:', err);
    // Service-layer errors (validation, not-found) carry a real
    // statusCode/message worth showing the caller; anything unexpected
    // still falls back to a generic 500 so internals never leak.
    if (err.statusCode) return error(err.statusCode, err.message);
    return error(500, 'Internal server error');
  }
};

// ═══════════════════════════════════════════════════════════════
// PRODUCT HANDLERS
// ═══════════════════════════════════════════════════════════════

// Reviews maintain a running ratingSum (atomic ADD, see handleAddReview)
// rather than a precomputed average, since DynamoDB can't atomically
// recompute a division on write. The average is derived here, at read
// time, instead - every place that used to read a stored `rating` field
// (which was never actually written anywhere) calls this now.
function deriveRating(p) {
  const reviewCount = p.reviewCount || 0;
  return {
    rating: reviewCount > 0 ? Math.round((p.ratingSum / reviewCount) * 10) / 10 : 0,
    reviewCount,
  };
}

function mapProductSummary(p) {
  return {
    id: p.PK?.replace('PRODUCT#', ''),
    slug: p.slug,
    name: p.name,
    shortDescription: p.shortDescription,
    sku: p.sku,
    basePrice: p.basePrice,
    salePrice: p.salePrice,
    festival: p.festival,
    category: p.category,
    colors: p.colors,
    gender: p.gender,
    ageGroup: p.ageGroup,
    featured: p.featured,
    trending: p.trending,
    featuredImage: p.featuredImage,
    images: p.images,
    ...deriveRating(p),
  };
}

function encodeCursor(key) {
  if (!key) return null;
  return Buffer.from(JSON.stringify(key)).toString('base64');
}

function decodeCursor(cursor) {
  if (!cursor) return undefined;
  try {
    return JSON.parse(Buffer.from(cursor, 'base64').toString('utf8'));
  } catch {
    return undefined; // malformed/tampered cursor — just start from page 1
  }
}

/**
 * Real cursor-based pagination against GSI1 (TYPE#PRODUCT), using DynamoDB's
 * own Limit + ExclusiveStartKey instead of fetching every matching product
 * and slicing in memory. status/category/festival are pushed down as a real
 * FilterExpression (cheap, exact-match attributes — category/festival are
 * stored as canonical lowercase-hyphenated slugs, see the bulk-upload
 * category-casing fix). `extraFilter` (free-text search) can't be pushed
 * down — DynamoDB has no case-insensitive substring match — so it's applied
 * in JS to each raw page instead.
 *
 * DynamoDB applies Limit BEFORE any filter, so a single raw page can come
 * back with fewer post-filter matches than `limit` (nothing wrong, just
 * genuinely fewer of what's left) — this loops to fetch more raw pages
 * until either the target is reached or the query is exhausted. To keep
 * cursors valid (never skip or double-return an item), a returned page
 * always ends exactly at a real DynamoDB page boundary — it will never be
 * trimmed mid-batch, so on a very well-matching batch a page can come back
 * a little larger than `limit`, never smaller than what's actually left.
 * Capped at 25 raw fetches so a very rare search term can't scan the whole
 * table in one request.
 */
async function fetchProductPage({ category, festival, extraFilter, limit, cursor }) {
  const filterParts = ['#status = :status'];
  const filterNames = { '#status': 'status' };
  const filterValues = { ':status': 'active' };
  if (category) {
    filterParts.push('#category = :category');
    filterNames['#category'] = 'category';
    filterValues[':category'] = category;
  }
  if (festival) {
    filterParts.push('#festival = :festival');
    filterNames['#festival'] = 'festival';
    filterValues[':festival'] = festival;
  }

  let startKey = decodeCursor(cursor);
  let collected = [];
  let lastKey = null;
  let attempts = 0;

  while (collected.length < limit && attempts < 25) {
    attempts++;
    const { items, lastEvaluatedKey } = await queryGSI1Page('TYPE#PRODUCT', 'PRODUCT#', {
      limit,
      exclusiveStartKey: startKey,
      filterExpression: filterParts.join(' AND '),
      filterValues,
      filterNames,
    });
    collected = collected.concat(extraFilter ? items.filter(extraFilter) : items);
    lastKey = lastEvaluatedKey;
    startKey = lastEvaluatedKey;
    if (!lastEvaluatedKey) break; // query exhausted, nothing more to fetch
  }

  return { items: collected, nextCursor: encodeCursor(lastKey), hasMore: !!lastKey };
}

async function handleListProducts(params = {}) {
  // Support both param naming conventions:
  // Frontend sends festivalSlug/categorySlug, backend uses festival/category
  const { category, festival, search, page, limit = 20, sort = 'newest', festivalSlug, categorySlug, cursor } = params;
  const effectiveFestival = festival || festivalSlug || '';
  const effectiveCategory = category || categorySlug || '';
  const effectiveLimit = parseInt(limit) || 20;

  // Price-sorted views need every matching item in memory to sort correctly
  // — DynamoDB has no price-ordered index for products — so they keep the
  // original full-fetch-then-slice behavior with numbered-page pagination.
  // Real cursor pagination below only covers the default/newest view; see
  // PRODUCTION_CHECKLIST.md for why price-sort is excluded.
  if (sort === 'price-low' || sort === 'price-high') {
    let items = await queryGSI1('TYPE#PRODUCT', 'PRODUCT#');
    items = items.filter(i => i.status === 'active');
    if (effectiveCategory) items = items.filter(i => i.category === effectiveCategory);
    if (effectiveFestival) items = items.filter(i => i.festival === effectiveFestival);
    if (search) {
      const q = search.toLowerCase();
      items = items.filter(i =>
        i.name?.toLowerCase().includes(q) ||
        i.shortDescription?.toLowerCase().includes(q) ||
        i.sku?.toLowerCase().includes(q)
      );
    }
    if (sort === 'price-low') items.sort((a, b) => (a.salePrice || a.basePrice) - (b.salePrice || b.basePrice));
    else items.sort((a, b) => (b.salePrice || b.basePrice) - (a.salePrice || a.basePrice));

    const effectivePage = parseInt(page) || 1;
    const total = items.length;
    const offset = (effectivePage - 1) * effectiveLimit;
    const paginated = items.slice(offset, offset + effectiveLimit);
    return respond(200, {
      products: paginated.map(mapProductSummary),
      pagination: { total, page: effectivePage, limit: effectiveLimit, totalPages: Math.ceil(total / effectiveLimit) },
    });
  }

  // Default/"newest" view — real DynamoDB cursor pagination. Note: GSI1SK is
  // PRODUCT#<sku>, not date-based — there's no date-sorted index for
  // products, so cursor-paginated order follows SKU order, not true
  // createdAt order. Doesn't change what's shown today in practice: the
  // live catalog was bulk-imported in one batch, so createdAt was already
  // near-identical across all 448 products. A true date-ordered cursor
  // would need a new GSI keyed by createdAt — not done here.
  const extraFilter = search ? (i) => {
    const q = search.toLowerCase();
    return i.name?.toLowerCase().includes(q) ||
      i.shortDescription?.toLowerCase().includes(q) ||
      i.sku?.toLowerCase().includes(q);
  } : null;

  const { items, nextCursor, hasMore } = await fetchProductPage({
    category: effectiveCategory, festival: effectiveFestival, extraFilter, limit: effectiveLimit, cursor,
  });

  return respond(200, {
    products: items.map(mapProductSummary),
    pagination: { limit: effectiveLimit, nextCursor, hasMore },
  });
}

async function handleGetProduct(slug) {
  const items = await queryGSI2(`SLUG#${slug}`, 'PRODUCT#');
  const product = items.find(i => i.entityType === 'PRODUCT');
  if (!product) return error(404, 'Product not found');

  const variants = await queryGSI1(`PRODUCT#${product.PK?.replace('PRODUCT#', '')}`, 'VARIANT#');

  return respond(200, {
    product: {
      id: product.PK?.replace('PRODUCT#', ''),
      slug: product.slug,
      name: product.name,
      shortDescription: product.shortDescription,
      longDescription: product.longDescription,
      sku: product.sku,
      basePrice: product.basePrice,
      salePrice: product.salePrice,
      festival: product.festival,
      category: product.category,
      subCategory: product.subCategory,
      colors: product.colors,
      gender: product.gender,
      ageGroup: product.ageGroup,
      featured: product.featured,
      trending: product.trending,
      tags: product.tags,
      images: product.images,
      featuredImage: product.featuredImage,
      ...deriveRating(product),
      createdAt: product.createdAt,
      variants: variants.map(v => ({ color: v.color, sku: v.sku, stock: v.stock, images: v.images, salePrice: v.salePrice, regularPrice: v.regularPrice })),
    },
  });
}

async function handleListReviews(productId) {
  const items = await queryGSI1(`PRODUCT#${productId}`, 'REVIEW#');
  const reviews = items
    .filter(i => i.entityType === 'REVIEW')
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')); // newest first
  return respond(200, {
    reviews: reviews.map(r => ({
      reviewId: r.reviewId,
      rating: r.rating,
      reviewText: r.reviewText,
      reviewerName: r.reviewerName,
      createdAt: r.createdAt,
    })),
  });
}

async function handleAddReview(productId, userId, body) {
  const { rating, reviewText, reviewerName } = JSON.parse(body);

  const numRating = Number(rating);
  if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
    return error(400, 'Rating must be a whole number from 1 to 5.');
  }
  if (!reviewText || !reviewText.trim()) {
    return error(400, 'Review text is required.');
  }

  const product = await getItem(MAIN_TABLE, { PK: `PRODUCT#${productId}`, SK: 'META' });
  if (!product) return error(404, 'Product not found');

  // One review per user per product. Exact match (not begins_with) since a
  // begins_with check on GSI3SK could false-positive-match a different
  // product whose ID happens to start with this one's ID.
  const existing = await queryGSI3Exact(`USER#${userId}`, `REVIEW#${productId}`);
  if (existing.length > 0) {
    return error(400, 'You have already reviewed this product.');
  }

  const createdAt = new Date().toISOString();
  const reviewId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  await putItem(MAIN_TABLE, {
    PK: `PRODUCT#${productId}`, SK: `REVIEW#${createdAt}#${reviewId}`,
    entityType: 'REVIEW',
    GSI1PK: `PRODUCT#${productId}`, GSI1SK: `REVIEW#${createdAt}`,
    GSI3PK: `USER#${userId}`, GSI3SK: `REVIEW#${productId}`,
    reviewId, productId, userId,
    rating: numRating,
    reviewText: reviewText.trim(),
    reviewerName: (reviewerName || '').trim() || 'Anonymous',
    createdAt,
  });

  // Atomic counters (see incrementItem) — safe under concurrent reviewers,
  // unlike a read-current-value-then-write approach.
  await incrementItem(MAIN_TABLE, { PK: `PRODUCT#${productId}`, SK: 'META' }, { ratingSum: numRating, reviewCount: 1 });

  return respond(201, { message: 'Review added', reviewId });
}

// ═══════════════════════════════════════════════════════════════
// CATEGORY & THEME HANDLERS
// ═══════════════════════════════════════════════════════════════

async function handleListCategories() {
  const items = await queryGSI1('TYPE#CATEGORY', 'CATEGORY#');
  return respond(200, {
    categories: items.map(c => ({
      id: c.PK?.replace('CATEGORY#', ''),
      slug: c.slug, name: c.name, description: c.description, image: c.image, productCount: c.productCount || 0,
    })),
  });
}

async function handleListThemes() {
  const items = await queryGSI1('TYPE#THEME', 'THEME#');
  // Themes with real products shown first on the storefront ("Shop By
  // Theme") - productCount is maintained by handleCreateProduct below, not
  // recomputed here, so this stays a cheap in-memory sort rather than a
  // full products-table scan on every homepage load.
  const sorted = [...items].sort((a, b) => (b.productCount || 0) - (a.productCount || 0));
  return respond(200, {
    themes: sorted.map(t => ({
      id: t.PK?.replace('THEME#', ''), slug: t.slug, name: t.name,
      description: t.description, bannerImage: t.bannerImage,
      startDate: t.startDate, endDate: t.endDate, productCount: t.productCount || 0,
    })),
  });
}

async function handleGetTheme(slug) {
  const items = await queryGSI2(`SLUG#${slug}`, 'THEME#');
  const theme = items.find(i => i.entityType === 'THEME');
  if (!theme) return error(404, 'Theme not found');
  return respond(200, { theme });
}

// ── Site festival theme (see festival.js for why this is its own record) ──

// Public + cacheable: the storefront reads this on every load. Cached for a
// minute in the browser, so a switch reaches visitors within ~60s.
async function handleGetActiveFestival() {
  const config = await getItem(MAIN_TABLE, festival.CONFIG_KEY);
  const { festival: active } = festival.resolveActiveFestival(config);
  return {
    ...respond(200, { festival: active, serverTime: new Date().toISOString() }),
    headers: { ...headers, 'Cache-Control': 'public, max-age=60' },
  };
}

async function handleAdminGetFestival() {
  const config = await getItem(MAIN_TABLE, festival.CONFIG_KEY);
  const { festival: active, reason } = festival.resolveActiveFestival(config);
  return respond(200, {
    config: config
      ? { festival: config.festival || null, startDate: config.startDate || null, endDate: config.endDate || null, updatedAt: config.updatedAt, updatedBy: config.updatedBy }
      : { festival: null, startDate: null, endDate: null },
    live: { festival: active, reason },
  });
}

async function handleAdminSetFestival(body, event) {
  let input;
  try { input = JSON.parse(body || 'null'); } catch { return error(400, 'Request body must be valid JSON'); }
  const themes = await queryGSI1('TYPE#THEME', 'THEME#');
  const known = new Set(themes.map(t => t.slug).filter(Boolean));
  const normalized = festival.validateFestivalInput(input, known);
  const updatedBy = await getUserId(event);
  await putItem(MAIN_TABLE, {
    ...festival.CONFIG_KEY, entityType: 'SITE_CONFIG',
    ...normalized, updatedAt: new Date().toISOString(), updatedBy,
  });
  const { festival: active, reason } = festival.resolveActiveFestival(normalized);
  return respond(200, { message: 'Festival theme updated', config: normalized, live: { festival: active, reason } });
}

// ═══════════════════════════════════════════════════════════════
// CART HANDLERS
// ═══════════════════════════════════════════════════════════════

async function handleGetCart(userId) {
  const items = await queryByPK(CART_TABLE, `USER#${userId}`, 'CART#');
  const cartItems = items.filter(i => i.entityType === 'CART_ITEM');
  const total = cartItems.reduce((sum, item) => sum + (item.salePrice * item.quantity), 0);
  return respond(200, {
    items: cartItems.map(i => ({
      id: i.SK?.replace('CART#', ''), productId: i.productId, name: i.name,
      color: i.color, size: i.size, quantity: i.quantity, salePrice: i.salePrice, image: i.image,
      customName: i.customName || '', customPhotoKey: i.customPhotoKey || '',
    })),
    total,
    itemCount: cartItems.reduce((sum, i) => sum + i.quantity, 0),
  });
}

// customName/customPhotoKey (the personalization) are part of the item's
// identity — two cart entries for the same product/color/size but
// different personalization are different line items, not one to merge.
// Shared by handleAddToCart and handleMergeGuestData so a guest cart's item
// IDs line up exactly with what an authenticated add-to-cart would produce.
function buildCartItemId(productId, color, size, customName, customPhotoKey) {
  const personalizationSuffix = customName || customPhotoKey
    ? `-${encodeURIComponent(customName || '')}-${encodeURIComponent(customPhotoKey || '')}`
    : '';
  return `${productId}-${color}-${size}${personalizationSuffix}`;
}

async function handleAddToCart(userId, body) {
  const { productId, name, color, size, quantity = 1, salePrice, image, customName, customPhotoKey } = JSON.parse(body);
  const itemId = buildCartItemId(productId, color, size, customName, customPhotoKey);
  // A photo key only ever belongs to the user who requested its upload URL
  // (see handleGetPhotoUploadUrl) — reject anything that isn't under this
  // caller's own prefix, so one customer can't attach another's photo to
  // their own order by guessing/reusing a key.
  if (customPhotoKey && !customPhotoKey.startsWith(`${userId}/`)) {
    return error(403, 'Invalid photo reference.');
  }
  await putItem(CART_TABLE, {
    PK: `USER#${userId}`, SK: `CART#${itemId}`, entityType: 'CART_ITEM',
    GSI3PK: `USER#${userId}`, GSI3SK: `CART#${itemId}`,
    productId, name, color, size, quantity, salePrice, image, userId,
    customName: customName || null,
    customPhotoKey: customPhotoKey || null,
    ttl: Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60,
  });
  return respond(201, { message: 'Item added to cart' });
}

async function handleUpdateCart(userId, body) {
  const { itemId, quantity } = JSON.parse(body);
  if (quantity <= 0) {
    await deleteItem(CART_TABLE, { PK: `USER#${userId}`, SK: `CART#${itemId}` });
  } else {
    await updateItem(CART_TABLE, { PK: `USER#${userId}`, SK: `CART#${itemId}` }, { quantity });
  }
  return respond(200, { message: 'Cart updated' });
}

async function handleClearCart(userId) {
  const items = await queryByPK(CART_TABLE, `USER#${userId}`, 'CART#');
  for (const item of items) {
    await deleteItem(CART_TABLE, { PK: item.PK, SK: item.SK });
  }
  return respond(200, { message: 'Cart cleared' });
}

// ═══════════════════════════════════════════════════════════════
// CHECKOUT & PAYMENT HANDLERS (with Razorpay verification + Wallet)
// ═══════════════════════════════════════════════════════════════

// Tiered automatic discount shown to the customer throughout checkout as
// "Festival Savings" (frontend/src/modules/checkout/pages/CheckoutPage.jsx
// and FestivalSavingsCard.jsx carry a duplicate copy of these same three
// tiers for the pre-submit cart estimate — keep both in sync if these ever
// change). This function is the only one that's actually authoritative:
// it runs against the server-verified subtotal below, not anything the
// client sent, so it's what determines the real Razorpay charge amount.
function computeFestivalSavings(subtotal) {
  if (subtotal >= 2396) return 300;
  if (subtotal >= 1797) return 200;
  if (subtotal >= 1198) return 100;
  return 0;
}

// Looks up a coupon and evaluates it against a server-computed subtotal —
// shared by the checkout handler and the pre-checkout /coupons/validate
// preview so the two can never disagree. Coupon type strings here must
// match what the admin Coupons page actually creates: 'percent' | 'flat' |
// 'free_shipping' (a prior version of handleCheckout checked for the
// string 'percentage', which the create form never produces — every
// percent-type coupon was silently computing a ₹0 discount).
async function evaluateCoupon(code, subtotal) {
  if (!code) return { valid: false, reason: 'No coupon code provided', discount: 0, freeShipping: false };

  const coupon = await getItem(MAIN_TABLE, { PK: `COUPON#${code.toUpperCase()}`, SK: 'META' });
  if (!coupon) return { valid: false, reason: 'Coupon not found', discount: 0, freeShipping: false };
  if (coupon.isActive === false) return { valid: false, reason: 'This coupon is no longer active', discount: 0, freeShipping: false };
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    return { valid: false, reason: 'This coupon has expired', discount: 0, freeShipping: false };
  }
  if (coupon.usageLimit && (coupon.usageCount || 0) >= coupon.usageLimit) {
    return { valid: false, reason: 'This coupon has reached its usage limit', discount: 0, freeShipping: false };
  }
  if (subtotal < (coupon.minCartValue || 0)) {
    return { valid: false, reason: `Add ₹${(coupon.minCartValue - subtotal).toFixed(2)} more to use this coupon`, discount: 0, freeShipping: false };
  }

  let discount = 0;
  let freeShipping = false;
  if (coupon.type === 'percent') {
    discount = Math.round(subtotal * (coupon.value / 100));
    discount = Math.min(discount, coupon.maxDiscount || discount);
  } else if (coupon.type === 'flat') {
    discount = Math.min(coupon.value, subtotal);
  } else if (coupon.type === 'free_shipping') {
    freeShipping = true;
  }

  return { valid: true, coupon, discount, freeShipping };
}

// Re-derives an item's real price from the product catalog instead of
// trusting whatever the client (or a previously-added cart row) sent.
// Without this, a customer could edit the checkout request body — or the
// add-to-cart request that populated the cart row in the first place — and
// pay any amount they choose for any product. Color variants can carry
// their own price; falls back to the product's base salePrice otherwise.
async function getVerifiedPrice(productId, color) {
  if (color) {
    const colorSlug = String(color).toLowerCase().replace(/\s+/g, '-');
    const variant = await getItem(MAIN_TABLE, { PK: `PRODUCT#${productId}`, SK: `VARIANT#${colorSlug}` });
    if (variant && typeof variant.salePrice === 'number') return variant.salePrice;
  }
  const product = await getItem(MAIN_TABLE, { PK: `PRODUCT#${productId}`, SK: 'META' });
  if (!product || typeof product.salePrice !== 'number') return null;
  return product.salePrice;
}

async function handleCheckout(body, event, userId) {
  if (!userId) return error(401, 'Authentication required');

  const { addressId, paymentMethod, couponCode, useWallet, walletAmount, items: directItems, shippingAddress, billingAddress, customerName, customerEmail, customerPhone, orderNotes } = JSON.parse(body);

  // Support two flows:
  // 1. Direct order creation from frontend (items provided)
  // 2. Cart-based checkout (reads from DynamoDB cart)
  //
  // Neither flow trusts a client-supplied price, quantity sanity aside, or
  // subtotal/total — every number below is re-derived server-side from the
  // product catalog and the tiers/coupon logic further down. See
  // getVerifiedPrice() and computeFestivalSavings().

  let rawItems;
  if (directItems && directItems.length > 0) {
    rawItems = directItems.map(i => ({
      productId: i.productId || i.id, name: i.name, color: i.color,
      size: i.size, quantity: i.quantity, image: i.image || '',
      customName: i.customName || null, customPhotoKey: i.customPhotoKey || null,
    }));
  } else {
    const cartItems = await queryByPK(CART_TABLE, `USER#${userId}`, 'CART#');
    if (cartItems.length === 0) return error(400, 'Cart is empty');
    rawItems = cartItems.map(i => ({
      productId: i.productId, name: i.name, color: i.color,
      size: i.size, quantity: i.quantity, image: i.image,
      customName: i.customName || null, customPhotoKey: i.customPhotoKey || null,
    }));
  }

  const orderItems = [];
  for (const item of rawItems) {
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
      return error(400, `Invalid quantity for ${item.name || item.productId}`);
    }
    const salePrice = await getVerifiedPrice(item.productId, item.color);
    if (salePrice === null) {
      return error(400, `${item.name || item.productId} is no longer available`);
    }
    // Same ownership check as handleAddToCart — checked again here since
    // the direct-items checkout path doesn't necessarily go through the
    // cart at all, so a forged photoKey belonging to someone else could
    // otherwise reach an order untouched.
    if (item.customPhotoKey && !item.customPhotoKey.startsWith(`${userId}/`)) {
      return error(403, 'Invalid photo reference.');
    }
    orderItems.push({ ...item, quantity, salePrice });
  }

  let total;
  const subtotal = orderItems.reduce((sum, i) => sum + (i.salePrice * i.quantity), 0);
  const festivalSavings = computeFestivalSavings(subtotal);

  // Silently ignore an invalid/expired coupon here rather than fail the
  // whole order — /coupons/validate is what surfaces the real reason to
  // the customer before they ever reach this point.
  const couponResult = await evaluateCoupon(couponCode, subtotal);
  const discount = couponResult.valid ? couponResult.discount : 0;

  // Shipping is purely payment-method-driven now: COD carries a flat ₹50
  // handling fee (cash collection has a real cost), online payment (any
  // order size) is free - replaces the old ₹999-threshold rule entirely.
  const isCOD = paymentMethod === 'COD';
  const shipping = isCOD ? 50 : 0;
  total = Math.max(0, subtotal - festivalSavings - discount) + shipping;

  // Apply wallet points
  let walletDeduction = 0;
  if (useWallet && walletAmount > 0) {
    if (!WALLET_ENABLED) return error(400, 'Wallet is currently unavailable');

    const wallet = await getWallet(userId);
    const maxWalletUse = Math.round(total * (WALLET_MAX_PERCENTAGE / 100));
    walletDeduction = Math.min(walletAmount, wallet.balance, maxWalletUse, total);
    total = total - walletDeduction;
  }

  const orderId = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

  // Create the real Razorpay Order BEFORE writing anything to our own table.
  // If this fails, the customer sees a real error instead of a fake success
  // with nothing actually charged. Skipped entirely for COD — there's no
  // online payment step at all; the order goes straight to 'pending' and
  // stays that way until an admin marks it paid on delivery.
  let razorpayOrderId = null, razorpayKeyId = null, razorpayMock = false;
  if (!isCOD) {
    try {
      const rzpOrder = await razorpay.createOrder({
        amount: Math.round(total * 100), // paise
        currency: 'INR',
        receipt: orderId,
      });
      razorpayOrderId = rzpOrder.razorpayOrderId;
      razorpayKeyId = rzpOrder.keyId;
      razorpayMock = rzpOrder.mock || false;
    } catch (err) {
      console.error('Razorpay order creation failed:', err.message);
      return error(502, 'Unable to start payment. Please try again in a moment.');
    }
  }

  const order = {
    PK: `ORDER#${orderId}`, SK: 'META', entityType: 'ORDER',
    GSI1PK: 'TYPE#ORDER', GSI1SK: `ORDER#${orderId}`,
    GSI3PK: `USER#${userId}`, GSI3SK: `ORDER#${new Date().toISOString()}`,
    orderId, userId,
    items: orderItems,
    subtotal, discount, festivalSavings, shipping, total,
    walletDeduction, addressId: addressId || null, paymentMethod: isCOD ? 'COD' : (paymentMethod || 'Razorpay'),
    shippingAddress: shippingAddress || null,
    billingAddress: billingAddress || null,
    customerName: customerName || null,
    customerEmail: customerEmail || null,
    customerPhone: customerPhone || null,
    orderNotes: orderNotes || null,
    couponCode: couponCode || null,
    status: 'pending', paymentStatus: 'pending',
    razorpayOrderId,
    orderNumber: `WP${orderId.slice(-6)}`,
    createdAt: new Date().toISOString(),
    // Admin-panel "unread" tracking — set true via PUT /admin/orders/:id
    // (see OrdersPage.jsx) the first time an admin opens this order's detail.
    viewedByAdmin: false,
  };

  await putItem(MAIN_TABLE, order);

  // Deduct wallet points if used
  if (walletDeduction > 0) {
    await updateWalletBalance(userId, -walletDeduction);
    await addWalletTransaction(userId, -walletDeduction, 'debit', 'checkout', orderId);
  }

  // Track usage against the coupon's limit (same order-creation-time
  // commitment point as the wallet deduction above, not payment
  // confirmation — consistent with how this checkout already treats an
  // order as committed once created, not once paid).
  if (couponResult.valid) {
    await updateItem(MAIN_TABLE, { PK: couponResult.coupon.PK, SK: 'META' }, {
      usageCount: (couponResult.coupon.usageCount || 0) + 1,
    });
  }

  // Cart is intentionally left alone here — the customer can still cancel
  // the Razorpay popup. It's cleared in handleVerifyPayment, only once
  // payment is actually confirmed.

  return respond(201, {
    // The full real order shape — the same one handleListOrders/handleGetOrder/
    // handleTrackOrder return — so the post-payment confirmation page can be
    // built directly from this response instead of reconstructing addresses
    // from client form state (which was drifting out of sync with every
    // other order view; see printInvoice.js's formatAddress()).
    order: {
      orderId: order.orderId, orderNumber: order.orderNumber, status: order.status,
      items: order.items,
      subtotal: order.subtotal, festivalSavings: order.festivalSavings, discount: order.discount,
      shipping: order.shipping, total: order.total,
      shippingAddress: order.shippingAddress, billingAddress: order.billingAddress,
      customerName: order.customerName, customerEmail: order.customerEmail, customerPhone: order.customerPhone,
      orderNotes: order.orderNotes, couponCode: order.couponCode, paymentMethod: order.paymentMethod,
      createdAt: order.createdAt,
    },
    paymentDetails: {
      amount: Math.round(total * 100), // paise for Razorpay
      currency: 'INR',
      razorpayOrderId,
      keyId: razorpayKeyId,
      // Demo-only — see razorpay.js's MOCK_ENABLED. Tells the frontend to
      // simulate payment instead of opening the real Razorpay widget.
      mock: razorpayMock,
      // Tells the frontend to skip the Razorpay flow entirely — the order
      // is already placed, nothing left to pay online right now.
      codOrder: isCOD,
    },
    walletUsed: walletDeduction,
  });
}

async function handleVerifyPayment(body, event) {
  const userId = await getUserId(event);
  if (!userId) return error(401, 'Authentication required');

  const { orderId, paymentId, razorpaySignature, razorpayOrderId } = JSON.parse(body);
  if (!orderId || !paymentId || !razorpaySignature || !razorpayOrderId) {
    return error(400, 'Missing payment verification fields');
  }

  const order = await getItem(MAIN_TABLE, { PK: `ORDER#${orderId}`, SK: 'META' });
  if (!order) return error(404, 'Order not found');
  if (order.userId !== userId) return error(403, 'This order does not belong to you');

  // Idempotent: a retried/duplicate verify callback for an already-paid
  // order must not re-credit wallet cashback a second time.
  if (order.paymentStatus === 'paid') {
    return respond(200, {
      message: 'Payment already verified',
      orderId,
      pointsEarned: WALLET_ENABLED && order.total ? Math.round(order.total * 0.05) : 0,
    });
  }

  // The Razorpay order id being verified must be the exact one WE created
  // for THIS order at checkout time. Without this check, an attacker could
  // pay for their own cheap Razorpay order and submit that (genuinely
  // valid) signature against someone else's expensive pending order.
  if (razorpayOrderId !== order.razorpayOrderId) {
    return error(400, 'Payment does not match this order');
  }

  let isValid;
  try {
    isValid = await razorpay.verifySignature(razorpayOrderId, paymentId, razorpaySignature);
  } catch (err) {
    console.error('Razorpay signature verification error:', err.message);
    return error(502, 'Unable to verify payment right now. Please try again.');
  }
  if (!isValid) {
    return error(400, 'Payment signature verification failed');
  }

  await updateItem(MAIN_TABLE,
    { PK: `ORDER#${orderId}`, SK: 'META' },
    {
      status: 'confirmed',
      paymentStatus: 'paid',
      paymentId,
      razorpaySignature,
      razorpayOrderId,
      paidAt: new Date().toISOString(),
    }
  );

  // Clear cart now that payment is actually confirmed
  const cartItems = await queryByPK(CART_TABLE, `USER#${userId}`, 'CART#');
  for (const item of cartItems) {
    await deleteItem(CART_TABLE, { PK: item.PK, SK: item.SK });
  }

  // Reward loyalty points (5% cashback) — module is off for the MVP launch
  if (WALLET_ENABLED && order.total > 0) {
    await rewardPointsForOrder(userId, order.total);
  }

  // Never let a failed/slow email block the payment-confirmation response —
  // sendOrderConfirmationEmail swallows its own errors and logs them.
  await sendOrderConfirmationEmail(order);

  return respond(200, {
    message: 'Payment verified',
    orderId,
    pointsEarned: WALLET_ENABLED && order.total ? Math.round(order.total * 0.05) : 0,
  });
}

// ═══════════════════════════════════════════════════════════════
// ORDER HANDLERS
// ═══════════════════════════════════════════════════════════════

async function handleListOrders(userId, params = {}) {
  const items = await queryGSI3(`USER#${userId}`, 'ORDER#');
  const orders = items.filter(i => i.entityType === 'ORDER');
  // Full shape — this is what the customer's own "My Orders" page renders
  // from directly now, not a client-side localStorage cache, so it needs
  // everything the detail view shows (addresses, cost breakdown, etc.),
  // not just the summary fields a list view would normally need.
  return respond(200, {
    orders: orders
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(o => ({
        orderId: o.orderId, orderNumber: o.orderNumber, items: o.items,
        subtotal: o.subtotal, discount: o.discount, festivalSavings: o.festivalSavings, shipping: o.shipping, total: o.total,
        status: o.status, paymentStatus: o.paymentStatus, paymentMethod: o.paymentMethod,
        shippingAddress: o.shippingAddress, billingAddress: o.billingAddress,
        customerName: o.customerName, customerEmail: o.customerEmail, customerPhone: o.customerPhone,
        orderNotes: o.orderNotes,
        createdAt: o.createdAt,
        refundStatus: o.refundStatus || null,
      })),
  });
}

async function handleGetOrder(userId, orderId) {
  const order = await getItem(MAIN_TABLE, { PK: `ORDER#${orderId}`, SK: 'META' });
  if (!order || order.userId !== userId) return error(404, 'Order not found');
  return respond(200, { order });
}

// Statuses a customer can still self-cancel from — once an order reaches
// 'shipped' it's out for delivery and cancellation needs a real logistics
// process, not a status flip. 'cancelled'/'returned' are terminal.
const CUSTOMER_CANCELLABLE_STATUSES = new Set(['pending', 'confirmed', 'processing']);

async function handleCancelOrder(userId, orderId) {
  const order = await getItem(MAIN_TABLE, { PK: `ORDER#${orderId}`, SK: 'META' });
  if (!order || order.userId !== userId) return error(404, 'Order not found');

  if (!CUSTOMER_CANCELLABLE_STATUSES.has(order.status)) {
    return error(400, `This order can no longer be cancelled (current status: ${order.status}).`);
  }

  const updates = {
    status: 'cancelled',
    cancelledAt: new Date().toISOString(),
    cancelledBy: 'customer',
  };
  // No refund integration exists yet (razorpay.js has no refund call) —
  // flag paid orders for a manual admin refund rather than silently
  // cancelling money that was actually collected.
  if (order.paymentStatus === 'paid') {
    updates.refundStatus = 'pending_manual_refund';
  }

  await updateItem(MAIN_TABLE, { PK: `ORDER#${orderId}`, SK: 'META' }, updates);
  return respond(200, { message: 'Order cancelled', order: { ...order, ...updates } });
}

// ═══════════════════════════════════════════════════════════════
// ACCOUNT HANDLERS
// ═══════════════════════════════════════════════════════════════

async function handleGetAccount(userId) {
  const profile = await getItem(MAIN_TABLE, { PK: `USER#${userId}`, SK: 'PROFILE' });
  const wallet = WALLET_ENABLED ? await getWallet(userId) : null;
  return respond(200, { profile: profile || { userId }, wallet });
}

async function handleUpdateAccount(userId, body) {
  // Only an allowlist of profile fields may be written. This record also holds
  // role, email, status and the GSI keys; the admin check trusts `role`, so
  // spreading the raw request body here would let any customer make themselves
  // an admin. It must stay a partial merge (UpdateCommand), not a full replace -
  // a PutItem would erase everything not in the body, including the role.
  const updates = pickProfileUpdate(parseBody(body));
  try {
    await updateItem(MAIN_TABLE, { PK: `USER#${userId}`, SK: 'PROFILE' }, {
      ...updates,
      updatedAt: new Date().toISOString(),
    }, { condition: 'attribute_exists(PK)' });   // never create a profile out of thin air
  } catch (err) {
    if (err.name === 'ConditionalCheckFailedException') return error(404, 'Profile not found');
    throw err;
  }
  return respond(200, { message: 'Profile updated' });
}

async function handleListAddresses(userId) {
  const { billing, shipping, useBillingAsShipping } = await addressService.list(userId);
  return respond(200, {
    // `addresses` kept alongside billing/shipping for any caller still on
    // the older array shape — both are derived from the same read.
    addresses: [billing, shipping].filter(Boolean),
    billing, shipping, useBillingAsShipping,
  });
}

async function handleAddAddress(userId, body) {
  const addressId = await addressService.create(userId, parseBody(body));
  return respond(201, { addressId });
}

async function handleUpdateAddress(userId, addressId, body) {
  await addressService.update(userId, addressId, parseBody(body));
  return respond(200, { message: 'Address updated', addressId });
}

async function handleUpdateAddressPreference(userId, body) {
  const { useBillingAsShipping } = JSON.parse(body);
  await addressService.setUseBillingAsShipping(userId, !!useBillingAsShipping);
  return respond(200, { useBillingAsShipping: !!useBillingAsShipping });
}

async function handleDeleteAddress(userId, addressId) {
  await deleteItem(MAIN_TABLE, { PK: `USER#${userId}`, SK: `ADDRESS#${addressId}` });
  return respond(200, { message: 'Address deleted' });
}

// ═══════════════════════════════════════════════════════════════
// CUSTOMER PHOTO UPLOAD (product-page "upload a photo" personalization)
// ═══════════════════════════════════════════════════════════════
// Stored in CUSTOMER_UPLOADS_BUCKET — a separate, fully private bucket from
// the public-read product images bucket (these are photos of customers'
// own children, not catalog content). Every access, upload or view, is a
// short-lived presigned URL; nothing here is ever a public URL.

const PHOTO_ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PHOTO_MAX_SIZE = 10 * 1024 * 1024; // 10MB, matches the admin product-image upload limit

async function handleGetPhotoUploadUrl(userId, body) {
  const { name, type, size } = JSON.parse(body || '{}');

  if (!type || !PHOTO_ALLOWED_TYPES.includes(type)) {
    return error(400, 'Only JPEG, PNG, or WebP images are allowed.');
  }
  if (!size || size > PHOTO_MAX_SIZE) {
    return error(400, 'Image must be 10MB or smaller.');
  }

  const ext = (name || '').split('.').pop().replace(/[^a-z0-9]/gi, '') || 'jpg';
  // Keyed under the uploader's own userId — handleGetPhotoViewUrl's
  // ownership check (non-admin callers) relies on this prefix to enforce
  // that a customer can only ever be issued a view URL for their own
  // uploads, not an arbitrary key they guess.
  const key = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const command = new PutObjectCommand({ Bucket: CUSTOMER_UPLOADS_BUCKET, Key: key, ContentType: type });
  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });

  return respond(200, { uploadUrl, key });
}

async function handleGetPhotoViewUrl(userId, params, isAdmin) {
  const key = params?.key;
  if (!key) return error(400, 'key parameter required');

  // Non-admin callers may only ever view their own uploads — enforced by
  // the same userId-prefixed key scheme handleGetPhotoUploadUrl generates,
  // not by trusting anything the caller claims.
  if (!isAdmin && !key.startsWith(`${userId}/`)) {
    return error(403, 'You do not have access to this photo.');
  }
  if (key.includes('..')) return error(400, 'Invalid key');

  const command = new GetObjectCommand({ Bucket: CUSTOMER_UPLOADS_BUCKET, Key: key });
  const viewUrl = await getSignedUrl(s3, command, { expiresIn: 300 });

  return respond(200, { viewUrl });
}

// ═══════════════════════════════════════════════════════════════
// RECENTLY VIEWED (server-side, complements client-side localStorage —
// see frontend/src/modules/shared/utils/recentlyViewed.js)
// ═══════════════════════════════════════════════════════════════
// One item per user per product (SK: VIEW#{productId}) — a repeat view
// just overwrites viewedAt/GSI3SK rather than accumulating duplicate rows,
// so "recently viewed" naturally stays deduped with no separate cleanup
// pass. TTL mirrors the cart table's pattern: old view records expire on
// their own rather than growing the table forever.
const RECENTLY_VIEWED_TTL_SECONDS = 90 * 24 * 60 * 60;

async function handleRecordProductView(userId, body) {
  const { productId, name, image, salePrice, slug } = JSON.parse(body || '{}');
  if (!productId) return error(400, 'productId is required');

  const now = new Date().toISOString();
  await putItem(MAIN_TABLE, {
    PK: `USER#${userId}`, SK: `VIEW#${productId}`, entityType: 'PRODUCT_VIEW',
    GSI3PK: `USER#${userId}`, GSI3SK: `VIEW#${now}`,
    productId, name: name || '', image: image || '', salePrice: salePrice || null, slug: slug || '',
    viewedAt: now,
    ttl: Math.floor(Date.now() / 1000) + RECENTLY_VIEWED_TTL_SECONDS,
  });
  return respond(201, { message: 'View recorded' });
}

async function handleGetRecentlyViewed(userId) {
  const items = await queryGSI3(`USER#${userId}`, 'VIEW#');
  const sorted = items
    .sort((a, b) => new Date(b.viewedAt) - new Date(a.viewedAt))
    .slice(0, 10)
    .map((i) => ({ productId: i.productId, name: i.name, image: i.image, salePrice: i.salePrice, slug: i.slug, viewedAt: i.viewedAt }));
  return respond(200, { products: sorted });
}

// ═══════════════════════════════════════════════════════════════
// SEARCH HANDLER
// ═══════════════════════════════════════════════════════════════

async function handleSearch(params = {}) {
  const { q, limit = 20, cursor } = params;
  const effectiveLimit = parseInt(limit) || 20;
  if (!q) return respond(200, { products: [], query: q, pagination: { limit: effectiveLimit, nextCursor: null, hasMore: false } });

  // Same fetch-refill cursor mechanism as handleListProducts, but keeps this
  // endpoint's own original 5-field match (name/shortDescription/category/
  // festival/tags) rather than the 3-field one used for the products-list
  // search box — these were already two different search behaviors before
  // this change, not unified here to avoid silently narrowing what /search
  // matches.
  const query = q.toLowerCase();
  const extraFilter = (p) =>
    p.name?.toLowerCase().includes(query) ||
    p.shortDescription?.toLowerCase().includes(query) ||
    p.category?.toLowerCase().includes(query) ||
    p.festival?.toLowerCase().includes(query) ||
    p.tags?.some(t => t.toLowerCase().includes(query));

  const { items, nextCursor, hasMore } = await fetchProductPage({ extraFilter, limit: effectiveLimit, cursor });

  return respond(200, {
    products: items.map(p => ({
      id: p.PK?.replace('PRODUCT#', ''), slug: p.slug, name: p.name,
      shortDescription: p.shortDescription, salePrice: p.salePrice, basePrice: p.basePrice,
      featuredImage: p.featuredImage, colors: p.colors,
    })),
    query: q,
    pagination: { limit: effectiveLimit, nextCursor, hasMore },
  });
}

// ═══════════════════════════════════════════════════════════════
// WISHLIST HANDLERS
// ═══════════════════════════════════════════════════════════════

async function handleGetWishlist(userId) {
  const items = await queryGSI3(`USER#${userId}`, 'WISHLIST#');
  return respond(200, {
    items: items.map(w => ({
      productId: w.productId, name: w.name, slug: w.slug,
      basePrice: w.basePrice, salePrice: w.salePrice,
      featuredImage: w.featuredImage, rating: w.rating || 0, addedAt: w.addedAt,
    })),
  });
}

// Looks up the product server-side rather than trusting client-supplied
// name/price/image — same posture as checkout's server-computed pricing.
// Also shared by handleMergeGuestData for the same reason.
async function addWishlistItem(userId, productId) {
  const product = await getItem(MAIN_TABLE, { PK: `PRODUCT#${productId}`, SK: 'META' });
  if (!product) return false; // stale/deleted product id — nothing to add
  await putItem(MAIN_TABLE, {
    PK: `USER#${userId}`, SK: `WISHLIST#${productId}`, entityType: 'WISHLIST',
    GSI3PK: `USER#${userId}`, GSI3SK: `WISHLIST#${productId}`,
    productId, name: product.name, slug: product.slug,
    basePrice: product.basePrice, salePrice: product.salePrice,
    featuredImage: product.featuredImage, rating: deriveRating(product).rating,
    addedAt: new Date().toISOString(),
  });
  return true;
}

async function handleAddToWishlist(userId, body) {
  const { productId } = JSON.parse(body);
  const added = await addWishlistItem(userId, productId);
  if (!added) return error(404, 'Product not found');
  return respond(201, { message: 'Added to wishlist' });
}

async function handleRemoveFromWishlist(userId, productId) {
  await deleteItem(MAIN_TABLE, { PK: `USER#${userId}`, SK: `WISHLIST#${productId}` });
  return respond(200, { message: 'Removed from wishlist' });
}

// Folds a just-logged-in browser's guest cart/wishlist (built from
// localStorage, so untrusted) into the account's real server-side data.
// Cart: sums quantities against whatever's already in the account cart,
// keyed by the same item id addToCart would compute, so a guest line item
// that matches an existing account line item merges instead of duplicating.
// Wishlist: union, re-validated against real product data (addWishlistItem
// above) rather than trusting whatever the guest's localStorage snapshot
// says a product is named/priced. Malformed or stale entries are skipped
// rather than failing the whole merge — a bad localStorage snapshot
// shouldn't block the rest of a real cart from coming through.
async function handleMergeGuestData(userId, body) {
  const { cartItems = [], wishlistProductIds = [] } = JSON.parse(body);

  const existing = await queryByPK(CART_TABLE, `USER#${userId}`, 'CART#');
  const existingByItemId = new Map(
    existing.filter(i => i.entityType === 'CART_ITEM').map(i => [i.SK.replace('CART#', ''), i])
  );

  for (const guestItem of cartItems) {
    const { productId, name, color, size, quantity, salePrice, image, customName, customPhotoKey } = guestItem || {};
    if (!productId || !color || !size || !(quantity > 0)) continue;
    // Same ownership check as handleAddToCart — a guest snapshot could
    // claim a customPhotoKey it doesn't actually own.
    if (customPhotoKey && !customPhotoKey.startsWith(`${userId}/`)) continue;

    const itemId = buildCartItemId(productId, color, size, customName, customPhotoKey);
    const mergedQuantity = (existingByItemId.get(itemId)?.quantity || 0) + quantity;

    await putItem(CART_TABLE, {
      PK: `USER#${userId}`, SK: `CART#${itemId}`, entityType: 'CART_ITEM',
      GSI3PK: `USER#${userId}`, GSI3SK: `CART#${itemId}`,
      productId, name, color, size, quantity: mergedQuantity, salePrice, image, userId,
      customName: customName || null,
      customPhotoKey: customPhotoKey || null,
      ttl: Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60,
    });
  }

  for (const productId of wishlistProductIds) {
    if (productId) await addWishlistItem(userId, productId);
  }

  return respond(200, { message: 'Guest data merged' });
}

// ═══════════════════════════════════════════════════════════════
// ADMIN-ONLY ENTERPRISE DOCUMENTATION
// Bundled as static .md files under this Lambda's own deployment asset
// (backend/src/lambda/docs/) — never served as a public static file, since
// these documents include internal security/architecture detail. Reachable
// only through handleAdminRoute below, which requires a verified admin
// caller before either of these run.
// ═══════════════════════════════════════════════════════════════

const DOCS_DIR = path.join(__dirname, 'docs');
const DOC_ORDER = [
  'BRD', 'PRD', 'SRS', 'FRS', 'NFR', 'BusinessRules', 'UserStories', 'ProductBacklog',
  'UseCaseSpecification', 'UseCaseDiagrams', 'ActivityDiagrams', 'Flowcharts', 'SequenceDiagrams', 'StateDiagrams', 'ERDiagram',
  'DatabaseDesign', 'APIDocumentation', 'SystemArchitecture', 'DeploymentArchitecture', 'SecurityArchitecture', 'DataFlowDiagrams', 'ComponentDiagram', 'ClassDiagram',
  'TestStrategy', 'TestPlan', 'TestScenarios', 'TestCases', 'RegressionTestSuite', 'UATTestCases',
  'RiskAssessment', 'AssumptionsConstraints', 'FutureRoadmap',
];

function extractDocTitle(content, fallback) {
  const match = content.match(/^title:\s*(.+)$/m);
  return match ? match[1].trim() : fallback;
}

async function handleListDocs() {
  const docs = DOC_ORDER.map((id) => {
    const filePath = path.join(DOCS_DIR, `${id}.md`);
    if (!fs.existsSync(filePath)) return null;
    const content = fs.readFileSync(filePath, 'utf-8');
    return { id, title: extractDocTitle(content, id) };
  }).filter(Boolean);
  return respond(200, { docs });
}

async function handleGetDoc(id) {
  // The id becomes part of a filesystem path below — validated against a
  // strict allowlist pattern first so a crafted id (e.g. containing '..' or
  // '/') can never escape DOCS_DIR, same defensive pattern as the S3
  // delete-key allowlist elsewhere in this file.
  if (!/^[A-Za-z0-9_-]+$/.test(id)) return error(400, 'Invalid document id');
  const filePath = path.join(DOCS_DIR, `${id}.md`);
  if (!fs.existsSync(filePath)) return error(404, 'Document not found');
  const content = fs.readFileSync(filePath, 'utf-8');
  return respond(200, { id, content });
}

// ═══════════════════════════════════════════════════════════════
// ADMIN HANDLER
// ═══════════════════════════════════════════════════════════════

async function handleAdminRoute(pathSegments, httpMethod, body, params, event) {
  // A bare admin GET with no query string arrives as null (API Gateway),
  // not {} — same fix as the customer-facing GET /products list (M5).
  params = params || {};

  if (pathSegments[0] === 'photo-view' && pathSegments.length === 1 && httpMethod === 'GET') {
    return await handleGetPhotoViewUrl(null, params, true);
  }

  if (pathSegments[0] === 'docs') {
    if (httpMethod === 'GET' && pathSegments.length === 1) return await handleListDocs();
    if (httpMethod === 'GET' && pathSegments.length === 2) return await handleGetDoc(pathSegments[1]);
  }

  if (pathSegments[0] === 'products') {
    if (httpMethod === 'GET' && pathSegments.length === 1) {
      // Server-side search/filter — this used to always return the entire
      // catalog and let the admin UI filter client-side, which is exactly
      // the pattern the M9 cleanup is meant to remove (see UsersPage.jsx/
      // OrdersPage.jsx/ProductsPage.jsx in the frontend for the callers).
      let products = await queryGSI1('TYPE#PRODUCT', 'PRODUCT#');
      if (params.category) {
        products = products.filter(p => p.category === params.category);
      }
      if (params.festival) {
        products = products.filter(p => p.festival === params.festival);
      }
      if (params.search) {
        const q = params.search.toLowerCase();
        products = products.filter(p =>
          p.name?.toLowerCase().includes(q) ||
          p.title?.toLowerCase().includes(q) ||
          p.sku?.toLowerCase().includes(q)
        );
      }
      return respond(200, { products });
    }
    if (httpMethod === 'POST' && pathSegments.length === 1) {
      return await handleCreateProduct(JSON.parse(body));
    }
    if (httpMethod === 'GET' && pathSegments.length === 2) {
      const item = await getItem(MAIN_TABLE, { PK: `PRODUCT#${pathSegments[1]}`, SK: 'META' });
      if (!item) return error(404, 'Product not found');
      const variants = await queryGSI1(`PRODUCT#${pathSegments[1]}`, 'VARIANT#');
      return respond(200, {
        product: {
          ...item,
          variants: variants.map(v => ({ color: v.color, colorCode: v.colorCode, sku: v.sku, stock: v.stock, images: v.images || [] })),
        },
      });
    }
    if (httpMethod === 'PUT' && pathSegments.length === 2) {
      return await handleUpdateProduct(pathSegments[1], JSON.parse(body));
    }
    if (httpMethod === 'DELETE' && pathSegments.length === 2) {
      return await handleDeleteProduct(pathSegments[1]);
    }
  }

  if (pathSegments[0] === 'orders') {
    if (httpMethod === 'GET') {
      let orders = await queryGSI1('TYPE#ORDER', 'ORDER#');
      if (params.status) {
        orders = orders.filter(o => o.status === params.status);
      }
      if (params.search) {
        const q = params.search.toLowerCase();
        orders = orders.filter(o =>
          o.orderNumber?.toLowerCase().includes(q) ||
          o.orderId?.toLowerCase().includes(q) ||
          o.customerName?.toLowerCase().includes(q) ||
          o.customerEmail?.toLowerCase().includes(q)
        );
      }
      // Never explicitly sorted before — GSI1SK is ORDER#<orderId>, and
      // orderId starts with a millisecond timestamp, so unsorted results
      // came back in ascending (oldest-first) order by accident, putting
      // brand new orders at the bottom of the admin list. The customer-
      // facing "My Orders" list (handleListOrders) already does this same
      // sort; this was just missing here.
      orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return respond(200, { orders });
    }
    if (httpMethod === 'PUT' && pathSegments.length === 2) {
      const updates = JSON.parse(body);
      await updateItem(MAIN_TABLE, { PK: `ORDER#${pathSegments[1]}`, SK: 'META' }, updates);
      return respond(200, { message: 'Order updated' });
    }
  }

  if (pathSegments[0] === 'users') {
    if (httpMethod === 'GET' && pathSegments.length === 1) {
      let users = await queryGSI1('TYPE#USER', 'USER#');
      if (params.role) {
        users = users.filter(u => u.role === params.role);
      }
      if (params.status) {
        users = users.filter(u => (u.status || 'active') === params.status);
      }
      if (params.search) {
        const q = params.search.toLowerCase();
        users = users.filter(u =>
          u.name?.toLowerCase().includes(q) ||
          u.email?.toLowerCase().includes(q)
        );
      }
      return respond(200, { users });
    }
    if (httpMethod === 'GET' && pathSegments.length === 2) {
      return await handleAdminGetUser(pathSegments[1]);
    }
    if (httpMethod === 'PUT' && pathSegments.length === 3 && pathSegments[2] === 'role') {
      return await handleAdminUpdateUserRole(pathSegments[1], JSON.parse(body));
    }
    if (httpMethod === 'PUT' && pathSegments.length === 3 && pathSegments[2] === 'status') {
      const { status } = JSON.parse(body);
      await accountStatusService.setStatus(pathSegments[1], status);
      return respond(200, { message: 'Status updated', userId: pathSegments[1], status });
    }
    if (httpMethod === 'PUT' && pathSegments.length === 3 && pathSegments[2] === 'profile') {
      const { name, phone } = JSON.parse(body);
      const updates = { updatedAt: new Date().toISOString() };
      if (name !== undefined) updates.name = name;
      if (phone !== undefined) updates.phone = phone;
      await updateItem(MAIN_TABLE, { PK: `USER#${pathSegments[1]}`, SK: 'PROFILE' }, updates);
      return respond(200, { message: 'Profile updated', userId: pathSegments[1] });
    }
  }

  if (pathSegments[0] === 'coupons') {
    if (httpMethod === 'GET' && pathSegments.length === 1) {
      const coupons = await queryGSI1('TYPE#COUPON', 'COUPON#');
      return respond(200, { coupons });
    }
    if (httpMethod === 'POST' && pathSegments.length === 1) {
      const data = JSON.parse(body);
      const couponId = data.code.toUpperCase();
      await putItem(MAIN_TABLE, {
        PK: `COUPON#${couponId}`, SK: 'META', entityType: 'COUPON',
        GSI1PK: 'TYPE#COUPON', GSI1SK: `COUPON#${couponId}`,
        code: couponId, isActive: true, ...data,
        createdAt: new Date().toISOString(),
      });
      return respond(201, { message: 'Coupon created', code: couponId });
    }
    if (httpMethod === 'PUT' && pathSegments.length === 2) {
      const couponId = pathSegments[1].toUpperCase();
      const updates = JSON.parse(body);
      delete updates.code; // the code is the item's key, not an editable field
      await updateItem(MAIN_TABLE, { PK: `COUPON#${couponId}`, SK: 'META' }, {
        ...updates, updatedAt: new Date().toISOString(),
      });
      return respond(200, { message: 'Coupon updated', code: couponId });
    }
  }

  if (pathSegments[0] === 'site' && pathSegments[1] === 'festival' && pathSegments.length === 2) {
    if (httpMethod === 'GET') return await handleAdminGetFestival();
    if (httpMethod === 'PUT') return await handleAdminSetFestival(body, event);
  }

  if (pathSegments[0] === 'themes') {
    if (httpMethod === 'GET' && pathSegments.length === 1) {
      const themes = await queryGSI1('TYPE#THEME', 'THEME#');
      return respond(200, { themes });
    }
    if (httpMethod === 'POST' && pathSegments.length === 1) {
      const data = JSON.parse(body);
      const themeId = (data.slug || data.name || '').toLowerCase().trim().replace(/\s+/g, '-');
      if (!themeId) return error(400, 'A theme name or slug is required');
      await putItem(MAIN_TABLE, {
        PK: `THEME#${themeId}`, SK: 'META', entityType: 'THEME',
        GSI1PK: 'TYPE#THEME', GSI1SK: `THEME#${themeId}`,
        GSI2PK: `SLUG#${themeId}`, GSI2SK: `THEME#${themeId}`,
        slug: themeId, isActive: false, ...data,
        createdAt: new Date().toISOString(),
      });
      return respond(201, { message: 'Theme created', id: themeId });
    }
    if (httpMethod === 'PUT' && pathSegments.length === 2) {
      const themeId = pathSegments[1];
      const updates = JSON.parse(body);
      delete updates.slug; // the slug is the item's key, not an editable field

      // Only one theme is active on the storefront at a time — activating
      // this one deactivates whichever else currently is, so the admin
      // never ends up with an ambiguous "two active themes" state.
      if (updates.isActive === true) {
        const allThemes = await queryGSI1('TYPE#THEME', 'THEME#');
        for (const theme of allThemes) {
          const otherId = theme.PK?.replace('THEME#', '');
          if (otherId && otherId !== themeId && theme.isActive) {
            await updateItem(MAIN_TABLE, { PK: theme.PK, SK: 'META' }, { isActive: false });
          }
        }
      }

      await updateItem(MAIN_TABLE, { PK: `THEME#${themeId}`, SK: 'META' }, {
        ...updates, updatedAt: new Date().toISOString(),
      });
      return respond(200, { message: 'Theme updated', id: themeId });
    }
    if (httpMethod === 'DELETE' && pathSegments.length === 2) {
      await deleteItem(MAIN_TABLE, { PK: `THEME#${pathSegments[1]}`, SK: 'META' });
      return respond(200, { message: 'Theme deleted' });
    }
  }

  if (pathSegments[0] === 'stats' && httpMethod === 'GET') {
    const products = await queryGSI1('TYPE#PRODUCT', 'PRODUCT#');
    const orders = await queryGSI1('TYPE#ORDER', 'ORDER#');
    const totalRevenue = orders.reduce((sum, o) => sum + (o.total || 0), 0);
    const paidOrders = orders.filter(o => o.paymentStatus === 'paid');

    return respond(200, {
      stats: {
        totalProducts: products.length,
        totalOrders: orders.length,
        totalRevenue,
        pendingOrders: orders.filter(o => o.status === 'pending').length,
        paidOrders: paidOrders.length,
        activeProducts: products.filter(p => p.status === 'active').length,
        averageOrderValue: paidOrders.length > 0 ? Math.round(totalRevenue / paidOrders.length) : 0,
        recentOrders: orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 10),
      },
    });
  }

  return error(404, 'Admin route not found');
}

async function handleAdminGetUser(userId) {
  const customer = await customerService.getCustomer360(userId);
  if (!customer) return error(404, 'User not found');
  return respond(200, {
    user: customer.profile,
    addresses: [customer.addresses.billing, customer.addresses.shipping].filter(Boolean),
    billing: customer.addresses.billing,
    shipping: customer.addresses.shipping,
    useBillingAsShipping: customer.addresses.useBillingAsShipping,
    orderSummary: customer.orderSummary,
    orders: customer.orders,
    activity: customer.activity,
  });
}

async function handleAdminUpdateUserRole(userId, { role }) {
  if (role !== 'admin' && role !== 'user') {
    return error(400, 'Role must be "admin" or "user"');
  }

  const target = await getItem(MAIN_TABLE, { PK: `USER#${userId}`, SK: 'PROFILE' });
  if (!target) return error(404, 'User not found');

  // Refuse to demote the last remaining admin — that would lock everyone
  // out of the admin panel with no way back in short of a manual DynamoDB
  // edit or the local bootstrap script.
  if (target.role === 'admin' && role !== 'admin') {
    const allUsers = await queryGSI1('TYPE#USER', 'USER#');
    const adminCount = allUsers.filter(u => u.role === 'admin').length;
    if (adminCount <= 1) {
      return error(400, 'Cannot demote the last remaining admin.');
    }
  }

  await updateItem(MAIN_TABLE, { PK: `USER#${userId}`, SK: 'PROFILE' }, {
    role, updatedAt: new Date().toISOString(),
  });

  return respond(200, { message: 'Role updated', userId, role });
}

async function handleCreateProduct(body) {
  const productId = body.sku || `PROD-${Date.now()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`;
  const slug = body.name ? body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : productId;

  // Separate variant data from product data
  const { variants, ...productData } = body;

  const product = {
    PK: `PRODUCT#${productId}`, SK: 'META', entityType: 'PRODUCT',
    GSI1PK: 'TYPE#PRODUCT', GSI1SK: `PRODUCT#${productId}`,
    GSI2PK: `SLUG#${slug}`, GSI2SK: `PRODUCT#${productId}`,
    productId, slug, status: 'active',
    ...productData,
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  };

  // Ensure name is set
  if (!product.name && productData.title) product.name = productData.title;
  if (!product.title) product.title = product.name;

  await putItem(MAIN_TABLE, product);

  // Create variant entries for each color
  if (variants && Array.isArray(variants) && variants.length > 0) {
    for (const variant of variants) {
      const colorSlug = (variant.color || '').toLowerCase().replace(/\s+/g, '-');
      await putItem(MAIN_TABLE, {
        PK: `PRODUCT#${productId}`,
        SK: `VARIANT#${colorSlug}`,
        entityType: 'VARIANT',
        GSI1PK: `PRODUCT#${productId}`,
        GSI1SK: `VARIANT#${colorSlug}`,
        color: variant.color,
        colorCode: variant.colorCode || '',
        sku: `${productId}-${colorSlug}`,
        stock: variant.stock || 100,
        images: variant.images || [],
        createdAt: new Date().toISOString(),
      });
    }
  }

  // Also handle colors array for backward compatibility
  if (!variants && body.colors && Array.isArray(body.colors)) {
    for (const color of body.colors) {
      const colorSlug = color.toLowerCase().replace(/\s+/g, '-');
      await putItem(MAIN_TABLE, {
        PK: `PRODUCT#${productId}`,
        SK: `VARIANT#${colorSlug}`,
        entityType: 'VARIANT',
        GSI1PK: `PRODUCT#${productId}`,
        GSI1SK: `VARIANT#${colorSlug}`,
        color,
        sku: `${productId}-${colorSlug}`,
        stock: 100,
        images: [],
        createdAt: new Date().toISOString(),
      });
    }
  }

  if (body.category) {
    const catSlug = body.category.toLowerCase();
    await putItem(MAIN_TABLE, {
      PK: `CATEGORY#${catSlug}`, SK: `PRODUCT#${productId}`, entityType: 'CATEGORY_PRODUCT',
      GSI1PK: `CATEGORY#${body.category}`, GSI1SK: `PRODUCT#${productId}`,
      productId, categorySlug: catSlug, createdAt: new Date().toISOString(),
    });
  }

  if (body.festival) {
    const festSlug = body.festival.toLowerCase();
    await putItem(MAIN_TABLE, {
      PK: `FESTIVAL#${festSlug}`, SK: `PRODUCT#${productId}`, entityType: 'FESTIVAL_PRODUCT',
      GSI1PK: `FESTIVAL#${body.festival}`, GSI1SK: `PRODUCT#${productId}`,
      productId, festivalSlug: festSlug, createdAt: new Date().toISOString(),
    });

    // Keeps "Shop By Theme" sorted with populated themes first (see
    // handleListThemes) - only bump it if a matching THEME record exists,
    // so a typo'd/unmanaged festival slug doesn't create a stray THEME item.
    const theme = await getItem(MAIN_TABLE, { PK: `THEME#${festSlug}`, SK: 'META' });
    if (theme) {
      await incrementItem(MAIN_TABLE, { PK: `THEME#${festSlug}`, SK: 'META' }, { productCount: 1 });
    }
  }

  return respond(201, { product: { productId, slug } });
}

async function handleUpdateProduct(productId, body) {
  // Handle variant updates
  const { variants, ...productData } = body;

  // Keep name/title in sync — the storefront list/detail pages read `name`,
  // the admin form edits `title`; without this an admin rename never
  // reaches customers even though the admin panel itself looks updated.
  if (productData.title && !productData.name) productData.name = productData.title;
  if (productData.name && !productData.title) productData.title = productData.name;

  await updateItem(MAIN_TABLE, { PK: `PRODUCT#${productId}`, SK: 'META' }, {
    ...productData, updatedAt: new Date().toISOString(),
  });

  // Update/replace variant entries
  if (variants && Array.isArray(variants)) {
    // Remove old variants
    const oldVariants = await queryGSI1(`PRODUCT#${productId}`, 'VARIANT#');
    for (const old of oldVariants) {
      await deleteItem(MAIN_TABLE, { PK: old.PK, SK: old.SK });
    }
    // Add new variants
    for (const variant of variants) {
      const colorSlug = (variant.color || '').toLowerCase().replace(/\s+/g, '-');
      await putItem(MAIN_TABLE, {
        PK: `PRODUCT#${productId}`,
        SK: `VARIANT#${colorSlug}`,
        entityType: 'VARIANT',
        GSI1PK: `PRODUCT#${productId}`,
        GSI1SK: `VARIANT#${colorSlug}`,
        color: variant.color,
        colorCode: variant.colorCode || '',
        sku: `${productId}-${colorSlug}`,
        stock: variant.stock || 100,
        images: variant.images || [],
        createdAt: new Date().toISOString(),
      });
    }
  }

  return respond(200, { message: 'Product updated' });
}

async function handleDeleteProduct(productId) {
  await deleteItem(MAIN_TABLE, { PK: `PRODUCT#${productId}`, SK: 'META' });
  return respond(200, { message: 'Product deleted' });
}

// ═══════════════════════════════════════════════════════════════
// TRACK ORDER HANDLER (public, no auth required)
// ═══════════════════════════════════════════════════════════════

async function handleTrackOrder(body) {
  const { orderId, email } = JSON.parse(body || '{}');

  if (!orderId || !email) {
    return error(400, 'Please provide both order number and email address.');
  }

  // Look up the order by ID
  const order = await getItem(MAIN_TABLE, { PK: `ORDER#${orderId}`, SK: 'META' });
  
  if (!order) {
    return respond(404, {
      found: false,
      message: 'No order found with that order number. Please check and try again.',
    });
  }

  // Verify email matches by looking up the user profile
  const userProfile = await getItem(MAIN_TABLE, { PK: `USER#${order.userId}`, SK: 'PROFILE' });
  
  if (!userProfile || userProfile.email?.toLowerCase() !== email.toLowerCase()) {
    // Don't reveal whether the order exists — just say not found
    return respond(404, {
      found: false,
      message: 'No order found matching that order number and email combination.',
    });
  }

  // Return sanitized order details
  return respond(200, {
    found: true,
    order: {
      orderId: order.orderId || orderId,
      status: order.status,
      paymentStatus: order.paymentStatus,
      total: order.total,
      subtotal: order.subtotal,
      discount: order.discount,
      festivalSavings: order.festivalSavings,
      shipping: order.shipping,
      items: order.items?.map(i => ({
        name: i.name,
        color: i.color,
        size: i.size,
        quantity: i.quantity,
        salePrice: i.salePrice,
        image: i.image,
        customName: i.customName || '',
      })) || [],
      shippingAddress: order.shippingAddress || null,
      billingAddress: order.billingAddress || null,
      orderNotes: order.orderNotes || null,
      createdAt: order.createdAt,
      estimatedDelivery: order.estimatedDelivery || null,
      trackingUrl: order.trackingUrl || null,
      trackingNumber: order.trackingNumber || null,
    },
  });
}

// ── Sitemap ──
async function handleSitemap() {
  const products = await queryGSI1('TYPE#PRODUCT', 'PRODUCT#');
  const categories = await queryGSI1('TYPE#CATEGORY', 'CATEGORY#');
  const baseUrl = process.env.SITE_URL || 'https://wittyprints.in';

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>`;

  categories.forEach(c => {
    xml += `
  <url>
    <loc>${baseUrl}/categories/${c.slug}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>`;
  });

  products.filter(p => p.status === 'active').forEach(p => {
    xml += `
  <url>
    <loc>${baseUrl}/product/${p.slug}</loc>
    <lastmod>${p.updatedAt || p.createdAt}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`;
  });

  xml += '\n</urlset>';

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/xml' },
    body: xml,
  };
}
