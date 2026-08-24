#!/usr/bin/env node
/**
 * add-size-charts.js
 *
 * Appends the category-matching size chart image to the end of every live
 * product VARIANT's `images` gallery (one per color) - this is what the
 * product detail page actually renders, not the top-level PRODUCT META
 * record's `images` field. One size chart per category (onesie, romper,
 * sleep-suit, tshirt), shared across every variant in that category.
 *
 * Idempotent: skips a variant if its last image is already the correct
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
const VALID_CATEGORIES = ['onesie', 'romper', 'sleep-suit', 'tshirt'];

const SIZE_CHART_URL = (category) =>
  `https://${IMAGES_BUCKET}.s3.ap-south-1.amazonaws.com/size-charts/${category}.jpg`;

const client = new DynamoDBClient({ region: REGION });
const doc = DynamoDBDocumentClient.from(client);

async function scanAll(filterExpression, values) {
  let items = [];
  let lastKey;
  do {
    const res = await doc.send(new ScanCommand({
      TableName: TABLE,
      FilterExpression: filterExpression,
      ExpressionAttributeValues: values,
      ExclusiveStartKey: lastKey,
    }));
    items = items.concat(res.Items || []);
    lastKey = res.LastEvaluatedKey;
  } while (lastKey);
  return items;
}

async function main() {
  console.log(`Mode: ${EXECUTE ? 'EXECUTE' : 'DRY RUN'}`);
  console.log(`Table: ${TABLE} (${REGION})\n`);

  // Variants don't carry their own category — build a PK -> category map
  // from the product META records first.
  const products = await scanAll('entityType = :t', { ':t': 'PRODUCT' });
  const categoryByPK = new Map(products.map((p) => [p.PK, p.category]));
  console.log(`Found ${products.length} products.`);

  const variants = await scanAll('entityType = :t', { ':t': 'VARIANT' });
  console.log(`Found ${variants.length} variants.\n`);

  let updated = 0, skipped = 0, failed = 0;
  for (const v of variants) {
    const category = categoryByPK.get(v.PK);
    if (!VALID_CATEGORIES.includes(category)) {
      console.warn(`  SKIP ${v.PK} ${v.SK}: unrecognized/missing category "${category}"`);
      failed++;
      continue;
    }
    const chartUrl = SIZE_CHART_URL(category);
    const images = v.images || [];
    if (images[images.length - 1] === chartUrl) {
      skipped++;
      continue;
    }

    if (EXECUTE) {
      await doc.send(new UpdateCommand({
        TableName: TABLE,
        Key: { PK: v.PK, SK: v.SK },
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
