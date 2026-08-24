#!/usr/bin/env node
/**
 * add-size-charts.js
 *
 * Appends the category-matching size chart image to the end of every live
 * product's `images` gallery. One size chart per category (onesie, romper,
 * sleep-suit, tshirt), shared across all products in that category - not a
 * per-product image.
 *
 * Idempotent: skips a product if its last image is already the correct
 * size-chart URL, so re-running this is always safe.
 *
 * Usage:
 *   AWS_PROFILE=<profile> node scripts/add-size-charts.js               # dry-run
 *   AWS_PROFILE=<profile> node scripts/add-size-charts.js --execute     # write for real
 */
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, ScanCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');

const REGION = process.env.AWS_REGION || 'ap-south-1';
const TABLE = process.env.MAIN_TABLE || 'wittyprints-main';
const IMAGES_BUCKET = process.env.IMAGES_BUCKET || 'wittyprints-images-360168612248';
const EXECUTE = process.argv.includes('--execute');

const SIZE_CHART_URL = (category) =>
  `https://${IMAGES_BUCKET}.s3.ap-south-1.amazonaws.com/size-charts/${category}.jpg`;

const client = new DynamoDBClient({ region: REGION });
const doc = DynamoDBDocumentClient.from(client);

async function main() {
  console.log(`Mode: ${EXECUTE ? 'EXECUTE' : 'DRY RUN'}`);
  console.log(`Table: ${TABLE} (${REGION})\n`);

  let items = [];
  let lastKey;
  do {
    const res = await doc.send(new ScanCommand({
      TableName: TABLE,
      FilterExpression: 'entityType = :t',
      ExpressionAttributeValues: { ':t': 'PRODUCT' },
      ExclusiveStartKey: lastKey,
    }));
    items = items.concat(res.Items || []);
    lastKey = res.LastEvaluatedKey;
  } while (lastKey);

  console.log(`Found ${items.length} products.\n`);

  let updated = 0, skipped = 0, failed = 0;
  for (const item of items) {
    const category = item.category;
    const chartUrl = SIZE_CHART_URL(category);
    const images = item.images || [];

    if (!['onesie', 'romper', 'sleep-suit', 'tshirt'].includes(category)) {
      console.warn(`  SKIP ${item.PK}: unrecognized category "${category}"`);
      failed++;
      continue;
    }
    if (images[images.length - 1] === chartUrl) {
      skipped++;
      continue;
    }

    if (EXECUTE) {
      await doc.send(new UpdateCommand({
        TableName: TABLE,
        Key: { PK: item.PK, SK: 'META' },
        UpdateExpression: 'SET images = list_append(if_not_exists(images, :empty), :chart)',
        ExpressionAttributeValues: { ':chart': [chartUrl], ':empty': [] },
      }));
    }
    updated++;
  }

  console.log(`\n${EXECUTE ? 'Updated' : 'Would update'}: ${updated}  Already had it: ${skipped}  Skipped (bad category): ${failed}`);
  if (!EXECUTE) console.log('\nDRY RUN — nothing written. Re-run with --execute to write for real.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
