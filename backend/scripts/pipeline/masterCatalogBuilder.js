/**
 * masterCatalogBuilder.js — Stage 7 (Master Catalog Builder).
 *
 * Joins one scanFestivalCategory() result with its manifest lookup (S3
 * URLs, grouped by productSku+color) into the final product records this
 * pipeline exists to produce: one clean, permanent master-catalog JSON,
 * ready for Stage 8 (Bulk Import, M5) to write into DynamoDB.
 *
 * Applies every Phase 4 business rule in one place:
 *   - Regular/Sale price straight from the CSV, never swapped
 *   - Default color = White (thumbnail + default selected variant)
 *   - Per-category color allowlist (already enforced earlier, in
 *     manifestBuilder — colors that failed it never got uploaded, so they
 *     simply won't appear in byProductColor here)
 *   - Duplicate/non-global IDs fixed by using the already-globally-unique
 *     SKU (festival+category+parentId) as the real identifier throughout,
 *     never the bare WooCommerce numeric ID
 */

const { splitAttributeList } = require('./csvUtils');
const { festivalMeta, categoryMeta, buildProductSku, buildVariantSku, colorSlug } = require('./skuGenerator');

// Known CSV data-quality corrections, applied after normal CSV parsing.
// Ramadan Eid's onesie CSV carries the wrong price for every design —
// confirmed by the client the real price is regularPrice=900/salePrice=675,
// not what's in the source CSV. Kept here (not a one-off DynamoDB patch)
// so a future full pipeline re-run reproduces the correct price without a
// separate manual fix-up step.
const PRICE_OVERRIDES = {
  'ramadan eid': { onesie: { salePrice: 675, regularPrice: 900 } },
};

function parsePrice(value) {
  const n = Number(String(value || '').trim());
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * A row's own Sale/Regular price, falling back to the parent's if blank —
 * confirmed necessary for Ramadan, whose parent rows leave both columns
 * empty while every variation row has real prices. `override` (see
 * PRICE_OVERRIDES) takes precedence over everything the CSV says.
 */
function resolvePrice(row, parentRow, override) {
  if (override) return { salePrice: override.salePrice, regularPrice: override.regularPrice };
  const sale = parsePrice(row['Sale price']) ?? parsePrice(parentRow['Sale price']);
  const regular = parsePrice(row['Regular price']) ?? parsePrice(parentRow['Regular price']);
  return { salePrice: sale, regularPrice: regular };
}

/**
 * @param {object} scanResult - one entry from contentScanner.scanAll()
 * @param {Map} byProductColor - from manifestBuilder.buildManifest()
 * @param {Map} sizeChartByGroup - from manifestBuilder.buildManifest(), keyed
 *   by `${festivalFolder}::${categoryFolder}` - one shared size-chart URL
 *   per group, not one per product (every product in a group ships the
 *   same size chart image).
 * @returns {{ products: object[], warnings: string[] }}
 */
function buildMasterCatalog(scanResult, byProductColor, sizeChartByGroup) {
  const { festivalFolder, categoryFolder, designs } = scanResult;
  const sizeChartUrl = sizeChartByGroup.get(`${festivalFolder}::${categoryFolder}`) || null;
  const fest = festivalMeta(festivalFolder);
  const cat = categoryMeta(categoryFolder);
  const warnings = [];
  const products = [];
  if (!sizeChartUrl) warnings.push(`${festivalFolder}/${categoryFolder}: no size-chart image available for this group.`);
  const priceOverride = PRICE_OVERRIDES[festivalFolder]?.[categoryFolder] || null;
  if (priceOverride) {
    warnings.push(
      `${festivalFolder}/${categoryFolder}: price override applied to every product ` +
      `(regularPrice=${priceOverride.regularPrice}, salePrice=${priceOverride.salePrice}) — CSV prices ignored.`
    );
  }

  for (const design of designs) {
    const productSku = buildProductSku(festivalFolder, categoryFolder, design.parentId);

    // Build variants from whichever colors actually made it through upload
    // (manifestBuilder already dropped anything the category disallows).
    const variants = [];
    for (const [colorName] of Object.entries(design.colors)) {
      const images = byProductColor.get(`${productSku}::${colorName}`);
      if (!images || images.length === 0) continue; // excluded by color allowlist, or upload failed entirely

      const variationRow = design.variations.find(v => {
        const vColor = (v['Attribute 2 value(s)'] || '').trim().toLowerCase();
        return vColor === colorName.trim().toLowerCase();
      });
      const { salePrice, regularPrice } = resolvePrice(variationRow || {}, design.parent, priceOverride);
      if (salePrice == null || regularPrice == null) {
        warnings.push(`${productSku} / ${colorName}: missing sale/regular price in CSV — variant excluded.`);
        continue;
      }

      // The size chart is a real part of the gallery a customer scrolls
      // through (handleGetProduct serves VARIANT.images as the gallery,
      // not the top-level PRODUCT.images/sizeChart fields) - append it as
      // the final image here so every color's gallery actually ends with
      // it, matching the client's specified upload order.
      variants.push({
        color: colorName,
        colorSlug: colorSlug(colorName),
        sku: buildVariantSku(productSku, colorName),
        images: sizeChartUrl ? [...images, sizeChartUrl] : images,
        salePrice, regularPrice,
        stock: 100,
      });
    }

    if (variants.length === 0) {
      warnings.push(`${productSku}: no usable variants (no uploaded images or no valid price) — product skipped entirely.`);
      continue;
    }

    // Default color = White (Phase 4 spec) — already confirmed present on
    // every single design across the whole catalog; the fallback to the
    // first variant only exists as a safety net, not an expected path.
    let defaultVariant = variants.find(v => v.color.trim().toLowerCase() === 'white');
    if (!defaultVariant) {
      warnings.push(`${productSku}: no White variant available — falling back to "${variants[0].color}" as the default.`);
      defaultVariant = variants[0];
    }

    const { salePrice: productSalePrice, regularPrice: productRegularPrice } = resolvePrice(design.parent, design.parent, priceOverride);
    const sizes = splitAttributeList(design.parent['Attribute 1 value(s)']);
    if (sizes.length === 0) warnings.push(`${productSku}: no sizes found in CSV Attribute 1 value(s).`);

    products.push({
      sku: productSku,
      slug: productSku.toLowerCase(),
      name: design.parent.Name || `${cat.name} ${design.designCode}`,
      title: design.parent.Name || `${cat.name} ${design.designCode}`,
      shortDescription: design.parent['Short description'] || '',
      longDescription: design.parent.Description || '',
      // `festival` MUST be the slug, not the display name: handleCreateProduct
      // writes GSI1PK: `FESTIVAL#${body.festival}` verbatim, and the frontend
      // filters by festivalSlug (ProductListingPage.jsx's FESTIVAL_SLUGS set
      // uses lowercase-hyphenated values like "bakrid", "mothers-day") — the
      // same convention `category` already follows (e.g. 'sleep-suit', not
      // "Sleep Suit"). festivalName carries the display label separately.
      festival: fest.slug,
      festivalName: fest.name,
      category: cat.slug,
      subCategory: null,
      basePrice: productRegularPrice ?? defaultVariant.regularPrice,
      salePrice: productSalePrice ?? defaultVariant.salePrice,
      colors: variants.map(v => v.color),
      sizes,
      defaultColor: defaultVariant.color,
      featuredImage: defaultVariant.images[0],
      images: defaultVariant.images,
      video: null, // deferred per your explicit instruction — schema-ready, not populated
      sizeChart: sizeChartUrl,
      gender: 'unisex',
      ageGroup: 'infant',
      featured: false,
      trending: false,
      tags: [],
      status: 'active',
      variants,
      designCode: design.designCode, // traceability back to content/, not written to the live schema
    });
  }

  return { products, warnings };
}

module.exports = { buildMasterCatalog, resolvePrice, parsePrice };
