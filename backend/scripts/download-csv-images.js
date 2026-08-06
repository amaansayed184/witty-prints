#!/usr/bin/env node
/**
 * 📥➡️☁️ CSV Image Download & Upload Script — Witty Prints
 *
 * Reads your WordPress-format CSV, downloads each product image from the WordPress
 * URLs in the "Images" column, uploads them to your S3 bucket with structured keys,
 * and produces a NEW CSV where all old WordPress URLs are replaced with new
 * CloudFront CDN URLs.
 *
 * S3 Key Structure:
 *   products/{parent-sku}/{color-slug}/main.jpg      (main/front view, no angle)
 *   products/{parent-sku}/{color-slug}/angle-1.jpg    (S1)
 *   products/{parent-sku}/{color-slug}/angle-2.jpg    (S2)
 *   products/{parent-sku}/{color-slug}/angle-3.jpg    (S3)
 *   products/{parent-sku}/size-chart.jpg               (shared)
 *
 * Usage:
 *   # 1. Set your AWS env vars or profile
 *   export AWS_PROFILE=your-profile
 *   export IMAGES_BUCKET=wittyprints-images-123456789012
 *   export IMAGES_CDN=d123.cloudfront.net
 *
 *   # 2. Run the script — pass the CSV file path
 *   node scripts/download-csv-images.js "content/Relationship/Onesie/relationship_onesie_combined_updated.csv"
 *
 *   # 3. The script produces:
 *      content/Relationship/Onesie/relationship_onesie_combined_updated_S3.csv
 *      (all WordPress URLs replaced with CloudFront URLs)
 *
 * Options:
 *   --dry-run            Only show what would be done, don't download or upload
 *   --no-csv             Don't generate the updated CSV file
 *   --concurrency N      Number of parallel downloads (default: 5)
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { URL } = require('url');

// ── Configuration ──

const isDryRun = process.argv.includes('--dry-run');
const noCSV = process.argv.includes('--no-csv');
const concurrencyIdx = process.argv.indexOf('--concurrency');
const concurrency = concurrencyIdx > -1 ? parseInt(process.argv[concurrencyIdx + 1]) || 5 : 5;

const IMAGES_BUCKET = process.env.IMAGES_BUCKET;
const IMAGES_CDN = process.env.IMAGES_CDN || 'cdn.wittyprints.in';

// ── Parse CSV file path from command line ──

const csvPaths = process.argv
  .slice(2)
  .filter(a => !a.startsWith('--'))
  .filter(a => {
    const idx = process.argv.indexOf(a);
    return process.argv[idx - 1] !== '--concurrency';
  });

if (csvPaths.length === 0) {
  console.error('❌ Please provide a CSV file path. Usage:');
  console.error('   node scripts/download-csv-images.js "content/Relationship/Onesie/myfile.csv"');
  process.exit(1);
}

// ── AWS S3 Client ──

const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'ap-south-1',
});

// ═══════════════════════════════════════════════════════════════
// CSV HELPERS
// ═══════════════════════════════════════════════════════════════

// WooCommerce's export writes a variation's parent reference as "id:2000",
// not a bare "2000" — strip the prefix so it matches the parent row's own
// plain ID when looked up in parentSKUMap.
function extractParentId(parentField) {
  if (!parentField) return null;
  const match = String(parentField).trim().match(/^id:(.+)$/i);
  return match ? match[1] : String(parentField).trim();
}

function parseCSV(content) {
  const lines = content.split('\n').map(l => l.trim());
  if (lines.length < 2) return { headers: [], rows: [] };

  const headers = parseCSVLine(lines[0]);
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    if (!lines[i]) continue;
    const values = parseCSVLine(lines[i]);
    const row = {};
    headers.forEach((h, idx) => { row[h] = values[idx] || ''; });
    rows.push(row);
  }

  return { headers, rows };
}

function parseCSVLine(line) {
  const values = [];
  let current = '';
  let inQuotes = false;

  for (const char of line) {
    if (char === '"') { inQuotes = !inQuotes; continue; }
    if (char === ',' && !inQuotes) { values.push(current.trim()); current = ''; continue; }
    current += char;
  }
  values.push(current.trim());

  return values;
}

function toCSVLine(headers, row) {
  return headers.map(h => {
    const val = row[h] || '';
    if (val.includes(',') || val.includes('"') || val.includes('\n')) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  }).join(',');
}

// ═══════════════════════════════════════════════════════════════
// IMAGE URL PARSING
// ═══════════════════════════════════════════════════════════════

/**
 * Extract color and angle from a WordPress image URL.
 *
 * WordPress filename format:
 *   {Color} {ProductType} - S{Angle}__{DesignInfo}.jpg   → angle 1/2/3
 *   {Color} {ProductType}__{DesignInfo}.jpg              → main view
 *   size chart.jpg                                        → size chart
 */
function parseImageUrl(url) {
  const filename = path.basename(new URL(url).pathname);
  const name = path.basename(filename, path.extname(filename));

  // Size chart
  if (/size[\s-]?chart/i.test(name)) {
    return { angle: 'size-chart', color: null };
  }

  // Check for WordPress format: {Color} {ProductType} - S{N}__DesignInfo
  const wpParts = name.split('__');
  if (wpParts.length >= 2) {
    const before = wpParts[0];

    let angle = 'main';
    let colorPart = before;

    // Extract angle from " - S1", " - S2", " - S3"
    const angleMatch = before.match(/- (S\d)$/);
    if (angleMatch) {
      const num = angleMatch[1].replace('S', '');
      angle = `angle-${num}`;
      colorPart = before.replace(/\s*-\s*S\d\s*$/, '');
    }

    // Remove product type suffix (Onesie, Romper, Tshirt, Sleep Suit)
    let color = colorPart;
    const typePatterns = ['Onesie', 'Romper', 'Sleep Suit', 'Tshirt', 'SleepSuit'];
    for (const type of typePatterns) {
      const regex = new RegExp(`\\s+${type}\\s*$`, 'i');
      if (regex.test(color)) {
        color = color.replace(regex, '');
        break;
      }
    }

    return { angle: angle.toLowerCase(), color: color.trim() };
  }

  // Unknown format — treat as main image, no color context
  return { angle: 'main', color: null };
}

/**
 * Normalize color name to a URL-safe slug.
 */
function colorSlug(color) {
  if (!color) return 'default';
  const map = { 'sky blue': 'sky-blue', 'skyblue': 'sky-blue' };
  const normalized = color.toLowerCase().trim();
  return map[normalized] || normalized.replace(/\s+/g, '-');
}

// ═══════════════════════════════════════════════════════════════
// DOWNLOAD & UPLOAD HELPERS
// ═══════════════════════════════════════════════════════════════

/**
 * Download a single image from URL and return the buffer.
 * Follows up to 5 redirects to prevent infinite loops.
 */
function downloadImage(url, redirectCount = 0) {
  const MAX_REDIRECTS = 5;
  if (redirectCount > MAX_REDIRECTS) {
    return Promise.reject(new Error(`Too many redirects (${MAX_REDIRECTS}+) for ${url}`));
  }

  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;

    client.get(url, { timeout: 30000 }, (response) => {
      // Follow redirects
      if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        const redirectUrl = new URL(response.headers.location, url).href;
        return downloadImage(redirectUrl, redirectCount + 1).then(resolve).catch(reject);
      }

      if (response.statusCode !== 200) {
        return reject(new Error(`HTTP ${response.statusCode} for ${url}`));
      }

      const chunks = [];
      response.on('data', (chunk) => chunks.push(chunk));
      response.on('end', () => resolve(Buffer.concat(chunks)));
      response.on('error', reject);
    }).on('error', reject).on('timeout', function () {
      this.destroy();
      reject(new Error(`Timeout: ${url}`));
    });
  });
}

/**
 * Upload a buffer to S3 with the right content type and cache headers.
 */
async function uploadToS3(buffer, s3Key) {
  if (isDryRun) {
    return `https://${IMAGES_CDN}/${s3Key} (dry-run)`;
  }

  const ext = path.extname(s3Key).toLowerCase();
  const contentTypeMap = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
  };

  await s3Client.send(new PutObjectCommand({
    Bucket: IMAGES_BUCKET,
    Key: s3Key,
    Body: buffer,
    ContentType: contentTypeMap[ext] || 'image/jpeg',
    CacheControl: 'public, max-age=31536000, immutable',
  }));

  return `https://${IMAGES_CDN}/${s3Key}`;
}

/**
 * Determine the S3 key and CDN URL for a given image URL.
 *
 * @param {string} imageUrl    - The WordPress image URL
 * @param {string} parentSku   - The PARENT product SKU (e.g., RELATIONSHIP-ONESIE-2000)
 * @param {string} colorName   - The color name from the variation row
 * @returns {{ s3Key: string, cdnUrl: string }}
 */
function getS3Info(imageUrl, parentSku, colorName) {
  const parsed = parseImageUrl(imageUrl);
  const ext = path.extname(new URL(imageUrl).pathname);
  const slug = colorSlug(colorName || parsed.color || 'default');
  const angle = parsed.angle || 'main';

  let s3Key;
  if (angle === 'size-chart') {
    s3Key = `products/${parentSku}/size-chart${ext}`;
  } else if (angle === 'main') {
    s3Key = `products/${parentSku}/${slug}/main${ext}`;
  } else {
    s3Key = `products/${parentSku}/${slug}/${angle}${ext}`;
  }

  return { s3Key, cdnUrl: `https://${IMAGES_CDN}/${s3Key}` };
}

// ═══════════════════════════════════════════════════════════════
// MAIN PROCESSING
// ═══════════════════════════════════════════════════════════════

async function processCSV(csvPath) {
  console.log(`\n📄 Processing: ${csvPath}`);

  const absPath = path.resolve(csvPath);
  if (!fs.existsSync(absPath)) {
    console.error(`   ❌ File not found: ${absPath}`);
    return { total: 0, uploaded: 0, failed: 0 };
  }

  const content = fs.readFileSync(absPath, 'utf-8');
  const { headers, rows } = parseCSV(content);
  console.log(`   Found ${rows.length} rows (${headers.length} columns)`);

  // Separate parent products from variations
  const parentRows = rows.filter(r => r.Type === 'variable');
  const variationRows = rows.filter(r => r.Type === 'variation');

  console.log(`   ${parentRows.length} parent products, ${variationRows.length} variations`);

  // Build map: parent ID -> parent SKU
  const parentSKUMap = {};
  for (const parent of parentRows) {
    parentSKUMap[parent.ID] = parent.SKU;
  }

  // Build map: variation SKU -> parent SKU (via the Parent column, e.g.
  // "id:2000"). Variation rows have an EMPTY ID column of their own — that's
  // not a self-reference to strip, it just means there's no ID to look up.
  // The real link back to the parent product lives in Parent, not ID.
  const variationSKUtoParent = {};
  for (const v of variationRows) {
    if (v.SKU) {
      variationSKUtoParent[v.SKU] = parentSKUMap[extractParentId(v.Parent)] || v.SKU;
    }
  }

  // Collect all download jobs
  const downloadJobs = [];

  for (const v of variationRows) {
    const imagesField = v.Images || '';
    if (!imagesField) continue;

    const imageUrls = imagesField.split(',').map(u => u.trim()).filter(Boolean);
    if (imageUrls.length === 0) continue;

    const colorName = v['Attribute 2 value(s)'] || v['Attribute 1 value(s)'] || '';
    const variationSku = v.SKU || '';

    // Use the PARENT product SKU for the S3 folder structure. Variation
    // rows' own ID column is empty — the parent link is the Parent column.
    const parentId = extractParentId(v.Parent);
    const parentSku = parentSKUMap[parentId] || variationSku || 'unknown';

    for (const imgUrl of imageUrls) {
      if (!imgUrl.startsWith('http')) continue;
      downloadJobs.push({ imgUrl, parentSku, colorName, variationSku });
    }
  }

  if (downloadJobs.length === 0) {
    console.log('   ⚠️  No image URLs found in this CSV');
    return { total: 0, uploaded: 0, failed: 0 };
  }

  console.log(`   📥 Found ${downloadJobs.length} image URLs to process\n`);

  // Process with concurrency control
  const queue = [...downloadJobs];
  const imageUrlMap = {}; // old URL -> new CDN URL
  let uploadedCount = 0;
  let failedCount = 0;

  async function worker() {
    while (queue.length > 0) {
      const job = queue.shift();
      const { imgUrl, parentSku, colorName } = job;
      const { s3Key, cdnUrl } = getS3Info(imgUrl, parentSku, colorName);

      try {
        process.stdout.write(`   ⬇️  ${path.basename(new URL(imgUrl).pathname)}... `);

        // Download the image
        const buffer = await downloadImage(imgUrl);
        process.stdout.write(`(${(buffer.length / 1024).toFixed(1)} KB)`);

        // Upload to S3
        const finalUrl = await uploadToS3(buffer, s3Key);
        process.stdout.write(` → ✓ ${s3Key}\n`);

        imageUrlMap[imgUrl] = finalUrl;
        uploadedCount++;
      } catch (err) {
        console.error(`   ❌ Failed: ${imgUrl} — ${err.message}`);
        failedCount++;
      }

      if ((uploadedCount + failedCount) % 10 === 0) {
        console.log(`   Progress: ${uploadedCount + failedCount}/${downloadJobs.length}\n`);
      }
    }
  }

  // Run workers in parallel (limited by concurrency)
  const workers = [];
  for (let i = 0; i < Math.min(concurrency, downloadJobs.length); i++) {
    workers.push(worker());
  }
  await Promise.all(workers);

  // ── Generate updated CSV with S3 URLs ──

  if (!noCSV && Object.keys(imageUrlMap).length > 0) {
    const ext = path.extname(absPath);
    const base = absPath.replace(ext, '');
    const outputPath = `${base}_S3${ext}`;

    // Update all rows: replace old WordPress URLs with new CDN URLs
    const updatedRows = rows.map(row => {
      const newRow = { ...row };
      const imagesField = row.Images || '';
      if (imagesField) {
        let newImages = imagesField;
        for (const [oldUrl, newUrl] of Object.entries(imageUrlMap)) {
          newImages = newImages.split(',').map(u => {
            const trimmed = u.trim();
            return trimmed === oldUrl ? newUrl : trimmed;
          }).join(',');
        }
        newRow.Images = newImages;
      }
      return newRow;
    });

    // Write the updated CSV file
    const outputContent = [
      headers.join(','),
      ...updatedRows.map(row => toCSVLine(headers, row)),
    ].join('\n');

    fs.writeFileSync(outputPath, outputContent, 'utf-8');
    console.log(`\n   📝 Updated CSV saved: ${outputPath}`);
  }

  return { total: downloadJobs.length, uploaded: uploadedCount, failed: failedCount };
}

// ═══════════════════════════════════════════════════════════════
// ENTRY POINT
// ═══════════════════════════════════════════════════════════════

async function main() {
  console.log(`\n╔══════════════════════════════════════════════╗`);
  console.log(`║  📥➡️☁️  CSV Image Download & Upload          ║`);
  console.log(`║  Witty Prints — WordPress → S3 Migration     ║`);
  console.log(`╚══════════════════════════════════════════════╝`);

  if (isDryRun) console.log('\n   🔍 DRY RUN — No downloads or uploads\n');

  if (!IMAGES_BUCKET && !isDryRun) {
    console.error('\n❌ IMAGES_BUCKET environment variable is required.');
    console.error('   export IMAGES_BUCKET=wittyprints-images-123456789012\n');
    process.exit(1);
  }

  console.log(`   Bucket:      ${IMAGES_BUCKET || '(dry-run)'}`);
  console.log(`   CDN:         ${IMAGES_CDN}`);
  console.log(`   Concurrency: ${concurrency}`);
  console.log(`   Dry run:     ${isDryRun ? 'YES' : 'no'}\n`);

  let globalTotal = 0;
  let globalUploaded = 0;
  let globalFailed = 0;

  for (const csvPath of csvPaths) {
    const result = await processCSV(csvPath);
    globalTotal += result.total;
    globalUploaded += result.uploaded;
    globalFailed += result.failed;
  }

  // ── Summary ──

  console.log('\n');
  console.log('═'.repeat(60));
  console.log('📊 Final Summary');
  console.log('═'.repeat(60));
  console.log(`   Images found:   ${globalTotal}`);
  console.log(`   Uploaded:       ${globalUploaded}`);
  console.log(`   Failed:         ${globalFailed}`);
  console.log('═'.repeat(60));

  if (isDryRun) {
    console.log('\n   🔍 DRY RUN — No files were downloaded or uploaded.');
    console.log('   Remove --dry-run to execute:\n');
    console.log('   node scripts/download-csv-images.js "path/to/your.csv"\n');
  }

  console.log('✅ Done!\n');
}

main().catch(err => {
  console.error('\n❌ Fatal error:', err);
  process.exit(1);
});
