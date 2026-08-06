/**
 * fix-bakraeid-pricing.js
 * 
 * Updates all BAKRAEID-ONESIE products with proper pricing:
 *   Sale price: ₹750
 *   Regular price: ₹950
 * 
 * Run: node fix-bakraeid-pricing.js
 */
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, ScanCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');

const client = new DynamoDBClient({ region: process.env.AWS_REGION || 'ap-south-1' });
const doc = DynamoDBDocumentClient.from(client);

const TABLE = 'wittyprints-main';
const SALE_PRICE = 750;
const REGULAR_PRICE = 950;

async function main() {
  console.log('Scanning for BAKRAEID-ONESIE products...\n');

  // Scan for all items with PK starting with PRODUCT#BAKRAEID-ONESIE
  const scanResult = await doc.send(new ScanCommand({
    TableName: TABLE,
    FilterExpression: 'begins_with(PK, :prefix)',
    ExpressionAttributeValues: {
      ':prefix': 'PRODUCT#BAKRAEID-ONESIE',
    },
  }));

  const items = scanResult.Items || [];
  console.log(`Found ${items.length} items\n`);

  let updated = 0;
  let failed = 0;

  for (const item of items) {
    const pk = item.PK;
    const sk = item.SK || 'META';
    const name = item.name || item.color || pk;
    const isVariant = sk !== 'META';
    const sku = item.sku || '';

    try {
      if (isVariant) {
        // Update variant items
        await doc.send(new UpdateCommand({
          TableName: TABLE,
          Key: { PK: pk, SK: sk },
          UpdateExpression: 'SET salePrice = :sp, regularPrice = :rp, #p = :rp',
          ExpressionAttributeNames: { '#p': 'price' },
          ExpressionAttributeValues: {
            ':sp': SALE_PRICE,
            ':rp': REGULAR_PRICE,
          },
        }));
        console.log(`  ✓ Variant ${sku || `${pk} ${sk}`}: salePrice=${SALE_PRICE}, regularPrice=${REGULAR_PRICE}`);
      } else {
        // Update parent product
        await doc.send(new UpdateCommand({
          TableName: TABLE,
          Key: { PK: pk, SK: sk },
          UpdateExpression: 'SET salePrice = :sp, basePrice = :bp, #p = :sp',
          ExpressionAttributeNames: { '#p': 'price' },
          ExpressionAttributeValues: {
            ':sp': SALE_PRICE,
            ':bp': REGULAR_PRICE,
          },
        }));
        console.log(`  ✓ ${name} (${sku}): basePrice=${REGULAR_PRICE}, salePrice=${SALE_PRICE}`);
      }
      updated++;
    } catch (err) {
      console.error(`  ✗ Failed to update ${sku || pk}: ${err.message}`);
      failed++;
    }
  }

  console.log(`\nDone! Updated ${updated} items, ${failed} failed.`);
}

main().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
