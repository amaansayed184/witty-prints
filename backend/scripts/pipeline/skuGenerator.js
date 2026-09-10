/**
 * skuGenerator.js — canonical SKU/slug/festival/category identity for every
 * product in the rebuilt catalog.
 *
 * Deliberately does NOT read the SKU column some CSVs already have (12 of
 * 16 do; Ramadan's 4 don't at all). Every SKU is regenerated uniformly from
 * (festival folder, category folder, numeric parent ID, color) instead —
 * confirmed against the real data that this reproduces the existing SKUs
 * exactly (e.g. RELATIONSHIP-ONESIE-2000-SKY-BLUE, BAKRAEID-TSHIRT-2000)
 * while also fixing the one inconsistency found (bakra eid's sleepsuit CSV
 * has "BAKRAEID-SLEEP SUIT-2000" — a literal space in the SKU). One code
 * path for all four festivals is simpler than special-casing Ramadan.
 */

// Festival folder (as it exists in content/) -> { skuPrefix, slug, name,
// imageOrder }. slug is chosen to match frontend/src/modules/productListing/
// ProductListingPage.jsx's existing FESTIVAL_SLUGS set where it already
// anticipates these festivals (bakrid, ramadan, mothers-day), so festival
// pages/routing work without further frontend changes.
//
// imageOrder matches the two original WordPress bulk-upload scripts this
// catalog's photography was shot/organized around:
//   'main-first' — upload_images_only (1).py: main, S3, S2, S1 (main is the
//     featured/thumbnail shot) — used for Bakra Eid and Ramadan Eid.
//   's1-first'   — upload_images_reordered.py: S1, main, S2, S3 (the S1
//     angle is the featured/thumbnail shot instead) — used for Relationship
//     and Mother's Day. Confirmed by the client which festival used which
//     script; this determines both gallery order and which photo becomes
//     each color's featuredImage/thumbnail.
const FESTIVALS = {
  'relationship': { skuPrefix: 'RELATIONSHIP', slug: 'relationship', name: 'Relationship', imageOrder: 's1-first' },
  'bakra eid': { skuPrefix: 'BAKRAEID', slug: 'bakrid', name: 'Bakra Eid', imageOrder: 'main-first' },
  'ramadan eid': { skuPrefix: 'RAMADANEID', slug: 'ramadan', name: 'Ramadan Eid', imageOrder: 'main-first' },
  'Mothers Day': { skuPrefix: 'MOTHERSDAY', slug: 'mothers-day', name: "Mother's Day", imageOrder: 's1-first' },
  // Navratri: no CSV, no color subfolders at all (every design is a single
  // white garment) — content/Navratri/<Category>/<Design>/ instead, handled
  // by its own script (import-navratri.js) rather than the CSV-driven
  // contentScanner/manifestBuilder/masterCatalogBuilder path. imageOrder is
  // 'main-first': the bare-named image (no numeric suffix) is the real
  // product shot for every design except the "9 Days" bundle listing, where
  // it's a deliberate marketing collage of all 9 designs — that's correct
  // for a bundle's own featured image, not a bug like the Bakra Eid T-shirt
  // case above.
  'navratri': { skuPrefix: 'NAVRATRI', slug: 'navratri', name: 'Navratri', imageOrder: 'main-first' },
  // Ganesh Chaturthi: every design is shot as 4 explicit angles (S1-S4),
  // no separate unlabeled "main" image at all (unlike the other CSV-driven
  // festivals) - per the client's instruction, S1 is the thumbnail. Using
  // 'main-first' still produces exactly [S1, S2, S3, S4]: with no bare
  // "main" file, that slot is empty, so orderColorImages falls through to
  // angle-1 (S1) first, then angle-2/3, then S4 via the "rest" catch-all.
  'ganesh chaturthi': { skuPrefix: 'GANESHCHATURTHI', slug: 'ganesh-chaturthi', name: 'Ganesh Chaturthi', imageOrder: 'main-first' },
  // Raksha Bandhan & Milad-un-Nabi: same photography convention as Ganesh
  // Chaturthi (verified directly against the folders) - every design shot
  // as 4 explicit S1-S4 angles per color, no separate unlabeled "main"
  // image. 'main-first' with no bare "main" file falls through to S1 as
  // the thumbnail, same as Ganesh Chaturthi above.
  'raksha bandhan': { skuPrefix: 'RAKSHABANDHAN', slug: 'raksha-bandhan', name: 'Raksha Bandhan', imageOrder: 'main-first' },
  'milad un nabi': { skuPrefix: 'MILADUNNABI', slug: 'milad-un-nabi', name: 'Milad-un-Nabi', imageOrder: 'main-first' },
};

// Category folder -> { skuPrefix, slug (matches the existing admin-panel /
// storefront convention — 'sleep-suit' is hyphenated, the others aren't),
// name, colorAllowlist (per Phase 4 spec: "do not generate colors that
// don't exist" — null means no restriction).
const CATEGORIES = {
  'onesie': { skuPrefix: 'ONESIE', slug: 'onesie', name: 'Onesie', colorAllowlist: null },
  'romper': { skuPrefix: 'ROMPER', slug: 'romper', name: 'Romper', colorAllowlist: null },
  'sleepsuit': { skuPrefix: 'SLEEPSUIT', slug: 'sleep-suit', name: 'Sleep Suit', colorAllowlist: null, excludeColors: ['black'] },
  'tshirt': { skuPrefix: 'TSHIRT', slug: 'tshirt', name: 'T-Shirt', colorAllowlist: ['white', 'black'] },
};

function festivalMeta(festivalFolder) {
  const meta = FESTIVALS[festivalFolder];
  if (!meta) throw new Error(`Unknown festival folder: "${festivalFolder}" — add it to skuGenerator.js FESTIVALS`);
  return meta;
}

// Category-level imageOrder overrides, for when a festival's confirmed
// photography convention (see FESTIVALS above) doesn't actually hold for
// one specific category within it. Confirmed 2026-08-06 by opening the
// source files directly: Bakra Eid's T-shirt "main" (no-suffix) photos are
// marketing composites (child model, branding, festival backdrop), not
// product shots — the "S1" angle is the clean flat-lay meant to be the
// thumbnail. Every other Bakra Eid category keeps the festival's
// main-first convention; this override is scoped to tshirt only.
const IMAGE_ORDER_OVERRIDES = {
  'bakra eid': { tshirt: 's1-first' },
};

function resolveImageOrder(festivalFolder, categoryFolder) {
  return IMAGE_ORDER_OVERRIDES[festivalFolder]?.[categoryFolder] || festivalMeta(festivalFolder).imageOrder;
}

function categoryMeta(categoryFolder) {
  const meta = CATEGORIES[categoryFolder];
  if (!meta) throw new Error(`Unknown category folder: "${categoryFolder}" — add it to skuGenerator.js CATEGORIES`);
  return meta;
}

// Reverse lookup: deployed category SLUG (e.g. 'sleep-suit', what's
// actually stored on a live product record) -> category META. Needed by
// anything reading already-imported data (e.g. validate-catalog.js), which
// only ever has the slug on hand, not the original content/ folder name.
function categoryMetaBySlug(categorySlug) {
  const meta = Object.values(CATEGORIES).find(c => c.slug === categorySlug);
  if (!meta) throw new Error(`Unknown category slug: "${categorySlug}"`);
  return meta;
}

// "Sky Blue" -> "SKY-BLUE" (SKU segment); matches the real precedent found
// in the existing relationship-onesie CSV (RELATIONSHIP-ONESIE-2000-SKY-BLUE).
function colorSkuSegment(color) {
  return String(color).trim().toUpperCase().replace(/\s+/g, '-');
}

// "Sky Blue" -> "sky-blue" (URL/DB slug form) — same normalization used
// throughout the existing backend (colorSlug in reseed-relationship-category.js).
function colorSlug(color) {
  return String(color).trim().toLowerCase().replace(/\s+/g, '-');
}

function buildProductSku(festivalFolder, categoryFolder, parentId) {
  const fest = festivalMeta(festivalFolder);
  const cat = categoryMeta(categoryFolder);
  return `${fest.skuPrefix}-${cat.skuPrefix}-${parentId}`;
}

function buildVariantSku(productSku, color) {
  return `${productSku}-${colorSkuSegment(color)}`;
}

// Is this color allowed for this category? (Phase 4 spec: Sleepsuit =
// everything except Black; T-Shirt = White/Black only; Onesie/Romper = all.)
function isColorAllowed(categoryFolder, color) {
  return colorAllowedForMeta(categoryMeta(categoryFolder), color);
}

// Same check, but keyed by the deployed category slug — see categoryMetaBySlug.
function isColorAllowedForSlug(categorySlug, color) {
  return colorAllowedForMeta(categoryMetaBySlug(categorySlug), color);
}

function colorAllowedForMeta(cat, color) {
  const c = String(color).trim().toLowerCase();
  if (cat.colorAllowlist && !cat.colorAllowlist.includes(c)) return false;
  if (cat.excludeColors && cat.excludeColors.includes(c)) return false;
  return true;
}

module.exports = {
  FESTIVALS, CATEGORIES,
  festivalMeta, categoryMeta, categoryMetaBySlug, resolveImageOrder,
  colorSkuSegment, colorSlug,
  buildProductSku, buildVariantSku,
  isColorAllowed, isColorAllowedForSlug,
};
