const STORAGE_KEY = 'witty_recently_viewed';
const MAX_ITEMS = 10;

function safeParse(json, fallback) {
  try {
    return JSON.parse(json) ?? fallback;
  } catch {
    return fallback;
  }
}

/**
 * Records a product view — real browsing history, not the fabricated
 * "recently viewed" label that used to sit on top of a generic newest-N
 * products query with zero personalization behind it. localStorage-backed
 * so it works for both anonymous and logged-in visitors without a new
 * backend endpoint; most-recent-first, deduped by id, capped at 10.
 */
export function recordProductView(product) {
  if (!product?.id) return;
  const existing = safeParse(localStorage.getItem(STORAGE_KEY), []);
  const withoutThisProduct = existing.filter((p) => p.id !== product.id);
  const updated = [product, ...withoutThisProduct].slice(0, MAX_ITEMS);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
}

/**
 * @param {string} [excludeId] - omit this product (e.g. the one currently being viewed)
 */
export function getRecentlyViewed(excludeId = null) {
  const items = safeParse(localStorage.getItem(STORAGE_KEY), []);
  return excludeId ? items.filter((p) => p.id !== excludeId) : items;
}
