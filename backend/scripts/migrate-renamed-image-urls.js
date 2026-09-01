#!/usr/bin/env node
/**
 * migrate-renamed-image-urls.js
 *
 * Repoints DynamoDB records that reference an image URL renamed by
 * compress-product-images.js (.png/.jpeg -> .jpg). Reads
 * scripts/_output/rename-log.json, scans every PRODUCT and VARIANT record,
 * and for any string field or list-of-strings field containing an old URL,
 * replaces it with the new URL.
 *
 * Idempotent: only writes items that actually contain an old URL, so
 * re-running after a partial run or already-migrated data is a no-op.
 *
 * Usage:
 *   AWS_PROFILE=<profile> node scripts/migrate-renamed-image-urls.js               # dry-run
 *   AWS_PROFILE=<profile> node scripts/migrate-renamed-image-urls.js --execute     # write for real
 */
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, ScanCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');
const fs = require('fs');
const path = require('path');

const REGION = process.env.AWS_REGION || 'ap-south-1';
const TABLE = process.env.MAIN_TABLE || 'wittyprints-main';
const IMAGES_BUCKET = process.env.IMAGES_BUCKET || 'wittyprints-images-360168612248';
const BASE_URL = `https://${IMAGES_BUCKET}.s3.ap-south-1.amazonaws.com/`;
const EXECUTE = process.argv.includes('--execute');

const client = new DynamoDBClient({ region: REGION });
const doc = DynamoDBDocumentClient.from(client);

function loadUrlMap() {
  const renameLogPath = path.join(__dirname, '_output', 'rename-log.json');
  const renames = JSON.parse(fs.readFileSync(renameLogPath, 'utf8'));
  const map = new Map();
  for (const { oldKey, newKey } of renames) {
    map.set(BASE_URL + oldKey, BASE_URL + newKey);
  }
  return map;
}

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

// Returns { changed: bool, updates: { attrName: newValue } } for fields
// that are a string or list-of-strings and contain at least one old URL.
function remapItem(item, urlMap) {
  const updates = {};
  let changed = false;

  for (const [attr, value] of Object.entries(item)) {
    if (typeof value === 'string' && urlMap.has(value)) {
      updates[attr] = urlMap.get(value);
      changed = true;
    } else if (Array.isArray(value) && value.every((v) => typeof v === 'string')) {
      let arrChanged = false;
      const newArr = value.map((v) => {
        if (urlMap.has(v)) {
          arrChanged = true;
          return urlMap.get(v);
        }
        return v;
      });
      if (arrChanged) {
        updates[attr] = newArr;
        changed = true;
      }
    }
  }
  return { changed, updates };
}

async function main() {
  console.log(`Mode: ${EXECUTE ? 'EXECUTE' : 'DRY RUN'}`);
  console.log(`Table: ${TABLE} (${REGION})\n`);

  const urlMap = loadUrlMap();
  console.log(`Loaded ${urlMap.size} renamed URLs.\n`);

  const products = await scanAll('entityType = :t', { ':t': 'PRODUCT' });
  const variants = await scanAll('entityType = :t', { ':t': 'VARIANT' });
  console.log(`Scanning ${products.length} products + ${variants.length} variants...\n`);

  let updated = 0, unchanged = 0;
  for (const item of [...products, ...variants]) {
    const { changed, updates } = remapItem(item, urlMap);
    if (!changed) {
      unchanged++;
      continue;
    }

    if (EXECUTE) {
      const setParts = [];
      const names = {};
      const values = {};
      let i = 0;
      for (const [attr, val] of Object.entries(updates)) {
        const nameKey = `#a${i}`;
        const valueKey = `:v${i}`;
        setParts.push(`${nameKey} = ${valueKey}`);
        names[nameKey] = attr;
        values[valueKey] = val;
        i++;
      }
      await doc.send(new UpdateCommand({
        TableName: TABLE,
        Key: { PK: item.PK, SK: item.SK },
        UpdateExpression: `SET ${setParts.join(', ')}`,
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
      }));
    }
    updated++;
    console.log(`  ${EXECUTE ? 'updated' : 'would update'} ${item.PK} ${item.SK}: ${Object.keys(updates).join(', ')}`);
  }

  console.log(`\n${EXECUTE ? 'Updated' : 'Would update'}: ${updated}  Unchanged: ${unchanged}`);
  if (!EXECUTE) console.log('\nDRY RUN — nothing written. Re-run with --execute to write for real.');
}

main().catch((err) => { console.error(err); process.exit(1); });
