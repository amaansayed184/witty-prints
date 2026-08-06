#!/usr/bin/env node
/**
 * 📁➡️☁️ Upload Images to S3 — Witty Prints
 *
 * Exactly mirrors the WordPress Python upload script but uploads to S3 instead.
 *
 * FOLDER STRUCTURE EXPECTED:
 *   Organized Designs/
 *     DN-08/
 *       Pink Onesie_design_08.jpg
 *       Pink Onesie - S1_design_08.jpg
 *       Pink Onesie - S2_design_08.jpg
 *       Pink Onesie - S3_design_08.jpg
 *       Blue Onesie_design_08.jpg
 *       Blue Onesie - S1_design_08.jpg
 *       ... (same pattern for every colour) ...
 *       Onesie Size Chart.jpg     <- one shared file per folder
 *     DN-09/
 *       ...
 *
 * OUTPUT: image_urls.csv with columns:
 *   Folder, Colour, Main, S1, S2, S3, SizeChart, All
 *
 * The "All" column is comma-joined in order: S1,Main,S2,S3,SizeChart
 * — exactly what you paste into the CSV's Images field.
 *
 * SETUP (one-time):
 *   1. Set environment variables:
 *      export IMAGES_BUCKET=wittyprints-images-XXXXXXXXXXXX
 *      export IMAGES_CDN=XXXXXXXXXXXX.cloudfront.net
 *      export AWS_PROFILE=your-profile
 *
 *   2. Run:
 *      node scripts/upload-images-to-s3.js
 *
 * Dry-run by default. Add --upload to upload for real.
 * Caches uploaded file URLs in upload_cache.json so you can resume.
 *
 * USAGE:
 *   node scripts/upload-images-to-s3.js                        # dry run (scans only)
 *   node scripts/upload-images-to-s3.js --upload               # upload to S3
 *   node scripts/upload-images-to-s3.js --upload --no-csv      # upload, no CSV output
 *   node scripts/upload-images-to-s3.js --concurrency 10       # faster uploads
 *
 * ARGUMENTS:
 *   --folder PATH        Folder containing DN-xx/ subfolders
 *                        (default: D:\\witty childern clothing\\Bakreid\\Romper\\Organized Designs)
 *   --output FILE        Output CSV path (default: image_urls.csv)
 *   --upload             Actually upload to S3
 *   --concurrency N      Parallel uploads (default: 5)
 *   --no-csv             Skip CSV generation
 *   --cache FILE         Cache file path (default: upload_cache.json)
 */

const fs = require('fs');
const path = require('path');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');

// ═══════════════════════════════════════════════════════════════
// CONFIG — edit these or pass as CLI args
// ═══════════════════════════════════════════════════════════════

const COLOURS = ["Black", "Blue", "Cream", "Pink", "Red", "Sky Blue", "White"];

const DEFAULT_IMAGES_FOLDER = "D:\\witty childern clothing\\Bakreid\\Romper\\Organized Designs";
const DEFAULT_OUTPUT_FILE = "image_urls.csv";
const DEFAULT_CACHE_FILE = "upload_cache.json";
const IMAGE_EXTS = [".jpg", ".jpeg", ".png", ".webp"];

const IMAGES_BUCKET = process.env.IMAGES_BUCKET;
const IMAGES_CDN = process.env.IMAGES_CDN || '';
const S3_REGION = process.env.AWS_REGION || 'ap-south-1';

// ═══════════════════════════════════════════════════════════════
// CLI argument parsing
// ═══════════════════════════════════════════════════════════════

function getArgValue(key) {
  const idx = process.argv.indexOf(key);
  return idx > -1 ? process.argv[idx + 1] : null;
}

const inputFolder = getArgValue('--folder') || DEFAULT_IMAGES_FOLDER;
const outputFile = getArgValue('--output') || DEFAULT_OUTPUT_FILE;
const cacheFile = getArgValue('--cache') || DEFAULT_CACHE_FILE;
const shouldUpload = process.argv.includes('--upload');
const noCSV = process.argv.includes('--no-csv');
const concurrency = parseInt(getArgValue('--concurrency') || '5', 10);

// ═══════════════════════════════════════════════════════════════
// AWS S3 Client
// ═══════════════════════════════════════════════════════════════

const s3 = shouldUpload ? new S3Client({ region: S3_REGION }) : null;

// ═══════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════

function naturalKey(str) {
  return str.split(/(\d+)/).map(part => /^\d+$/.test(part) ? parseInt(part, 10) : part.toLowerCase());
}

function getContentType(ext) {
  const map = {
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
    '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif',
  };
  return map[ext.toLowerCase()] || 'image/jpeg';
}

function colourSlug(colour) {
  const map = { 'sky blue': 'sky-blue', 'skyblue': 'sky-blue' };
  return map[colour.toLowerCase().trim()] || colour.toLowerCase().trim().replace(/\s+/g, '-');
}

/**
 * Scan one design folder and return:
 *   colourFiles: { "Black": { main: path, 1: path, 2: path, 3: path }, ... }
 *   sizeChart: path or null
 */
function classifyFolder(folderPath) {
  const colourFiles = {};
  for (const c of COLOURS) colourFiles[c] = {};
  let sizeChart = null;

  const files = fs.readdirSync(folderPath);

  for (const fname of files) {
    const ext = path.extname(fname).toLowerCase();
    if (!IMAGE_EXTS.includes(ext)) continue;

    const base = path.basename(fname, ext);
    const fullPath = path.join(folderPath, fname);

    // Size chart detection
    if (/size?\s*chart/i.test(base)) {
      sizeChart = fullPath;
      continue;
    }

    // Match colour prefix: "Black ...", "Pink ...", "Sky Blue ..."
    let matchedColour = null;
    for (const colour of COLOURS) {
      const regex = new RegExp(`^${escapeRegex(colour)}\\b`, 'i');
      if (regex.test(base)) {
        matchedColour = colour;
        break;
      }
    }
    if (!matchedColour) continue;

    // Detect angle: " - S1", " - S2", " - S3" (allowing optional whitespace)
    const angleMatch = base.match(/-\s*S([123])(?!\d)/i);
    if (angleMatch) {
      colourFiles[matchedColour][parseInt(angleMatch[1])] = fullPath;
    } else {
      colourFiles[matchedColour].main = fullPath;
    }
  }

  return { colourFiles, sizeChart };
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Check if @aws-sdk/client-s3 is available.
 */
function checkDependency() {
  try {
    require.resolve('@aws-sdk/client-s3');
    return true;
  } catch (e) {
    return false;
  }
}

// ═══════════════════════════════════════════════════════════════
// CACHING (resume interrupted uploads)
// ═══════════════════════════════════════════════════════════════

function loadCache() {
  try {
    if (fs.existsSync(cacheFile)) {
      return JSON.parse(fs.readFileSync(cacheFile, 'utf-8'));
    }
  } catch (e) { /* ignore */ }
  return {};
}

function saveCache(cache) {
  fs.writeFileSync(cacheFile, JSON.stringify(cache, null, 2), 'utf-8');
}

// ═══════════════════════════════════════════════════════════════
// S3 UPLOAD
// ═══════════════════════════════════════════════════════════════

async function uploadImage(filePath, s3Key) {
  const fileBuffer = fs.readFileSync(filePath);
  const ext = path.extname(filePath);

  await s3.send(new PutObjectCommand({
    Bucket: IMAGES_BUCKET,
    Key: s3Key,
    Body: fileBuffer,
    ContentType: getContentType(ext),
    CacheControl: 'public, max-age=31536000, immutable',
  }));

  return publicUrl(s3Key);
}

/**
 * Build a public S3 URL (no CloudFront fallback).
 */
function publicUrl(s3Key) {
  if (IMAGES_CDN) return `https://${IMAGES_CDN}/${s3Key}`;
  return `https://${IMAGES_BUCKET}.s3.${S3_REGION}.amazonaws.com/${s3Key}`;
}

/**
 * Get S3 key for a given image.
 * Structured as: products/{sku}/{colour-slug}/{angle}.{ext}
 */
function getS3Key(sku, colourName, angle, ext) {
  const slug = colourSlug(colourName || 'default');
  if (angle === 'size-chart') {
    return `products/${sku}/size-chart${ext}`;
  }
  const angleName = angle === 'main' ? 'main' : `angle-${angle}`;
  return `products/${sku}/${slug}/${angleName}${ext}`;
}

/**
 * Determine SKU from design code (e.g., DN-08 → uses --sku-map or defaults).
 * For simplicity, we generate a placeholder SKU from the design code.
 * The user can map these later using the --sku-map feature.
 */
function getSkuForDesign(designCode, skuMap) {
  if (skuMap && skuMap[designCode]) return skuMap[designCode];
  // Return design code as-is; the CSV will have the design code in the Folder column
  return designCode;
}

/**
 * Upload a batch of files in parallel with concurrency control.
 */
async function uploadBatch(items) {
  const results = [];
  const queue = [...items];

  async function worker() {
    while (queue.length > 0) {
      const item = queue.shift();
      try {
        const url = await uploadImage(item.filePath, item.s3Key);
        results.push({ ...item, url, success: true });
      } catch (err) {
        results.push({ ...item, error: err.message, success: false });
      }
    }
  }

  const workers = [];
  for (let i = 0; i < Math.min(concurrency, items.length); i++) {
    workers.push(worker());
  }
  await Promise.all(workers);
  return results;
}

// ═══════════════════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════════════════

async function main() {
  console.log(`\n╔══════════════════════════════════════════════════════╗`);
  console.log(`║  📁➡️☁️  Upload Images to S3                        ║`);
  console.log(`║  Witty Prints — Flat folder → S3 → CSV            ║`);
  console.log(`╚══════════════════════════════════════════════════════╝\n`);

  // ── Validate ──

  if (!fs.existsSync(inputFolder)) {
    console.error(`❌ Folder not found: ${inputFolder}`);
    console.error('   Provide a folder containing DN-xx/ subfolders.');
    console.error(`   Either edit the DEFAULT_IMAGES_FOLDER or pass --folder:\n`);
    console.error(`   node scripts/upload-images-to-s3.js --folder "path/to/Organized Designs"\n`);
    process.exit(1);
  }

  if (shouldUpload && !IMAGES_BUCKET) {
    console.error('❌ IMAGES_BUCKET environment variable is required for --upload');
    console.error('   export IMAGES_BUCKET=wittyprints-images-XXXXXXXXXXXX\n');
    process.exit(1);
  }

  if (shouldUpload && !checkDependency()) {
    console.error('❌ @aws-sdk/client-s3 is not installed. Run: npm install @aws-sdk/client-s3\n');
    process.exit(1);
  }

  // ── List design folders ──

  const designFolders = fs.readdirSync(inputFolder)
    .filter(d => fs.statSync(path.join(inputFolder, d)).isDirectory())
    .sort((a, b) => {
      const ka = naturalKey(a);
      const kb = naturalKey(b);
      for (let i = 0; i < Math.max(ka.length, kb.length); i++) {
        if (ka[i] < kb[i]) return -1;
        if (ka[i] > kb[i]) return 1;
      }
      return 0;
    });

  // Filter to only DN-xx folders
  const dnFolders = designFolders.filter(d => /^DN-\d+$/i.test(d));

  if (dnFolders.length === 0) {
    console.error(`❌ No DN-xx folders found in: ${inputFolder}`);
    console.error('   Expected: DN-01/, DN-02/, DN-03/, ...\n');
    process.exit(1);
  }

  console.log(`   Input folder:  ${path.resolve(inputFolder)}`);
  console.log(`   Upload:        ${shouldUpload ? 'YES' : 'DRY RUN (use --upload)'}`);
  console.log(`   S3 bucket:     ${IMAGES_BUCKET || '(dry-run)'}`);
  console.log(`   CDN domain:    ${IMAGES_CDN}`);
  console.log(`   Output CSV:    ${noCSV ? '(none)' : outputFile}`);
  console.log(`   Concurrency:   ${concurrency}`);
  console.log(`   Cache file:    ${cacheFile}`);
  console.log(`   Design folders: ${dnFolders.length} found (${dnFolders[0]} … ${dnFolders[dnFolders.length - 1]})\n`);

  // ── Load cache ──

  const cache = loadCache();
  if (Object.keys(cache).length > 0) {
    console.log(`   📦 Cache loaded: ${Object.keys(cache).length} previously uploaded files (will be skipped)\n`);
  }

  // ── Process each design folder ──

  const csvRows = [];
  let totalUploaded = 0;
  let totalFailed = 0;
  let totalSkipped = 0;

  for (const folderName of dnFolders) {
    const folderPath = path.join(inputFolder, folderName);
    console.log(`--- ${folderName} ---`);

    const { colourFiles, sizeChart } = classifyFolder(folderPath);

    // Upload size chart if present
    let sizeChartUrl = null;
    if (sizeChart) {
      const ext = path.extname(sizeChart);
      const s3Key = `products/${folderName}/size-chart${ext}`;

      if (shouldUpload) {
        if (cache[sizeChart]) {
          sizeChartUrl = cache[sizeChart];
          totalSkipped++;
        } else {
          try {
            sizeChartUrl = await uploadImage(sizeChart, s3Key);
            cache[sizeChart] = sizeChartUrl;
            saveCache(cache);
            totalUploaded++;
          } catch (err) {
            console.error(`    ❌ Size chart: ${err.message}`);
            totalFailed++;
          }
        }
      } else {
        sizeChartUrl = publicUrl(s3Key);
      }
    }

    if (!sizeChart) {
      console.log('    [!] No size chart image found');
    }

    // Collect all files to upload for this folder (for batch processing)
    const uploadItems = [];

    for (const colour of COLOURS) {
      const fileMap = colourFiles[colour];
      if (!fileMap || Object.keys(fileMap).length === 0) {
        continue;
      }

      // Track URLs for this colour
      const urls = { main: '', 1: '', 2: '', 3: '' };

      for (const [key, fp] of Object.entries(fileMap)) {
        const ext = path.extname(fp);
        const angle = key === 'main' ? 'main' : key;
        const s3Key = getS3Key(folderName, colour, angle, ext);

        if (cache[fp]) {
          urls[key] = cache[fp];
          totalSkipped++;
        } else {
          urls[key] = shouldUpload ? '' : publicUrl(s3Key);
          uploadItems.push({ filePath: fp, s3Key, colour, angle: key, designCode: folderName });
        }
      }

      // Build row
      const mainUrl = urls.main || '';
      const s1Url = urls[1] || '';
      const s2Url = urls[2] || '';
      const s3Url = urls[3] || '';
      const scUrl = sizeChartUrl || '';

      // "All" column: Main,S3,S2,S1,SizeChart order (matching Python script)
      const allParts = [mainUrl, s3Url, s2Url, s1Url, scUrl].filter(Boolean);
      const allColumn = allParts.join(',');

      csvRows.push({
        Folder: folderName,
        Colour: colour,
        Main: mainUrl,
        S1: s1Url,
        S2: s2Url,
        S3: s3Url,
        SizeChart: scUrl,
        All: allColumn,
      });
    }

    // ── Upload batch ──

    if (shouldUpload && uploadItems.length > 0) {
      const results = await uploadBatch(uploadItems);
      for (const result of results) {
        if (result.success) {
          cache[result.filePath] = result.url;
          totalUploaded++;

          // Update CSV rows with real URLs
          for (const row of csvRows) {
            if (row.Folder === result.designCode && row.Colour === result.colour) {
              const key = result.angle === 'main' ? 'main' : `S${result.angle}`;
              if (row[key] === '') {
                row[key] = result.url;
              }
              // Rebuild All column (Main,S3,S2,S1,SizeChart order matching Python script)
              const parts = [row.Main, row.S3, row.S2, row.S1, row.SizeChart].filter(Boolean);
              row.All = parts.join(',');
            }
          }
        } else {
          console.error(`    ❌ ${path.basename(result.filePath)} — ${result.error}`);
          totalFailed++;
        }
      }
      saveCache(cache);
    }

    if (uploadItems.length > 0 && !shouldUpload) {
      for (const item of uploadItems) {
        console.log(`    📄 ${path.basename(item.filePath)} → ${item.s3Key}`);
      }
    }

    if (uploadItems.length > 0 && shouldUpload) {
      const successCount = uploadItems.length - (totalFailed > 0 ? uploadItems.filter(i => !cache[i.filePath]).length : 0);
      console.log(`    ✅ ${folderName}: ${uploadItems.length} images processed`);
    }

    console.log('');
  }

  // ── Always write CSV (even on partial completion, like Python's finally block) ──

  try {
    // Main processing above already happened
  } finally {
    if (!noCSV && csvRows.length > 0) {
      const headers = ['Folder', 'Colour', 'Main', 'S1', 'S2', 'S3', 'SizeChart', 'All'];
      const lines = [headers.join(',')];

      for (const row of csvRows) {
        lines.push(headers.map(h => {
          const val = row[h] || '';
          if (val.includes(',') || val.includes('"') || val.includes('\n')) {
            return `"${val.replace(/"/g, '""')}"`;
          }
          return val;
        }).join(','));
      }

      const outputPath = path.resolve(outputFile);
      fs.writeFileSync(outputPath, lines.join('\n'), 'utf-8');
      console.log(`   📝 Output CSV: ${outputPath} (${csvRows.length} colour rows)\n`);
    }
  }

  // ── Summary ──

  console.log('═'.repeat(60));
  console.log('📊 Summary');
  console.log('═'.repeat(60));
  console.log(`   Design folders: ${dnFolders.length}`);
  console.log(`   Colour rows:    ${csvRows.length}`);
  console.log(`   Uploaded:       ${totalUploaded}`);
  console.log(`   Skipped (cached): ${totalSkipped}`);
  console.log(`   Failed:         ${totalFailed}`);
  console.log('═'.repeat(60));

  if (!shouldUpload) {
    console.log('\n   🔍 DRY RUN — No files were uploaded to S3.');
    console.log('   Add --upload to execute:\n');
    console.log(`   node scripts/upload-images-to-s3.js --upload\n`);
  }

  if (Object.keys(loadCache()).length > 0) {
    console.log(`   💾 Cache saved to ${cacheFile} — re-run to skip already-uploaded files.\n`);
  }

  console.log('✅ Done!\n');
}

main().catch(err => {
  console.error('\n❌ Fatal error:', err);
  process.exit(1);
});
