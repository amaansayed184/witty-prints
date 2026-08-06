#!/usr/bin/env node
/**
 * reseed-relationship-category.js
 *
 * Correctly (re)seeds one product category from a real WooCommerce CSV
 * export plus the Folder->image-URL mapping produced by
 * upload-images-to-s3.js. Deletes any existing records for this
 * category/festival first (the live data for several categories was found,
 * via P.1's statistical validation, to contain duplicate fake per-color
 * "products" and to be missing images/sizes entirely — patching that in
 * place is riskier than a clean delete + correct rewrite), then writes
 * clean records matching the schema of the one category that WAS seeded
 * correctly (Bakrid Onesie).
 *
 * Usage:
 *   node scripts/reseed-relationship-category.js \
 *     --category Onesie \
 *     --csv "../content/Relationship/Onesie/relationship_onesie_combined (1).csv" \
 *     --image-urls "../relationship_onesie_image_urls.csv" \
 *     --festival "Relationship" \
 *     [--fix-name-word Romper:Onesie] \
 *     [--dry-run]
 */

const fs = require('fs');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, QueryCommand, PutCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');

const REGION = process.env.AWS_REGION || 'ap-south-1';
const TABLE = process.env.MAIN_TABLE || 'wittyprints-main';

const client = new DynamoDBClient({ region: REGION });
const doc = DynamoDBDocumentClient.from(client);

function getArg(name, fallback = null) {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 ? process.argv[i + 1] : fallback;
}
const hasFlag = (name) => process.argv.includes(`--${name}`);

const CATEGORY = getArg('category');
const CSV_PATH = getArg('csv');
const IMAGE_URLS_PATH = getArg('image-urls');
const FESTIVAL = getArg('festival', 'Relationship');
const FIX_NAME_WORD = getArg('fix-name-word'); // e.g. "Romper:Onesie"
const DRY_RUN = hasFlag('dry-run');

if (!CATEGORY || !CSV_PATH || !IMAGE_URLS_PATH) {
  console.error('Usage: node reseed-relationship-category.js --category <name> --csv <path> --image-urls <path> [--festival name] [--fix-name-word From:To] [--dry-run]');
  process.exit(1);
}

// ── CSV parsing (same approach as download-csv-images.js) ──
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

function parseCSV(content) {
  const lines = content.split('\n').map(l => l.trim());
  const headers = parseCSVLine(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i]) continue;
    const values = parseCSVLine(lines[i]);
    const row = {};
    headers.forEach((h, idx) => { row[h] = values[idx] || ''; });
    rows.push(row);
  }
  return rows;
}

// Same fix as P.2 (download-csv-images.js): variation rows' own ID column
// is empty; the parent link is the Parent column, formatted "id:2000".
function extractParentId(parentField) {
  if (!parentField) return null;
  const match = String(parentField).trim().match(/^id:(.+)$/i);
  return match ? match[1] : String(parentField).trim();
}

function slugify(text) {
  return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function colourSlug(colour) {
  const map = { 'sky blue': 'sky-blue', skyblue: 'sky-blue' };
  return map[colour.toLowerCase().trim()] || colour.toLowerCase().trim().replace(/\s+/g, '-');
}

function applyNameFix(text) {
  if (!FIX_NAME_WORD || !text) return text;
  const [from, to] = FIX_NAME_WORD.split(':');
  if (!from || !to) return text;
  return text.replace(new RegExp(from, 'gi'), to);
}

// ── Load image URL mapping: designCode -> colour -> {main,s1,s2,s3,sizeChart} ──
function loadImageUrls(filePath) {
  const rows = parseCSV(fs.readFileSync(filePath, 'utf-8'));
  const map = {};
  for (const row of rows) {
    const folder = row.Folder;
    if (!folder) continue;
    if (!map[folder]) map[folder] = {};
    map[folder][row.Colour] = {
      main: row.Main || '',
      s1: row.S1 || '',
      s2: row.S2 || '',
      s3: row.S3 || '',
      sizeChart: row.SizeChart || '',
    };
  }
  return map;
}

function buildImagesArray(entry) {
  if (!entry) return [];
  return [entry.main, entry.s1, entry.s2, entry.s3, entry.sizeChart].filter(Boolean);
}

async function queryExistingCategoryProducts() {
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
    products.push(...res.Items.filter(p => p.category === CATEGORY && p.festival === FESTIVAL));
    ExclusiveStartKey = res.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return products;
}

async function deleteAllItemsForSku(sku) {
  const res = await doc.send(new QueryCommand({
    TableName: TABLE,
    KeyConditionExpression: 'PK = :pk',
    ExpressionAttributeValues: { ':pk': `PRODUCT#${sku}` },
  }));
  for (const item of res.Items) {
    if (!DRY_RUN) {
      await doc.send(new DeleteCommand({ TableName: TABLE, Key: { PK: item.PK, SK: item.SK } }));
    }
  }
  return res.Items.length;
}

async function main() {
  console.log(`Reseeding category="${CATEGORY}" festival="${FESTIVAL}" ${DRY_RUN ? '(DRY RUN)' : ''}`);

  const csvRows = parseCSV(fs.readFileSync(CSV_PATH, 'utf-8'));
  const imageUrls = loadImageUrls(IMAGE_URLS_PATH);

  const parentRows = csvRows.filter(r => r.Type === 'variable');
  const variationRows = csvRows.filter(r => r.Type === 'variation');
  console.log(`CSV: ${parentRows.length} parent products, ${variationRows.length} variations`);

  console.log('\nStep 1: deleting existing records for this category (if any)...');
  const existing = await queryExistingCategoryProducts();
  console.log(`Found ${existing.length} existing product records under ${CATEGORY}/${FESTIVAL}`);
  let deletedItemCount = 0;
  for (const p of existing) {
    deletedItemCount += await deleteAllItemsForSku(p.sku);
  }
  console.log(`Deleted ${deletedItemCount} total items (META + VARIANT#) across ${existing.length} product SKUs${DRY_RUN ? ' [DRY RUN — nothing actually deleted]' : ''}`);

  console.log('\nStep 2: writing correct records...');
  let written = 0;
  let skippedNoImages = 0;
  const problems = [];

  for (const parent of parentRows) {
    const sku = parent.SKU;
    const designCode = parent.DesignCode;
    if (!sku || !designCode) {
      problems.push(`Skipping row with missing SKU/DesignCode: "${parent.Name}"`);
      continue;
    }

    const name = applyNameFix(parent.Name);
    const shortDescription = applyNameFix(parent['Short description'] || '');
    const longDescription = applyNameFix(parent['Description'] || '');
    const sizes = (parent['Attribute 1 value(s)'] || '').split(',').map(s => s.trim()).filter(Boolean);
    const colors = (parent['Attribute 2 value(s)'] || '').split(',').map(s => s.trim()).filter(Boolean);
    const basePrice = parseFloat(parent['Regular price']) || 0;
    const salePrice = parseFloat(parent['Sale price']) || basePrice;
    const slug = slugify(name);

    if (colors.length === 0) problems.push(`${sku}: no colors parsed from Attribute 2 value(s)`);
    if (sizes.length === 0) problems.push(`${sku}: no sizes parsed from Attribute 1 value(s)`);

    const variations = variationRows.filter(v => extractParentId(v.Parent) === parent.ID);
    const folderImages = imageUrls[designCode] || {};
    if (Object.keys(folderImages).length === 0) {
      problems.push(`${sku}: no image folder found for DesignCode ${designCode}`);
    }

    const colorVariants = {};
    const variantItems = [];
    let anyImages = false;

    for (const color of colors) {
      const cSlug = colourSlug(color);
      const variation = variations.find(v => (v['Attribute 2 value(s)'] || '').trim().toLowerCase() === color.toLowerCase());
      const imgEntry = folderImages[color];
      const images = buildImagesArray(imgEntry);
      if (images.length > 0) anyImages = true;
      else problems.push(`${sku}: no images for colour "${color}"`);

      const variantSalePrice = variation && parseFloat(variation['Sale price']) ? parseFloat(variation['Sale price']) : salePrice;
      const variantRegularPrice = variation && parseFloat(variation['Regular price']) ? parseFloat(variation['Regular price']) : basePrice;
      const variantSku = variation && variation.SKU ? variation.SKU : `${sku}-${cSlug}`;

      colorVariants[cSlug] = {
        images,
        color,
        sku: variantSku,
        salePrice: variantSalePrice,
        regularPrice: variantRegularPrice,
      };

      variantItems.push({
        PK: `PRODUCT#${sku}`,
        SK: `VARIANT#${cSlug}`,
        GSI1PK: `PRODUCT#${sku}`,
        GSI1SK: `VARIANT#${cSlug}`,
        entityType: 'VARIANT',
        color,
        colorSlug: cSlug,
        sku: variantSku,
        stock: 100,
        images,
        price: variantRegularPrice,
        regularPrice: variantRegularPrice,
        salePrice: variantSalePrice,
        createdAt: new Date().toISOString(),
      });
    }

    if (!anyImages) skippedNoImages++;

    const firstColorWithImages = colors.map(colourSlug).find(cs => (colorVariants[cs]?.images || []).length > 0);
    const topLevelImages = firstColorWithImages ? [colorVariants[firstColorWithImages].images[0]] : [];

    const meta = {
      PK: `PRODUCT#${sku}`,
      SK: 'META',
      entityType: 'PRODUCT',
      GSI1PK: 'TYPE#PRODUCT',
      GSI1SK: `PRODUCT#${sku}`,
      GSI2PK: `SLUG#${slug}`,
      GSI2SK: `PRODUCT#${sku}`,
      sku,
      name,
      title: name,
      slug,
      shortDescription,
      longDescription,
      festival: FESTIVAL,
      category: CATEGORY,
      subCategory: '',
      price: salePrice,
      basePrice,
      salePrice,
      colors,
      sizes,
      images: topLevelImages,
      featuredImage: topLevelImages[0] || '',
      colorVariants,
      tags: [],
      featured: false,
      trending: false,
      gender: 'unisex',
      ageGroup: 'infant',
      stock: 100,
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (!DRY_RUN) {
      await doc.send(new PutCommand({ TableName: TABLE, Item: meta }));
      for (const v of variantItems) {
        await doc.send(new PutCommand({ TableName: TABLE, Item: v }));
      }
    }
    written++;
    if (written % 10 === 0) console.log(`  ...${written}/${parentRows.length} written`);
  }

  console.log(`\nDone. ${DRY_RUN ? 'Would write' : 'Wrote'} ${written} products (${skippedNoImages} with at least one colour missing images).`);
  if (problems.length > 0) {
    console.log(`\n${problems.length} data-quality note(s):`);
    for (const p of problems.slice(0, 50)) console.log(`  - ${p}`);
    if (problems.length > 50) console.log(`  ...and ${problems.length - 50} more`);
  }
  console.log(DRY_RUN ? '\nDRY RUN — no data was actually changed.' : '\nLive data updated.');
}

main().catch(err => { console.error('Reseed script crashed:', err); process.exit(1); });
