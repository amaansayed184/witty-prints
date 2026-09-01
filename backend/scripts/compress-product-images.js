#!/usr/bin/env node
/**
 * compress-product-images.js
 *
 * Bulk-compresses every image under products/ in the images bucket.
 * - Never changes pixel dimensions (no resize) - only re-encodes as JPEG q85.
 * - .png/.jpeg sources are converted to .jpg (new key uploaded, old key
 *   deleted); .jpg sources already under the "done" size threshold are
 *   skipped so re-running this is safe and cheap.
 * - Every rename (old key -> new key) is written to rename-log.json so the
 *   DynamoDB variant `images` URLs can be repointed afterward.
 *
 * Usage:
 *   AWS_PROFILE=<profile> node scripts/compress-product-images.js               # dry-run
 *   AWS_PROFILE=<profile> node scripts/compress-product-images.js --execute     # write for real
 */
const { S3Client, ListObjectsV2Command, GetObjectCommand, PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { NodeHttpHandler } = require('@smithy/node-http-handler');
const https = require('https');
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const REGION = 'ap-south-1';
const BUCKET = process.env.IMAGES_BUCKET || 'wittyprints-images-360168612248';
const PREFIX = 'products/';
const CONCURRENCY = 40;
const QUALITY = 85;
const SKIP_IF_JPG_UNDER_BYTES = 400 * 1024; // already-optimized jpg, don't reprocess
const MAX_RETRIES = 4;
const EXECUTE = process.argv.includes('--execute');

const s3 = new S3Client({
  region: REGION,
  maxAttempts: 3,
  requestHandler: new NodeHttpHandler({
    httpsAgent: new https.Agent({ keepAlive: true, maxSockets: CONCURRENCY + 10 }),
  }),
});

async function withRetry(fn, label) {
  let lastErr;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const delay = 500 * attempt;
      console.warn(`  retry ${attempt}/${MAX_RETRIES} for ${label}: ${err.message} (waiting ${delay}ms)`);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastErr;
}
const renameLog = [];
const errors = [];
let processed = 0, skipped = 0, totalBefore = 0, totalAfter = 0;

async function streamToBuffer(stream) {
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}

async function listAllKeys() {
  const keys = [];
  let token;
  do {
    const res = await s3.send(new ListObjectsV2Command({ Bucket: BUCKET, Prefix: PREFIX, ContinuationToken: token }));
    for (const obj of res.Contents || []) keys.push({ key: obj.Key, size: obj.Size });
    token = res.NextContinuationToken;
  } while (token);
  return keys;
}

function newKeyFor(key) {
  return key.replace(/\.(png|jpeg|PNG|JPEG)$/, '.jpg');
}

async function processOne({ key, size }) {
  const isJpg = /\.jpe?g$/i.test(key);
  if (isJpg && size < SKIP_IF_JPG_UNDER_BYTES) {
    skipped++;
    return;
  }

  try {
    const buf = await withRetry(async () => {
      const get = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: key }));
      return streamToBuffer(get.Body);
    }, `GET ${key}`);
    const outBuf = await sharp(buf).flatten({ background: '#ffffff' }).jpeg({ quality: QUALITY, mozjpeg: true }).toBuffer();

    const outKey = newKeyFor(key);

    if (EXECUTE) {
      await withRetry(
        () => s3.send(new PutObjectCommand({ Bucket: BUCKET, Key: outKey, Body: outBuf, ContentType: 'image/jpeg' })),
        `PUT ${outKey}`
      );
      if (outKey !== key) {
        await withRetry(() => s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key })), `DELETE ${key}`);
      }
    }

    if (outKey !== key) renameLog.push({ oldKey: key, newKey: outKey });
    processed++;
    totalBefore += buf.length;
    totalAfter += outBuf.length;

    if (processed % 500 === 0) {
      console.log(`  ...${processed} processed, ${skipped} skipped so far`);
    }
  } catch (err) {
    errors.push({ key, error: err.message });
    console.error(`  FAILED ${key}: ${err.message}`);
  }
}

async function pool(items, worker, concurrency) {
  let i = 0;
  async function next() {
    while (i < items.length) {
      const item = items[i++];
      await worker(item);
    }
  }
  await Promise.all(Array.from({ length: concurrency }, next));
}

async function main() {
  console.log(`Mode: ${EXECUTE ? 'EXECUTE' : 'DRY RUN'}`);
  console.log(`Bucket: ${BUCKET}  Prefix: ${PREFIX}  Quality: ${QUALITY}  Concurrency: ${CONCURRENCY}\n`);

  console.log('Listing all objects...');
  const keys = await listAllKeys();
  console.log(`Found ${keys.length} objects.\n`);

  const t0 = Date.now();
  await pool(keys, processOne, CONCURRENCY);
  const elapsedS = (Date.now() - t0) / 1000;

  console.log(`\nDone in ${elapsedS.toFixed(0)}s`);
  console.log(`Processed: ${processed}  Skipped (already small jpg): ${skipped}  Failed: ${errors.length}`);
  console.log(`Size: ${(totalBefore / 1024 / 1024).toFixed(0)}MB -> ${(totalAfter / 1024 / 1024).toFixed(0)}MB`);
  console.log(`Renamed (png/jpeg -> jpg): ${renameLog.length}`);

  const outDir = path.join(__dirname, '_output');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'rename-log.json'), JSON.stringify(renameLog, null, 2));
  fs.writeFileSync(path.join(outDir, 'errors-log.json'), JSON.stringify(errors, null, 2));
  console.log(`\nWrote ${renameLog.length} renames to scripts/_output/rename-log.json`);
  if (errors.length) console.log(`Wrote ${errors.length} errors to scripts/_output/errors-log.json`);
  if (!EXECUTE) console.log('\nDRY RUN — nothing written. Re-run with --execute to write for real.');
}

main().catch((err) => { console.error(err); process.exit(1); });
