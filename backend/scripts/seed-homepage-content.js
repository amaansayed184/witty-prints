#!/usr/bin/env node
/**
 * seed-homepage-content.js — M7 (Homepage rebuild): seeds real THEME
 * records and fills in the 4 CATEGORY META records' image/productCount,
 * so "Shop by Theme" and "Shop by Category" have real content to wire to
 * instead of the hardcoded mock arrays they used before.
 *
 * Themes map 1:1 to the 4 real festivals actually in the catalog — the two
 * THEME records that existed before the M3 catalog wipe were malformed
 * (entityType: 'FESTIVAL' under a THEME GSI1 index, a slug with a literal
 * space) and referenced nothing real, so they're not restored; this is
 * fresh, correct, real content instead of a restore.
 *
 * Idempotent — safe to re-run (upserts by slug/id).
 *
 * Usage: node scripts/seed-homepage-content.js [--execute]
 */

const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, QueryCommand, PutCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');

const REGION = process.env.AWS_REGION || 'ap-south-1';
const TABLE = process.env.MAIN_TABLE || 'wittyprints-main';
const EXECUTE = process.argv.includes('--execute');

const client = new DynamoDBClient({ region: REGION });
const doc = DynamoDBDocumentClient.from(client);

const THEMES = [
  { slug: 'relationship', name: 'Relationship', description: 'Custom-printed outfits celebrating family bonds.' },
  { slug: 'bakrid', name: 'Bakra Eid', description: 'Festive Bakra Eid collection for little ones.' },
  { slug: 'ramadan', name: 'Ramadan Eid', description: 'Ramadan Eid custom prints for babies and kids.' },
  { slug: 'mothers-day', name: "Mother's Day", description: "Personalized Mother's Day outfits." },
];

// Dedicated branded logo art for "Shop by Theme", uploaded to the public
// images bucket under theme-logos/. Takes priority over
// firstProductImageForFestival (a random product photo) as the theme icon.
const THEME_LOGO_OVERRIDES = {
  relationship: 'https://wittyprints-images-319585546613.s3.ap-south-1.amazonaws.com/theme-logos/relationship.png',
  bakrid: 'https://wittyprints-images-319585546613.s3.ap-south-1.amazonaws.com/theme-logos/bakrid.png',
  ramadan: 'https://wittyprints-images-319585546613.s3.ap-south-1.amazonaws.com/theme-logos/ramadan.png',
  'mothers-day': 'https://wittyprints-images-319585546613.s3.ap-south-1.amazonaws.com/theme-logos/mothers-day.png',
};

// Dedicated square product-type art for "Shop by Category" on the homepage,
// uploaded to the public images bucket under category-cards/. Takes
// priority over categoryStats()'s matches[0]?.featuredImage (a random
// product photo) as the category card image.
const CATEGORY_IMAGE_OVERRIDES = {
  onesie: 'https://wittyprints-images-319585546613.s3.ap-south-1.amazonaws.com/category-cards/onesie.webp',
  romper: 'https://wittyprints-images-319585546613.s3.ap-south-1.amazonaws.com/category-cards/romper.webp',
  'sleep-suit': 'https://wittyprints-images-319585546613.s3.ap-south-1.amazonaws.com/category-cards/sleep-suit.webp',
  tshirt: 'https://wittyprints-images-319585546613.s3.ap-south-1.amazonaws.com/category-cards/tshirt.webp',
};

const CATEGORIES = [
  { slug: 'onesie', name: 'Onesie' },
  { slug: 'romper', name: 'Romper' },
  { slug: 'sleep-suit', name: 'Sleep Suit' },
  { slug: 'tshirt', name: 'T-Shirt' },
];

// Reads the real PRODUCT records directly (TYPE#PRODUCT) and filters in
// memory, same fix as handleListProducts in api.js — the CATEGORY#/
// FESTIVAL# GSI1PK space only holds thin junction rows with no
// featuredImage/name, not the product itself.
let _allProductsCache = null;
async function allProducts() {
  if (_allProductsCache) return _allProductsCache;
  const items = [];
  let ExclusiveStartKey;
  do {
    const res = await doc.send(new QueryCommand({
      TableName: TABLE, IndexName: 'GSI1',
      KeyConditionExpression: 'GSI1PK = :pk', ExpressionAttributeValues: { ':pk': 'TYPE#PRODUCT' },
      ExclusiveStartKey,
    }));
    items.push(...res.Items);
    ExclusiveStartKey = res.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  _allProductsCache = items;
  return items;
}

async function firstProductImageForFestival(festivalSlug) {
  const products = await allProducts();
  return products.find(p => p.festival === festivalSlug)?.featuredImage || '';
}

async function categoryStats(categorySlug) {
  const products = await allProducts();
  const matches = products.filter(p => p.category === categorySlug);
  return { productCount: matches.length, image: matches[0]?.featuredImage || '' };
}

async function main() {
  console.log(`Mode: ${EXECUTE ? 'EXECUTE' : 'DRY RUN'}\n`);
  const now = new Date().toISOString();

  console.log('Themes:');
  for (const t of THEMES) {
    const bannerImage = THEME_LOGO_OVERRIDES[t.slug] || await firstProductImageForFestival(t.slug);
    console.log(`  ${t.slug}: bannerImage=${bannerImage || '(none found)'}`);
    if (EXECUTE) {
      await doc.send(new PutCommand({
        TableName: TABLE,
        Item: {
          PK: `THEME#${t.slug}`, SK: 'META', entityType: 'THEME',
          GSI1PK: 'TYPE#THEME', GSI1SK: `THEME#${t.slug}`,
          GSI2PK: `SLUG#${t.slug}`, GSI2SK: `THEME#${t.slug}`,
          slug: t.slug, name: t.name, description: t.description,
          bannerImage, isActive: true, createdAt: now, updatedAt: now,
        },
      }));
    }
  }

  console.log('\nCategories:');
  for (const c of CATEGORIES) {
    const stats = await categoryStats(c.slug);
    const image = CATEGORY_IMAGE_OVERRIDES[c.slug] || stats.image;
    const productCount = stats.productCount;
    console.log(`  ${c.slug}: productCount=${productCount} image=${image || '(none found)'}`);
    if (EXECUTE) {
      await doc.send(new UpdateCommand({
        TableName: TABLE, Key: { PK: `CATEGORY#${c.slug}`, SK: 'META' },
        UpdateExpression: 'SET image = :img, productCount = :cnt, updatedAt = :now',
        ExpressionAttributeValues: { ':img': image, ':cnt': productCount, ':now': now },
      }));
    }
  }

  if (!EXECUTE) console.log('\nDry run — nothing written. Re-run with --execute.');
}

main().catch(err => { console.error(err); process.exit(1); });
