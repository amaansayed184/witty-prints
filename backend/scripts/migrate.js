/**
 * Database Migration Runner
 * Reads schema.sql and executes against Aurora via RDS Proxy.
 *
 * Usage:
 *   node scripts/migrate.js                    # Run all migrations
 *   node scripts/migrate.js --seed-products    # Also import products.json
 */

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function main() {
  const runSeed = process.argv.includes('--seed-products');

  console.log('[Migrate] Connecting to Aurora via RDS Proxy...');

  // For local dev, use environment variables; for Lambda, use Secrets Manager
  let credentials = {
    host: process.env.DB_PROXY_ENDPOINT || process.env.DB_CLUSTER_ENDPOINT || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'admin',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'wittyprints',
  };

  // In production, fetch from Secrets Manager
  if (process.env.DB_SECRET_ARN) {
    const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');
    const client = new SecretsManagerClient({ region: process.env.AWS_REGION || 'ap-south-1' });
    const response = await client.send(new GetSecretValueCommand({ SecretId: process.env.DB_SECRET_ARN }));
    const secret = JSON.parse(response.SecretString);
    credentials = { ...credentials, host: credentials.host, user: secret.username, password: secret.password };
  }

  const connection = await mysql.createConnection(credentials);
  console.log('[Migrate] Connected successfully.');

  // Run schema
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');

  // Split by semicolons and execute each statement
  const statements = schema
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'));

  let applied = 0;
  for (const stmt of statements) {
    try {
      await connection.execute(stmt);
      applied++;
    } catch (err) {
      // Ignore duplicate key errors (idempotent)
      if (err.code !== 'ER_DUP_ENTRY') {
        console.error(`[Migrate] Error executing statement: ${err.message}`);
        console.error(`[Migrate] Statement: ${stmt.substring(0, 100)}...`);
      }
    }
  }

  console.log(`[Migrate] Schema applied: ${applied} statements executed.`);

  // Optionally seed products from JSON
  if (runSeed) {
    await seedProducts(connection);
  }

  await connection.end();
  console.log('[Migrate] Done.');
}

async function seedProducts(connection) {
  const productsPath = path.join(__dirname, '../data/products.json');
  if (!fs.existsSync(productsPath)) {
    console.log('[Migrate] No products.json found. Skipping seed.');
    return;
  }

  console.log('[Migrate] Seeding products from products.json...');
  const products = JSON.parse(fs.readFileSync(productsPath, 'utf-8'));

  let imported = 0;
  let skipped = 0;

  for (const p of products) {
    try {
      // Check if product already exists
      const [existing] = await connection.execute('SELECT id FROM products WHERE id = ?', [p.id]);
      if (existing.length > 0) {
        skipped++;
        continue;
      }

      // Insert product
      await connection.execute(
        `INSERT INTO products (id, sku, slug, title, short_description, long_description,
          status, featured, trending, base_price, sale_price, currency,
          featured_image, gallery_images, tags, personalization, total_stock, availability)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          p.id, p.sku, p.slug, p.title, p.shortDescription || null,
          p.longDescription || null, p.status || 'active', p.featured ? 1 : 0,
          p.trending ? 1 : 0, p.pricing?.basePrice || 0, p.pricing?.salePrice || null,
          p.pricing?.currency || 'INR', p.media?.featuredImage || null,
          JSON.stringify(p.media?.galleryImages || []),
          JSON.stringify(p.tags || []), JSON.stringify(p.personalization || []),
          p.rootInventory?.stockCache || 0, p.rootInventory?.availability || 'in_stock',
        ]
      );

      // Insert variants
      if (p.variations) {
        for (const v of p.variations) {
          const variantId = `${p.id}-${v.colorSlug}`;
          await connection.execute(
            `INSERT INTO product_variants (id, product_id, sku, color_slug, color_name, color_code, thumbnail, images, stock_cache)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              variantId, p.id, v.sku, v.colorSlug, v.colorName,
              v.colorCode || '#FFFFFF', v.thumbnail || null,
              JSON.stringify(v.images || []), v.stockCache || 0,
            ]
          );

          // Insert sizes
          if (v.sizes) {
            for (const s of v.sizes) {
              await connection.execute(
                `INSERT INTO variant_sizes (id, variant_id, size_code, size_name, stock, sku, availability)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                  `${variantId}-${s.sizeCode}`, variantId, s.sizeCode,
                  s.sizeName, s.stockCache || 0, s.sku, s.availability || 'in_stock',
                ]
              );
            }
          }
        }
      }

      // Link to festival
      if (p.festival?.slug) {
        const [festivals] = await connection.execute('SELECT id FROM festivals WHERE slug = ?', [p.festival.slug]);
        if (festivals.length > 0) {
          await connection.execute(
            'INSERT IGNORE INTO product_festivals (product_id, festival_id) VALUES (?, ?)',
            [p.id, festivals[0].id]
          );
        }
      }

      // Link to category
      if (p.category?.slug) {
        const [categories] = await connection.execute('SELECT id FROM categories WHERE slug = ?', [p.category.slug]);
        if (categories.length > 0) {
          await connection.execute(
            'INSERT IGNORE INTO product_categories (product_id, category_id, is_primary) VALUES (?, ?, TRUE)',
            [p.id, categories[0].id]
          );
        }
      }

      imported++;
    } catch (err) {
      console.error(`[Migrate] Error importing product ${p.sku}: ${err.message}`);
    }
  }

  console.log(`[Migrate] Products seeded: ${imported} imported, ${skipped} skipped (already exist).`);
}

main().catch(err => {
  console.error('[Migrate] Fatal error:', err);
  process.exit(1);
});
