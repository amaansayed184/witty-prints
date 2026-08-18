#!/usr/bin/env node
/**
 * verify-migration.js
 *
 * Read-only comparison of two AWS accounts (the temporary/demo account and
 * the client's main account) before any cleanup of the demo account.
 * Confirms the main account actually has everything the demo account has
 * before that data is treated as safe to delete. Never deletes or modifies
 * anything in either account.
 *
 * Compares, per account:
 *   - wittyprints-main DynamoDB table: item count, broken down by entityType
 *     (USER/ORDER/PRODUCT/CATEGORY/FESTIVAL/THEME/WALLET/ADDRESS/WISHLIST/COUPON)
 *   - S3 buckets: product images, customer uploads, site bucket (object count + total size)
 *   - Cognito user pool: user count
 *
 * wittyprints-carts / wittyprints-sessions are reported for visibility only
 * (both tables use removalPolicy DESTROY and TTL — they're ephemeral by
 * design, not migrated customer data, so a mismatch there is not a go/no-go
 * signal).
 *
 * Usage:
 *   aws configure --profile demo   # temporary account, run once
 *   aws configure --profile main   # client's main account, run once
 *   node scripts/verify-migration.js --demo-profile demo --main-profile main
 *
 * Options:
 *   --demo-profile <name>   AWS CLI profile for the demo account (required)
 *   --main-profile <name>   AWS CLI profile for the main account (required)
 *   --stack-name <name>     CloudFormation stack name in both accounts (default: WittyPrintsStack)
 *   --region <region>       default: ap-south-1
 *
 * Exit code: 0 if the main account has >= every count the demo account has
 * (safe to consider deletion), 1 if anything is short (do not delete yet).
 */

const fs = require('fs');
const path = require('path');
const { CloudFormationClient, DescribeStackResourcesCommand } = require('@aws-sdk/client-cloudformation');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const { S3Client, ListObjectsV2Command } = require('@aws-sdk/client-s3');
const { CognitoIdentityProviderClient, ListUsersCommand } = require('@aws-sdk/client-cognito-identity-provider');
const { fromIni } = require('@aws-sdk/credential-providers');

function arg(name, fallback = null) {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 ? process.argv[i + 1] : fallback;
}

const REGION = arg('region', process.env.AWS_REGION || 'ap-south-1');
const STACK_NAME = arg('stack-name', 'WittyPrintsStack');
const DEMO_PROFILE = arg('demo-profile');
const MAIN_PROFILE = arg('main-profile');

const MAIN_TABLE_ENTITY_TYPES = [
  'USER', 'ORDER', 'PRODUCT', 'CATEGORY', 'FESTIVAL', 'THEME',
  'WALLET', 'ADDRESS', 'WISHLIST', 'COUPON',
];

function buildClients(profile) {
  const credentials = fromIni({ profile });
  return {
    cf: new CloudFormationClient({ region: REGION, credentials }),
    ddb: DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION, credentials })),
    s3: new S3Client({ region: REGION, credentials }),
    cognito: new CognitoIdentityProviderClient({ region: REGION, credentials }),
  };
}

async function getStackResources(cf) {
  const res = await cf.send(new DescribeStackResourcesCommand({ StackName: STACK_NAME }));
  return res.StackResources;
}

function findPhysicalId(resources, logicalIdPrefix, resourceType) {
  const match = resources.find(r =>
    r.LogicalResourceId.startsWith(logicalIdPrefix) &&
    (!resourceType || r.ResourceType === resourceType)
  );
  if (!match) {
    throw new Error(`No resource found with logical id prefix "${logicalIdPrefix}"${resourceType ? ` (type ${resourceType})` : ''} in stack ${STACK_NAME}`);
  }
  return match.PhysicalResourceId;
}

async function scanTable(ddb, tableName) {
  const items = [];
  let ExclusiveStartKey;
  do {
    const res = await ddb.send(new ScanCommand({ TableName: tableName, ExclusiveStartKey }));
    items.push(...res.Items);
    ExclusiveStartKey = res.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return items;
}

async function countMainTable(ddb, tableName) {
  const items = await scanTable(ddb, tableName);
  const byType = {};
  for (const type of MAIN_TABLE_ENTITY_TYPES) byType[type] = 0;
  let other = 0;
  for (const item of items) {
    if (Object.prototype.hasOwnProperty.call(byType, item.entityType)) {
      byType[item.entityType]++;
    } else {
      other++;
    }
  }
  return { total: items.length, byType, other };
}

async function countBucket(s3, bucketName) {
  let count = 0;
  let bytes = 0;
  let ContinuationToken;
  do {
    const res = await s3.send(new ListObjectsV2Command({ Bucket: bucketName, ContinuationToken }));
    for (const obj of res.Contents || []) {
      count++;
      bytes += obj.Size;
    }
    ContinuationToken = res.IsTruncated ? res.NextContinuationToken : undefined;
  } while (ContinuationToken);
  return { count, bytes };
}

async function countUserPool(cognito, userPoolId) {
  let count = 0;
  let PaginationToken;
  do {
    const res = await cognito.send(new ListUsersCommand({ UserPoolId: userPoolId, PaginationToken }));
    count += (res.Users || []).length;
    PaginationToken = res.PaginationToken;
  } while (PaginationToken);
  return { count };
}

async function collect(profile, label) {
  console.log(`\nDiscovering stack resources in ${label} account (profile "${profile}")...`);
  const clients = buildClients(profile);
  const resources = await getStackResources(clients.cf);

  const names = {
    mainTable: findPhysicalId(resources, 'MainTable', 'AWS::DynamoDB::Table'),
    cartTable: findPhysicalId(resources, 'CartTable', 'AWS::DynamoDB::Table'),
    sessionsTable: findPhysicalId(resources, 'SessionsTable', 'AWS::DynamoDB::Table'),
    imagesBucket: findPhysicalId(resources, 'ProductImages', 'AWS::S3::Bucket'),
    customerUploadsBucket: findPhysicalId(resources, 'CustomerUploads', 'AWS::S3::Bucket'),
    siteBucket: findPhysicalId(resources, 'SiteBucket', 'AWS::S3::Bucket'),
    userPoolId: findPhysicalId(resources, 'UserPool', 'AWS::Cognito::UserPool'),
  };

  console.log(`  MainTable: ${names.mainTable}, CartTable: ${names.cartTable}, SessionsTable: ${names.sessionsTable}`);
  console.log(`  Buckets: ${names.imagesBucket}, ${names.customerUploadsBucket}, ${names.siteBucket}`);
  console.log(`  UserPool: ${names.userPoolId}`);
  console.log(`  Scanning/counting (this reads every item/object/user — may take a while for large data)...`);

  const [mainTable, cartTable, sessionsTable, imagesBucket, customerUploadsBucket, siteBucket, userPool] = await Promise.all([
    countMainTable(clients.ddb, names.mainTable),
    scanTable(clients.ddb, names.cartTable).then(items => ({ total: items.length })),
    scanTable(clients.ddb, names.sessionsTable).then(items => ({ total: items.length })),
    countBucket(clients.s3, names.imagesBucket),
    countBucket(clients.s3, names.customerUploadsBucket),
    countBucket(clients.s3, names.siteBucket),
    countUserPool(clients.cognito, names.userPoolId),
  ]);

  return { names, mainTable, cartTable, sessionsTable, imagesBucket, customerUploadsBucket, siteBucket, userPool };
}

function fmtBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function row(label, demoVal, mainVal, gate) {
  const ok = mainVal >= demoVal;
  const marker = gate ? (ok ? 'OK  ' : 'SHORT') : '--  ';
  console.log(`  ${marker}  ${String(label).padEnd(24)} demo: ${String(demoVal).padStart(8)}   main: ${String(mainVal).padStart(8)}`);
  return gate ? ok : true;
}

async function main() {
  if (!DEMO_PROFILE || !MAIN_PROFILE) {
    console.error('Usage: node scripts/verify-migration.js --demo-profile <name> --main-profile <name> [--stack-name WittyPrintsStack] [--region ap-south-1]');
    process.exit(1);
  }

  const demo = await collect(DEMO_PROFILE, 'DEMO');
  const main = await collect(MAIN_PROFILE, 'MAIN');

  console.log('\n=== Comparison (demo must be <= main on every gated row to be safe to delete) ===\n');

  let allGood = true;

  console.log('  wittyprints-main table, by entityType:');
  for (const type of MAIN_TABLE_ENTITY_TYPES) {
    allGood = row(`  ${type}`, demo.mainTable.byType[type], main.mainTable.byType[type], true) && allGood;
  }
  allGood = row('  (unrecognized entityType)', demo.mainTable.other, main.mainTable.other, true) && allGood;
  allGood = row('TOTAL wittyprints-main', demo.mainTable.total, main.mainTable.total, true) && allGood;

  console.log('\n  S3 buckets (object count):');
  allGood = row('product images', demo.imagesBucket.count, main.imagesBucket.count, true) && allGood;
  allGood = row('customer uploads', demo.customerUploadsBucket.count, main.customerUploadsBucket.count, true) && allGood;
  row('site bucket (static assets — expected to differ, not gated)', demo.siteBucket.count, main.siteBucket.count, false);

  console.log('\n  S3 buckets (total size):');
  console.log(`        product images     demo: ${fmtBytes(demo.imagesBucket.bytes).padStart(10)}   main: ${fmtBytes(main.imagesBucket.bytes).padStart(10)}`);
  console.log(`        customer uploads   demo: ${fmtBytes(demo.customerUploadsBucket.bytes).padStart(10)}   main: ${fmtBytes(main.customerUploadsBucket.bytes).padStart(10)}`);

  console.log('\n  Cognito users:');
  allGood = row('user pool', demo.userPool.count, main.userPool.count, true) && allGood;

  console.log('\n  Ephemeral tables (informational only, not gated — removalPolicy DESTROY + TTL):');
  row('  wittyprints-carts', demo.cartTable.total, main.cartTable.total, false);
  row('  wittyprints-sessions', demo.sessionsTable.total, main.sessionsTable.total, false);

  const reportDir = path.join(__dirname, 'reports');
  fs.mkdirSync(reportDir, { recursive: true });
  const reportPath = path.join(reportDir, `migration-verify-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  fs.writeFileSync(reportPath, JSON.stringify({ generatedAt: new Date().toISOString(), stackName: STACK_NAME, demo, main, allGood }, null, 2));
  console.log(`\nFull report written: ${reportPath}`);

  if (allGood) {
    console.log('\nRESULT: main account has everything the demo account has (on every gated row). Safe to proceed to planning a deletion scope for the demo account.');
  } else {
    console.log('\nRESULT: main account is SHORT on at least one gated row above (marked SHORT). Do NOT delete demo account data yet — investigate the gap first.');
    process.exitCode = 1;
  }
}

main().catch(err => { console.error('Failed:', err); process.exit(1); });
