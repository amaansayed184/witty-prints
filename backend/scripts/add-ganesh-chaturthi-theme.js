#!/usr/bin/env node
/**
 * add-ganesh-chaturthi-theme.js
 *
 * Adds the Ganesh Chaturthi THEME record so it appears in the "Shop By
 * Theme" homepage section, matching the exact schema of the 5 existing
 * THEME records (bakrid, mothers-day, navratri, ramadan, relationship).
 *
 * Usage:
 *   AWS_PROFILE=<profile> node scripts/add-ganesh-chaturthi-theme.js               # dry-run
 *   AWS_PROFILE=<profile> node scripts/add-ganesh-chaturthi-theme.js --execute     # write for real
 */
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, PutCommand } = require('@aws-sdk/lib-dynamodb');

const REGION = process.env.AWS_REGION || 'ap-south-1';
const TABLE = process.env.MAIN_TABLE || 'wittyprints-main';
const IMAGES_BUCKET = process.env.IMAGES_BUCKET || 'wittyprints-images-360168612248';
const EXECUTE = process.argv.includes('--execute');

const client = new DynamoDBClient({ region: REGION });
const doc = DynamoDBDocumentClient.from(client);

const now = new Date().toISOString();
const item = {
  PK: 'THEME#ganesh-chaturthi',
  SK: 'META',
  entityType: 'THEME',
  GSI1PK: 'TYPE#THEME',
  GSI1SK: 'THEME#ganesh-chaturthi',
  GSI2PK: 'SLUG#ganesh-chaturthi',
  GSI2SK: 'THEME#ganesh-chaturthi',
  slug: 'ganesh-chaturthi',
  name: 'Ganesh Chaturthi',
  description: 'Personalized Ganesh Chaturthi outfits for little ones.',
  bannerImage: `https://${IMAGES_BUCKET}.s3.ap-south-1.amazonaws.com/theme-logos/ganesh-chaturthi.png`,
  isActive: true,
  createdAt: now,
  updatedAt: now,
};

async function main() {
  console.log(`Mode: ${EXECUTE ? 'EXECUTE' : 'DRY RUN'}`);
  console.log(JSON.stringify(item, null, 2));
  if (EXECUTE) {
    await doc.send(new PutCommand({ TableName: TABLE, Item: item }));
    console.log('\nWritten.');
  } else {
    console.log('\nDRY RUN — nothing written. Re-run with --execute to write for real.');
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
