const { PutObjectCommand } = require('@aws-sdk/client-s3');
const { S3Client } = require('@aws-sdk/client-s3');
const { queryGSI1, MAIN_TABLE } = require('./query');

const s3 = new S3Client({ region: process.env.AWS_REGION });
const SITE_BUCKET = process.env.IMAGES_BUCKET; // Use images bucket for sitemap too

const headers = {
  'Content-Type': 'application/xml',
  'Access-Control-Allow-Origin': process.env.SITE_URL,
};

/**
 * Sitemap Generator Lambda
 * Generates and serves sitemap.xml dynamically
 */
exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers: { ...headers, 'Content-Type': 'application/json' }, body: '{}' };
  }

  try {
    const baseUrl = process.env.SITE_URL || 'https://wittyprints.in';
    const now = new Date().toISOString().split('T')[0];

    // Fetch all active products
    const products = await queryGSI1('TYPE#PRODUCT', 'PRODUCT#');
    const activeProducts = products.filter(p => p.status === 'active');

    // Fetch all categories
    const categories = await queryGSI1('TYPE#CATEGORY', 'CATEGORY#');

    // Fetch all themes/festivals
    const themes = await queryGSI1('TYPE#THEME', 'THEME#');

    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">

  <!-- Homepage -->
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>${now}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>

  <!-- Static pages -->
  <url>
    <loc>${baseUrl}/categories</loc>
    <lastmod>${now}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${baseUrl}/cart</loc>
    <lastmod>${now}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.3</priority>
  </url>
  <url>
    <loc>${baseUrl}/checkout</loc>
    <lastmod>${now}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.3</priority>
  </url>`;

    // Category pages
    for (const cat of categories) {
      xml += `
  <url>
    <loc>${baseUrl}/categories/${cat.slug}</loc>
    <lastmod>${cat.updatedAt || now}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
    }

    // Theme/festival pages
    for (const theme of themes) {
      xml += `
  <url>
    <loc>${baseUrl}/theme/${theme.slug}</loc>
    <lastmod>${theme.updatedAt || now}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
    }

    // Product pages with image sitemaps
    for (const product of activeProducts) {
      xml += `
  <url>
    <loc>${baseUrl}/product/${product.slug}</loc>
    <lastmod>${product.updatedAt || now}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>`;

      // Add product images for image sitemap
      if (product.images && Array.isArray(product.images)) {
        for (const img of product.images.slice(0, 5)) { // Max 5 images per product
          xml += `
    <image:image>
      <image:loc>${img}</image:loc>
      <image:title>${escapeXml(product.name)}</image:title>
    </image:image>`;
        }
      }

      if (product.featuredImage) {
        xml += `
    <image:image>
      <image:loc>${product.featuredImage}</image:loc>
      <image:title>${escapeXml(product.name)}</image:title>
    </image:image>`;
      }

      xml += `
  </url>`;
    }

    xml += '\n</urlset>';

    // Optionally upload to S3 for caching
    try {
      await s3.send(new PutObjectCommand({
        Bucket: SITE_BUCKET,
        Key: 'sitemap.xml',
        Body: xml,
        ContentType: 'application/xml',
        CacheControl: 'max-age=3600',
      }));
    } catch (s3Err) {
      console.warn('Could not upload sitemap to S3:', s3Err.message);
    }

    return {
      statusCode: 200,
      headers: {
        ...headers,
        'Cache-Control': 'public, max-age=3600',
      },
      body: xml,
    };
  } catch (err) {
    console.error('Sitemap Error:', err);
    return {
      statusCode: 500,
      headers,
      body: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${process.env.SITE_URL || 'https://wittyprints.in'}/</loc></url>
</urlset>`,
    };
  }
};

function escapeXml(str) {
  return (str || '').replace(/[<>&'"]/g, (c) => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;',
  }[c]));
}
