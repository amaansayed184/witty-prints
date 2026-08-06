#!/usr/bin/env node
/**
 * run-pipeline.js — orchestrates Stages 1-7 of the content ingestion
 * pipeline (Content Scanner -> Asset Discovery -> Asset Validator ->
 * S3 Upload Manager -> Retry/Resume -> Asset Manifest Generator ->
 * Master Catalog Builder). Stops before Stage 8 (Bulk Import into
 * DynamoDB) — that's M5's reseed-catalog.js, run only after the output
 * here has been reviewed.
 *
 * Dry-run by default (no S3 writes; --dry-run reuses image_urls.csv-style
 * placeholder public URLs so the master catalog's shape can be inspected
 * before spending any upload time/cost). Pass --upload to actually upload.
 *
 * Usage:
 *   node scripts/pipeline/run-pipeline.js --festival relationship --category onesie
 *   node scripts/pipeline/run-pipeline.js --festival relationship --category onesie --upload
 *   node scripts/pipeline/run-pipeline.js --upload                 # full catalog, all 4 festivals
 *   node scripts/pipeline/run-pipeline.js --upload --concurrency 8
 */

const fs = require('fs');
const path = require('path');
const { scanAll } = require('./contentScanner');
const { buildUploadJobs, buildManifest } = require('./manifestBuilder');
const { buildMasterCatalog } = require('./masterCatalogBuilder');
const { S3UploadManager } = require('./s3UploadManager');

function getArg(name) {
  const idx = process.argv.indexOf(`--${name}`);
  return idx > -1 ? process.argv[idx + 1] : null;
}

const CONTENT_ROOT = path.resolve(__dirname, '../../../content');
const OUTPUT_DIR = path.join(__dirname, 'output');
const CACHE_FILE = process.env.UPLOAD_CACHE_FILE
  ? path.resolve(process.env.UPLOAD_CACHE_FILE)
  : path.join(__dirname, 'upload-cache.json');

const festivalFilter = getArg('festival');
const categoryFilter = getArg('category');
const shouldUpload = process.argv.includes('--upload');
const concurrency = parseInt(getArg('concurrency') || '5', 10);

const IMAGES_BUCKET = process.env.IMAGES_BUCKET;
const IMAGES_CDN = process.env.IMAGES_CDN;
const AWS_REGION = process.env.AWS_REGION || 'ap-south-1';

async function main() {
  console.log('═'.repeat(70));
  console.log(' Witty Prints — Content Ingestion Pipeline (Stages 1-7)');
  console.log('═'.repeat(70));
  console.log(`  content/ root:  ${CONTENT_ROOT}`);
  console.log(`  Filter:         festival=${festivalFilter || '(all)'} category=${categoryFilter || '(all)'}`);
  console.log(`  Upload mode:    ${shouldUpload ? 'REAL UPLOAD to ' + IMAGES_BUCKET : 'DRY RUN (no S3 writes)'}`);
  console.log(`  Concurrency:    ${concurrency}\n`);

  if (shouldUpload && !IMAGES_BUCKET) {
    console.error('IMAGES_BUCKET env var is required for --upload.');
    process.exit(1);
  }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  // ── Stage 1+2: Content Scanner + Asset Discovery ──
  const scanResults = scanAll(CONTENT_ROOT, { festival: festivalFilter, category: categoryFilter });
  const scanWarnings = scanResults.flatMap(r => [
    ...r.warnings.map(w => `[scan] ${w}`),
    ...r.designs.flatMap(d => d.warnings.map(w => `[scan] ${r.festivalFolder}/${r.categoryFolder}: ${w}`)),
  ]);
  const totalDesigns = scanResults.reduce((sum, r) => sum + r.designs.length, 0);
  console.log(`Stage 1-2 (scan): ${scanResults.length} festival/category combos, ${totalDesigns} designs total, ${scanWarnings.length} warnings.\n`);

  // ── Stage 3+6: build upload job list (Asset Validator's color-allowlist
  //    check happens inside buildUploadJobs) ──
  const allJobs = [];
  const jobWarnings = [];
  for (const scanResult of scanResults) {
    const { jobs, warnings } = buildUploadJobs(scanResult);
    allJobs.push(...jobs.map(j => ({ ...j, _scanResult: scanResult })));
    jobWarnings.push(...warnings);
  }
  console.log(`Stage 3 (validate + job list): ${allJobs.length} assets to upload, ${jobWarnings.length} color-allowlist exclusions.\n`);

  // ── Stage 4+5: S3 Upload Manager (with resume) ──
  const uploadManager = new S3UploadManager({
    bucket: IMAGES_BUCKET, region: AWS_REGION, cdnDomain: IMAGES_CDN,
    cacheFile: CACHE_FILE, concurrency, dryRun: !shouldUpload,
  });
  console.log(`Stage 4-5 (upload): starting ${allJobs.length} uploads...`);
  const uploadResults = await uploadManager.uploadBatch(allJobs);
  console.log(`  uploaded=${uploadManager.stats.uploaded} skipped(cached)=${uploadManager.stats.skipped} failed=${uploadManager.stats.failed}\n`);

  const failedUploads = uploadResults.filter(r => !r.success);
  if (failedUploads.length > 0) {
    console.log(`  ${failedUploads.length} upload failures (first 5):`);
    failedUploads.slice(0, 5).forEach(f => console.log(`    ${f.localPath} -> ${f.error}`));
    console.log('');
  }

  // ── Stage 6: Asset Manifest Generator (per scan-result group, since
  //    upload results are indexed against the flat allJobs array) ──
  const manifestAll = [];
  const masterCatalogAll = [];
  const catalogWarnings = [];

  let cursor = 0;
  for (const scanResult of scanResults) {
    const { jobs } = buildUploadJobs(scanResult);
    const resultsForThisGroup = uploadResults.slice(cursor, cursor + jobs.length);
    cursor += jobs.length;

    const { manifest, byProductColor, sizeChartByProduct } = buildManifest(jobs, resultsForThisGroup);
    manifestAll.push(...manifest);

    // ── Stage 7: Master Catalog Builder ──
    const { products, warnings } = buildMasterCatalog(scanResult, byProductColor, sizeChartByProduct);
    masterCatalogAll.push(...products);
    catalogWarnings.push(...warnings);
  }

  console.log(`Stage 6 (manifest): ${manifestAll.length} asset entries.`);
  console.log(`Stage 7 (master catalog): ${masterCatalogAll.length} products built, ${catalogWarnings.length} warnings.\n`);

  // ── Write outputs ──
  const suffix = [festivalFilter, categoryFilter].filter(Boolean).join('-') || 'all';
  const manifestPath = path.join(OUTPUT_DIR, `manifest-${suffix}.json`);
  const catalogPath = path.join(OUTPUT_DIR, `master-catalog-${suffix}.json`);
  const reportPath = path.join(OUTPUT_DIR, `pipeline-report-${suffix}.json`);

  fs.writeFileSync(manifestPath, JSON.stringify(manifestAll, null, 2));
  fs.writeFileSync(catalogPath, JSON.stringify(masterCatalogAll, null, 2));
  fs.writeFileSync(reportPath, JSON.stringify({
    generatedAt: new Date().toISOString(),
    mode: shouldUpload ? 'upload' : 'dry-run',
    filter: { festival: festivalFilter, category: categoryFilter },
    stats: {
      combosScanned: scanResults.length, designsScanned: totalDesigns,
      assetsQueued: allJobs.length, uploaded: uploadManager.stats.uploaded,
      skippedCached: uploadManager.stats.skipped, uploadFailed: uploadManager.stats.failed,
      productsBuilt: masterCatalogAll.length,
    },
    warnings: [...scanWarnings, ...jobWarnings, ...catalogWarnings],
  }, null, 2));

  console.log('═'.repeat(70));
  console.log(`  Manifest:        ${manifestPath}`);
  console.log(`  Master catalog:  ${catalogPath}`);
  console.log(`  Full report:     ${reportPath}`);
  console.log('═'.repeat(70));

  if (!shouldUpload) {
    console.log('\nDRY RUN — no images were uploaded to S3, no data was written.');
    console.log('Inspect the master catalog above, then re-run with --upload once it looks right.\n');
  }
}

main().catch(err => { console.error('\nFatal error:', err); process.exit(1); });
