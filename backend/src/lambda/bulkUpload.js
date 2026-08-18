const { PutObjectCommand } = require('@aws-sdk/client-s3');
const { S3Client } = require('@aws-sdk/client-s3');
const { putItem, MAIN_TABLE } = require('./query');

const s3 = new S3Client({ region: process.env.AWS_REGION });
const IMAGES_BUCKET = process.env.IMAGES_BUCKET;

const { resolveOrigin } = require('./cors');

let headers = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': process.env.SITE_URL,
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  'Access-Control-Allow-Methods': 'POST,OPTIONS',
};

const respond = (statusCode, body) => ({
  statusCode,
  headers,
  body: JSON.stringify(body),
});

/**
 * Bulk CSV Upload Handler
 *
 * Accepts a JSON array of product objects (parsed from CSV on frontend)
 * and creates all products + category/festival references in DynamoDB.
 */
exports.handler = async (event) => {
  headers = { ...headers, 'Access-Control-Allow-Origin': resolveOrigin(event) };
  if (event.httpMethod === 'OPTIONS') return respond(200, {});

  const body = JSON.parse(event.body || '{}');
  const { action } = body;

  try {
    if (action === 'validate') {
      return await handleValidate(body);
    }
    if (action === 'import') {
      return await handleImport(body);
    }
    return respond(400, { error: 'Invalid action. Use "validate" or "import".' });
  } catch (err) {
    console.error('Bulk Upload Error:', err);
    return respond(500, { error: err.message || 'Bulk upload failed' });
  }
};

/**
 * Validate CSV data without saving
 */
async function handleValidate({ products }) {
  if (!Array.isArray(products) || products.length === 0) {
    return respond(400, { error: 'No products provided' });
  }

  const errors = [];
  const valid = [];

  products.forEach((row, index) => {
    const rowErrors = [];

    if (!row.sku && !row.SKU) rowErrors.push('SKU is required');
    if (!row.name && !row.Name) rowErrors.push('Name is required');
    if (!row.festival && !row.Festival) rowErrors.push('Festival is required');
    if (!row.category && !row.Category) rowErrors.push('Category is required');

    const basePrice = parseFloat(row.basePrice || row.BasePrice || 0);
    if (basePrice <= 0) rowErrors.push('Base price must be greater than 0');

    if (rowErrors.length > 0) {
      errors.push({ row: index + 1, sku: row.sku || row.SKU || 'Unknown', errors: rowErrors });
    } else {
      valid.push(row);
    }
  });

  return respond(200, {
    totalRows: products.length,
    validCount: valid.length,
    errorCount: errors.length,
    errors,
    preview: valid.slice(0, 5).map(normalizeProduct),
  });
}

/**
 * Import validated products into DynamoDB
 */
async function handleImport({ products }) {
  if (!Array.isArray(products) || products.length === 0) {
    return respond(400, { error: 'No products provided' });
  }

  let imported = 0;
  let failed = 0;
  const errors = [];

  for (const row of products) {
    try {
      const product = normalizeProduct(row);
      const productId = product.sku;
      const slug = product.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

      // Create product
      await putItem(MAIN_TABLE, {
        PK: `PRODUCT#${productId}`,
        SK: 'META',
        entityType: 'PRODUCT',
        GSI1PK: 'TYPE#PRODUCT',
        GSI1SK: `PRODUCT#${productId}`,
        GSI2PK: `SLUG#${slug}`,
        GSI2SK: `PRODUCT#${productId}`,
        ...product,
        slug,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      // Create category reference
      if (product.category) {
        const catSlug = product.category.toLowerCase();
        await putItem(MAIN_TABLE, {
          PK: `CATEGORY#${catSlug}`,
          SK: `PRODUCT#${productId}`,
          entityType: 'CATEGORY_PRODUCT',
          GSI1PK: `CATEGORY#${product.category}`,
          GSI1SK: `PRODUCT#${productId}`,
          productId,
          categorySlug: catSlug,
          createdAt: new Date().toISOString(),
        });

        // Create/update category metadata
        await putItem(MAIN_TABLE, {
          PK: `CATEGORY#${catSlug}`,
          SK: 'META',
          entityType: 'CATEGORY',
          GSI1PK: 'TYPE#CATEGORY',
          GSI1SK: `CATEGORY#${catSlug}`,
          GSI2PK: `SLUG#${catSlug}`,
          GSI2SK: `CATEGORY#${catSlug}`,
          slug: catSlug,
          name: product.category,
          createdAt: new Date().toISOString(),
        });
      }

      // Create festival reference
      if (product.festival) {
        const festSlug = product.festival.toLowerCase();
        await putItem(MAIN_TABLE, {
          PK: `FESTIVAL#${festSlug}`,
          SK: `PRODUCT#${productId}`,
          entityType: 'FESTIVAL_PRODUCT',
          GSI1PK: `FESTIVAL#${product.festival}`,
          GSI1SK: `PRODUCT#${productId}`,
          productId,
          festivalSlug: festSlug,
          createdAt: new Date().toISOString(),
        });

        // Create/update festival metadata
        await putItem(MAIN_TABLE, {
          PK: `FESTIVAL#${festSlug}`,
          SK: 'META',
          entityType: 'FESTIVAL',
          GSI1PK: 'TYPE#THEME',
          GSI1SK: `THEME#${festSlug}`,
          GSI2PK: `SLUG#${festSlug}`,
          GSI2SK: `THEME#${festSlug}`,
          slug: festSlug,
          name: product.festival,
          createdAt: new Date().toISOString(),
        });
      }

      // Create variant entries for each color
      if (product.colors && Array.isArray(product.colors)) {
        for (const color of product.colors) {
          const colorSlug = color.toLowerCase().replace(/\s+/g, '-');
          const colorKey = color.toLowerCase();
          // Use colorVariants data if available (specific SKU, prices, images from CSV)
          const variantData = (product.colorVariants && product.colorVariants[colorKey]) || {};
          const variantSku = variantData.sku || `${productId}-${colorSlug}`;
          const images = variantData.images && variantData.images.length > 0
            ? variantData.images
            : (product.images || []);

          await putItem(MAIN_TABLE, {
            PK: `PRODUCT#${productId}`,
            SK: `VARIANT#${colorSlug}`,
            entityType: 'VARIANT',
            GSI1PK: `PRODUCT#${productId}`,
            GSI1SK: `VARIANT#${colorSlug}`,
            color,
            sku: variantSku,
            stock: product.stock || 100,
            images,
            salePrice: variantData.salePrice || product.salePrice || 0,
            regularPrice: variantData.regularPrice || product.basePrice || 0,
            createdAt: new Date().toISOString(),
          });
        }
      }

      imported++;
    } catch (err) {
      failed++;
      errors.push({
        sku: row.sku || row.SKU,
        error: err.message,
      });
    }
  }

  return respond(200, {
    message: 'Import complete',
    imported,
    failed,
    errors,
  });
}

/**
 * Normalize CSV row to product object
 */
function normalizeProduct(row) {
  const parsePipeDelimited = (val) => {
    if (Array.isArray(val)) return val;
    if (typeof val === 'string') return val.split('|').map(c => c.trim()).filter(Boolean);
    return [];
  };

  const defaultSizes = ['0-3 Months', '3-6 Months', '6-9 Months', '9-12 Months', '12-18 Months'];
  let sizes = parsePipeDelimited(row.Sizes || row.sizes || '');
  if (sizes.length === 0) sizes = defaultSizes;

  return {
    sku: row.SKU || row.sku || '',
    name: row.Name || row.name || '',
    shortDescription: row.ShortDescription || row.shortDescription || '',
    longDescription: row.LongDescription || row.longDescription || '',
    festival: row.Festival || row.festival || '',
    category: row.Category || row.category || '',
    subCategory: row.SubCategory || row.subCategory || '',
    basePrice: parseFloat(row.BasePrice || row.basePrice || 0),
    salePrice: parseFloat(row.SalePrice || row.salePrice || 0),
    featured: (row.Featured || row.featured || '').toLowerCase() === 'true',
    trending: (row.Trending || row.trending || '').toLowerCase() === 'true',
    colors: parsePipeDelimited(row.Colors || row.colors || ''),
    sizes: sizes,
    gender: row.Gender || row.gender || 'unisex',
    ageGroup: row.AgeGroup || row.ageGroup || 'infant',
    tags: row.Tags ? (typeof row.Tags === 'string' ? row.Tags.split('|').map(t => t.trim()) : row.Tags) : [],
    stock: parseInt(row.Stock || row.stock || 100),
    images: row.images || [],
    colorVariants: row.colorVariants || {},  // Per-color overrides: {colorKey: {sku, salePrice, regularPrice, images}}
  };
}
