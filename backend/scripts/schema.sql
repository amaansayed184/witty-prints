-- ═══════════════════════════════════════════════════════════════════
-- Witty Prints — Aurora MySQL Schema
-- Run: mysql -h <proxy-endpoint> -u admin -p wittyprints < schema.sql
-- ═══════════════════════════════════════════════════════════════════

SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;

-- ── Users ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id              CHAR(36) PRIMARY KEY,
  cognito_sub     VARCHAR(128) UNIQUE NOT NULL,
  name            VARCHAR(255) NOT NULL,
  email           VARCHAR(255) UNIQUE NOT NULL,
  phone           VARCHAR(20),
  role            ENUM('customer','admin') DEFAULT 'customer',
  referral_code   VARCHAR(20) UNIQUE,
  referred_by     CHAR(36),
  avatar_url      VARCHAR(512),
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_referral_code (referral_code),
  FOREIGN KEY (referred_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Categories ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS categories (
  id              CHAR(36) PRIMARY KEY,
  slug            VARCHAR(128) UNIQUE NOT NULL,
  name            VARCHAR(255) NOT NULL,
  description     TEXT,
  parent_id       CHAR(36),
  image_url       VARCHAR(512),
  sort_order      INT DEFAULT 0,
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_slug (slug),
  INDEX idx_parent (parent_id),
  FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Festivals ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS festivals (
  id              CHAR(36) PRIMARY KEY,
  slug            VARCHAR(128) UNIQUE NOT NULL,
  name            VARCHAR(255) NOT NULL,
  description     TEXT,
  image_url       VARCHAR(512),
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Products ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
  id                VARCHAR(64) PRIMARY KEY,
  sku               VARCHAR(64) UNIQUE NOT NULL,
  slug              VARCHAR(255) UNIQUE NOT NULL,
  title             VARCHAR(512) NOT NULL,
  short_description TEXT,
  long_description  TEXT,
  status            ENUM('active','inactive','draft') DEFAULT 'active',
  featured          BOOLEAN DEFAULT FALSE,
  trending          BOOLEAN DEFAULT FALSE,
  gender            VARCHAR(20) DEFAULT 'unisex',
  age_group         VARCHAR(32) DEFAULT 'infant',
  brand             VARCHAR(128) DEFAULT 'Witty Prints',
  rating            DECIMAL(2,1) DEFAULT 5.0,
  reviews_count     INT DEFAULT 0,
  base_price        DECIMAL(10,2) NOT NULL,
  sale_price        DECIMAL(10,2),
  currency          VARCHAR(3) DEFAULT 'INR',
  total_stock       INT DEFAULT 0,
  availability      ENUM('in_stock','out_of_stock') DEFAULT 'in_stock',
  featured_image    VARCHAR(512),
  gallery_images    JSON,
  tags              JSON,
  personalization   JSON,
  size_chart_url    VARCHAR(512),
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_slug (slug),
  INDEX idx_sku (sku),
  INDEX idx_status (status),
  INDEX idx_featured (featured),
  INDEX idx_trending (trending),
  FULLTEXT INDEX idx_search (title, short_description, long_description)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Product Variants ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS product_variants (
  id              CHAR(36) PRIMARY KEY,
  product_id      VARCHAR(64) NOT NULL,
  sku             VARCHAR(64) UNIQUE NOT NULL,
  color_slug      VARCHAR(64) NOT NULL,
  color_name      VARCHAR(64) NOT NULL,
  color_code      VARCHAR(7) DEFAULT '#FFFFFF',
  thumbnail       VARCHAR(512),
  images          JSON,
  stock_cache     INT DEFAULT 0,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_product (product_id),
  INDEX idx_sku (sku),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Variant Sizes ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS variant_sizes (
  id              CHAR(36) PRIMARY KEY,
  variant_id      CHAR(36) NOT NULL,
  size_code       VARCHAR(16) NOT NULL,
  size_name       VARCHAR(64) NOT NULL,
  stock           INT DEFAULT 0,
  sku             VARCHAR(64) UNIQUE NOT NULL,
  price_override  DECIMAL(10,2),
  availability    ENUM('in_stock','out_of_stock') DEFAULT 'in_stock',
  INDEX idx_variant (variant_id),
  FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Product ↔ Category Junction ────────────────────────────────────
CREATE TABLE IF NOT EXISTS product_categories (
  product_id    VARCHAR(64) NOT NULL,
  category_id   CHAR(36) NOT NULL,
  is_primary    BOOLEAN DEFAULT FALSE,
  PRIMARY KEY (product_id, category_id),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Product ↔ Festival Junction ────────────────────────────────────
CREATE TABLE IF NOT EXISTS product_festivals (
  product_id    VARCHAR(64) NOT NULL,
  festival_id   CHAR(36) NOT NULL,
  PRIMARY KEY (product_id, festival_id),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (festival_id) REFERENCES festivals(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Orders ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id                  CHAR(36) PRIMARY KEY,
  order_number        VARCHAR(32) UNIQUE NOT NULL,
  user_id             CHAR(36) NOT NULL,
  status              ENUM('pending','paid','processing','shipped','delivered','cancelled','refunded') DEFAULT 'pending',
  subtotal            DECIMAL(10,2) NOT NULL,
  discount            DECIMAL(10,2) DEFAULT 0,
  shipping_cost       DECIMAL(10,2) DEFAULT 0,
  total               DECIMAL(10,2) NOT NULL,
  currency            VARCHAR(3) DEFAULT 'INR',
  payment_method      VARCHAR(32) DEFAULT 'razorpay',
  payment_ref         VARCHAR(128),
  razorpay_order_id   VARCHAR(128),
  razorpay_payment_id VARCHAR(128),
  coupon_id           CHAR(36),
  gift_card_deduction DECIMAL(10,2) DEFAULT 0,
  wallet_deduction    DECIMAL(10,2) DEFAULT 0,
  shipping_address    JSON,
  billing_address     JSON,
  order_notes         TEXT,
  created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user (user_id),
  INDEX idx_status (status),
  INDEX idx_order_number (order_number),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Order Items ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS order_items (
  id                    CHAR(36) PRIMARY KEY,
  order_id              CHAR(36) NOT NULL,
  product_id            VARCHAR(64) NOT NULL,
  variant_id            CHAR(36),
  size_name             VARCHAR(64),
  quantity              INT NOT NULL DEFAULT 1,
  unit_price            DECIMAL(10,2) NOT NULL,
  total_price           DECIMAL(10,2) NOT NULL,
  customisation_data    JSON,
  created_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_order (order_id),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Wallets ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS wallets (
  user_id           CHAR(36) PRIMARY KEY,
  balance           DECIMAL(10,2) DEFAULT 0,
  lifetime_earned   DECIMAL(10,2) DEFAULT 0,
  lifetime_spent    DECIMAL(10,2) DEFAULT 0,
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Wallet Transactions ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS wallet_transactions (
  id                CHAR(36) PRIMARY KEY,
  user_id           CHAR(36) NOT NULL,
  amount            DECIMAL(10,2) NOT NULL,
  type              ENUM('credit','debit') NOT NULL,
  reference_type    VARCHAR(32),
  reference_id      VARCHAR(64),
  description       VARCHAR(255),
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Referrals ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS referrals (
  id                  CHAR(36) PRIMARY KEY,
  referrer_user_id    CHAR(36) NOT NULL,
  referee_user_id     CHAR(36),
  status              ENUM('pending','credited','expired') DEFAULT 'pending',
  reward_amount       DECIMAL(10,2) DEFAULT 50,
  created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  credited_at         TIMESTAMP,
  INDEX idx_referrer (referrer_user_id),
  FOREIGN KEY (referrer_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (referee_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Gift Cards ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS gift_cards (
  id                CHAR(36) PRIMARY KEY,
  code_hash         VARCHAR(255) UNIQUE NOT NULL,
  code_plain        VARCHAR(16),
  value             DECIMAL(10,2) NOT NULL,
  remaining_balance DECIMAL(10,2) NOT NULL,
  status            ENUM('active','used','expired') DEFAULT 'active',
  expires_at        TIMESTAMP,
  created_by        CHAR(36),
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  redeemed_at       TIMESTAMP,
  INDEX idx_code (code_hash),
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Gift Card Redemptions ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS gift_card_redemptions (
  id              CHAR(36) PRIMARY KEY,
  gift_card_id    CHAR(36) NOT NULL,
  order_id        CHAR(36) NOT NULL,
  amount          DECIMAL(10,2) NOT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (gift_card_id) REFERENCES gift_cards(id) ON DELETE CASCADE,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Offers / Coupons ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS offers (
  id                CHAR(36) PRIMARY KEY,
  code              VARCHAR(64) UNIQUE NOT NULL,
  type              ENUM('percent','flat','free_shipping') NOT NULL,
  value             DECIMAL(10,2) NOT NULL,
  min_cart_value    DECIMAL(10,2) DEFAULT 0,
  max_discount      DECIMAL(10,2),
  usage_limit       INT,
  used_count        INT DEFAULT 0,
  valid_categories  JSON,
  valid_tiers       JSON,
  starts_at         TIMESTAMP,
  expires_at        TIMESTAMP,
  is_active         BOOLEAN DEFAULT TRUE,
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_code (code),
  INDEX idx_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Offer Usage ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS offer_usage (
  id              CHAR(36) PRIMARY KEY,
  offer_id        CHAR(36) NOT NULL,
  user_id         CHAR(36) NOT NULL,
  order_id        CHAR(36) NOT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (offer_id) REFERENCES offers(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Themes ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS themes (
  id          CHAR(36) PRIMARY KEY,
  name        VARCHAR(255) NOT NULL,
  slug        VARCHAR(128) UNIQUE NOT NULL,
  config      JSON,
  is_default  BOOLEAN DEFAULT FALSE,
  is_active   BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_slug (slug),
  INDEX idx_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Theme Assets ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS theme_assets (
  id          CHAR(36) PRIMARY KEY,
  theme_id    CHAR(36) NOT NULL,
  type        ENUM('banner','logo','background','icon') NOT NULL,
  url         VARCHAR(512) NOT NULL,
  sort_order  INT DEFAULT 0,
  FOREIGN KEY (theme_id) REFERENCES themes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Theme Schedules ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS theme_schedules (
  id          CHAR(36) PRIMARY KEY,
  theme_id    CHAR(36) NOT NULL,
  starts_at   TIMESTAMP NOT NULL,
  expires_at  TIMESTAMP NOT NULL,
  priority    INT DEFAULT 0,
  is_active   BOOLEAN DEFAULT FALSE,
  FOREIGN KEY (theme_id) REFERENCES themes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Translations ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS translations (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  locale      VARCHAR(10) NOT NULL,
  `key`       VARCHAR(255) NOT NULL,
  value       TEXT NOT NULL,
  scope       VARCHAR(64) DEFAULT 'general',
  UNIQUE KEY uk_locale_key (locale, `key`),
  INDEX idx_locale (locale)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── App Config ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS app_config (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  `key`       VARCHAR(128) UNIQUE NOT NULL,
  value       JSON,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Seed Default Theme ─────────────────────────────────────────────
INSERT IGNORE INTO themes (id, name, slug, config, is_default, is_active)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Default',
  'default',
  '{"colors":{"primary":"#5b3d8e","accent":"#e8a838","background":"#fafaf7","text":"#1e1b24"},"fonts":{"display":"Barlow","body":"Barlow"}}',
  TRUE,
  TRUE
);

-- ── Seed Festivals ─────────────────────────────────────────────────
INSERT IGNORE INTO festivals (id, slug, name) VALUES
  ('f0000001', 'relationship', 'Relationship'),
  ('f0000002', 'diwali', 'Diwali'),
  ('f0000003', 'ganesh-chaturthi', 'Ganesh Chaturthi'),
  ('f0000004', 'eid-al-fitr', 'Eid al-Fitr'),
  ('f0000005', 'mothers-day', 'Mother''s Day'),
  ('f0000006', 'navratri', 'Navratri'),
  ('f0000007', 'birthday', 'Birthday'),
  ('f0000008', 'raksha-bandhan', 'Raksha Bandhan');

-- ── Seed Categories ────────────────────────────────────────────────
INSERT IGNORE INTO categories (id, slug, name, sort_order) VALUES
  ('c0000001', 'onesie', 'Onesie', 1),
  ('c0000002', 'romper', 'Romper', 2),
  ('c0000003', 'sleep-suit', 'Sleep Suit', 3),
  ('c0000004', 'tshirt', 'T-Shirt', 4);

-- ═══════════════════════════════════════════════════════════════════
-- User Addresses & Wishlist
-- ═══════════════════════════════════════════════════════════════════

-- ── User Addresses ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_addresses (
  id              CHAR(36) PRIMARY KEY,
  user_id         CHAR(36) NOT NULL,
  label           VARCHAR(32) DEFAULT 'Home',
  first_name      VARCHAR(128) NOT NULL,
  last_name       VARCHAR(128) NOT NULL,
  phone           VARCHAR(20),
  address_line1   VARCHAR(512) NOT NULL,
  address_line2   VARCHAR(512),
  city            VARCHAR(128) NOT NULL,
  state           VARCHAR(128) NOT NULL,
  pincode         VARCHAR(10) NOT NULL,
  country         VARCHAR(64) DEFAULT 'India',
  is_default      BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Wishlist ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS wishlist (
  id          CHAR(36) PRIMARY KEY,
  user_id     CHAR(36) NOT NULL,
  product_id  VARCHAR(64) NOT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_user_product (user_id, product_id),
  INDEX idx_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
