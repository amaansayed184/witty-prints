# PROJECT PROPOSAL

# Witty Prints — Serverless E-Commerce Platform

**Prepared for:** Witty Prints  
**Technology Approach:** Serverless AWS Cloud-Native  
**Version:** 2.0  
**Status:** Proposed

---

## Table of Contents

1.  [Executive Summary](#1-executive-summary)
2.  [Technology Stack](#2-technology-stack)
3.  [System Architecture](#3-system-architecture)
4.  [Feature Breakdown & Timeline](#4-feature-breakdown--timeline)
5.  [Database Architecture](#5-database-architecture)
6.  [AWS Infrastructure & Pricing](#6-aws-infrastructure--pricing)
7.  [Cost Comparison: All Options](#7-cost-comparison-all-options)
8.  [Season-Based Theme System](#8-season-based-theme-system)
9.  [Future Mobile App Readiness](#9-future-mobile-app-readiness)
10. [What's Included vs Not Included](#10-whats-included-vs-not-included)
11. [Timeline Summary](#11-timeline-summary)
12. [Why This Approach](#12-why-this-approach)

---

## 1. Executive Summary

This proposal outlines the end-to-end development of a **serverless e-commerce platform** for Witty Prints — a custom print business specializing in personalized baby and kids apparel. The platform runs entirely on AWS serverless infrastructure: **zero servers to manage, auto-scaling to handle festival traffic spikes, and pay-per-use pricing** that grows only when your business grows.

### What Makes This Different From The Original Proposal

| Original Proposal (Laravel + VPS) | This Proposal (Serverless AWS) |
|---|---|
| PHP Laravel on a Linux VPS | Node.js + AWS Lambda (no servers) |
| MySQL on a fixed-size VPS | Aurora Serverless v2 (auto-scaling, auto-pause) |
| Pay for VPS 24/7 whether used or not | Pay only when requests come in |
| Manual scaling for traffic spikes | Auto-scales instantly |
| SSL/HTTPS manual setup | Built-in via CloudFront + ACM |
| Separate DevOps work required | Infrastructure as Code (AWS CDK) |
| ~$20-50/mo VPS + whatever you can squeeze out of it | ~$35-185/mo, scales predictably |

### Why Serverless For Witty Prints

Your business has **seasonal traffic patterns** — Diwali, Raksha Bandhan, Mother's Day, and other festivals create massive spikes followed by quiet periods. Serverless handles this perfectly:

- **During Navratri/Diwali season** (Oct-Nov): Auto-scales to handle 50× traffic
- **During off-season**: Aurora auto-pauses, Lambda costs near-zero
- **You pay for what you use** — not for idle capacity sized for peak traffic

---

## 2. Technology Stack

```
┌──────────────────────────────────────────────────────────────┐
│                    FRONTEND LAYER                             │
│                                                              │
│  React 19 + Vite          Single-page application            │
│  Tailwind CSS v4          Utility-first responsive styling   │
│  Zustand                  Lightweight state management        │
│  GSAP                     Scroll & entrance animations        │
│  Lucide React             Consistent icon system              │
│  Swiper                   Touch-enabled product carousels     │
│  React Hook Form          Checkout/account form validation    │
│  React Router v7          Client-side routing with lazy loads │
├──────────────────────────────────────────────────────────────┤
│                    API LAYER                                  │
│                                                              │
│  AWS Lambda + Node.js     Stateless API compute               │
│  Express.js (via Lambda   Familiar framework, runs serverless │
│    Web Adapter)                                               │
│  Zod                      Schema validation at Lambda edge    │
│  Prisma ORM               Type-safe database access           │
├──────────────────────────────────────────────────────────────┤
│                    INFRASTRUCTURE LAYER                        │
│                                                              │
│  API Gateway HTTP API     RESTful API routing + throttling    │
│  Aurora Serverless v2     Primary DB (MySQL-compatible)       │
│  DynamoDB                 Carts, sessions, counters (on-demand)│
│  RDS Proxy                Lambda → DB connection pooling      │
│  S3 + CloudFront          Image storage + global CDN          │
│  Cognito                  User authentication (email + social) │
│  SES                      Transactional emails                 │
│  AWS CDK (TypeScript)     Infrastructure as Code              │
├──────────────────────────────────────────────────────────────┤
│                    THIRD-PARTY SERVICES                        │
│                                                              │
│  Razorpay                 Payment gateway (UPI, cards, wallets)│
│  CloudFront + S3          Product image delivery              │
└──────────────────────────────────────────────────────────────┘
```

### Why Not Laravel?

The original proposal recommended Laravel on a VPS. Here's why the serverless Node.js path is better for Witty Prints:

| Concern | Laravel on VPS | Node.js on Lambda |
|---|---|---|
| **Cold start** | N/A (always running) | ~100-200ms (negligible vs page render time) |
| **Scaling for Diwali** | Manual — add more server capacity | Automatic — Lambda handles 1000s concurrent |
| **Cost during quiet months** | Full VPS cost (~$30-50/mo) | Near-zero (~$2/mo when paused) |
| **PHP developers** | Easier to find | Node.js also very common |
| **Admin panel** | Laravel has scaffolding | React admin panel — same design system = consistent UX |
| **Infrastructure** | Must configure + secure server | AWS manages everything |
| **Language** | PHP | JavaScript/TypeScript — reuse types across frontend and backend |

---

## 3. System Architecture

```
                                ┌───────────────┐
                                │   Razorpay     │
                                │   (Payments)   │
                                └───────┬───────┘
                                        │ Webhooks
                                        ▼
┌────────┐    ┌──────────┐    ┌──────────────────┐    ┌─────────────────┐
│        │    │          │    │                  │    │                 │
│ User   │───▶│CloudFront│───▶│ API Gateway (HTTP)│───▶│ Lambda          │
│Browser │    │   CDN    │    │   /api/v1/*       │    │ (Express via    │
│        │    │          │    │                  │    │  Web Adapter)   │
└────────┘    └──────────┘    └──────────────────┘    └────────┬────────┘
       │               │                                       │
       │               │                                       │
       ▼               ▼                                       ▼
┌──────────────┐ ┌──────────────┐                    ┌─────────────────┐
│ S3 (Static   │ │ S3 (Product  │                    │  RDS Proxy      │
│   Site -     │ │   Images +   │                    │  (Connection    │
│   React SPA) │ │   Uploads)   │                    │   Pooling)      │
└──────────────┘ └──────────────┘                    └────────┬────────┘
                                                              │
                                                              ▼
                                                    ┌─────────────────────┐
                                                    │                     │
       ┌───────────────────────────────────────────▶│ Aurora Serverless   │
       │                                            │  v2 (MySQL)         │
       │                                            │  Products, Orders,  │
       │                                            │  Users, Wallets,    │
       │                                            │  Referrals, Themes  │
       │                                            │  Coupons, Gift Cards│
       │                                            └─────────────────────┘
       │
       │    ┌──────────────────────────────────────┐
       │    │  DynamoDB (On-Demand)                 │
       └───▶│  • Shopping Carts (TTL auto-expire)   │
            │  • Rate limiting counters              │
            │  • Razorpay webhook dedup              │
            │  • "1200+ sold this week" counters     │
            └──────────────────────────────────────┘

Auth: Cognito User Pool ──── JWT tokens ──── Lambda Authorizer ──── API Gateway
Email: SES ──── Order confirmation, shipping updates, password resets
```

### Data Flow For A Typical Purchase

```
1. Customer browses products
   └── CloudFront serves React app from S3
   └── React calls GET /api/v1/products → Lambda → Aurora (cached in Lambda at startup)

2. Customer customizes product (baby name + photo)
   └── Image uploaded directly to S3 via presigned URL (never touches Lambda)
   └── Text + variant selections stored in local Zustand cart state

3. Checkout
   └── Applies coupon → Lambda validates against Aurora
   └── Redeems gift card → Lambda checks balance in Aurora
   └── Applies wallet points → Lambda deducts from Aurora
   └── Creates pending order in Aurora
   └── Opens Razorpay checkout modal in browser

4. Payment confirmed
   └── Razorpay sends webhook → Lambda (dedup via DynamoDB TTL)
   └── Order marked PAID
   └── Wallet credits earned (configurable points per ₹)
   └── Email sent via SES (order confirmation)
   └── Admin notified of new order with customization JSON

5. Admin processes order
   └── Views full customization data in admin panel
   └── Updates order status → triggers SES email to customer
```

---

## 4. Feature Breakdown & Timeline

### Phase 1 — Foundation (Week 1-2)

| Feature | Details | Delivery |
|---|---|---|
| **AWS CDK Infrastructure** | Aurora Serverless, RDS Proxy, Cognito, S3, CloudFront, Lambda, API Gateway, SES | Code —
Ready to deploy |
| **Database Schema** | All tables: users, products, products_variants, categories, orders, order_items, customisation_data, offers, gift_cards, wallet_transactions, referrals, languages, themes, theme_assets, theme_schedules, app_configurations | Schema +
Migration scripts |
| **CI/CD Pipeline** | GitHub → CodePipeline → Lambda + S3 deployment via CDK | Auto-deploy on push |

### Phase 2 — Customer API (Week 2-4)

| Feature | Details | Delivery |
|---|---|---|
| **Product API** | List with filtering (festival, category, search), sorting (price, newest, name), pagination | Working endpoint |
| **Product Detail** | Single product by slug or ID with full variation data | Working endpoint |
| **Category Navigation** | Fetch categories, sub-categories, product counts | Working endpoint |
| **Authentication** | Register, login, forgot password, refresh tokens via Cognito | Working auth flow |
| **Cart API** | Add, update, remove items — persisted in DynamoDB with TTL | Working endpoint |
| **Image Upload** | Presigned S3 URLs for customer customization images | Working upload |
| **Razorpay Integration** | Create orders, verify payments, webhook handling with idempotency | Live payment flow |
| **Order Placement** | Create order with items, customization JSON, coupon/wallet/gift card application, stock deduction | Working endpoint |
| **Order History** | Customer can view past orders with customization details | Working endpoint |

### Phase 3 — Customer Frontend (Week 3-5)

*Note: ~70% of the frontend is already built. This phase connects it to the live API and fills remaining gaps.*

| Feature | Details | Delivery |
|---|---|---|
| **Product Pages** | Already built — connect to live API instead of mock data | Done |
| **Product Detail with Customization** | Already built: color swatches, size selector, baby name input, photo upload — connect to live S3 uploads | Done |
| **Cart** | Already built — connect to DynamoDB cart API | Done |
| **Checkout** | Already built — integrate Razorpay payment modal | Done |
| **Login/Register** | Replace mock auth with Cognito login flow | Done |
| **Wallet UI** | Already built in dashboard — connect to live wallet API | Done |
| **Gift Card UI** | Already has input field at checkout — connect to live validation | Done |
| **Coupon UI** | Already has coupon input at checkout — connect to live validation | Done |
| **Order Confirmation** | Already has success page — connect to live order data | Done |
| **Account Pages** | 7 sub-pages already built — connect to live data | Done |
| **Newsletter Signup** | SES-based email capture | Done |

### Phase 4 — Admin Panel (Week 4-7)

| Feature | Details | Delivery |
|---|---|---|
| **Product Management** | CRUD for products, images (S3 upload), descriptions, pricing, variants | Working admin |
| **Category Management** | Create/manage categories and sub-categories | Working admin |
| **Order Management** | View orders with customization JSON, update status | Working admin |
| **User Management** | View users, manage roles (admin/customer) | Working admin |
| **Coupon Engine** | Create with rules: min cart, valid categories, user tier, usage limits, expiry | Working admin |
| **Gift Card Generator** | Bulk generate codes with value + expiry, track usage | Working admin |
| **Rewards Rules** | Configure points-per-₹, referral bonus amounts | Working admin |
| **Dashboard** | Sales chart (monthly), top products, order funnel, conversion | Live dashboard |
| **Theme Manager** | Create, schedule, preview, activate/deactivate themes | Working admin |

### Phase 5 — Rewards, Wallet & Referrals (Week 6-7)

| Feature | Details | Delivery |
|---|---|---|
| **Wallet Engine** | Earn points on purchase (configurable rate), deduct at checkout, transaction history | Working system |
| **Referral System** | Unique referral code per user, reward both referrer + referee on first order, anti-gaming logic (IP check, email domain check) | Working system |
| **Gift Card System** | Generate codes, redeem at checkout, partial redemption, balance tracking, expiry enforcement | Working system |
| **Coupon Engine** | Percentage/flat discounts, min cart value, valid categories, user-specific coupons, stacking rules | Working system |

### Phase 6 — Season-Based Themes (Week 7)

| Feature | Details | Delivery |
|---|---|---|
| **Theme Schema** | Name, slug, is_default, is_active fields in themes table | Database model |
| **Theme Assets** | Banners, colors (primary, accent, background), typography overrides, background elements, icons | Storage model |
| **Theme Scheduler** | Start date, end date, priority. Scheduled Lambda checks every hour and activates/expires themes | Auto-activation |
| **Frontend Consumer** | Fetch GET /themes/active on load, apply CSS custom properties dynamically | Dynamic theming |
| **Admin Theme Manager** | Create, preview, schedule, activate/deactivate — drag-and-drop calendar view | Working admin |

### Phase 7 — Multi-Language (Week 7-8)

| Feature | Details | Delivery |
|---|---|---|
| **Translation Table** | locale_key, scope, original_text, translated_text — stored in Aurora | Database |
| **Translation API** | GET /translations/{locale} → returns all translations as flat key-value map | Working endpoint |
| **Frontend i18n** | Detect browser language → fetch translations → Zustand store → apply via React context | Dynamic switching |
| **Language Picker** | Dropdown in footer/topbar to switch language | Done |
| **Minimum Languages** | English + Hindi (at proposal), extensible to any language at any time | Ready for more |

### Phase 8 — Testing, Documentation & Handover (Week 8)

| Feature | Details | Delivery |
|---|---|---|
| **Integration Tests** | 35+ tests covering all API endpoints, error paths, edge cases | Passing suite |
| **API Documentation** | OpenAPI 3.1 spec auto-generated from Zod schemas, hosted on /api/docs | Live docs |
| **Deployment Guide** | Step-by-step for initial deploy, updates, monitoring | Document |
| **Admin Training** | Walk-through of all admin features | Session |
| **Source Code Handover** | Full GitHub repository with CDK code, backend, frontend | Repository |

---

## 5. Database Architecture

### Why Two Databases

```
PRIMARY:  Aurora Serverless v2 (MySQL-compatible)
          ───────────────────────────────────────
          • All core business data
          • ACID transactions for orders + payments + wallet
          • Fulltext search on products (MATCH AGAINST)
          • SQL aggregations for admin analytics
          • JOINs for orders → items → customization
          • Foreign key integrity

SECONDARY: DynamoDB (On-Demand)
           ─────────────────────
           • Customer shopping carts (session-based, TTL auto-expire)
           • Rate limiting counters (atomic ADD)
           • Webhook idempotency keys (TTL-based cleanup)
           • "1,200+ sold this week" real-time counters
           • Cache for frequently-read config (themes, translations)
```

### Aurora Tables

```
┌─────────────────────────────────────────────────────────────────┐
│                          Aurora (MySQL)                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  users          │ id, name, email (unique), phone, password_hash │
│                 │ location_data (JSON), referral_code (unique),  │
│                 › role (customer/admin), created_at               │
│                                                                  │
│  products       │ id, sku (unique), slug (unique), title,        │
│                 │ short_description, long_description, status     │
│                 │ (active/inactive), featured (bool), trending    │
│                 › (bool), fulltext INDEX on (title, description)  │
│                                                                  │
│  categories     │ id, slug (unique), name, parent_id (nullable), │
│                 │ image_url, sort_order                           │
│                                                                  │
│  product_categories│ product_id, category_id, is_primary (bool)   │
│                                                                  │
│  product_variants │ id, product_id, color_slug, color_name,      │
│                   │ color_code, sku, stock, price_adjustment,     │
│                   │ images (JSON array), thumbnail               │
│                                                                  │
│  variant_sizes  │ id, variant_id, size_name, stock, sku          │
│                                                                  │
│  festivals      │ id, slug (unique), name, is_active             │
│                                                                  │
│  product_festivals│ product_id, festival_id                      │
│                                                                  │
│  orders         │ id, user_id, total, subtotal, discount,        │
│                 │ shipping_cost, status, payment_ref,             │
│                 │ shipping_address (JSON), coupon_id,             │
│                 │ gift_card_deduction, wallet_deduction,          │
│                 │ created_at, updated_at                          │
│                                                                  │
│  order_items    │ id, order_id, product_id, variant_id,          │
│                 │ size_name, quantity, unit_price,                │
│                 │ customisation_data (JSON) ← image URL, text,     │
│                 │   color, size                                    │
│                                                                  │
│  wallets        │ user_id (PK), balance, lifetime_earned          │
│                                                                  │
│  wallet_transactions │ id, user_id, amount, type (credit/debit),  │
│                      │ reference_type (order/referral/admin),     │
│                      │ reference_id, created_at                   │
│                                                                  │
│  referrals      │ id, referrer_user_id, referee_user_id,         │
│                 │ status (pending/credited/expired), reward_amount│
│                                                                  │
│  gift_cards     │ id, code (unique, bcrypt-hashed), value,       │
│                 │ remaining_balance, expires_at, status,           │
│                 › created_by (admin user_id)                       │
│                                                                  │
│  gift_card_redemptions│ id, gift_card_id, order_id, amount       │
│                                                                  │
│  offers         │ id, code (unique), type (percent/flat/free_shipping),│
│                 │ value, min_cart_value, max_discount,            │
│                 › usage_limit, used_count, valid_categories (JSON),│
│                 │ valid_tiers (JSON), starts_at, expires_at,       │
│                 │ is_active                                        │
│                                                                  │
│  offer_usage    │ id, offer_id, user_id, order_id, created_at    │
│                                                                  │
│  themes         │ id, name, slug (unique), is_default, is_active │
│                 │ config (JSON): colors, fonts, layout overrides   │
│                                                                  │
│  theme_assets   │ id, theme_id, type (banner/logo/background),    │
│                 │ url, sort_order                                 │
│                                                                  │
│  theme_schedules│ id, theme_id, starts_at, expires_at, priority  │
│                                                                  │
│  translations   │ id, locale (e.g. 'en', 'hi'), key (string),     │
│                 │ value (text), scope (product/checkout/theme/…)   │
│                                                                  │
│  app_config     │ id, key (unique), value (JSON), updated_at      │
│                 │ — reusable settings for future mobile app       │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### DynamoDB Tables

```
┌─────────────────────────────────────────────────────────────────┐
│                      DynamoDB (On-Demand)                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  carts          │ PK: session_id or user_id                     │
│                 │ TTL: 7 days auto-expire                        │
│                 │ Attributes: items[], updated_at                │
│                                                                  │
│  rate_limits    │ PK: ip#endpoint                                │
│                 │ Attributes: count, window_start                │
│                 │ Atomic ADD for increment                       │
│                                                                  │
│  webhook_dedup  │ PK: razorpay_event_id                         │
│                 │ TTL: 24 hours                                  │
│                 │ Used to ensure exactly-once payment webhook     │
│                                                                  │
│  counters       │ PK: counter_name (e.g. "weekly_sales_count")  │
│                 │ Atomic ADD via UpdateItem                     │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 6. AWS Infrastructure & Pricing

### Architecture Overview (What Each Service Does)

```
Service                    Monthly (Min)    What It Handles
─────────────────────────────────────────────────────────────────────
Aurora Serverless v2        $43.20           Primary database
  (0.5 ACU minimum)                          Products, orders, users,
                                             wallets, themes, coupons

RDS Proxy                   $10.80           Connection pooling
                                             (MANDATORY for Lambda → Aurora)

Lambda (Node.js)            ~$1-5            All API compute
  (512MB, 200ms avg)                         Serverless functions

API Gateway HTTP API        ~$1-3            API routing, throttling, auth

CloudFront CDN              ~$3-10           Global image delivery
                                             + React SPA hosting

S3 Standard                 ~$1              Image storage (1.3GB)
                                             + static site hosting

Cognito User Pools          $0               Auth (50K MAU free tier)

DynamoDB On-Demand          ~$3              Carts, rate limits, counters

SES Email                   $0               Transactional emails
                                             (62K/month from EC2 free,
                                              ~100/month needed here)

Route53 + Domain            ~$1              DNS (if transferring)

─────────────────────────────────────────────────────────────────────
TOTAL                       ~$63-77/mo
```

### Detailed Cost Breakdown By Traffic Level

#### Scenario A: Early Stage (0-6 months)
*~50 visitors/day, ~500 API requests/day*

| Service | Configuration | $/month |
|---|---|---|
| **Aurora Serverless v2** | 0.5 ACU minimum + auto-pause after 5min idle | $43.20 |
| *Auto-pause savings* | Paused ~80% of time → effective cost | **~$20** |
| **RDS Proxy** | Required for Lambda connectivity | $10.80 |
| **Lambda** | 15K req/mo × 0.1 GB-s = 1,500 GB-s (under free tier) | $0 |
| **API Gateway HTTP** | 15K req/mo (under 300M free tier... actually no free tier) | $0.02 |
| **CloudFront** | 60K image serves/mo ≈ 3GB (under 1TB free tier) | $0 |
| **S3** | 1.3GB storage + negligible requests | $0.05 |
| **DynamoDB** | Cart + rate limiting + webhooks (~50K reads, 5K writes) | $0.02 |
| **Cognito** | Under 50K MAU | $0 |
| **SES** | ~100 emails/mo | $0 |
| **Total (without auto-pause)** | | **~$54/mo** |
| **Total (with auto-pause)** | | **~$31/mo** |

#### Scenario B: Growing Stage (6-18 months)
*~500 visitors/day, ~5,000 API requests/day*

| Service | Configuration | $/month |
|---|---|---|
| **Aurora Serverless v2** | 0.5-1 ACU (may scale up during busy hours) | $43-86 |
| **RDS Proxy** | | $10.80 |
| **Lambda** | 150K req/mo × 0.1 GB-s = 15K GB-s (free tier covers 400K) | $0.03 |
| **API Gateway HTTP** | 150K req/mo | $0.15 |
| **CloudFront** | 450K serves/mo ≈ 20GB (still under 1TB free tier) | $0 |
| **S3** | | $0.10 |
| **DynamoDB** | | $0.50 |
| **Cognito** | | $0 |
| **SES** | | $0 |
| **Total** | | **~$55-98/mo** |

#### Scenario C: Festival Peak / Growth Success
*~5,000 visitors/day, ~50,000 API requests/day (Diwali / Raksha Bandhan)*

| Service | Configuration | $/month |
|---|---|---|
| **Aurora Serverless v2** | 2-4 ACU during peak (auto-scaled) | $86-172 |
| **RDS Proxy** | | $10.80 |
| **Lambda** | 1.5M req/mo × 0.1 GB-s = 150K GB-s (under free tier!) | $0.30 |
| **API Gateway HTTP** | 1.5M req/mo | $1.50 |
| **CloudFront** | 4.5M serves/mo ≈ 200GB ($0.085/GB over 1TB free) | $5.50 |
| **S3** | | $0.50 |
| **DynamoDB** | | $3-5 |
| **Cognito** | | $0 |
| **SES** | ~500 emails/mo (confirmation + shipping) | $0.05 |
| **Total** | | **~$108-195/mo** |

**Key Insight:** Even at 5,000 visitors/day (a highly successful Indian e-commerce store), your AWS bill stays under **$200/month** — and it scales DOWN to **~$31/month** during quiet months. No minimum commitments, no reserved instances, no surprising bills.

---

### One-Time Setup Costs

| Item | Cost |
|---|---|
| Domain registration (if new) | ~$10-15/year |
| SSL Certificate | $0 (ACM managed, automatic renewal) |
| Razorpay account setup | $0 (processing fees per transaction) |
| AWS Account setup | $0 |
| **Total one-time** | **~$10-15** |

### Ongoing Third-Party Costs

| Service | Cost |
|---|---|
| Domain renewal (yearly) | ~$10-15/year |
| Razorpay fees | ~2% per transaction (standard Indian payment gateway) |
| **Total mandatory ongoing** | **~$1-2/mo + payment processing fees** |

---

## 7. Cost Comparison: All Options

### Monthly Cost By Architecture

```
│                     │ $25               $50               $75               $100              $125              $150              $175              $200
├─────────────────────┼──────────────────┼──────────────────┼──────────────────┼──────────────────┼──────────────────┼──────────────────┼──────────────────┼──────────────────
│                     │                  │                  │                  │                  │                  │                  │                  │
│  A. DynamoDB only   │ ████████████████ │                  │                  │                  │                  │                  │                  │
│                     │ $26 (early)      │                  │                  │                  │                  │                  │                  │
│                     │                  │                  │                  │                  │                  │                  │                  │
│  B. Aurora only     │ ███████████████████████████████████ │                  │                  │                  │                  │                  │
│                     │ $56 (early)      │                  │                  │                  │                  │                  │                  │
│                     │                  │                  │                  │                  │                  │                  │                  │
│  C. RDS (cheapest)  │ ████████████████ │                  │                  │                  │                  │                  │                  │
│                     │ $27 (early)      │                  │                  │                  │                  │                  │                  │
│                     │                  │                  │                  │                  │                  │                  │                  │
│  D. Aurora + DDB    │ ██████████████████████████████████████████ │          │                  │                  │                  │                  │
│   ★ RECOMMENDED ★   │ $59 (early)      │                  │                  │                  │                  │                  │                  │
│                     │                  │                  │                  │                  │                  │                  │                  │
│  E. Full stack      │ ████████████████████████████████████████████████████████ │                  │                  │                  │
│                     │ $72 (early)      │                  │                  │                  │                  │                  │                  │
│                     │                  │                  │                  │                  │                  │                  │                  │
├─────────────────────┼──────────────────┼──────────────────┼──────────────────┼──────────────────┼──────────────────┼──────────────────┼──────────────────┼──────────────────
│  ★ With auto-pause ★│ ████████████████ │                  │                  │                  │                  │                  │                  │
│                     │ $31/mo effective │                  │                  │                  │                  │                  │                  │
│                     │ (early stage)    │                  │                  │                  │                  │                  │                  │
```

### Recommendation: Option D — Hybrid Aurora + DynamoDB

**Why this is the right choice:**

| Reason | Explanation |
|---|---|
| **Fastest development** | SQL for 90% of queries, DynamoDB only for high-throughput niche use cases |
| **ACID compliance** | Orders + wallet + gift cards in one atomic transaction — critical for e-commerce |
| **Fulltext search** | Built-in MySQL FULLTEXT index — no OpenSearch complexity |
| **Admin analytics** | GROUP BY + aggregation — one query gives you any report |
| **Auto-scaling** | Aurora scales up for Diwali, scales down for off-season |
| **Cost-effective** | ~$31/mo with auto-pause early on, scales predictably to ~$190/mo at 5K visitors/day |
| **Future app-ready** | Same API works for website and mobile app |

---

## 8. Season-Based Theme System

### How It Works

```
┌─────────────────────────────────────────────────────────────────────┐
│                                                                      │
│  Admin creates theme in dashboard:                                    │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │ Name:     "Diwali 2026"                                      │    │
│  │ Colors:   Primary #FF6B35, Accent #FFD700, Background #1A1A2E│    │
│  │ Banners:  [diwali-hero.webp, diwali-offer-banner.webp]       │    │
│  │ Start:    2026-10-15 00:00                                   │    │
│  │ End:      2026-11-05 00:00                                   │    │
│  │ Products:  Link specific festival collection                  │    │
│  │ Priority:  1 (higher = wins conflicts)                       │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                                                                      │
│       ▼                                                              │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │  Scheduled Lambda runs every hour, checks:                    │    │
│  │  "Is it Oct 15 yet? Activate Diwali theme."                 │    │
│  │  "Is it Nov 5 yet? Expire Diwali, fall back to default."    │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                                                                      │
│       ▼                                                              │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │  Frontend fetches GET /themes/active on every page load      │    │
│  │                                                               │    │
│  │  {                                                            │    │
│  │    colors: { primary: "#FF6B35", accent: "#FFD700" },        │    │
│  │    banners: [ { url: "...", type: "hero" } ],                │    │
│  │    assets: [ ... ]                                            │    │
│  │  }                                                            │    │
│  │                                                               │    │
│  │  → Applied as CSS custom properties: --color-primary: #FF6B35  │    │
│  │  → React components read from CSS vars — theme change is       │    │
│  │    instant, no page reload                                      │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                                                                      │
│  DATA SAFETY GUARANTEE:                                              │
│  Themes only affect:  Homepage banners, colors, font styles,         │
│                       featured collections, offer callouts           │
│  Themes NEVER touch:  Products, orders, users, payments, carts      │
│  Result:              Switch theme 100× a day — zero data risk      │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

### Current Festivals Supported (Extensible)

| Festival | Season | Auto-Schedule Ready |
|---|---|---|
| Relationship (year-round) | Always | ✅ Default theme |
| Diwali | Oct-Nov | ✅ |
| Raksha Bandhan | Aug | ✅ |
| Navratri | Sep-Oct | ✅ |
| Eid al-Fitr | Variable | ✅ |
| Mother's Day | May | ✅ |
| Ganesh Chaturthi | Aug-Sep | ✅ |
| Birthday (year-round) | Always | ✅ |
| Christmas | Dec | ✅ Addable |
| Independence Day | Aug 15 | ✅ Addable |
| + Any future festival | — | ✅ Admin creates in 5 min |

---

## 9. Future Mobile App Readiness

This is a core requirement from the original proposal — the platform built today must be **reusable by a mobile app** without rebuilding the entire backend. Here's exactly how this is achieved:

### 9.1 API-First Architecture

Every feature is exposed through **versioned REST APIs** with OpenAPI 3.1 documentation. A future mobile app connects to the SAME endpoints:

```
GET  /api/v1/products              → Product listing for mobile
GET  /api/v1/products/{slug}       → Product detail for mobile
POST /api/v1/checkout/place        → Checkout from mobile
GET  /api/v1/wallet                → Wallet balance in mobile
POST /api/v1/gift-cards/redeem     → Gift card in mobile
GET  /api/v1/themes/active         → Theme colors for mobile UI
```

**No new backend needed. Zero redevelopment.**

### 9.2 Design System (Reusable by Mobile)

Every frontend component follows a documented design system:

| Token | Value | Mobile Usage |
|---|---|---|
| `--color-primary` | `#5b3d8e` | Purple brand color — mobile app uses same |
| `--font-sans` | Inter | Same font family in mobile |
| `--radius-card` | 16px | Same border radius in mobile components |
| `--spacing-grid` | 16px | Same grid spacing in mobile layouts |
| Icon set | Lucide icons | Same icon set available for React Native |

A mobile developer reads the component specifications from `shared/components/` and implements matching native components — visual consistency guaranteed.

### 9.3 Business Rules in Backend

**NOT in frontend code:**

| Rule | Location |
|---|---|
| Reward points calculation (points per ₹) | Lambda (wallet service) |
| Coupon stacking rules | Lambda (coupon validation) |
| Wallet redemption limits (max % of order) | Lambda (checkout service) |
| Referral reward timing (credited after first order) | Lambda (referral service) |
| Free shipping threshold | Lambda (shipping calculation) |
| Festival discount logic | Lambda + Aurora query |

The mobile app calls the same Lambda functions — **business rules can't diverge** between web and mobile.

### 9.4 Shared State Shape

| Web (Zustand Store) | Mobile (App Store) | Same? |
|---|---|---|
| `{ cartItems, total, itemCount }` | Same structure from API | ✅ |
| `{ user, token, isLoggedIn }` | Same Cognito JWT tokens | ✅ |
| `{ points, transactions }` | Same wallet API response | ✅ |
| `{ theme_colors, banners }` | Same theme API response | ✅ |

### 9.5 What The Mobile App Team Gets

When mobile development starts, they inherit:

- **Complete, documented REST API** — every endpoint listed at `/api/docs`
- **Same authentication** — Cognito user pool works with mobile SDKs
- **Same image pipeline** — S3 presigned URLs work on any platform
- **Same payment flow** — Razorpay has React Native SDK
- **Same data models** — already designed for order/customization/wallet
- **Same business logic** — rewards, coupons, shipping — all server-side
- **Frontend as reference** — they see exactly how every feature works

**The mobile team only builds:** native UI screens, push notifications, camera integration for photo upload. The entire backend is ready.

---

## 10. What's Included vs Not Included

### ✅ Included In This Proposal

| Category | Included |
|---|---|
| **Customer Website** | Full React SPA — product browsing, customization, cart, checkout, orders, account, wallet |
| **Admin Panel** | Product/category/order/user management, coupon/reward/gift card admin, theme manager, analytics dashboard |
| **Product Customization** | Baby name text input, photo upload to S3, color/size variant selection — stored as structured JSON per order item |
| **Razorpay Payments** | Full integration — UPI, cards, net banking, wallets. Webhook handling with idempotency |
| **Wallet / Rewards** | Earn points on purchase, redeem at checkout, full transaction history, admin adjustable |
| **Referral System** | Unique codes, referrer + referee rewards, anti-gaming logic |
| **Gift Cards** | Admin generation, code redemption at checkout, partial balance, expiry |
| **Coupon Engine** | Percentage/flat, min cart, valid categories, usage limits, user tiers, stacking rules |
| **Multi-Language** | English + Hindi minimum, admin-addable languages, browser auto-detect |
| **Season-Based Themes** | Database-driven, scheduled activation/expiry, banners + colors, zero data risk |
| **AWS Serverless Infrastructure** | All infrastructure as CDK code — deploy with one command |
| **CI/CD Pipeline** | GitHub → auto-deploy on push |
| **API Documentation** | OpenAPI 3.1 spec, hosted at /api/docs |
| **Future App Readiness** | All APIs reusable by mobile app |
| **Deployment & Handover** | Full source + deployment guide + admin walkthrough |

### ❌ Not Included

| Category | Not Included | Alternative |
|---|---|---|
| **Live design preview** | Real-time product mockup with image overlay | Out of scope. Customization data visible in admin panel for manual processing |
| **Mobile app development** | iOS / Android app | Future phase. Backend is ready when you are |
| **Domain registration** | wittyprints.com etc. | Client to arrange (~$10-15/yr at GoDaddy/Namecheap) |
| **SSL Certificate** | | $0 — AWS ACM provides + auto-renews |
| **Razorpay account** | Merchant account setup | Client to register (requires business docs) |
| **Content creation** | Product descriptions, photography, marketing copy | Client to provide; developer uploads and organizes |
| **SEO / Digital marketing** | Google Ads, SEO optimization, social media | Out of scope |
| **Product data entry** | Initial product upload from client's source files | Included — developer uploads provided content |
| **Stock photography** | Professional product photos | Client supplies product images |

---

## 11. Timeline Summary

```
Week       1    2    3    4    5    6    7    8
           │    │    │    │    │    │    │    │
Phase 0    ████ ████
  Infra + Schema

Phase 1         ████ ████ ████
  Customer API (all endpoints)

Phase 2              ████ ████ ████
  Frontend Connection (reuse existing)

Phase 3                   ████ ████ ████ ████
  Admin Panel (full CRUD + dashboard)

Phase 4                        ████ ████
  Rewards, Wallet, Gift Cards

Phase 5                             ████
  Season-Based Themes

Phase 6                                  ████
  Multi-Language

Phase 7                                       ████
  Testing, Docs, Handover

           │    │    │    │    │    │    │    │
Milestones:
  Wk 2  → Database running, 84 products loaded, CDK deploying
  Wk 4  → All customer-facing API endpoints working
  Wk 5  → Full customer website live (frontend connected to API)
  Wk 7  → Admin panel + rewards + themes working
  Wk 8  → Complete platform delivered + deployed
```

### Key Milestones

| Week | Deliverable | Status |
|---|---|---|
| End of Week 2 | Aurora Serverless running with full schema. Products imported. CDK pipeline deploying | 🔜 |
| End of Week 4 | All product/checkout/auth API endpoints working + tested | 🔜 |
| End of Week 5 | Full customer website live — browse, customize, cart, checkout, pay | 🔜 |
| End of Week 7 | Admin panel live — manage products, orders, coupons, themes, rewards | 🔜 |
| End of Week 8 | Complete platform delivered, deployed, documented, handed over | 🎉 |

---

## 12. Why This Approach

### Compared To The Original Proposal (Laravel + VPS)

```
Original Proposal              This Proposal
──────────────────────────────────────────────────────────
Tech:    PHP Laravel           Node.js + TypeScript
Server:  VPS ($20-50/mo)       Serverless (zero servers)
DB:      MySQL on VPS          Aurora Serverless v2 (auto-scale)
Auth:    Sanctum/JWT           Cognito (managed)
Media:   AWS S3 / Cloudinary   S3 + CloudFront CDN
Deploy:  Manual FTP/SSH        CDK → auto-deploy on git push
Scaling: Manual upgrade VPS    Automatic Lambda + Aurora scale
Peak:    Site slows or crashes Handles 100× traffic automatically
Quiet:   Pay full server cost  Auto-pause → pay ~$31/mo
Mobile:  Rebuild API           Same API — only build UI
```

### The Real Benefit: What You Actually Get

**1. No DevOps headaches.**
No configuring Nginx, no securing SSH, no applying security patches, no monitoring disk space, no setting up fail2ban, no managing PHP-FPM, no MySQL tuning. AWS handles all of it. You push code → it's live.

**2. Diwali won't crash your site.**
Your busiest season is also when every other e-commerce site in India is running sales. Lambda and Aurora scale automatically. When a customer shares your product on WhatsApp and 200 people click at once, your site doesn't slow down — it just spins up more Lambda instances.

**3. You pay peanuts when you're small.**
At 50 visitors/day: ~$31/month. That's less than a basic VPS — and you get auto-scaling, CDN, managed SSL, and zero server maintenance included.

**4. When you're ready for mobile — it's already there.**
No API rewrite. No new backend. No database migration. You hire a React Native developer, hand them the API docs, and they build the app against the exact same endpoints your website uses. Months of work saved.

**5. Your existing frontend is actually excellent.**
The React frontend already built is production-quality — lazy-loaded routing, Zustand state management, GSAP animations, full checkout flow with Indian state list, customization UI, wallet/reward placeholders. Connecting it to the serverless backend is wiring work, not redevelopment.

---

## Appendix A: AWS Free Tier Coverage (First 12 Months)

| Service | Free Tier | Covers Your Early Stage? |
|---|---|---|
| **Lambda** | 1M requests/month + 400K GB-s | ✅ Covers up to ~400K API calls/month |
| **CloudFront** | 1TB data transfer out/month | ✅ Covers all image serving at early stage |
| **S3** | 5GB storage | ✅ Covers 1.3GB of product images |
| **DynamoDB** | 25GB + 25 RCU/WCU | ✅ Covers cart + counters easily |
| **Cognito** | 50,000 MAU | ✅ More than enough |
| **SES** | 62,000 emails/month | ✅ Way more than you need |
| **RDS Proxy** | ❌ No free tier | ~$10.80/mo required |
| **Aurora Serverless** | ❌ No free tier | ~$43.20/mo minimum |

**Net effect:** With free tier covering everything except Aurora + RDS Proxy, your effective cost during the first year is roughly **~$54/month** (or ~$31/mo with auto-pause).

---

## Appendix B: Risk Mitigation

| Risk | Likelihood | Mitigation |
|---|---|---|
| **RDS Proxy connection limit hit** | Low at your scale | Limit Lambda concurrency to 100 (default is 1000). Proxy handles 20K connections |
| **Aurora cold start delay** | Medium | Keep minimum ACU at 0.5, set auto-pause timeout to 30min during business hours, configurable |
| **Razorpay webhook failure** | Low | Idempotency keys in DynamoDB, SQS dead-letter queue, manual retry in admin panel |
| **Lambda timeout on image upload** | Low | Customers upload directly to S3 via presigned URL — Lambda never handles image bytes |
| **Wasteful DynamoDB reads** | Medium | Single-table design with careful access patterns; monitor with CloudWatch |

---

*Proposal prepared by Hermes Agent*  
*Confidential — For Witty Prints Use Only*
