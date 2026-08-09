#!/usr/bin/env node
/**
 * import-navratri.js — one-off importer for the Navratri festival.
 *
 * Doesn't go through contentScanner/manifestBuilder/masterCatalogBuilder
 * (those are CSV-driven, built around a WooCommerce export with per-color
 * subfolders). Navratri has neither: content/Navratri/<Category>/<Design>/
 * is one folder per design, no color subfolders at all — every garment in
 * every photo is white, per explicit instruction, not a gap. Still reuses
 * S3UploadManager (upload-with-resume) and skuGenerator (SKU/slug identity)
 * as-is, and writes output in exactly the shape import-catalog.js already
 * expects, so that script needs zero changes to consume it.
 *
 * Data-quality issues found and handled while writing this (see inline
 * comments below for each):
 *   1. Onesie/"My Eighth Day of Navratri Nikitha...": 9 files, not 5 — a
 *      full duplicate copy of "My seventh Day of Navratri Aarav"'s 4 images
 *      got copied in alongside Nikitha's own real 4. Confirmed by opening
 *      both — Nikitha's own images are genuine ("MY EIGHTH DAY... NIKITHA"
 *      actually printed on the garment), the Aarav-named files are the
 *      contamination.
 *   2. Romper/"My seventh Day of Navratri Aarav...": 7 files, not 5 — 2
 *      stray files from "My Fifth Day of Navratri Harika"'s set landed in
 *      here too. Same fix: exclude by filename.
 *   3. Onesie/"My sixth Day of Navratri preethi...": has a real base .jpg
 *      PLUS a second, garbled-filename .png with no numeric suffix (a
 *      file-copy rename collision — the corrupted name literally contains
 *      fragments of "My Fifth Day...Harika" mashed into "...sixth Day...
 *      preethi..."). Confirmed by opening it: the actual image content is
 *      genuine "MY SIXTH DAY OF NAVRATRI PREETHI" art, just filed as a
 *      second unsuffixed image instead of "-3". Kept as a 4th gallery image
 *      rather than discarded — it's real content, just misnamed.
 * Verified these are the only 3 anomalies via a full pass over every folder
 * (file-count check + unsuffixed-file-count check), not a sample.
 *
 * Usage:
 *   node scripts/pipeline/import-navratri.js                    # dry-run, no uploads/writes
 *   node scripts/pipeline/import-navratri.js --upload            # really upload to S3 (writes upload-cache-navratri.json, resumable)
 *   node scripts/pipeline/import-navratri.js --upload --write    # upload AND write output/master-catalog-navratri.json
 */

const fs = require('fs');
const path = require('path');
const { S3UploadManager } = require('./s3UploadManager');
const { festivalMeta, categoryMeta, buildProductSku, buildVariantSku, colorSlug } = require('./skuGenerator');

const CONTENT_ROOT = path.resolve(__dirname, '../../../content/Navratri');
const OUTPUT_DIR = path.resolve(__dirname, 'output');
const CACHE_FILE = path.resolve(__dirname, 'upload-cache-navratri.json');

const BUCKET = process.env.IMAGES_BUCKET || 'wittyprints-images-319585546613';
const REGION = process.env.AWS_REGION || 'ap-south-1';

const DO_UPLOAD = process.argv.includes('--upload');
const DO_WRITE = process.argv.includes('--write');

// content/ folder name -> categoryMeta() key. Only these 3 — Navratri has
// no Sleep Suit content at all (confirmed: only Onesie/Romper/Tshirt exist
// under content/Navratri), matching frontend/public/thumnails for shop by
// product/navratri/ also only having 3 icons, not 4.
const CATEGORY_FOLDERS = { Onesie: 'onesie', Romper: 'romper', Tshirt: 'tshirt' };

// Real per-category pricing, matching every other festival's own products
// exactly (queried live from DynamoDB before writing this) — explicit
// instruction to reuse existing pricing, not invent new numbers.
const CATEGORY_PRICING = {
  onesie: { basePrice: 900, salePrice: 675 },
  romper: { basePrice: 950, salePrice: 750 },
  tshirt: { basePrice: 800, salePrice: 600 },
};

// The "9 Days" bundle in each category is a different kind of product (a
// set covering all 9 "Day X" designs, not one design) — priced separately,
// per explicit instruction (reusing the number already sitting in
// MonthlyCampaign.jsx's placeholder, ₹5,000/₹4,250 — a real 15% off, not
// the "-20%" that placeholder's tag claimed).
const BUNDLE_PRICING = { basePrice: 5000, salePrice: 4250 };
const BUNDLE_NUMBER = 2100; // kept well clear of the 22 regular designs' 2000-2021 range

const SIZES = ['0-3 Months', '3-6 Months', '6-9 Months', '9-12 Months', '12-18 Months'];

// Anomaly #1 and #2 (see file header) — exclude contamination by exact
// filename, scoped to the ONE folder it was found in. Global-by-filename
// exclusion is wrong here: the contaminating files are exact-name copies
// of another design's REAL files, so blacklisting the filename everywhere
// would also strip that other design's own legitimate standalone folder
// (caught live — Aarav's own folder came out with 0 images before this was
// scoped). Anomaly #3 needs no exclusion (its extra file is genuine, kept
// as a bonus gallery image).
const EXCLUDE_FILES_BY_FOLDER = {
  'My Eighth Day of Navratri Nikitha Customize Onesie_Romper': new Set([
    'My seventh Day of Navratri Aarav Customize Onesie_Romper-1.png',
    'My seventh Day of Navratri Aarav Customize Onesie_Romper-2.png',
    'My seventh Day of Navratri Aarav Customize Onesie_Romper-3.png',
    'My seventh Day of Navratri Aarav Customize Onesie_Romper.jpg',
  ]),
  'My seventh Day of Navratri Aarav Customize Sleep Suit': new Set([
    'My Fifth Day of Navratri Harika Customize Sleep Suit-1.png',
    'My Fifth Day of Navratri Harika Customize Sleep Suit.png',
  ]),
};

function isBundleFolder(designFolder) {
  return /9\s*days?\s*navratri/i.test(designFolder);
}

/**
 * Cleans a folder/design name into a real display name — strips the
 * trailing garment-type text (which frequently doesn't match the design's
 * actual category folder — a data-quality issue, not a naming choice; see
 * PRODUCTION_CHECKLIST.md's bulk-upload category-casing note for the same
 * class of issue found earlier this project) and replaces it with the
 * product's real, verified category.
 */
// Genuine spelling typos in the source folder names, not a structural
// artifact like the garment-type suffixes above — fixed on explicit
// instruction, kept separate from the structural cleanup since correcting
// wording is a content call, not a technical one. Matched case-insensitively
// as a whole word so this doesn't accidentally clip a legitimate substring.
const WORD_TYPO_FIXES = {
  goddesss: 'Goddess',
  frist: 'First',
};

function fixTypos(name) {
  return name.replace(/\b\w+\b/g, (word) => WORD_TYPO_FIXES[word.toLowerCase()] || word);
}

function cleanDesignName(rawFolderName, categoryDisplayName) {
  let name = rawFolderName.replace(/_/g, ' ');
  name = name.replace(/\s*-?\s*customi[sz]e.*$/i, '');
  name = name.replace(/\s*-\s*(onesie(\s*\/?\s*romper)?|romper(\s*\/?\s*onesie)?|t[\s-]?shirt|sleep\s*suit|sleepsuit)\s*\d*\s*$/i, '');
  name = name.replace(/\s+(onesie(\s*\/?\s*romper)?|romper(\s*\/?\s*onesie)?|t[\s-]?shirt|sleep\s*suit|sleepsuit)\s*\d*\s*$/i, '');
  name = name.trim().replace(/\s{2,}/g, ' ');
  name = name
    .split(' ')
    .map((w) => (w.length ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(' ');
  name = fixTypos(name);
  return `${name} Customized ${categoryDisplayName}`;
}

function classifyFiles(designDir) {
  const folderName = path.basename(designDir);
  const exclude = EXCLUDE_FILES_BY_FOLDER[folderName] || new Set();
  const entries = fs.readdirSync(designDir).filter((f) => !exclude.has(f));
  let sizeChart = null;
  const suffixed = { 1: null, 2: null, 3: null };
  const unsuffixed = [];

  for (const fname of entries) {
    const ext = path.extname(fname);
    if (!/\.(jpe?g|png)$/i.test(ext)) continue;
    if (/size\s*chart/i.test(fname)) { sizeChart = fname; continue; }
    const m = fname.match(/-([123])\.[a-z]+$/i);
    if (m) { suffixed[m[1]] = fname; continue; }
    unsuffixed.push(fname);
  }

  // Prefer .jpg/.jpeg as the true base (matches the convention in 70 of 72
  // designs) — any other unsuffixed file is real bonus content (anomaly
  // #3), not discarded, just ordered after the numbered angles.
  unsuffixed.sort((a, b) => {
    const aJpg = /\.jpe?g$/i.test(a) ? 0 : 1;
    const bJpg = /\.jpe?g$/i.test(b) ? 0 : 1;
    return aJpg - bJpg;
  });
  const [base, ...extras] = unsuffixed;

  const ordered = [base, suffixed[1], suffixed[2], suffixed[3], ...extras].filter(Boolean);
  return { orderedImages: ordered, sizeChart };
}

function scanCategory(folderName, categorySlugKey) {
  const cat = categoryMeta(categorySlugKey);
  const categoryDir = path.join(CONTENT_ROOT, folderName);
  const designFolders = fs.readdirSync(categoryDir).filter((f) =>
    fs.statSync(path.join(categoryDir, f)).isDirectory()
  );

  const regular = designFolders.filter((f) => !isBundleFolder(f)).sort((a, b) => a.localeCompare(b));
  const bundle = designFolders.find((f) => isBundleFolder(f));

  const designs = [];
  const usedNames = new Set();

  regular.forEach((folder, i) => {
    const parentId = 2000 + i;
    const { orderedImages, sizeChart } = classifyFiles(path.join(categoryDir, folder));
    let name = cleanDesignName(folder, cat.name);
    if (usedNames.has(name)) {
      let n = 2;
      while (usedNames.has(`${name} (${n})`)) n++;
      name = `${name} (${n})`;
    }
    usedNames.add(name);
    designs.push({
      parentId, name, folder, categorySlugKey,
      dir: path.join(categoryDir, folder),
      images: orderedImages, sizeChart,
      pricing: CATEGORY_PRICING[categorySlugKey],
      isBundle: false,
    });
  });

  if (bundle) {
    const { orderedImages, sizeChart } = classifyFiles(path.join(categoryDir, bundle));
    designs.push({
      parentId: BUNDLE_NUMBER,
      name: `9 Days Navratri Outfit Set - ${cat.name}`,
      folder: bundle,
      categorySlugKey,
      dir: path.join(categoryDir, bundle),
      images: orderedImages, sizeChart,
      pricing: BUNDLE_PRICING,
      isBundle: true,
    });
  }

  return designs;
}

function buildUploadJobs(design) {
  const fest = festivalMeta('navratri');
  const cat = categoryMeta(design.categorySlugKey);
  const productSku = buildProductSku('navratri', design.categorySlugKey, design.parentId);
  const variantSku = buildVariantSku(productSku, 'White');
  const slug = colorSlug('White');

  const jobs = [];
  design.images.forEach((fname, i) => {
    const ext = path.extname(fname);
    const angleName = i === 0 ? 'main' : `angle-${i}`;
    const s3Key = `products/${variantSku}/${slug}/${angleName}${ext}`;
    jobs.push({ localPath: path.join(design.dir, fname), s3Key, kind: 'variant' });
  });
  if (design.sizeChart) {
    const ext = path.extname(design.sizeChart);
    jobs.push({ localPath: path.join(design.dir, design.sizeChart), s3Key: `products/${productSku}/size-chart${ext}`, kind: 'sizechart' });
  }

  return { productSku, variantSku, jobs, fest, cat };
}

async function main() {
  const allDesigns = [];
  for (const [folderName, catKey] of Object.entries(CATEGORY_FOLDERS)) {
    allDesigns.push(...scanCategory(folderName, catKey));
  }

  console.log(`Found ${allDesigns.length} designs across ${Object.keys(CATEGORY_FOLDERS).length} categories`);
  console.log(`  Regular: ${allDesigns.filter((d) => !d.isBundle).length}   Bundle: ${allDesigns.filter((d) => d.isBundle).length}`);

  const uploader = new S3UploadManager({
    bucket: BUCKET, region: REGION, cacheFile: CACHE_FILE,
    concurrency: 6, dryRun: !DO_UPLOAD,
  });

  const products = [];
  let missingSizeChart = 0;

  for (const design of allDesigns) {
    const { productSku, variantSku, jobs, fest, cat } = buildUploadJobs(design);
    if (!design.sizeChart) missingSizeChart++;

    const results = await uploader.uploadBatch(jobs);
    const failed = results.filter((r) => !r.success);
    if (failed.length) {
      console.error(`  ${productSku}: ${failed.length} upload(s) failed — ${failed.map((f) => f.error).join('; ')}`);
      continue;
    }

    const variantImages = results.filter((r) => r.kind === 'variant').map((r) => r.url);
    const sizeChartUrl = results.find((r) => r.kind === 'sizechart')?.url || null;

    products.push({
      sku: productSku,
      slug: productSku.toLowerCase(),
      name: design.name,
      title: design.name,
      shortDescription: '',
      longDescription: '',
      festival: fest.slug,
      festivalName: fest.name,
      category: cat.slug,
      subCategory: null,
      basePrice: design.pricing.basePrice,
      salePrice: design.pricing.salePrice,
      colors: ['White'],
      sizes: SIZES,
      defaultColor: 'White',
      featuredImage: variantImages[0],
      images: variantImages,
      video: null,
      sizeChart: sizeChartUrl,
      gender: 'unisex',
      ageGroup: 'infant',
      featured: false,
      trending: false,
      tags: design.isBundle ? ['bundle', 'monthly-campaign'] : [],
      status: 'active',
      variants: [{
        color: 'White', colorSlug: 'white', sku: variantSku,
        images: variantImages, salePrice: design.pricing.salePrice,
        regularPrice: design.pricing.basePrice, stock: 100,
      }],
      designCode: design.folder,
    });
  }

  console.log(`\nBuilt ${products.length}/${allDesigns.length} product records (${missingSizeChart} missing a size chart)`);
  console.log(uploader.dryRun
    ? '[dry-run] No files uploaded — pass --upload to actually upload to S3.'
    : `Uploaded: ${uploader.stats.uploaded}  Skipped (cached): ${uploader.stats.skipped}  Failed: ${uploader.stats.failed}`);

  if (DO_WRITE) {
    if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    const outPath = path.join(OUTPUT_DIR, 'master-catalog-navratri.json');
    fs.writeFileSync(outPath, JSON.stringify(products, null, 2), 'utf-8');
    console.log(`\nWrote ${outPath}`);
  } else {
    console.log('\nPass --write to save output/master-catalog-navratri.json for import-catalog.js.');
  }
}

main().catch((err) => { console.error('Fatal error:', err); process.exit(1); });
