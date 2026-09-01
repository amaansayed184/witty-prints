/**
 * s3UploadManager.js — Stage 4 (S3 Upload) + Stage 5 (Retry/Resume), merged
 * into one module since resume is really just "skip what the cache already
 * confirms succeeded" wrapped around the upload call itself.
 *
 * Adapted from upload-images-to-s3.js's proven upload-with-resume pattern
 * (concurrency-controlled worker queue, JSON cache file keyed by local file
 * path so an interrupted run doesn't re-upload anything that already
 * succeeded) — the meaningful change from that script is that the S3 key is
 * built from the already-resolved SKU (see skuGenerator.js) instead of the
 * raw DN-xx design code, since SKU resolution here only depends on CSV
 * metadata and happens before any upload starts, not after.
 */

const fs = require('fs');
const { S3Client, PutObjectCommand, HeadObjectCommand } = require('@aws-sdk/client-s3');
const sharp = require('sharp');

// Same standard as compress-product-images.js (the bulk pass already run
// against the rest of the catalog): re-encode as JPEG q85, pixel dimensions
// untouched (no resize, so no blur from downscaling) - only recompresses.
// Applied here at upload time so newly-ingested festivals ship already
// optimized instead of needing a follow-up bulk-compression pass.
const JPEG_QUALITY = 85;
async function compressImage(buffer) {
  return sharp(buffer).flatten({ background: '#ffffff' }).jpeg({ quality: JPEG_QUALITY, mozjpeg: true }).toBuffer();
}

class S3UploadManager {
  constructor({ bucket, region, cdnDomain, cacheFile, concurrency = 5, dryRun = true }) {
    this.bucket = bucket;
    this.region = region;
    this.cdnDomain = cdnDomain;
    this.cacheFile = cacheFile;
    this.concurrency = concurrency;
    this.dryRun = dryRun;
    this.s3 = dryRun ? null : new S3Client({ region });
    this.cache = this._loadCache();
    this.stats = { uploaded: 0, skipped: 0, failed: 0 };
  }

  _loadCache() {
    try {
      if (fs.existsSync(this.cacheFile)) return JSON.parse(fs.readFileSync(this.cacheFile, 'utf-8'));
    } catch { /* corrupt/missing cache — start fresh rather than fail the run */ }
    return {};
  }

  _saveCache() {
    fs.writeFileSync(this.cacheFile, JSON.stringify(this.cache, null, 2), 'utf-8');
  }

  publicUrl(s3Key) {
    if (this.cdnDomain) return `https://${this.cdnDomain}/${s3Key}`;
    return `https://${this.bucket}.s3.${this.region}.amazonaws.com/${s3Key}`;
  }

  /**
   * @param {Array<{localPath: string, s3Key: string}>} items
   * @returns {Promise<Array<{localPath, s3Key, url, success, error?, fromCache?}>>}
   */
  async uploadBatch(items) {
    const results = new Array(items.length);
    const queue = items.map((item, index) => ({ ...item, index }));

    const worker = async () => {
      while (queue.length > 0) {
        const item = queue.shift();
        const cacheKey = `${item.localPath}::${item.s3Key}`;

        if (this.cache[cacheKey]) {
          results[item.index] = { ...item, url: this.cache[cacheKey], success: true, fromCache: true };
          this.stats.skipped++;
          continue;
        }

        if (this.dryRun) {
          results[item.index] = { ...item, url: this.publicUrl(item.s3Key), success: true, fromCache: false, dryRun: true };
          continue;
        }

        try {
          const raw = fs.readFileSync(item.localPath);
          const buffer = await compressImage(raw);
          await this.s3.send(new PutObjectCommand({
            Bucket: this.bucket,
            Key: item.s3Key,
            Body: buffer,
            ContentType: 'image/jpeg',
            CacheControl: 'public, max-age=31536000, immutable',
          }));
          const url = this.publicUrl(item.s3Key);
          this.cache[cacheKey] = url;
          this._saveCache();
          results[item.index] = { ...item, url, success: true, fromCache: false };
          this.stats.uploaded++;
        } catch (err) {
          results[item.index] = { ...item, success: false, error: err.message };
          this.stats.failed++;
        }
      }
    };

    const workers = Array.from({ length: Math.min(this.concurrency, items.length) }, worker);
    await Promise.all(workers);
    return results;
  }

  /**
   * Confirms a key genuinely exists in S3 (used only for spot-checking, not
   * on the hot path — the cache file is the primary resume mechanism since
   * a HeadObject-per-file check would be far slower for ~10k images).
   */
  async exists(s3Key) {
    if (this.dryRun) return false;
    try {
      await this.s3.send(new HeadObjectCommand({ Bucket: this.bucket, Key: s3Key }));
      return true;
    } catch {
      return false;
    }
  }
}

module.exports = { S3UploadManager };
