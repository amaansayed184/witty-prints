const { S3Client, PutObjectCommand, DeleteObjectCommand, ListObjectsV2Command } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { putItem, getItem, queryGSI1, deleteItem, MAIN_TABLE } = require('./query');

const s3 = new S3Client({ region: process.env.AWS_REGION });
const IMAGES_BUCKET = process.env.IMAGES_BUCKET;
const IMAGES_CDN = process.env.IMAGES_CDN;

const { resolveOrigin } = require('./cors');

let headers = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': process.env.SITE_URL,
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  'Access-Control-Allow-Methods': 'POST,GET,DELETE,OPTIONS',
};

const respond = (statusCode, body) => ({
  statusCode,
  headers,
  body: JSON.stringify(body),
});

/**
 * Image Upload Handler
 *
 * Supports:
 *   POST /admin/images
 *     body: { files: [{name, type, size, sku, color}], folder? }
 *     Returns presigned URLs with structured S3 keys:
 *       products/{sku}/{color-slug}/{angle-name}.{ext}
 *
 *   GET /admin/images?sku=xxx
 *     Returns all uploaded images for a product SKU (grouped by color)
 *
 *   DELETE /admin/images?key=xxx
 *     Deletes a single image from S3
 *
 *   POST /admin/images/link
 *     Links uploaded images to a product variant in DynamoDB
 *     body: { sku, color, images: [url1, url2, ...] }
 */
exports.handler = async (event) => {
  headers = { ...headers, 'Access-Control-Allow-Origin': resolveOrigin(event) };
  if (event.httpMethod === 'OPTIONS') return respond(200, {});

  const pathSegments = event.path.replace(/^\/(?:api\/)?v1\/?/, '').split('/').filter(Boolean);
  const isAdminImages = pathSegments[0] === 'admin' && pathSegments[1] === 'images';

  try {
    if (event.httpMethod === 'POST' && isAdminImages && pathSegments[2] === 'link') {
      return await handleLinkImages(event);
    }

    if (event.httpMethod === 'POST' && isAdminImages) {
      return await handleGeneratePresignedUrls(event);
    }

    if (event.httpMethod === 'GET' && isAdminImages) {
      return await handleListProductImages(event);
    }

    if (event.httpMethod === 'DELETE' && isAdminImages) {
      return await handleDeleteImage(event);
    }

    return respond(404, { error: 'Not found' });
  } catch (err) {
    console.error('Image Upload Error:', err);
    return respond(500, { error: err.message || 'Internal error' });
  }
};

/**
 * Generate presigned URLs for uploading images to S3
 * Supports structured keys: products/{sku}/{color-slug}/{angle}.{ext}
 */
async function handleGeneratePresignedUrls(event) {
  const body = JSON.parse(event.body || '{}');
  const { files, folder } = body;

  if (!Array.isArray(files) || files.length === 0) {
    return respond(400, { error: 'No files provided' });
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  const maxSize = 10 * 1024 * 1024; // 10MB

  const uploads = [];

  for (const file of files) {
    const { name, type, size, sku, color, angle } = file;

    // Validate
    if (!allowedTypes.includes(type)) continue;
    if (size > maxSize) continue;

    const ext = name.split('.').pop();
    const colorSlug = color
      ? color.toLowerCase().replace(/\\s+/g, '-').replace(/[^a-z0-9-]/g, '')
      : 'default';

    // Determine S3 key structure
    let key;
    if (sku) {
      // Structured: products/{SKU}/{color-slug}/{angle-or-filename}.{ext}
      const angleName = angle || 'main';
      key = `products/${sku}/${colorSlug}/${angleName}.${ext}`;
    } else {
      // Flat: uploads/{timestamp}-{random}.{ext}
      const timestamp = Date.now();
      const randomId = Math.random().toString(36).substr(2, 8);
      key = `${folder || 'uploads'}/${timestamp}-${randomId}.${ext}`;
    }

    // Generate presigned URL
    const command = new PutObjectCommand({
      Bucket: IMAGES_BUCKET,
      Key: key,
      ContentType: type,
    });

    const presignedUrl = await getSignedUrl(s3, command, { expiresIn: 300 }); // 5 minutes

    uploads.push({
      originalName: name,
      key,
      presignedUrl,
      publicUrl: `https://${IMAGES_CDN}/${key}`,
      sku: sku || null,
      color: color || null,
      angle: angle || 'main',
    });
  }

  return respond(200, {
    message: `${uploads.length} presigned URLs generated`,
    uploads,
  });
}

/**
 * List images for a product (grouped by color)
 * GET /admin/images?sku=RELATIONSHIP-ROMPER-2000
 */
async function handleListProductImages(event) {
  const params = event.queryStringParameters || {};
  const { sku } = params;

  if (!sku) return respond(400, { error: 'SKU parameter required' });

  const prefix = `products/${sku}/`;

  const command = new ListObjectsV2Command({
    Bucket: IMAGES_BUCKET,
    Prefix: prefix,
  });

  const result = await s3.send(command);
  const objects = result.Contents || [];

  // Group by color
  const grouped = {};
  for (const obj of objects) {
    const key = obj.Key;
    const url = `https://${IMAGES_CDN}/${key}`;
    const parts = key.replace(prefix, '').split('/');
    const colorSlug = parts[0] || 'default';
    const fileName = parts[1] || '';

    if (!grouped[colorSlug]) {
      grouped[colorSlug] = [];
    }
    grouped[colorSlug].push({
      key,
      url,
      fileName,
      size: obj.Size,
      lastModified: obj.LastModified,
    });
  }

  // Also get variant data from DynamoDB for matching
  const productMeta = await getItem(MAIN_TABLE, { PK: `PRODUCT#${sku}`, SK: 'META' });
  const variants = await queryGSI1(`PRODUCT#${sku}`, 'VARIANT#');

  return respond(200, {
    sku,
    images: grouped,
    colors: (productMeta?.colors || []).map(c => ({
      name: c,
      slug: c.toLowerCase().replace(/\\s+/g, '-'),
    })),
    variants: variants.map(v => ({
      color: v.color,
      colorSlug: v.colorSlug || v.color?.toLowerCase().replace(/\\s+/g, '-'),
      images: v.images || [],
    })),
  });
}

// Only keys under these prefixes are ever generated by this app (see
// handleGeneratePresignedUrls above) — anything else is rejected outright,
// so a caller can't delete arbitrary objects in the bucket by guessing or
// supplying an unrelated key.
const ALLOWED_DELETE_PREFIXES = ['products/', 'uploads/'];

/**
 * Delete a single image from S3
 * DELETE /admin/images?key=products/xxx/xxx.jpg
 */
async function handleDeleteImage(event) {
  const params = event.queryStringParameters || {};
  const { key } = params;

  if (!key) return respond(400, { error: 'S3 key parameter required' });

  const isSafe = !key.includes('..') && !key.startsWith('/') &&
    ALLOWED_DELETE_PREFIXES.some((prefix) => key.startsWith(prefix));
  if (!isSafe) {
    return respond(400, { error: 'Invalid or disallowed S3 key' });
  }

  await s3.send(new DeleteObjectCommand({
    Bucket: IMAGES_BUCKET,
    Key: key,
  }));

  return respond(200, { message: 'Image deleted', key });
}

/**
 * Link uploaded images to a product variant in DynamoDB
 * POST /admin/images/link
 * body: { sku, color, images: [url1, url2, ...] }
 *
 * This is called after the user uploads images via presigned URLs,
 * to associate the final CDN URLs with the product variant.
 */
async function handleLinkImages(event) {
  const body = JSON.parse(event.body || '{}');
  const { sku, color, images } = body;

  if (!sku || !color || !Array.isArray(images)) {
    return respond(400, { error: 'sku, color, and images[] are required' });
  }

  const colorSlug = color.toLowerCase().replace(/\\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  const variantPK = `PRODUCT#${sku}`;
  const variantSK = `VARIANT#${colorSlug}`;

  // Check existing variant
  const existingVariant = await getItem(MAIN_TABLE, { PK: variantPK, SK: variantSK });

  if (existingVariant) {
    // Merge images (keep existing + add new)
    const existingImages = existingVariant.images || [];
    const mergedImages = [...new Set([...existingImages, ...images])];

    await putItem(MAIN_TABLE, {
      ...existingVariant,
      images: mergedImages,
      updatedAt: new Date().toISOString(),
    });

    // If product has no featuredImage, set it
    const productMeta = await getItem(MAIN_TABLE, { PK: variantPK, SK: 'META' });
    if (productMeta && !productMeta.featuredImage && mergedImages.length > 0) {
      await putItem(MAIN_TABLE, {
        ...productMeta,
        featuredImage: mergedImages[0],
        updatedAt: new Date().toISOString(),
      });
    }

    return respond(200, {
      message: `Linked ${images.length} images to variant ${sku} / ${color}`,
      variant: {
        color,
        colorSlug,
        sku: `${sku}-${colorSlug}`,
        images: mergedImages,
      },
    });
  } else {
    // Create new variant entry
    await putItem(MAIN_TABLE, {
      PK: variantPK,
      SK: variantSK,
      entityType: 'VARIANT',
      GSI1PK: variantPK,
      GSI1SK: variantSK,
      color,
      colorSlug,
      sku: `${sku}-${colorSlug}`,
      stock: 100,
      images,
      createdAt: new Date().toISOString(),
    });

    return respond(201, {
      message: `Created variant ${sku} / ${color} with ${images.length} images`,
      variant: { color, colorSlug, images },
    });
  }
}
