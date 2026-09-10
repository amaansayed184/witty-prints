/**
 * manifestBuilder.js — Stage 6 (Asset Manifest Generator).
 *
 * Turns scanner output (local file paths + discovered colors) into the S3
 * upload job list, keyed by the already-resolved variant SKU (see
 * skuGenerator.js) rather than the raw DN-xx design code — this is the one
 * change from the plan's original staging that avoids ever needing to
 * rename/re-key an S3 object after upload: SKU resolution only needs CSV
 * metadata (Parent id, Attribute values), which is available up front, so
 * there's no reason to upload under a temporary key and fix it up later.
 *
 * After the upload manager runs, buildManifest() re-assembles the results
 * into the manifest: one entry per asset with
 * { festival, category, sku, color, imageType, localPath, s3Url }.
 * This manifest — not a hand-maintained image-URL CSV — is the single
 * "local file -> S3 URL" source of truth the Master Catalog Builder reads.
 */

const path = require('path');
const { buildProductSku, buildVariantSku, colorSlug, isColorAllowed, resolveImageOrder, festivalMeta, categoryMeta } = require('./skuGenerator');

/**
 * Builds the flat list of {localPath, s3Key, ...tags} upload jobs for one
 * scanFestivalCategory() result. Colors that fail the category's allowlist
 * (Phase 4 spec) are excluded here — flagged in the returned warnings, not
 * silently skipped without a trace.
 */
function buildUploadJobs(scanResult) {
  const { festivalFolder, categoryFolder, designs } = scanResult;
  const imageOrder = resolveImageOrder(festivalFolder, categoryFolder);
  const jobs = [];
  const warnings = [];
  // Every design in a (festival, category) group ships the exact same size
  // chart (confirmed by checksum across all 28 designs in every group
  // checked) - upload it once per group instead of once per product, so 28
  // products don't each get their own byte-identical S3 object. First
  // design's file wins; if a later design's differs in size, that's flagged
  // rather than silently ignored, since the identical-file assumption is
  // what makes sharing one URL safe.
  let groupSizeChartQueued = false;
  let groupSizeChartSize = null;

  for (const design of designs) {
    const productSku = buildProductSku(festivalFolder, categoryFolder, design.parentId);

    for (const [colorName, images] of Object.entries(design.colors)) {
      if (!isColorAllowed(categoryFolder, colorName)) {
        warnings.push(
          `${festivalFolder}/${categoryFolder}/${design.designCode}: color "${colorName}" is not allowed ` +
          `for this category (Phase 4 color rules) — excluded, ${images.length} image(s) not uploaded.`
        );
        continue;
      }

      const variantSku = buildVariantSku(productSku, colorName);
      const slug = colorSlug(colorName);

      const { orderColorImages } = require('./assetDiscovery');
      const ordered = orderColorImages(images, imageOrder);
      ordered.forEach((img, i) => {
        const angleName = i === 0 ? 'main' : `angle-${i}`;
        const s3Key = `products/${variantSku}/${slug}/${angleName}${img.ext}`;
        jobs.push({
          localPath: img.filePath, s3Key,
          festivalFolder, categoryFolder, parentId: design.parentId,
          productSku, variantSku, color: colorName, colorSlug: slug,
          imageType: i === 0 ? 'thumbnail' : 'variation',
        });
      });
    }

    if (design.sizeChart) {
      const fs = require('fs');
      const thisSize = fs.statSync(design.sizeChart).size;
      if (groupSizeChartQueued) {
        if (thisSize !== groupSizeChartSize) {
          warnings.push(
            `${festivalFolder}/${categoryFolder}/${design.designCode}: size-chart file differs from the ` +
            `group's first design (${thisSize} bytes vs ${groupSizeChartSize}) — still sharing the first ` +
            `design's upload, this one is NOT used. Verify manually if these should actually differ.`
          );
        }
      } else {
        const ext = path.extname(design.sizeChart);
        const fest = festivalMeta(festivalFolder);
        const cat = categoryMeta(categoryFolder);
        const s3Key = `products/size-charts/${fest.skuPrefix}-${cat.skuPrefix}${ext}`;
        jobs.push({
          localPath: design.sizeChart, s3Key,
          festivalFolder, categoryFolder, parentId: design.parentId,
          productSku: null, variantSku: null, color: null, colorSlug: null,
          imageType: 'size-chart',
        });
        groupSizeChartQueued = true;
        groupSizeChartSize = thisSize;
      }
    }
  }

  return { jobs, warnings };
}

/**
 * Re-assembles upload results (from S3UploadManager.uploadBatch) back into
 * the manifest, and a lookup structure the Master Catalog Builder consumes
 * directly: images grouped by (productSku, color) and size chart by productSku.
 */
function buildManifest(jobs, uploadResults) {
  const manifest = [];
  const byProductColor = new Map(); // `${productSku}::${color}` -> [url, ...] (ordered)
  const sizeChartByGroup = new Map(); // `${festivalFolder}::${categoryFolder}` -> url (shared across every product in the group)

  jobs.forEach((job, i) => {
    const result = uploadResults[i];
    manifest.push({
      festival: job.festivalFolder, category: job.categoryFolder,
      sku: job.variantSku || job.productSku, color: job.color,
      imageType: job.imageType, localPath: job.localPath,
      s3Url: result.success ? result.url : null,
      uploadError: result.success ? null : result.error,
    });

    if (!result.success) return;

    if (job.imageType === 'size-chart') {
      sizeChartByGroup.set(`${job.festivalFolder}::${job.categoryFolder}`, result.url);
    } else {
      const key = `${job.productSku}::${job.color}`;
      if (!byProductColor.has(key)) byProductColor.set(key, []);
      byProductColor.get(key).push(result.url);
    }
  });

  return { manifest, byProductColor, sizeChartByGroup };
}

module.exports = { buildUploadJobs, buildManifest };
