#!/usr/bin/env node
/**
 * 📁➡️☁️ Scan & Upload Images — Witty Prints
 *
 * Scans a local folder of product images organized by design code and color,
 * uploads them to S3, and produces an image_urls.csv with CloudFront CDN URLs.
 *
 * Expected folder structure:
 *   {input}/
 *     DN-01/
 *       Black/
 *         Black-Onesie-S1__Mothersday-01.jpg   → angle: S1
 *         Black-Onesie__Mothersday-01.jpg       → angle: main
 *         Black-Onesie-S2__Mothersday-01.jpg    → angle: S2
 *         Black-Onesie-S3__Mothersday-01.jpg    → angle: S3
 *         size-chart-197.jpg                     → angle: size-chart
 *       Blue/
 *         ...
 *     DN-02/
 *       ...
 *
 * Output CSV columns:
 *   Folder,Colour,Main,S1,S2,S3,SizeChart,All
 *
 * Usage:
 *   # 1. Set required env vars
 *   export IMAGES_BUCKET=wittyprints-images-XXXXXXXXXXXX
 *   export IMAGES_CDN=XXXXXXXXXXXX.cloudfront.net
 *   export AWS_PROFILE=your-profile
 *
 *   # 2. Dry run first (just scans, no upload)
 *   node scripts/scan-and-upload-images.js "D:/my-images/Mothers Day" \
 *     --festival mothers-day --product-type onesie
 *
 *   # 3. Upload for real
 *   node scripts/scan-and-upload-images.js "D:/my-images/Mothers Day" \
 *     --festival mothers-day --product-type onesie --upload
 *
 *   # 4. With explicit SKU mapping file (optional)
 *   node scripts/scan-and-upload-images.js "D:/my-images/Mothers Day" \
 *     --festival mothers-day --product-type onesie --upload \
 *     --sku-map sku-mapping.csv
 *
 * Options:
 *   --festival NAME       Festival name (used in SKU, e.g. "mothers-day")
 *   --product-type TYPE   Product type (used in SKU, e.g. "onesie", "romper")
 *   --sku-map FILE        CSV mapping DesignCode→SKU (columns: DesignCode,SKU)
 *   --upload              Actually upload to S3 (dry run without this)
 *   --output FILE         Output CSV path (default: image_urls.csv)
 *   --concurrency N       Parallel uploads (default: 5)
 *   --no-csv              Don't generate the output CSV
 */

const fs = require('fs');
const path = require('path');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');

// ── Configuration ──

function getArgValue(key) {
  const idx = process.argv.indexOf(key);
  return idx > -1 ? process.argv[idx + 1] : null;
}

const IMAGES_BUCKET = process.env.IMAGES_BUCKET;
const IMAGES_CDN = process.env.IMAGES_CDN || 'cdn.wittyprints.in';

// ── AWS Client ──

const s3 = new S3Client({
  region: process.env.AWS_REGION || 'ap-south-1',
});

// ═══════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════

function colorSlug(color) {
  if (!color) return 'default';
  const map = { 'sky blue': 'sky-blue', 'skyblue': 'sky-blue' };
  return map[color.toLowerCase().trim()] || color.toLowerCase().trim().replace(/\s+/g, '-');
}

function getContentType(ext) {
  const map = {
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
    '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif',
  };
  return map[ext.toLowerCase()] || 'image/jpeg';
}

/**
 * Parse an image filename to extract angle and color info.
 */
function parseImageFilename(filename) {
  const name = path.basename(filename, path.extname(filename));

  // Size chart
  if (/size[\s-]?chart/i.test(name)) {
    return { angle: 'size-chart', color: null };
  }

  // WordPress format: {Color} {Type} - S{N}__{DesignInfo}  OR  {Color} {Type}__{DesignInfo}
  // Also handles: {Color} {Type} - S{N}__{Festival}-{DesignNo}.jpg
  const parts = name.split('__');
  if (parts.length >= 2) {
    const before = parts[0];
    let angle = 'main';
    let colorPart = before;

    // Extract angle from " - S1", " - S2", " - S3" at end
    const angleMatch = before.match(/- (S\d)$/);
    if (angleMatch) {
      angle = angleMatch[1]; // e.g. "S1"
      colorPart = before.replace(/\s*-\s*S\d\s*$/, '');
    }

    // Remove product type suffix (Onesie, Romper, Tshirt, Sleep Suit, etc.)
    let color = colorPart;
    const typePatterns = ['Onesie', 'Romper', 'Sleep Suit', 'Tshirt', 'SleepSuit', 'T-Shirt'];
    for (const type of typePatterns) {
      const regex = new RegExp(`\\s+${type}\\s*$`, 'i');
      if (regex.test(color)) {
        color = color.replace(regex, '');
        break;
      }
    }

    // Normalize color name: replace hyphens with spaces for compound colors (e.g. "Sky-Blue" → "Sky Blue")
    // But only if the hyphen was used in place of a space (not part of a proper name)
    color = color.trim();
    // If color has a hyphen that was used as space replacement, convert it back
    // Known compound colors: Sky-Blue → Sky Blue, Skyblue → Sky Blue
    const colorNameMap = {
      'sky-blue': 'Sky Blue',
      'skyblue': 'Sky Blue',
      'sky blue': 'Sky Blue',
    };
    const colorLower = color.toLowerCase();
    if (colorNameMap[colorLower]) {
      color = colorNameMap[colorLower];
    } else {
      // General case: if there's a single hyphen between two words that are not part of a brand,
      // it's likely a compound color that should have a space
      const hyphenMatch = color.match(/^([A-Za-z]+)-([A-Za-z]+)$/);
      if (hyphenMatch && !['x-small', 'small', 'medium', 'large', 'x-large'].includes(colorLower)) {
        color = `${hyphenMatch[1]} ${hyphenMatch[2]}`;
      }
    }

    return { angle: angle.toLowerCase(), color: color || null };
  }

  // Plain name — treat as main
  return { angle: 'main', color: null };
}

/**
 * Determine S3 key for an image.
 */
function getS3Key(sku, colorName, angle, ext) {
  const slug = colorSlug(colorName || 'default');
  if (angle === 'size-chart') {
    return `products/${sku}/size-chart${ext}`;
  }
  const angleName = angle === 'main' ? 'main' : `angle-${angle.replace('s', '')}`;
  return `products/${sku}/${slug}/${angleName}${ext}`;
}

/**
 * Upload a single image to S3.
 */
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

  return `https://${IMAGES_CDN}/${s3Key}`;
}

/**
 * Short "All" column value: comma-separated URLs ordered: S1, Main, S2, S3, SizeChart
 */
function buildAllColumn(main, s1, s2, s3, sizeChart) {
  return [s1, main, s2, s3, sizeChart].filter(Boolean).join(',');
}

/**
 * Read SKU mapping CSV (DesignCode → SKU).
 */
function loadSkuMap(filePath) {
  const map = {};
  if (!filePath || !fs.existsSync(filePath)) return map;

  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n').map(l => l.trim()).filter(Boolean);
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(',');
    if (parts.length >= 2) {
      map[parts[0].trim()] = parts[1].trim();
    }
  }
  return map;
}

// ═══════════════════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════════════════

/**
 * Upload a batch of files in parallel with concurrency control.
 */
async function uploadBatch(files, concurrency) {
  const results = [];
  const queue = [...files];

  async function worker() {
    while (queue.length > 0) {
      const item = queue.shift();
      const { filePath, s3Key } = item;
      try {
        const url = await uploadImage(filePath, s3Key);
        results.push({ ...item, url, success: true });
      } catch (err) {
        results.push({ ...item, error: err.message, success: false });
      }
    }
  }

  const workers = [];
  for (let i = 0; i < Math.min(concurrency, files.length); i++) {
    workers.push(worker());
  }
  await Promise.all(workers);
  return results;
}

async function main() {
  // Parse CLI arguments inside main()
  const inputFolder = (() => {
    const args = process.argv.slice(2);
    // Find the first non-flag argument that looks like a path
    for (const a of args) {
      if (!a.startsWith('-') && !a.includes('=') && fs.existsSync(a)) return a;
    }
    return args[0];
  })();

  const festival = getArgValue('--festival');
  const productType = getArgValue('--product-type');
  const skuMapFile = getArgValue('--sku-map');
  const outputFile = getArgValue('--output') || 'image_urls.csv';
  const shouldUpload = process.argv.includes('--upload');
  const noCSV = process.argv.includes('--no-csv');
  const concurrency = parseInt(getArgValue('--concurrency') || '5', 10);

  console.log(`\n╔══════════════════════════════════════════════════════╗`);
  console.log(`║  📁➡️☁️  Scan & Upload Product Images                ║`);
  console.log(`║  Witty Prints — Local Folder → S3 → CSV            ║`);
  console.log(`╚══════════════════════════════════════════════════════╝\n`);

  // ── Validate ──

  if (!inputFolder || !fs.existsSync(inputFolder)) {
    console.error('❌ Provide a valid input folder path.');
    console.error('   node scripts/scan-and-upload-images.js "path/to/images" --festival NAME --product-type TYPE\n');
    process.exit(1);
  }

  if (!festival) {
    console.error('❌ --festival is required (e.g. --festival mothers-day, --festival relationship)');
    process.exit(1);
  }

  if (!productType) {
    console.error('❌ --product-type is required (e.g. --product-type onesie, --product-type romper)');
    process.exit(1);
  }

  if (shouldUpload && !IMAGES_BUCKET) {
    console.error('❌ IMAGES_BUCKET environment variable is required for --upload');
    process.exit(1);
  }

  const skuMap = loadSkuMap(skuMapFile);

  console.log(`   Input folder:  ${path.resolve(inputFolder)}`);
  console.log(`   Festival:      ${festival}`);
  console.log(`   Product type:  ${productType}`);
  console.log(`   Upload:        ${shouldUpload ? 'YES' : 'DRY RUN (use --upload)'}`);
  console.log(`   S3 bucket:     ${IMAGES_BUCKET || '(dry-run)'}`);
  console.log(`   CDN domain:    ${IMAGES_CDN}`);
  console.log(`   Output CSV:    ${noCSV ? '(none)' : outputFile}`);
  if (skuMapFile) console.log(`   SKU map:       ${skuMapFile} (${Object.keys(skuMap).length} mappings)`);
  console.log('');

  // ── Scan Folder Structure ──

    // Validate @aws-sdk/client-s3 is available
  if (shouldUpload) {
    try {
      require.resolve('@aws-sdk/client-s3');
    } catch (e) {
      console.error('❌ @aws-sdk/client-s3 is not installed. Run: npm install @aws-sdk/client-s3');
      process.exit(1);
    }
  }

  const entries = fs.readdirSync(inputFolder, { withFileTypes: true });
  const designFolders = entries.filter(e => e.isDirectory() && /^DN-\d{2}$/i.test(e.name));

  if (designFolders.length === 0) {
    console.log('   ⚠️  No design code folders (DN-01, DN-02, ...) found in input folder.');
    console.log('   Expected structure:');
    console.log('     {input}/DN-01/Black/image1.jpg');
    console.log('     {input}/DN-01/Blue/image2.jpg\n');
    process.exit(1);
  }

  console.log(`   Found ${designFolders.length} design folders\n`);

  const csvRows = [];
  let totalImagesFound = 0;
  let totalUploaded = 0;
  let totalFailed = 0;

  // Process each design folder
  for (const designFolder of designFolders) {
    const designCode = designFolder.name.toUpperCase();
    const designPath = path.join(inputFolder, designFolder.name);

    // Determine SKU
    let sku = skuMap[designCode] || '';
    if (!sku) {
      // Auto-generate SKU from festival + product type + design number
      const designNum = designCode.replace('DN-', '');
      const festUpper = festival.toUpperCase().replace(/[^A-Z0-9]/g, '-');
      const typeUpper = productType.toUpperCase().replace(/[^A-Z0-9]/g, '-');
      sku = `${festUpper}-${typeUpper}-${designNum}`;
    }

    // Scan color folders inside the design folder
    const colorEntries = fs.readdirSync(designPath, { withFileTypes: true });
    const colorFolders = colorEntries.filter(e => e.isDirectory());

    if (colorFolders.length === 0) {
      console.log(`   ⚠️  ${designCode}: No color subfolders found`);
      continue;
    }

    for (const colorFolder of colorFolders) {
      const colorName = colorFolder.name;
      const colorPath = path.join(designPath, colorFolder.name);
      const imageFiles = fs.readdirSync(colorPath)
        .filter(f => /\.(jpg|jpeg|png|webp|gif)$/i.test(f));

      if (imageFiles.length === 0) {
        console.log(`      ${designCode} / ${colorName}: No images`);
        continue;
      }

      totalImagesFound += imageFiles.length;

      // Classify images by angle
      const images = { main: '', s1: '', s2: '', s3: '', 'size-chart': '' };

      // Build upload batch for parallel processing
      const uploadBatchItems = [];
      for (const file of imageFiles) {
        const filePath = path.join(colorPath, file);
        const ext = path.extname(file);
        const parsed = parseImageFilename(file);
        const angle = parsed.angle || 'main';
        const s3Key = getS3Key(sku, colorName, angle, ext);
        const cdnUrl = shouldUpload ? '' : `https://${IMAGES_CDN}/${s3Key}`;

        uploadBatchItems.push({ filePath, s3Key, cdnUrl, angle, ext, parsed });
      }

      // Upload in parallel
      if (shouldUpload) {
        const uploadResults = await uploadBatch(uploadBatchItems, concurrency);
        for (const result of uploadResults) {
          if (result.success) {
            const angle = result.angle || 'main';
            const cdnUrl = result.url;
            if (angle === 'size-chart') images['size-chart'] = cdnUrl;
            else if (/^s[123]$/i.test(angle)) {
              const num = angle.replace(/^s/i, '');
              if (num === '1') images.s1 = cdnUrl;
              else if (num === '2') images.s2 = cdnUrl;
              else if (num === '3') images.s3 = cdnUrl;
            } else {
              images.main = cdnUrl;
            }
            totalUploaded++;
          } else {
            console.error(`         ❌ ${path.basename(result.filePath)} — ${result.error}`);
            totalFailed++;
          }
        }
        console.log(`      ✅ ${designCode} / ${colorName}: ${uploadResults.filter(r => r.success).length}/${imageFiles.length} uploaded`);
      } else {
        // Dry run: just log
        for (const item of uploadBatchItems) {
          const angle = item.angle || 'main';
          const cdnUrl = item.cdnUrl;
          if (angle === 'size-chart') images['size-chart'] = cdnUrl;
          else if (/^s[123]$/i.test(angle)) {
            const num = angle.replace(/^s/i, '');
            if (num === '1') images.s1 = cdnUrl;
            else if (num === '2') images.s2 = cdnUrl;
            else if (num === '3') images.s3 = cdnUrl;
          } else {
            images.main = cdnUrl;
          }          console.log(`      📄 ${designCode} / ${colorName} / ${angle} → ${item.s3Key}`);
        }
      }

      // Build CSV row
      const all = buildAllColumn(images.main, images.s1, images.s2, images.s3, images['size-chart']);
      csvRows.push({
        Folder: designCode,
        Colour: colorName,
        Main: images.main,
        S1: images.s1,
        S2: images.s2,
        S3: images.s3,
        SizeChart: images['size-chart'],
        All: all,
      });
    }
  }

  // ── Generate CSV ──

  if (!noCSV && csvRows.length > 0) {
    const headers = ['Folder', 'Colour', 'Main', 'S1', 'S2', 'S3', 'SizeChart', 'All'];
    const csvLines = [headers.join(',')];

    for (const row of csvRows) {
      csvLines.push(headers.map(h => {
        const val = row[h] || '';
        // Quote if contains comma or quotes
        if (val.includes(',') || val.includes('"') || val.includes('\n')) {
          return `"${val.replace(/"/g, '""')}"`;
        }
        return val;
      }).join(','));
    }

    const outputPath = path.resolve(outputFile);
    fs.writeFileSync(outputPath, csvLines.join('\n'), 'utf-8');
    console.log(`\n   📝 Output CSV: ${outputPath} (${csvRows.length} rows)`);
  }

  // ── Summary ──

  console.log('\n');
  console.log('═'.repeat(60));
  console.log('📊 Summary');
  console.log('═'.repeat(60));
  console.log(`   Design codes found:  ${designFolders.length}`);
  console.log(`   Image files found:   ${totalImagesFound}`);
  console.log(`   Images uploaded:     ${totalUploaded}`);
  console.log(`   Failed:              ${totalFailed}`);
  console.log(`   CSV rows:            ${csvRows.length}`);
  console.log('═'.repeat(60));

  if (!shouldUpload) {
    console.log('\n   🔍 DRY RUN — No files were uploaded to S3.');
    console.log('   Add --upload to execute:\n');
    console.log(`   node scripts/scan-and-upload-images.js "${inputFolder}" \\`);
    console.log(`     --festival ${festival} --product-type ${productType} --upload\n`);
  }

  console.log('✅ Done!\n');
}

main().catch(err => {
  console.error('\n❌ Fatal error:', err);
  process.exit(1);
});
