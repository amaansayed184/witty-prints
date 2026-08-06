#!/usr/bin/env node
/**
 * wipe-catalog.js
 *
 * M3 of the catalog migration plan: delete the entire live product catalog
 * (PRODUCT#, VARIANT#, CATEGORY#, FESTIVAL#, THEME# entities) so Phase 3/4
 * can rebuild it cleanly from content/. Deliberately does NOT touch
 * USER#/ORDER#/WALLET#/ADDRESS#/WISHLIST#/COUPON# items or the separate
 * wittyprints-carts table — those are customer data, out of scope for this
 * wipe entirely.
 *
 * Safety:
 *   - Always writes a full JSON backup of everything it's about to delete
 *     to backend/scripts/backups/ before touching anything (DynamoDB PITR
 *     is also already enabled on this table as a second safety net).
 *   - Defaults to --dry-run (report counts + write the backup, delete
 *     nothing). Pass --execute to actually delete.
 *   - Prints before/after counts of untouched entity types (USER/ORDER/
 *     WALLET/ADDRESS/WISHLIST/COUPON) as a live verification that nothing
 *     outside scope was touched.
 *
 * Usage:
 *   node scripts/wipe-catalog.js              # dry-run: backup + report only
 *   node scripts/wipe-catalog.js --execute     # actually delete
 */

const fs = require('fs');
const path = require('path');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, QueryCommand, ScanCommand, BatchWriteCommand } = require('@aws-sdk/lib-dynamodb');

const REGION = process.env.AWS_REGION || 'ap-south-1';
const TABLE = process.env.MAIN_TABLE || 'wittyprints-main';
const DRY_RUN = !process.argv.includes('--execute');

const client = new DynamoDBClient({ region: REGION });
const doc = DynamoDBDocumentClient.from(client);

// Entity types being wiped — everything the catalog rebuild (Phase 3/4)
// will regenerate from content/. Nothing else.
const WIPE_TYPES = ['PRODUCT', 'CATEGORY', 'FESTIVAL', 'THEME'];
// Entity types that must be verifiably untouched, before and after.
const PRESERVE_TYPES = ['USER', 'ORDER', 'WALLET', 'ADDRESS', 'WISHLIST', 'COUPON'];

async function queryByGSI1Type(type) {
  const items = [];
  let ExclusiveStartKey;
  do {
    const res = await doc.send(new QueryCommand({
      TableName: TABLE,
      IndexName: 'GSI1',
      KeyConditionExpression: 'GSI1PK = :pk',
      ExpressionAttributeValues: { ':pk': `TYPE#${type}` },
      ExclusiveStartKey,
    }));
    items.push(...res.Items);
    ExclusiveStartKey = res.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return items;
}

async function queryVariants(productId) {
  const res = await doc.send(new QueryCommand({
    TableName: TABLE,
    KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
    ExpressionAttributeValues: { ':pk': `PRODUCT#${productId}`, ':sk': 'VARIANT#' },
  }));
  return res.Items;
}

// CATEGORY_PRODUCT / FESTIVAL_PRODUCT link records (written by
// handleCreateProduct, PK: CATEGORY#{slug}/FESTIVAL#{slug}) aren't reachable
// via GSI1 TYPE#... — they're found via a full table scan filtered by
// entityType, same as counting PRESERVE_TYPES below.
async function scanByEntityType(entityType) {
  const items = [];
  let ExclusiveStartKey;
  do {
    const res = await doc.send(new ScanCommand({
      TableName: TABLE,
      FilterExpression: 'entityType = :et',
      ExpressionAttributeValues: { ':et': entityType },
      ExclusiveStartKey,
    }));
    items.push(...res.Items);
    ExclusiveStartKey = res.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return items;
}

async function countPreserved() {
  const counts = {};
  for (const type of PRESERVE_TYPES) {
    const items = await scanByEntityType(type);
    counts[type] = items.length;
  }
  return counts;
}

async function batchDelete(keys) {
  const CHUNK = 25; // BatchWriteItem's hard limit
  for (let i = 0; i < keys.length; i += CHUNK) {
    const chunk = keys.slice(i, i + CHUNK);
    await doc.send(new BatchWriteCommand({
      RequestItems: {
        [TABLE]: chunk.map(({ PK, SK }) => ({ DeleteRequest: { Key: { PK, SK } } })),
      },
    }));
  }
}

async function main() {
  console.log(`Mode: ${DRY_RUN ? 'DRY RUN (backup + report only)' : 'EXECUTE (will delete)'}`);
  console.log(`Table: ${TABLE} (${REGION})\n`);

  console.log('Counting data that must be preserved (before)...');
  const preservedBefore = await countPreserved();
  console.log(preservedBefore, '\n');

  console.log('Fetching everything in scope for deletion...');
  const products = await queryByGSI1Type('PRODUCT');
  const categories = await queryByGSI1Type('CATEGORY');
  const festivals = await queryByGSI1Type('FESTIVAL');
  const themes = await queryByGSI1Type('THEME');
  const categoryLinks = await scanByEntityType('CATEGORY_PRODUCT');
  const festivalLinks = await scanByEntityType('FESTIVAL_PRODUCT');

  let variants = [];
  for (const p of products) {
    const productId = p.PK.replace('PRODUCT#', '');
    const v = await queryVariants(productId);
    variants.push(...v);
  }

  const allItemsToDelete = [
    ...products, ...variants, ...categories, ...festivals, ...themes,
    ...categoryLinks, ...festivalLinks,
  ];

  console.log(`  PRODUCT: ${products.length}`);
  console.log(`  VARIANT: ${variants.length}`);
  console.log(`  CATEGORY: ${categories.length}`);
  console.log(`  FESTIVAL: ${festivals.length}`);
  console.log(`  THEME: ${themes.length}`);
  console.log(`  CATEGORY_PRODUCT (link rows): ${categoryLinks.length}`);
  console.log(`  FESTIVAL_PRODUCT (link rows): ${festivalLinks.length}`);
  console.log(`  TOTAL: ${allItemsToDelete.length}\n`);

  const backupDir = path.join(__dirname, 'backups');
  fs.mkdirSync(backupDir, { recursive: true });
  const backupPath = path.join(backupDir, `catalog-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  fs.writeFileSync(backupPath, JSON.stringify({
    exportedAt: new Date().toISOString(),
    table: TABLE,
    counts: {
      products: products.length, variants: variants.length, categories: categories.length,
      festivals: festivals.length, themes: themes.length,
      categoryLinks: categoryLinks.length, festivalLinks: festivalLinks.length,
    },
    products, variants, categories, festivals, themes, categoryLinks, festivalLinks,
  }, null, 2));
  console.log(`Backup written: ${backupPath} (${(fs.statSync(backupPath).size / 1024 / 1024).toFixed(2)} MB)\n`);

  if (DRY_RUN) {
    console.log('Dry run complete — nothing deleted. Re-run with --execute to actually delete.');
    return;
  }

  console.log(`Deleting ${allItemsToDelete.length} items...`);
  const keys = allItemsToDelete.map(i => ({ PK: i.PK, SK: i.SK }));
  await batchDelete(keys);
  console.log('Delete complete.\n');

  console.log('Counting preserved data (after)...');
  const preservedAfter = await countPreserved();
  console.log(preservedAfter, '\n');

  const drifted = PRESERVE_TYPES.filter(t => preservedBefore[t] !== preservedAfter[t]);
  if (drifted.length > 0) {
    console.error(`WARNING: preserved counts changed for: ${drifted.join(', ')} — investigate before proceeding.`);
    process.exitCode = 1;
  } else {
    console.log('Verified: all preserved entity-type counts unchanged. Catalog wipe complete.');
  }
}

main().catch(err => { console.error(err); process.exit(1); });
