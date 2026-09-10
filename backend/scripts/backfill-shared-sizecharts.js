#!/usr/bin/env node
/**
 * backfill-shared-sizecharts.js
 *
 * Fixes the duplicate size-chart problem for every product already
 * imported before manifestBuilder.js/masterCatalogBuilder.js were changed
 * to share one size-chart per (festival, category) group instead of
 * uploading a separate copy per product. Confirmed via S3: 853 products,
 * 853 size-chart objects, 171.32MB - all byte-identical within each of the
 * 31 (festival, category) groups.
 *
 * For each group:
 *   1. Copy one representative existing size-chart object (S3 server-side
 *      copy, no re-download/re-upload) to the new shared key
 *      products/size-charts/<FEST_PREFIX>-<CAT_PREFIX>.jpg
 *   2. Repoint every product in that group (PRODUCT META's sizeChart field
 *      and images array, plus every VARIANT's images array) from its old
 *      per-product size-chart URL to the new shared URL.
 *   3. Delete the old per-product size-chart objects (reclaims ~165MB).
 *
 * Idempotent-ish: re-running after a partial failure just repeats whatever
 * didn't finish (copy/update are both overwrite-safe); the final delete
 * pass is skipped for any product whose sizeChart already points at the
 * new shared URL, so it won't try to delete an object it just created.
 *
 * Usage:
 *   AWS_PROFILE=<profile> node scripts/backfill-shared-sizecharts.js               # dry-run
 *   AWS_PROFILE=<profile> node scripts/backfill-shared-sizecharts.js --execute     # write for real
 */
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, ScanCommand, QueryCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');
const { S3Client, CopyObjectCommand, HeadObjectCommand, DeleteObjectsCommand } = require('@aws-sdk/client-s3');

const REGION = process.env.AWS_REGION || 'ap-south-1';
const TABLE = process.env.MAIN_TABLE || 'wittyprints-main';
const BUCKET = process.env.IMAGES_BUCKET || 'wittyprints-images-360168612248';
const EXECUTE = process.argv.includes('--execute');

const ddbClient = new DynamoDBClient({ region: REGION });
const doc = DynamoDBDocumentClient.from(ddbClient);
const s3 = new S3Client({ region: REGION });

const SIZE_CHART_RE = /\/products\/([A-Z0-9]+-[A-Z0-9]+)-\d+\/size-chart(\.\w+)$/;

async function scanAll(params) {
  const items = [];
  let lastKey;
  do {
    const res = await doc.send(new ScanCommand({ ...params, ExclusiveStartKey: lastKey }));
    items.push(...(res.Items || []));
    lastKey = res.LastEvaluatedKey;
  } while (lastKey);
  return items;
}

async function main() {
  console.log(`Mode: ${EXECUTE ? 'EXECUTE' : 'DRY RUN'}`);
  console.log(`Table: ${TABLE}, Bucket: ${BUCKET} (${REGION})\n`);

  console.log('Scanning all PRODUCT items...');
  const products = await scanAll({
    TableName: TABLE,
    FilterExpression: 'entityType = :t',
    ExpressionAttributeValues: { ':t': 'PRODUCT' },
  });
  console.log(`Found ${products.length} products.\n`);

  // Group products by (festival+category SKU prefix), extracted from each
  // product's current size-chart URL rather than re-deriving from skuGenerator,
  // so this works even for a product whose sku doesn't cleanly parse.
  const groups = new Map(); // prefix -> { ext, oldKeys: Set, products: [] }
  const unmatched = [];

  for (const p of products) {
    const m = (p.sizeChart || '').match(SIZE_CHART_RE);
    if (!m) { unmatched.push(p.sku); continue; }
    const [, prefix, ext] = m;
    if (!groups.has(prefix)) groups.set(prefix, { ext, oldKeys: new Set(), products: [] });
    const group = groups.get(prefix);
    group.products.push(p);
    const keyMatch = p.sizeChart.match(/amazonaws\.com\/(.+)$/);
    if (keyMatch) group.oldKeys.add(keyMatch[1]);
  }

  console.log(`Grouped into ${groups.size} (festival, category) combos.`);
  if (unmatched.length) console.log(`WARNING: ${unmatched.length} products had no parseable sizeChart URL: ${unmatched.slice(0, 5).join(', ')}${unmatched.length > 5 ? '...' : ''}`);
  console.log('');

  let totalProductsUpdated = 0, totalVariantsUpdated = 0, totalCopied = 0, totalDeleted = 0;
  const allOldKeysToDelete = [];

  for (const [prefix, group] of groups) {
    const newKey = `products/size-charts/${prefix}${group.ext}`;
    const newUrl = `https://${BUCKET}.s3.${REGION}.amazonaws.com/${newKey}`;
    const sourceKey = [...group.oldKeys][0];

    console.log(`${prefix}: ${group.products.length} products, ${group.oldKeys.size} distinct old size-chart objects -> ${newKey}`);

    if (EXECUTE) {
      await s3.send(new CopyObjectCommand({
        Bucket: BUCKET, Key: newKey, CopySource: `${BUCKET}/${sourceKey}`,
        CacheControl: 'public, max-age=31536000, immutable', MetadataDirective: 'REPLACE', ContentType: 'image/jpeg',
      }));
      await s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: newKey })); // fail loudly if the copy didn't actually land
    }
    totalCopied++;

    for (const p of group.products) {
      const oldUrl = p.sizeChart;
      if (oldUrl === newUrl) continue; // already backfilled by a prior partial run

      if (EXECUTE) {
        const newImages = (p.images || []).map(u => (u === oldUrl ? newUrl : u));
        await doc.send(new UpdateCommand({
          TableName: TABLE,
          Key: { PK: p.PK, SK: p.SK },
          UpdateExpression: 'SET sizeChart = :sc, images = :imgs, updatedAt = :u',
          ExpressionAttributeValues: { ':sc': newUrl, ':imgs': newImages, ':u': new Date().toISOString() },
        }));
      }
      totalProductsUpdated++;

      // Every VARIANT under this product also carries the old size-chart
      // URL as the last element of its own images array (see
      // masterCatalogBuilder.js) - needs the same repoint. Query, not scan:
      // variants share the product's own PK, just a different SK prefix.
      const variants = await doc.send(new QueryCommand({
        TableName: TABLE,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
        ExpressionAttributeValues: { ':pk': p.PK, ':sk': 'VARIANT#' },
      }));
      for (const v of variants.Items || []) {
        const vImages = v.images || [];
        if (!vImages.includes(oldUrl)) continue;
        totalVariantsUpdated++;
        if (EXECUTE) {
          const newVImages = vImages.map(u => (u === oldUrl ? newUrl : u));
          await doc.send(new UpdateCommand({
            TableName: TABLE,
            Key: { PK: v.PK, SK: v.SK },
            UpdateExpression: 'SET images = :imgs, updatedAt = :u',
            ExpressionAttributeValues: { ':imgs': newVImages, ':u': new Date().toISOString() },
          }));
        }
      }

      if (oldUrl !== newUrl) {
        const oldKeyMatch = oldUrl.match(/amazonaws\.com\/(.+)$/);
        if (oldKeyMatch) allOldKeysToDelete.push(oldKeyMatch[1]);
      }
    }
  }

  console.log(`\n${EXECUTE ? 'Updated' : 'Would update'}: ${totalProductsUpdated} products, ${totalVariantsUpdated} variants, ${totalCopied} shared size-charts created.`);

  // Delete old per-product size-chart objects (S3 batch delete, 1000 max per call).
  console.log(`\n${EXECUTE ? 'Deleting' : 'Would delete'} ${allOldKeysToDelete.length} old duplicate size-chart objects...`);
  if (EXECUTE) {
    for (let i = 0; i < allOldKeysToDelete.length; i += 1000) {
      const batch = allOldKeysToDelete.slice(i, i + 1000);
      await s3.send(new DeleteObjectsCommand({
        Bucket: BUCKET,
        Delete: { Objects: batch.map(Key => ({ Key })), Quiet: true },
      }));
      totalDeleted += batch.length;
      console.log(`  ...deleted ${totalDeleted}/${allOldKeysToDelete.length}`);
    }
  }

  console.log(`\n${EXECUTE ? '' : 'DRY RUN — nothing written. Re-run with --execute to write for real.\n'}Done.`);
}

main().catch((err) => { console.error(err); process.exit(1); });
