#!/usr/bin/env node
/**
 * 📸 Image Migration Script — Witty Prints
 *
 * Reads WordPress-format CSVs, scans the local `content/` folder for product images,
 * uploads them to S3 with a structured key format, and updates DynamoDB variant entries
 * with the CloudFront CDN URLs.
 *
 * S3 Key Structure:
 *   products/{SKU}/{color-slug}/main.jpg       (main/front view)
 *   products/{SKU}/{color-slug}/angle-1.jpg     (S1)
 *   products/{SKU}/{color-slug}/angle-2.jpg     (S2)
 *   products/{SKU}/{color-slug}/angle-3.jpg     (S3)
 *   products/{SKU}/size-chart.jpg               (shared)
 *
 * Usage:
 *   node scripts/migrate-images.js                        # Dry run (scan only)
 *   node scripts/migrate-images.js --upload               # Upload to S3
 *   node scripts/migrate-images.js --upload --profile prod # Upload using AWS profile
 *
 * Environment variables:
 *   IMAGES_BUCKET  — S3 bucket name (required for --upload)
 *   IMAGES_CDN     — CloudFront domain (required for --upload)
 *   MAIN_TABLE     — DynamoDB table name (default: wittyprints-main)
 *   AWS_REGION     — AWS region (default: ap-south-1)
 */

const fs = require('fs');
const path = require('path');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand } = require('@aws-sdk/lib-dynamodb');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');

// ── Configuration ──

const shouldUpload = process.argv.includes('--upload');
const STAGE = process.argv.includes('--profile')
  ? process.argv[process.argv.indexOf('--profile') + 1] || 'development'
  : 'development';

const TABLE_NAME = process.env.MAIN_TABLE || 'wittyprints-main';
const IMAGES_BUCKET = process.env.IMAGES_BUCKET;
const IMAGES_CDN = process.env.IMAGES_CDN || 'cdn.wittyprints.in';
const AWS_REGION = process.env.AWS_REGION || 'ap-south-1';
const CONTENT_DIR = path.join(__dirname, '../../content');

// ── AWS Clients ──

const ddbClient = new DynamoDBClient({
  region: AWS_REGION,
  ...(STAGE === 'development' ? {
    endpoint: process.env.DYNAMODB_ENDPOINT || 'http://localhost:8000',
  } : {}),
});
const docClient = DynamoDBDocumentClient.from(ddbClient);

const s3Client = new S3Client({ region: AWS_REGION });

// ── CSV Parser (handles quoted fields properly) ──

function parseCSV(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];

  // Parse headers with quote handling
  const headers = parseCSVLine(lines[0]);
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    const row = {};
    headers.forEach((h, idx) => { row[h] = values[idx] || ''; });
    rows.push(row);
  }

  return rows;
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

// ── Image Parser: Extract DesignCode + Color + Angle from filename ──

function parseImageFilename(filename, productType) {
  // Pattern: "{Color} {ProductType} - S{Angle}__{Festival} designs-{Light/Dark}-{DesignNumber:02d}.jpg"
  // Or: "{Color} {ProductType}__{Festival} designs-{Light/Dark}-{DesignNumber:02d}.jpg" (main image)
  // Or: "size chart.jpg"
  // Or: "{ProductType}.jpg" (generic)
  // Or: "{Color} {ProductType}__Relationship designs-Light-{DesignNumber}.jpg"
  // Or: "Black Romper__Relationship designs-Dark-01.jpg"

  const name = path.basename(filename, path.extname(filename));

  // Size chart
  if (name.toLowerCase().includes('size chart')) {
    return { type: 'size-chart', color: null, angle: null };
  }

  // Generic product image (e.g., "Onesie.jpg", "Romper.jpg", "Tshirt.jpg")
  if (!name.includes('__')) {
    return { type: 'generic', color: null, angle: null };
  }

  // Split at "__" to get the part after the product identifier
  const [before, after] = name.split('__');
  if (!after) return null;

  // Extract angle from " - S1", " - S2", " - S3" pattern
  let angle = 'main';
  let colorPart = before;

  const angleMatch = before.match(/- (S\d)$/);
  if (angleMatch) {
    angle = `angle-${angleMatch[1].replace('S', '')}`;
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

  color = color.trim();

  return { type: 'color', color, angle, designPart: after };
}

// ── Normalize color names ──

function normalizeColor(color) {
  if (!color) return '';
  const map = {
    'sky blue': 'sky-blue',
    'skyblue': 'sky-blue',
  };
  const normalized = color.toLowerCase().trim();
  return map[normalized] || normalized.replace(/\s+/g, '-');
}

// ── S3 Helpers ──

async function uploadToS3(localPath, s3Key) {
  if (!shouldUpload) return `s3://${IMAGES_BUCKET}/${s3Key} (dry-run)`;

  const fileContent = fs.readFileSync(localPath);
  const contentType = getContentType(path.extname(localPath));

  await s3Client.send(new PutObjectCommand({
    Bucket: IMAGES_BUCKET,
    Key: s3Key,
    Body: fileContent,
    ContentType: contentType,
    CacheControl: 'public, max-age=31536000, immutable',
  }));

  return `https://${IMAGES_CDN}/${s3Key}`;
}

function getContentType(ext) {
  const map = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
  };
  return map[ext.toLowerCase()] || 'image/jpeg';
}

// ── DynamoDB Helpers ──

async function getItem(PK, SK) {
  const result = await docClient.send(new GetCommand({
    TableName: TABLE_NAME,
    Key: { PK, SK },
  }));
  return result.Item || null;
}

async function putItem(item) {
  await docClient.send(new PutCommand({ TableName: TABLE_NAME, Item: item }));
}

async function queryGSI1(PK, SKPrefix) {
  const result = await docClient.send(new QueryCommand({
    TableName: TABLE_NAME,
    IndexName: 'GSI1',
    KeyConditionExpression: 'GSI1PK = :pk AND begins_with(GSI1SK, :sk)',
    ExpressionAttributeValues: { ':pk': PK, ':sk': SKPrefix },
  }));
  return result.Items || [];
}

// ── Main Migration Logic ──

async function main() {
  console.log(`\n📸 Witty Prints — Image Migration (${shouldUpload ? 'LIVE UPLOAD' : 'DRY RUN'})`);
  console.log(`   Table: ${TABLE_NAME}`);
  console.log(`   Bucket: ${IMAGES_BUCKET || '(not set — dry-run only)'}`);
  console.log(`   CDN: ${IMAGES_CDN}\n`);

  if (!shouldUpload) {
    console.log('   ⚠️  DRY RUN — No files will be uploaded. Use --upload to proceed.\n');
  }

  // Step 1: Scan all CSV files to build product index
  console.log('📊 Step 1: Scanning CSVs for product-variation-image mappings...\n');

  const csvDirs = [
    'Relationship/Onesie',
    'Relationship/Romper',
    'Relationship/Sleep Suit',
    'Relationship/Tshirt',
  ];

  // Map of DesignCode -> product info (SKU, colors, variations)
  const designMap = {};
  let totalVariations = 0;

  for (const dir of csvDirs) {
    const fullPath = path.join(CONTENT_DIR, dir);
    if (!fs.existsSync(fullPath)) continue;

    const files = fs.readdirSync(fullPath).filter(f => f.endsWith('.csv'));
    if (files.length === 0) continue;

    const parts = dir.split('/');
    const festival = parts[0];
    const category = parts[1];

    for (const file of files) {
      const filePath = path.join(fullPath, file);
      const rows = parseCSV(filePath);

      // First pass: find parent products
      const parentRows = rows.filter(r => r.Type === 'variable');
      const variationRows = rows.filter(r => r.Type === 'variation');

      for (const parent of parentRows) {
        const designCode = parent.DesignCode || '';
        const sku = parent.SKU || '';
        const name = parent.Name || '';
        const productType = parent['Attribute 1 name'] === 'Sizes' ? 'onesie' : (category || '').toLowerCase();
        const imageField = parent.Images || '';

        // Extract colors from attributes
        const colorsAttr = parent['Attribute 2 value(s)'] || parent['Attribute 1 value(s)'] || '';
        const colors = colorsAttr.split(',').map(c => c.trim()).filter(Boolean);

        // Track image URLs per variation
        const variations = {};
        const colorVariations = variationRows.filter(v => v.ID === parent.ID);

        for (const v of colorVariations) {
          let colorName = v['Attribute 2 value(s)'] || v['Attribute 1 value(s)'] || '';
          const skuPart = v.SKU || '';
          const imagesField = v.Images || '';

          const imageUrls = imagesField
            ? imagesField.split(',').map(u => u.trim()).filter(Boolean)
            : [];

          if (colorName) {
            variations[normalizeColor(colorName)] = {
              colorName,
              sku: skuPart,
              imageUrls,
            };
            totalVariations++;
          }
        }

        if (designCode) {
          designMap[designCode] = {
            designCode,
            sku,
            name,
            category,
            festival,
            productType,
            colors,
            variations,
            localDir: path.join(CONTENT_DIR, dir, 'Organized Designs', designCode),
          };
        }
      }
    }
  }

  console.log(`   Found ${Object.keys(designMap).length} product designs`);
  console.log(`   Found ${totalVariations} color variations\n`);

  // Step 2: Scan local folder for images
  console.log('📁 Step 2: Scanning local image folders...\n');

  let totalImagesFound = 0;
  let totalImagesMatched = 0;
  let totalUploaded = 0;
  let totalErrors = 0;

  for (const [designCode, product] of Object.entries(designMap)) {
    const localDir = product.localDir;
    if (!fs.existsSync(localDir)) {
      console.log(`   ⚠️  ${designCode}: No local folder found (${localDir})`);
      continue;
    }

    const files = fs.readdirSync(localDir).filter(f =>
      /\.(jpg|jpeg|png|webp|gif)$/i.test(f)
    );

    if (files.length === 0) {
      console.log(`   ⚠️  ${designCode}: No images in folder`);
      continue;
    }

    totalImagesFound += files.length;
    console.log(`   📁 ${designCode} (${product.name.slice(0, 30)}...) — ${files.length} images`);

    const uploadedVariants = {}; // Track images per variant

    for (const file of files) {
      const localPath = path.join(localDir, file);
      const parsed = parseImageFilename(file, product.productType);

      if (!parsed) {
        console.log(`      ⚠️  Could not parse: ${file}`);
        continue;
      }

      if (parsed.type === 'size-chart') {
        // Upload size chart to product folder
        const s3Key = `products/${product.sku}/size-chart${path.extname(file)}`;
        try {
          const url = await uploadToS3(localPath, s3Key);
          if (shouldUpload) console.log(`      📐 Size chart → ${s3Key}`);
          totalImagesMatched++;
          totalUploaded++;
        } catch (err) {
          console.error(`      ❌ Upload error: ${file} — ${err.message}`);
          totalErrors++;
        }
        continue;
      }

      if (parsed.type === 'generic') {
        // Generic product image (Onesie.jpg) — upload to product folder
        const s3Key = `products/${product.sku}/generic${path.extname(file)}`;
        try {
          const url = await uploadToS3(localPath, s3Key);
          if (shouldUpload) console.log(`      📄 Generic → ${s3Key}`);
          totalImagesMatched++;
          totalUploaded++;
        } catch (err) {
          console.error(`      ❌ Upload error: ${file} — ${err.message}`);
          totalErrors++;
        }
        continue;
      }

      // Color variant image
      const colorSlug = normalizeColor(parsed.color);

      // Find matching variation
      const variation = product.variations[colorSlug];
      if (!variation) {
        // Color might not be in the CSV variations (common for new images)
        console.log(`      ⚠️  Color "${parsed.color}" not found in CSV variations for ${designCode}`);
      }

      const angleName = parsed.angle; // 'main', 'angle-1', 'angle-2', 'angle-3'
      const ext = path.extname(file);
      const angleKey = angleName === 'main' ? 'main' : `${angleName}`;
      const s3Key = `products/${product.sku}/${colorSlug}/${angleKey}${ext}`;

      try {
        const url = await uploadToS3(localPath, s3Key);

        if (!uploadedVariants[colorSlug]) {
          uploadedVariants[colorSlug] = { images: [], colorName: parsed.color };
        }

        uploadedVariants[colorSlug].images.push(url);

        if (shouldUpload) console.log(`      🎨 ${parsed.color} / ${angleName} → ${s3Key}`);
        totalImagesMatched++;
        totalUploaded++;
      } catch (err) {
        console.error(`      ❌ Upload error: ${file} — ${err.message}`);
        totalErrors++;
      }
    }

    // Step 3: Update DynamoDB variant entries with uploaded image URLs
    if (shouldUpload && Object.keys(uploadedVariants).length > 0) {
      for (const [colorSlug, data] of Object.entries(uploadedVariants)) {
        const variantSK = `VARIANT#${colorSlug}`;

        // Check if variant entry exists
        const existing = await getItem(`PRODUCT#${product.sku}`, variantSK);

        if (existing) {
          // Update images
          await putItem({
            ...existing,
            images: data.images,
            updatedAt: new Date().toISOString(),
          });
          console.log(`      💾 Updated DynamoDB: ${product.sku} / ${data.colorName} (${data.images.length} images)`);
        } else {
          // Create variant entry
          await putItem({
            PK: `PRODUCT#${product.sku}`,
            SK: variantSK,
            entityType: 'VARIANT',
            GSI1PK: `PRODUCT#${product.sku}`,
            GSI1SK: variantSK,
            color: data.colorName,
            colorSlug,
            sku: `${product.sku}-${colorSlug}`,
            stock: 100,
            images: data.images,
            createdAt: new Date().toISOString(),
          });
          console.log(`      🆕 Created variant: ${product.sku} / ${data.colorName} (${data.images.length} images)`);
        }
      }

      // Also update the product's featuredImage if not set
      const productMeta = await getItem(`PRODUCT#${product.sku}`, 'META');
      if (productMeta && !productMeta.featuredImage) {
        const firstVariant = Object.values(uploadedVariants)[0];
        if (firstVariant && firstVariant.images.length > 0) {
          await putItem({
            ...productMeta,
            featuredImage: firstVariant.images[0],
            updatedAt: new Date().toISOString(),
          });
          console.log(`      ⭐ Set featuredImage: ${product.sku}`);
        }
      }
    }
  }

  // ── Summary ──

  console.log('\n');
  console.log('═'.repeat(60));
  console.log(`📊 Migration Summary`);
  console.log('═'.repeat(60));
  console.log(`   Products found:      ${Object.keys(designMap).length}`);
  console.log(`   Local images found:  ${totalImagesFound}`);
  console.log(`   Images matched:      ${totalImagesMatched}`);
  console.log(`   Images uploaded:     ${totalUploaded}`);
  console.log(`   Errors:              ${totalErrors}`);
  console.log('═'.repeat(60));

  if (!shouldUpload) {
    console.log('\n   ⚠️  DRY RUN — No files were uploaded.');
    console.log('   Run with --upload to execute:\n');
    console.log('   node scripts/migrate-images.js --upload');
  }

  console.log('\n✅ Done!\n');
}

main().catch(err => {
  console.error('\n❌ Fatal error:', err);
  process.exit(1);
});
