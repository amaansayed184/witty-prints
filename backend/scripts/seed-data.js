#!/usr/bin/env node
/**
 * Seed Data Script — Populate DynamoDB with products from CSV files
 *
 * Usage:
 *   aws configure  # set AWS credentials first
 *   node scripts/seed-data.js --profile prod
 *   node scripts/seed-data.js --env development  # defaults
 *
 * This script reads CSVs from ../content/ and inserts products
 * into the wittyprints-main DynamoDB table via the Bulk Upload handler.
 */

const fs = require('fs');
const path = require('path');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, PutCommand, QueryCommand } = require('@aws-sdk/lib-dynamodb');

// ── Configuration ──

const STAGE = process.argv.includes('--profile')
  ? process.argv[process.argv.indexOf('--profile') + 1] || 'development'
  : 'development';

const TABLE_NAME = process.env.MAIN_TABLE || 'wittyprints-main';
const CONTENT_DIR = path.join(__dirname, '../../content');
const CSV_DIRS = ['Relationship/Onesie', 'Relationship/Romper', 'Relationship/Sleep Suit', 'Relationship/Tshirt'];

// ── AWS Clients ──

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'ap-south-1',
  ...(STAGE === 'development' ? {
    endpoint: process.env.DYNAMODB_ENDPOINT || 'http://localhost:8000',
  } : {}),
});
const docClient = DynamoDBDocumentClient.from(client);

// ── Helpers ──

function parseCSV(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const values = [];
    let current = '';
    let inQuotes = false;

    for (const char of lines[i]) {
      if (char === '"') { inQuotes = !inQuotes; continue; }
      if (char === ',' && !inQuotes) { values.push(current.trim()); current = ''; continue; }
      current += char;
    }
    values.push(current.trim());

    const row = {};
    headers.forEach((h, idx) => { row[h] = values[idx] || ''; });
    rows.push(row);
  }

  return rows;
}

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function generateProductId(index) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 4; i++) result += chars.charAt(Math.floor(Math.random() * chars.length));
  return `PROD-${Date.now().toString(36).toUpperCase()}-${result}`;
}

function normalizeRow(row, festival, category) {
  const colors = (row.Colors || row.colors || 'Black|Blue|White')
    .split('|')
    .map(c => c.trim())
    .filter(Boolean);

  const basePrice = parseFloat(row.BasePrice || row.basePrice || 750);
  const salePrice = parseFloat(row.SalePrice || row.salePrice || basePrice);

  return {
    sku: row.SKU || row.sku || `${festival.toUpperCase().slice(0, 3)}-${category.toUpperCase()}-${Date.now()}`,
    name: row.Name || row.name || `${category} Product`,
    shortDescription: row.ShortDescription || row.shortDescription || `Beautiful ${category.toLowerCase()} for your little one`,
    longDescription: row.LongDescription || row.longDescription || '',
    festival: row.Festival || row.festival || festival,
    category: row.Category || row.category || category,
    subCategory: row.SubCategory || row.subCategory || '',
    basePrice,
    salePrice,
    colors,
    gender: row.Gender || row.gender || 'unisex',
    ageGroup: row.AgeGroup || row.ageGroup || 'infant',
    featured: (row.Featured || row.featured || '').toLowerCase() === 'true',
    trending: (row.Trending || row.trending || '').toLowerCase() === 'true',
    tags: row.Tags
      ? (typeof row.Tags === 'string' ? row.Tags.split('|').map(t => t.trim()) : row.Tags)
      : [],
    stock: parseInt(row.Stock || row.stock || 100),
  };
}

async function putItem(item) {
  await docClient.send(new PutCommand({ TableName: TABLE_NAME, Item: item }));
}

async function itemExists(PK, SK) {
  const result = await docClient.send(new QueryCommand({
    TableName: TABLE_NAME,
    KeyConditionExpression: 'PK = :pk AND SK = :sk',
    ExpressionAttributeValues: { ':pk': PK, ':sk': SK },
  }));
  return (result.Items || []).length > 0;
}

// ── Main ──

async function main() {
  console.log(`\n🧸 Witty Prints — Data Seeder (${STAGE})\n`);
  console.log(`Table: ${TABLE_NAME}`);
  console.log(`Content dir: ${CONTENT_DIR}\n`);

  let totalImported = 0;
  let totalSkipped = 0;
  let totalErrors = 0;

  for (const csvDir of CSV_DIRS) {
    const fullPath = path.join(CONTENT_DIR, csvDir);
    if (!fs.existsSync(fullPath)) {
      console.log(`  ⚠️  Directory not found: ${csvDir}`);
      continue;
    }

    const files = fs.readdirSync(fullPath).filter(f => f.endsWith('.csv'));
    if (files.length === 0) {
      console.log(`  ⚠️  No CSV files in: ${csvDir}`);
      continue;
    }

    // Extract festival/category from path
    const parts = csvDir.split('/');
    const festival = parts[0] || 'Relationship';
    const category = parts[1] || 'Onesie';

    console.log(`\n📁 ${festival} / ${category}`);

    for (const file of files) {
      const filePath = path.join(fullPath, file);
      console.log(`  📄 Reading: ${file}`);

      try {
        const rows = parseCSV(filePath);
        if (rows.length === 0) {
          console.log(`     ⚠️  No data rows found`);
          continue;
        }

        console.log(`     Found ${rows.length} rows`);

        for (let i = 0; i < rows.length; i++) {
          try {
            const product = normalizeRow(rows[i], festival, category);
            const productId = product.sku;

            // Check if product already exists
            if (await itemExists(`PRODUCT#${productId}`, 'META')) {
              totalSkipped++;
              continue;
            }

            const slug = slugify(product.name);

            // 1. Create product
            await putItem({
              PK: `PRODUCT#${productId}`,
              SK: 'META',
              entityType: 'PRODUCT',
              GSI1PK: 'TYPE#PRODUCT',
              GSI1SK: `PRODUCT#${productId}`,
              GSI2PK: `SLUG#${slug}`,
              GSI2SK: `PRODUCT#${productId}`,
              productId,
              slug,
              ...product,
              status: 'active',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            });

            // 2. Create category reference
            const catSlug = slugify(product.category);
            await putItem({
              PK: `CATEGORY#${catSlug}`,
              SK: `PRODUCT#${productId}`,
              entityType: 'CATEGORY_PRODUCT',
              GSI1PK: `CATEGORY#${product.category}`,
              GSI1SK: `PRODUCT#${productId}`,
              productId,
              categorySlug: catSlug,
              createdAt: new Date().toISOString(),
            });

            // 3. Create/update category metadata
            if (!(await itemExists(`CATEGORY#${catSlug}`, 'META'))) {
              await putItem({
                PK: `CATEGORY#${catSlug}`,
                SK: 'META',
                entityType: 'CATEGORY',
                GSI1PK: 'TYPE#CATEGORY',
                GSI1SK: `CATEGORY#${catSlug}`,
                GSI2PK: `SLUG#${catSlug}`,
                GSI2SK: `CATEGORY#${catSlug}`,
                slug: catSlug,
                name: product.category,
                createdAt: new Date().toISOString(),
              });
            }

            // 4. Create festival reference
            const festSlug = slugify(product.festival);
            await putItem({
              PK: `FESTIVAL#${festSlug}`,
              SK: `PRODUCT#${productId}`,
              entityType: 'FESTIVAL_PRODUCT',
              GSI1PK: `FESTIVAL#${product.festival}`,
              GSI1SK: `PRODUCT#${productId}`,
              productId,
              festivalSlug: festSlug,
              createdAt: new Date().toISOString(),
            });

            // 5. Create/update festival metadata
            if (!(await itemExists(`FESTIVAL#${festSlug}`, 'META'))) {
              await putItem({
                PK: `FESTIVAL#${festSlug}`,
                SK: 'META',
                entityType: 'FESTIVAL',
                GSI1PK: 'TYPE#THEME',
                GSI1SK: `THEME#${festSlug}`,
                GSI2PK: `SLUG#${festSlug}`,
                GSI2SK: `THEME#${festSlug}`,
                slug: festSlug,
                name: product.festival,
                createdAt: new Date().toISOString(),
              });
            }

            // 6. Create variant entries for each color
            if (product.colors && product.colors.length > 0) {
              for (const color of product.colors) {
                const colorSlug = slugify(color);
                await putItem({
                  PK: `PRODUCT#${productId}`,
                  SK: `VARIANT#${colorSlug}`,
                  entityType: 'VARIANT',
                  GSI1PK: `PRODUCT#${productId}`,
                  GSI1SK: `VARIANT#${colorSlug}`,
                  color,
                  colorSlug,
                  sku: `${productId}-${colorSlug}`,
                  stock: product.stock || 100,
                  images: [],
                  createdAt: new Date().toISOString(),
                });
              }
            }

            totalImported++;
            process.stdout.write('.');

          } catch (err) {
            totalErrors++;
            console.error(`\n     ❌ Error on row ${i + 1}: ${err.message}`);
          }
        }

        console.log(` done`);
      } catch (err) {
        console.error(`  ❌ Error reading ${file}: ${err.message}`);
        totalErrors++;
      }
    }
  }

  console.log('\n');
  console.log('═'.repeat(50));
  console.log(`✅ Import complete`);
  console.log(`   Imported: ${totalImported}`);
  console.log(`   Skipped:  ${totalSkipped}`);
  console.log(`   Errors:   ${totalErrors}`);
  console.log('═'.repeat(50));
}

main().catch(err => {
  console.error('\n❌ Fatal error:', err);
  process.exit(1);
});
