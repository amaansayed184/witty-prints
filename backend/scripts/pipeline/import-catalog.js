#!/usr/bin/env node
/**
 * import-catalog.js — Stage 8 (Bulk Import), the final step: writes the
 * master catalog produced by run-pipeline.js into DynamoDB.
 *
 * Adapted from reseed-relationship-category.js's proven delete-then-rewrite
 * DynamoDB logic (see the migration plan's pipeline verdict) — the part
 * that's genuinely reused is the write shape and the "delete this SKU's
 * old rows before rewriting" idempotency pattern; it's driven by the
 * master-catalog JSON here instead of a DesignCode-joined CSV.
 *
 * Scoped per input file, so a single festival can be re-imported without
 * touching the other three (matches the plan's rollback strategy).
 *
 * Also seeds the 4 CATEGORY META records (GET /categories reads
 * TYPE#CATEGORY — nothing else populates these once seed-data.js is
 * retired). Festivals have no equivalent meta entity anywhere in api.js —
 * they're purely a filter dimension on products via FESTIVAL_PRODUCT link
 * rows, confirmed by grep — so there's nothing to seed for them.
 *
 * Usage:
 *   node scripts/pipeline/import-catalog.js --file output/master-catalog-relationship-onesie.json              # dry-run
 *   node scripts/pipeline/import-catalog.js --file output/master-catalog-relationship-onesie.json --execute    # write for real
 *   node scripts/pipeline/import-catalog.js --file output/master-catalog-all.json --execute --seed-categories
 */

const fs = require('fs');
const path = require('path');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, QueryCommand, BatchWriteCommand } = require('@aws-sdk/lib-dynamodb');
const { CATEGORIES } = require('./skuGenerator');

const REGION = process.env.AWS_REGION || 'ap-south-1';
const TABLE = process.env.MAIN_TABLE || 'wittyprints-main';

function getArg(name) {
  const idx = process.argv.indexOf(`--${name}`);
  return idx > -1 ? process.argv[idx + 1] : null;
}

const filePath = getArg('file');
const EXECUTE = process.argv.includes('--execute');
const SEED_CATEGORIES = process.argv.includes('--seed-categories');

const client = new DynamoDBClient({ region: REGION });
const doc = DynamoDBDocumentClient.from(client);

async function queryVariants(sku) {
  const res = await doc.send(new QueryCommand({
    TableName: TABLE,
    KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
    ExpressionAttributeValues: { ':pk': `PRODUCT#${sku}`, ':sk': 'VARIANT#' },
  }));
  return res.Items;
}

async function batchWrite(putItems, deleteKeys) {
  // Deletes and puts must go in SEPARATE BatchWriteItem calls — DynamoDB
  // rejects an entire batch outright ("Provided list of item keys contains
  // duplicates") if the same key appears in both a PutRequest and a
  // DeleteRequest within one call, which a re-import of an already-live
  // SKU does every time (its old VARIANT# rows are both deleted and
  // recreated). Confirmed this fails cleanly with zero writes, not a
  // partial/corrupting write, when it was first hit.
  const deleteRequests = deleteKeys.map(key => ({ DeleteRequest: { Key: key } }));
  for (let i = 0; i < deleteRequests.length; i += 25) {
    await doc.send(new BatchWriteCommand({ RequestItems: { [TABLE]: deleteRequests.slice(i, i + 25) } }));
  }
  const putRequests = putItems.map(item => ({ PutRequest: { Item: item } }));
  for (let i = 0; i < putRequests.length; i += 25) {
    await doc.send(new BatchWriteCommand({ RequestItems: { [TABLE]: putRequests.slice(i, i + 25) } }));
  }
}

function buildProductItem(p, now) {
  return {
    PK: `PRODUCT#${p.sku}`, SK: 'META', entityType: 'PRODUCT',
    GSI1PK: 'TYPE#PRODUCT', GSI1SK: `PRODUCT#${p.sku}`,
    GSI2PK: `SLUG#${p.slug}`, GSI2SK: `PRODUCT#${p.sku}`,
    sku: p.sku, slug: p.slug, name: p.name, title: p.title,
    shortDescription: p.shortDescription, longDescription: p.longDescription,
    festival: p.festival, festivalName: p.festivalName,
    category: p.category, subCategory: p.subCategory,
    basePrice: p.basePrice, salePrice: p.salePrice,
    colors: p.colors, sizes: p.sizes, defaultColor: p.defaultColor,
    featuredImage: p.featuredImage, images: p.images,
    video: p.video, sizeChart: p.sizeChart,
    gender: p.gender, ageGroup: p.ageGroup,
    featured: p.featured, trending: p.trending, tags: p.tags,
    status: 'active', createdAt: now, updatedAt: now,
  };
}

function buildVariantItems(p, now) {
  return p.variants.map(v => ({
    PK: `PRODUCT#${p.sku}`, SK: `VARIANT#${v.colorSlug}`, entityType: 'VARIANT',
    GSI1PK: `PRODUCT#${p.sku}`, GSI1SK: `VARIANT#${v.colorSlug}`,
    color: v.color, colorSlug: v.colorSlug, sku: v.sku,
    stock: v.stock, images: v.images,
    salePrice: v.salePrice, regularPrice: v.regularPrice,
    createdAt: now, updatedAt: now,
  }));
}

function buildLinkItems(p, now) {
  return [
    {
      PK: `CATEGORY#${p.category}`, SK: `PRODUCT#${p.sku}`, entityType: 'CATEGORY_PRODUCT',
      GSI1PK: `CATEGORY#${p.category}`, GSI1SK: `PRODUCT#${p.sku}`,
      productId: p.sku, categorySlug: p.category, createdAt: now,
    },
    {
      PK: `FESTIVAL#${p.festival}`, SK: `PRODUCT#${p.sku}`, entityType: 'FESTIVAL_PRODUCT',
      GSI1PK: `FESTIVAL#${p.festival}`, GSI1SK: `PRODUCT#${p.sku}`,
      productId: p.sku, festivalSlug: p.festival, createdAt: now,
    },
  ];
}

async function importProduct(p, now) {
  // Idempotent re-run: clear this SKU's old variants first (matches
  // reseed-relationship-category.js's pattern) — safe even on a fresh
  // table (queryVariants just returns []).
  const oldVariants = await queryVariants(p.sku);
  const deleteKeys = oldVariants.map(v => ({ PK: v.PK, SK: v.SK }));

  const putItems = [
    buildProductItem(p, now),
    ...buildVariantItems(p, now),
    ...buildLinkItems(p, now),
  ];

  if (EXECUTE) await batchWrite(putItems, deleteKeys);
  return { putCount: putItems.length, deleteCount: deleteKeys.length };
}

async function seedCategories(now) {
  const items = Object.values(CATEGORIES).map(cat => ({
    PK: `CATEGORY#${cat.slug}`, SK: 'META', entityType: 'CATEGORY',
    GSI1PK: 'TYPE#CATEGORY', GSI1SK: `CATEGORY#${cat.slug}`,
    slug: cat.slug, name: cat.name, description: '', image: '',
    productCount: 0, createdAt: now, updatedAt: now,
  }));
  console.log(`${EXECUTE ? 'Writing' : '[dry-run] Would write'} ${items.length} CATEGORY META records: ${items.map(i => i.slug).join(', ')}`);
  if (EXECUTE) {
    await doc.send(new BatchWriteCommand({ RequestItems: { [TABLE]: items.map(Item => ({ PutRequest: { Item } })) } }));
  }
}

async function main() {
  if (!filePath) {
    console.error('Usage: node scripts/pipeline/import-catalog.js --file <master-catalog.json> [--execute] [--seed-categories]');
    process.exit(1);
  }
  const resolvedPath = path.isAbsolute(filePath) ? filePath : path.resolve(process.cwd(), filePath);
  const products = JSON.parse(fs.readFileSync(resolvedPath, 'utf-8'));

  console.log(`Mode: ${EXECUTE ? 'EXECUTE (will write to DynamoDB)' : 'DRY RUN'}`);
  console.log(`Table: ${TABLE} (${REGION})`);
  console.log(`Input: ${resolvedPath} (${products.length} products)\n`);

  const now = new Date().toISOString();
  let totalPut = 0, totalDelete = 0, failed = 0;

  for (const p of products) {
    try {
      const { putCount, deleteCount } = await importProduct(p, now);
      totalPut += putCount;
      totalDelete += deleteCount;
    } catch (err) {
      failed++;
      console.error(`  FAILED: ${p.sku} — ${err.message}`);
    }
  }

  console.log(`\nProducts processed: ${products.length}  Failed: ${failed}`);
  console.log(`Items ${EXECUTE ? 'written' : 'that would be written'}: ${totalPut}`);
  console.log(`Old variant rows ${EXECUTE ? 'cleared' : 'that would be cleared'} (idempotent re-run): ${totalDelete}`);

  if (SEED_CATEGORIES) {
    console.log('');
    await seedCategories(now);
  }

  if (!EXECUTE) {
    console.log('\nDRY RUN — nothing written. Re-run with --execute to write for real.');
  }
}

main().catch(err => { console.error('Fatal error:', err); process.exit(1); });
