#!/usr/bin/env node
/**
 * validate-catalog.js
 *
 * M10 — full structural validation of the live product catalog against
 * every item in the Phase 9 checklist. Statistical, not exhaustive, for
 * the one check that's genuinely expensive (live S3 URL reachability) —
 * same "statistical over exhaustive" call already made for the original
 * P.1 catalog validation, for the same reason: a systemic import bug shows
 * up just as reliably in a sample as in every record, without spending
 * minutes issuing 9,500+ HTTP requests on every run.
 *
 * Checks, across every product META record and its variants:
 *   ✅ SKU            — present, unique across the whole catalog
 *   ✅ Unique ID       — SKU *is* the product identifier in this schema
 *                        (see skuGenerator.js) — no separate "ID" to check
 *   ✅ Slug            — present, unique, matches sku.toLowerCase()
 *   ✅ Festival        — present, one of the real seeded festivals
 *   ✅ Category        — present, one of the real seeded categories
 *   ✅ Regular Price   — basePrice numeric > 0
 *   ✅ Sale Price      — salePrice numeric > 0, <= basePrice
 *   ✅ Thumbnail       — featuredImage present, valid URL, not old WordPress host
 *   ✅ Gallery Images  — images[] non-empty, all valid URLs
 *   ✅ Variation Images — every declared color has a VARIANT# item with images[]
 *   ✅ Video           — field exists on the schema (nullable — deferred per
 *                        explicit scope decision, never required to be populated)
 *   ✅ Size Chart      — sizeChart present, valid URL
 *   ✅ Correct Colors  — matches the Phase 4 per-category allowlist (no
 *                        Black on Sleepsuit, only White/Black on T-Shirt)
 *   ✅ Correct Sizes   — matches the canonical 5-size list
 *   ✅ Working S3 URLs — statistical sample, real HTTP HEAD requests
 *   No duplicate SKU/slug. No missing products (every festival x category
 *   combination has the expected count). No broken image links (sampled).
 *   No missing variations (declared colors == VARIANT# items, by color,
 *   not just by count).
 *
 * Usage:
 *   aws configure   # or otherwise have real AWS credentials active
 *   node scripts/validate-catalog.js [--sample-size N] [--no-url-check]
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, QueryCommand } = require('@aws-sdk/lib-dynamodb');
const { FESTIVALS, CATEGORIES, isColorAllowedForSlug } = require('./pipeline/skuGenerator');

const REGION = process.env.AWS_REGION || 'ap-south-1';
const TABLE = process.env.MAIN_TABLE || 'wittyprints-main';
const OLD_WORDPRESS_HOST = 'festival.wittyprints.in';
const CONCURRENCY = 15;

const KNOWN_FESTIVAL_SLUGS = new Set(Object.values(FESTIVALS).map(f => f.slug));
const KNOWN_CATEGORY_SLUGS = new Set(Object.values(CATEGORIES).map(c => c.slug));
const EXPECTED_DESIGNS_PER_COMBO = 28; // every festival x category has exactly 28 designs — see contentScanner.js's verified 1:1 CSV-row/DN-folder correspondence
const EXPECTED_SIZES = ['0-3 Months', '3-6 Months', '6-9 Months', '9-12 Months', '12-18 Months'];

function getArg(name) {
  const idx = process.argv.indexOf(`--${name}`);
  return idx > -1 ? process.argv[idx + 1] : null;
}
const SAMPLE_SIZE = parseInt(getArg('sample-size') || '40', 10);
const SKIP_URL_CHECK = process.argv.includes('--no-url-check');

const client = new DynamoDBClient({ region: REGION });
const doc = DynamoDBDocumentClient.from(client);

async function fetchAllProducts() {
  const products = [];
  let ExclusiveStartKey;
  do {
    const res = await doc.send(new QueryCommand({
      TableName: TABLE,
      IndexName: 'GSI1',
      KeyConditionExpression: 'GSI1PK = :pk',
      ExpressionAttributeValues: { ':pk': 'TYPE#PRODUCT' },
      ExclusiveStartKey,
    }));
    products.push(...res.Items);
    ExclusiveStartKey = res.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return products;
}

async function fetchVariants(sku) {
  const res = await doc.send(new QueryCommand({
    TableName: TABLE,
    KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
    ExpressionAttributeValues: { ':pk': `PRODUCT#${sku}`, ':sk': 'VARIANT#' },
  }));
  return res.Items;
}

async function mapWithConcurrency(items, limit, fn) {
  const results = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const current = idx++;
      results[current] = await fn(items[current], current);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

function isValidHttpUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function looksGarbled(text) {
  if (!text || typeof text !== 'string') return true;
  const trimmed = text.trim();
  if (trimmed.length < 3) return true;
  if (/�/.test(trimmed)) return true;
  if (/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(trimmed)) return true;
  return false;
}

function sameSizeSet(a, b) {
  if (!Array.isArray(a) || a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every(s => setA.has(s));
}

function headCheck(url) {
  return new Promise((resolve) => {
    let u;
    try { u = new URL(url); } catch { return resolve({ url, ok: false, reason: 'malformed URL' }); }
    const req = https.request(u, { method: 'HEAD', timeout: 8000 }, (res) => {
      resolve({ url, ok: res.statusCode >= 200 && res.statusCode < 400, reason: `HTTP ${res.statusCode}` });
      res.resume();
    });
    req.on('error', (err) => resolve({ url, ok: false, reason: err.message }));
    req.on('timeout', () => { req.destroy(); resolve({ url, ok: false, reason: 'timeout' }); });
    req.end();
  });
}

async function main() {
  console.log(`Fetching all products from ${TABLE} (${REGION})...`);
  const products = await fetchAllProducts();
  console.log(`Found ${products.length} products.\n`);

  const issues = [];
  const skuSeen = new Map();
  const slugSeen = new Map();
  const festivalCategoryCounts = new Map();
  const allImageUrls = [];

  for (const p of products) {
    const sku = p.sku;
    const label = sku || `[NO SKU] PK=${p.PK}`;

    // SKU / unique ID
    if (!sku) issues.push({ sku: label, issue: 'Missing sku field' });
    else skuSeen.set(sku, (skuSeen.get(sku) || 0) + 1);

    // Slug
    if (!p.slug) {
      issues.push({ sku: label, issue: 'Missing slug field' });
    } else {
      slugSeen.set(p.slug, (slugSeen.get(p.slug) || 0) + 1);
      if (sku && p.slug !== sku.toLowerCase()) {
        issues.push({ sku: label, issue: `slug "${p.slug}" does not match sku.toLowerCase() "${sku.toLowerCase()}"` });
      }
    }

    if (looksGarbled(p.name) && looksGarbled(p.title)) {
      issues.push({ sku: label, issue: `Garbled or missing name/title: name="${p.name}" title="${p.title}"` });
    }

    // Festival / Category
    if (!p.festival) issues.push({ sku: label, issue: 'Missing festival field' });
    else if (!KNOWN_FESTIVAL_SLUGS.has(p.festival)) issues.push({ sku: label, issue: `Unknown festival slug: "${p.festival}"` });
    if (!p.category) issues.push({ sku: label, issue: 'Missing category field' });
    else if (!KNOWN_CATEGORY_SLUGS.has(p.category)) issues.push({ sku: label, issue: `Unknown category slug: "${p.category}"` });

    // Prices
    for (const field of ['basePrice', 'salePrice']) {
      const v = p[field];
      if (typeof v !== 'number' || Number.isNaN(v) || v <= 0) {
        issues.push({ sku: label, issue: `${field} is not a positive number: ${JSON.stringify(v)}` });
      }
    }
    if (typeof p.salePrice === 'number' && typeof p.basePrice === 'number' && p.salePrice > p.basePrice) {
      issues.push({ sku: label, issue: `salePrice (${p.salePrice}) > basePrice (${p.basePrice})` });
    }

    // Colors / Sizes
    if (!Array.isArray(p.colors) || p.colors.length === 0) {
      issues.push({ sku: label, issue: 'colors[] is empty or missing' });
    } else if (p.category) {
      for (const c of p.colors) {
        if (!isColorAllowedForSlug(p.category, c)) {
          issues.push({ sku: label, issue: `Color "${c}" is not allowed for category "${p.category}" (Phase 4 color rules)` });
        }
      }
    }
    if (!Array.isArray(p.sizes) || p.sizes.length === 0) {
      issues.push({ sku: label, issue: 'sizes[] is empty or missing' });
    } else if (!sameSizeSet(p.sizes, EXPECTED_SIZES)) {
      issues.push({ sku: label, issue: `sizes[] does not match the canonical size list: [${p.sizes.join(', ')}]` });
    }

    // Thumbnail
    if (!p.featuredImage) {
      issues.push({ sku: label, issue: 'Missing featuredImage (thumbnail)' });
    } else if (!isValidHttpUrl(p.featuredImage)) {
      issues.push({ sku: label, issue: `Malformed featuredImage URL: ${p.featuredImage}` });
    } else if (p.featuredImage.includes(OLD_WORDPRESS_HOST)) {
      issues.push({ sku: label, issue: `featuredImage still points at old WordPress host: ${p.featuredImage}` });
    } else {
      allImageUrls.push(p.featuredImage);
    }

    // Gallery images
    if (!Array.isArray(p.images) || p.images.length === 0) {
      issues.push({ sku: label, issue: 'images[] is empty or missing' });
    } else {
      for (const url of p.images) {
        if (!isValidHttpUrl(url)) issues.push({ sku: label, issue: `Malformed image URL: ${url}` });
        else if (url.includes(OLD_WORDPRESS_HOST)) issues.push({ sku: label, issue: `Image URL still points at old WordPress host: ${url}` });
        else allImageUrls.push(url);
      }
    }

    // Video — schema-ready field, deliberately not required to be populated
    // (deferred per explicit instruction: "focus after deployment in main
    // account"). Only flagged if the key is missing entirely, which would
    // mean a future re-import regressed the schema, not that video is unset.
    if (!('video' in p)) {
      issues.push({ sku: label, issue: 'video field missing from schema entirely (should be present, null is fine)' });
    }

    // Size chart
    if (!p.sizeChart) {
      issues.push({ sku: label, issue: 'Missing sizeChart' });
    } else if (!isValidHttpUrl(p.sizeChart)) {
      issues.push({ sku: label, issue: `Malformed sizeChart URL: ${p.sizeChart}` });
    } else {
      allImageUrls.push(p.sizeChart);
    }

    const key = `${p.festival || '(none)'} > ${p.category || '(none)'}`;
    festivalCategoryCounts.set(key, (festivalCategoryCounts.get(key) || 0) + 1);
  }

  // Duplicate SKU / slug
  for (const [sku, count] of skuSeen) {
    if (count > 1) issues.push({ sku, issue: `Duplicate SKU appears ${count} times` });
  }
  for (const [slug, count] of slugSeen) {
    if (count > 1) issues.push({ sku: slug, issue: `Duplicate slug appears ${count} times` });
  }

  // No missing products — every festival x category combo should have
  // exactly EXPECTED_DESIGNS_PER_COMBO products.
  for (const fest of Object.values(FESTIVALS)) {
    for (const cat of Object.values(CATEGORIES)) {
      const key = `${fest.slug} > ${cat.slug}`;
      const count = festivalCategoryCounts.get(key) || 0;
      if (count !== EXPECTED_DESIGNS_PER_COMBO) {
        issues.push({ sku: key, issue: `Expected ${EXPECTED_DESIGNS_PER_COMBO} products, found ${count}` });
      }
    }
  }

  // Variant<->product linkage, concurrency-limited across all products.
  // Checked by COLOR, not just count — two mismatched-but-equal-length
  // lists (e.g. a substituted color) would pass a count-only check.
  console.log(`Checking variant linkage for ${products.length} products (concurrency ${CONCURRENCY})...`);
  await mapWithConcurrency(products, CONCURRENCY, async (p) => {
    if (!p.sku) return;
    const variants = await fetchVariants(p.sku);
    const declaredColors = new Set((p.colors || []).map(c => c.toLowerCase()));
    const variantColors = new Set(variants.map(v => (v.color || '').toLowerCase()));

    for (const c of declaredColors) {
      if (!variantColors.has(c)) issues.push({ sku: p.sku, issue: `Declared color "${c}" has no matching VARIANT# item` });
    }
    for (const c of variantColors) {
      if (!declaredColors.has(c)) issues.push({ sku: p.sku, issue: `VARIANT# item for color "${c}" exists but isn't in the product's declared colors[]` });
    }

    for (const v of variants) {
      if (!Array.isArray(v.images) || v.images.length === 0) {
        issues.push({ sku: p.sku, issue: `Variant ${v.SK} has no images` });
      } else {
        for (const url of v.images) {
          if (!isValidHttpUrl(url)) issues.push({ sku: p.sku, issue: `Variant ${v.SK} malformed image URL: ${url}` });
          else if (url.includes(OLD_WORDPRESS_HOST)) issues.push({ sku: p.sku, issue: `Variant ${v.SK} image still points at old WordPress host: ${url}` });
        }
      }
      if (typeof v.salePrice !== 'number' || v.salePrice <= 0) {
        issues.push({ sku: p.sku, issue: `Variant ${v.SK} salePrice is not a positive number: ${JSON.stringify(v.salePrice)}` });
      }
    }
  });

  // Working S3 URLs — statistical sample, real HTTP HEAD requests.
  let urlCheckResults = null;
  if (!SKIP_URL_CHECK && allImageUrls.length > 0) {
    const sampleSize = Math.min(SAMPLE_SIZE, allImageUrls.length);
    const shuffled = [...allImageUrls].sort(() => Math.random() - 0.5);
    const sample = shuffled.slice(0, sampleSize);
    console.log(`\nSpot-checking ${sampleSize} of ${allImageUrls.length} image URLs are actually reachable (HTTP HEAD)...`);
    const results = await mapWithConcurrency(sample, 10, headCheck);
    const broken = results.filter(r => !r.ok);
    for (const r of broken) {
      issues.push({ sku: '(sampled URL)', issue: `Broken image link: ${r.url} — ${r.reason}` });
    }
    urlCheckResults = { sampled: sampleSize, totalImageUrls: allImageUrls.length, broken: broken.length };
  }

  console.log('\n' + '='.repeat(70));
  console.log('CATALOG BREAKDOWN (festival > category)');
  console.log('='.repeat(70));
  for (const [key, count] of [...festivalCategoryCounts.entries()].sort()) {
    const flag = count !== EXPECTED_DESIGNS_PER_COMBO ? '  <-- expected ' + EXPECTED_DESIGNS_PER_COMBO : '';
    console.log(`  ${count.toString().padStart(4)}  ${key}${flag}`);
  }

  console.log('\n' + '='.repeat(70));
  console.log(`VALIDATION RESULT: ${issues.length === 0 ? 'NO ISSUES FOUND' : `${issues.length} ISSUE(S) FOUND`}`);
  console.log('='.repeat(70));
  for (const { sku, issue } of issues) {
    console.log(`  [${sku}] ${issue}`);
  }

  console.log(`\nTotal products checked: ${products.length}`);
  console.log(`Total issues: ${issues.length}`);
  if (urlCheckResults) {
    console.log(`Image URL spot-check: ${urlCheckResults.sampled}/${urlCheckResults.totalImageUrls} sampled, ${urlCheckResults.broken} broken`);
  }

  // Persist a durable report file, not just console output.
  const reportsDir = path.join(__dirname, 'reports');
  fs.mkdirSync(reportsDir, { recursive: true });
  const reportPath = path.join(reportsDir, `validation-report-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  fs.writeFileSync(reportPath, JSON.stringify({
    generatedAt: new Date().toISOString(),
    table: TABLE,
    totalProducts: products.length,
    totalIssues: issues.length,
    breakdown: Object.fromEntries(festivalCategoryCounts),
    urlCheckResults,
    issues,
  }, null, 2));
  console.log(`\nReport written: ${reportPath}`);

  process.exit(issues.length > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Validation script crashed:', err);
  process.exit(2);
});
