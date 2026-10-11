/**
 * fix-relationship-onesie-pricing.js
 * RELATIONSHIP-ONESIE products: regular price 1000, sale price 825.
 * Writes a JSON backup of the touched items to scripts/backups/ first.
 * Run: node scripts/fix-relationship-onesie-pricing.js
 */
const fs = require('fs');
const path = require('path');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, ScanCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');
const doc = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION || 'ap-south-1' }));
const TABLE = 'wittyprints-main';
const SALE = 675;
const REGULAR = 900;

(async () => {
  const items = []; let key;
  do {
    const r = await doc.send(new ScanCommand({ TableName: TABLE, FilterExpression: 'begins_with(PK, :p)', ExpressionAttributeValues: { ':p': 'PRODUCT#RELATIONSHIP-ONESIE' }, ExclusiveStartKey: key }));
    items.push(...r.Items); key = r.LastEvaluatedKey;
  } while (key);
  console.log(`Found ${items.length} items`);
  const dir = path.join(__dirname, 'backups'); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `relationship-onesie-pricing-${Date.now()}.json`), JSON.stringify(items, null, 1));

  let n = 0;
  for (const it of items) {
    const meta = it.SK === 'META';
    await doc.send(new UpdateCommand({
      TableName: TABLE, Key: { PK: it.PK, SK: it.SK },
      UpdateExpression: meta ? 'SET salePrice = :sp, basePrice = :rp' : 'SET salePrice = :sp, regularPrice = :rp',
      ExpressionAttributeValues: { ':sp': SALE, ':rp': REGULAR },
      ConditionExpression: 'attribute_exists(PK)',
    }));
    n++;
  }
  console.log(`Updated ${n} items to sale ${SALE} / regular ${REGULAR}`);
})().catch((e) => { console.error(e); process.exit(1); });
