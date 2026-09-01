#!/usr/bin/env node
/**
 * import-catalog-to-dynamodb.js — Stage 8 (Bulk Import) of the content
 * ingestion pipeline. Reads a master-catalog-*.json produced by
 * run-pipeline.js and writes one PRODUCT META item + one VARIANT item per
 * color into DynamoDB, matching the exact schema of the live, currently-
 * serving catalog (verified directly against a real Navratri product
 * record - see the festival slug/category slug/GSI note in
 * masterCatalogBuilder.js).
 *
 * Idempotent: PutCommand overwrites by PK/SK, so re-running after a partial
 * failure just rewrites the same items rather than duplicating anything.
 *
 * Usage:
 *   AWS_PROFILE=<profile> node scripts/pipeline/import-catalog-to-dynamodb.js --catalog "scripts/pipeline/output/master-catalog-ganesh chaturthi.json"
 *   ... --execute     # write for real (dry-run without this flag)
 */
const fs = require('fs');
const path = require('path');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, PutCommand } = require('@aws-sdk/lib-dynamodb');

const REGION = process.env.AWS_REGION || 'ap-south-1';
const TABLE = process.env.MAIN_TABLE || 'wittyprints-main';
const EXECUTE = process.argv.includes('--execute');

function getArg(name) {
  const idx = process.argv.indexOf(`--${name}`);
  return idx > -1 ? process.argv[idx + 1] : null;
}

const catalogPath = getArg('catalog');
if (!catalogPath) {
  console.error('Usage: node import-catalog-to-dynamodb.js --catalog <path-to-master-catalog.json> [--execute]');
  process.exit(1);
}

const client = new DynamoDBClient({ region: REGION });
const doc = DynamoDBDocumentClient.from(client);

function buildProductMeta(p) {
  return {
    PK: `PRODUCT#${p.sku}`,
    SK: 'META',
    entityType: 'PRODUCT',
    GSI1PK: 'TYPE#PRODUCT',
    GSI1SK: `PRODUCT#${p.sku}`,
    GSI2PK: `SLUG#${p.slug}`,
    GSI2SK: `PRODUCT#${p.sku}`,
    sku: p.sku,
    name: p.name,
    title: p.title,
    slug: p.slug,
    shortDescription: p.shortDescription,
    longDescription: p.longDescription,
    festival: p.festival,
    festivalName: p.festivalName,
    category: p.category,
    subCategory: p.subCategory,
    basePrice: p.basePrice,
    salePrice: p.salePrice,
    colors: p.colors,
    sizes: p.sizes,
    defaultColor: p.defaultColor,
    featuredImage: p.featuredImage,
    images: p.images,
    video: p.video,
    sizeChart: p.sizeChart,
    gender: p.gender,
    ageGroup: p.ageGroup,
    featured: p.featured,
    trending: p.trending,
    tags: p.tags,
    status: p.status,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function buildVariantItems(p) {
  return p.variants.map((v) => ({
    PK: `PRODUCT#${p.sku}`,
    SK: `VARIANT#${v.colorSlug}`,
    GSI1PK: `PRODUCT#${p.sku}`,
    GSI1SK: `VARIANT#${v.colorSlug}`,
    entityType: 'VARIANT',
    color: v.color,
    colorSlug: v.colorSlug,
    sku: v.sku,
    stock: v.stock,
    images: v.images,
    regularPrice: v.regularPrice,
    salePrice: v.salePrice,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));
}

async function main() {
  console.log(`Mode: ${EXECUTE ? 'EXECUTE' : 'DRY RUN'}`);
  console.log(`Table: ${TABLE} (${REGION})`);
  console.log(`Catalog: ${catalogPath}\n`);

  const catalog = JSON.parse(fs.readFileSync(path.resolve(catalogPath), 'utf8'));
  console.log(`Loaded ${catalog.length} products.\n`);

  let productsWritten = 0, variantsWritten = 0, failed = 0;
  const errors = [];

  for (const p of catalog) {
    try {
      const meta = buildProductMeta(p);
      const variants = buildVariantItems(p);

      if (EXECUTE) {
        await doc.send(new PutCommand({ TableName: TABLE, Item: meta }));
        for (const v of variants) {
          await doc.send(new PutCommand({ TableName: TABLE, Item: v }));
        }
      }
      productsWritten++;
      variantsWritten += variants.length;
    } catch (err) {
      failed++;
      errors.push({ sku: p.sku, error: err.message });
      console.error(`  FAILED ${p.sku}: ${err.message}`);
    }

    if (productsWritten % 20 === 0) console.log(`  ...${productsWritten}/${catalog.length} products written`);
  }

  console.log(`\n${EXECUTE ? 'Wrote' : 'Would write'}: ${productsWritten} products, ${variantsWritten} variants. Failed: ${failed}`);
  if (errors.length) {
    const outPath = path.join(__dirname, 'output', 'import-errors.json');
    fs.writeFileSync(outPath, JSON.stringify(errors, null, 2));
    console.log(`Wrote errors to ${outPath}`);
  }
  if (!EXECUTE) console.log('\nDRY RUN — nothing written. Re-run with --execute to write for real.');
}

main().catch((err) => { console.error(err); process.exit(1); });
