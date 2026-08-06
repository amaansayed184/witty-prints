---
title: Database Design Document — Witty Prints
---

# Database Design Document
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-DBD-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-ERD-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |

---

## Table of Contents

1. [Design Approach](#1-design-approach)
2. [Tables Overview](#2-tables-overview)
3. [Primary Table — Entity Key Patterns](#3-primary-table--entity-key-patterns)
4. [Secondary Indexes](#4-secondary-indexes)
5. [Access Pattern Catalog](#5-access-pattern-catalog)
6. [Cart Table](#6-cart-table)
7. [Session Table](#7-session-table)
8. [Data Integrity & Backup](#8-data-integrity--backup)
9. [Scaling Considerations](#9-scaling-considerations)
10. [Glossary](#10-glossary)
11. [References](#11-references)

---

## 1. Design Approach

The platform uses a **single-table design** pattern in its primary data store: every core business entity (products, variants, orders, users, addresses, coupons, themes, categories) is stored in one table, distinguished by a structured partition and sort key rather than one table per entity type. This favors retrieving most access patterns in a single query, well-suited to a system with well-understood, enumerable access patterns.

Two entities — the shopping cart and session data — are kept in **separate, dedicated tables** rather than folded into the single-table design, reflecting their different access patterns and update frequency compared to the core catalog and order data.

---

## 2. Tables Overview

| Table | Purpose | Partition Key | Sort Key | Capacity Mode |
|---|---|---|---|---|
| Primary Table | Products, variants, orders, users, addresses, coupons, themes, category metadata | Entity Key | Entity Key | On-demand |
| Cart Table | Active shopping carts | Customer reference | Product/color reference | On-demand |
| Session Table | Session-adjacent data | Entity Key | Entity Key | On-demand |

All tables are provisioned as part of the platform's infrastructure, with a retention policy and point-in-time recovery enabled on the Primary Table.

---

## 3. Primary Table — Entity Key Patterns

| Entity | Partition Key | Sort Key | Entity Type |
|---|---|---|---|
| Product (meta) | `PRODUCT#{productId}` | `META` | `PRODUCT` |
| Product Variant | `PRODUCT#{productId}` | `VARIANT#{colorSlug}` | `VARIANT` |
| Order | `ORDER#{orderId}` | `META` | `ORDER` |
| User Profile | `USER#{userId}` | `PROFILE` | `PROFILE` |
| User Address | `USER#{userId}` | `ADDRESS#{addressId}` | `ADDRESS` |
| Coupon | `COUPON#{code}` | `META` | `COUPON` |
| Theme | `THEME#{themeSlug}` | `META` | `THEME` |
| Category Meta | `CATEGORY#{categorySlug}` | `META` | `CATEGORY` |

Every record additionally carries creation and last-updated timestamps.

---

## 4. Secondary Indexes

| Index | Partition Key | Sort Key | Purpose |
|---|---|---|---|
| Index 1 | Entity Type | Entity Key | Type-scoped listing (all products, all orders, all users, all themes) and per-product variant lookup |
| Index 2 | Slug | Entity Key | Slug-based lookup (product by slug, theme by slug) |
| Index 3 | Customer reference | Entity Key | Per-customer queries (a customer's own orders, sorted by creation time) |

---

## 5. Access Pattern Catalog

Every access pattern the application performs, and the index used:

| # | Access Pattern | Index Used | Related FR |
|---|---|---|---|
| AP-1 | List all products (optionally filtered by category/festival/search) | Index 1, filtered by product type | FR-1, FR-2, FR-5 |
| AP-2 | Get a single product with its variants | Primary key lookup + Index 1 (product's variants) | FR-3 |
| AP-3 | Get a product by its URL slug | Index 2, by slug | — |
| AP-4 | List all orders for a given customer | Index 3, by customer reference | FR-33 |
| AP-5 | Get a single order by ID, verifying ownership | Primary key lookup, application-level ownership check | FR-24, FR-26 |
| AP-6 | List all orders system-wide (admin) | Index 1, filtered by order type | FR-35 |
| AP-7 | Get a customer's profile | Primary key lookup | FR-31 |
| AP-8 | List a customer's saved addresses | Primary table, by customer reference | FR-32 |
| AP-9 | List all customer accounts (admin) | Index 1, filtered by profile type | FR-38 |
| AP-10 | Get an active coupon by code | Primary key lookup | FR-21, FR-36 |
| AP-11 | Get all themes / the active theme | Index 1, filtered by theme type | FR-8, FR-37 |
| AP-12 | Get category metadata (image, product count) | Primary key lookup | FR-8 |

---

## 6. Cart Table

| Field | Detail |
|---|---|
| Key Structure | Keyed by customer, with one entry per distinct product/color combination in a customer's cart |
| Attributes | Quantity, size, custom name, custom photo reference, date added |
| Access Pattern | A single query by customer reference retrieves an entire cart — no secondary index is required, since every real access pattern is already a primary-key query |

---

## 7. Session Table

Provisioned as part of the platform's infrastructure for session-adjacent data. Primary session/authentication token lifecycle is handled by the identity service and stored client-side; this table exists as infrastructure for any future server-side session state.

---

## 8. Data Integrity & Backup

| Control | Detail |
|---|---|
| Point-In-Time Recovery | Enabled on the Primary Table |
| Retention Policy | The Primary Table is protected against accidental deletion as part of infrastructure configuration |
| Backup Practice | A significant catalog update is preceded by a full data export as a secondary, file-based backup, in addition to continuous recovery capability |
| Order Data Immutability | Order line items snapshot name, image, and price at checkout time rather than referencing the live product record, so historical orders remain accurate even after a product is later edited or deleted |
| Scoped Destructive Operations | Any catalog-wide operation is scoped precisely to catalog entity types, never touching customer, order, address, or wishlist data |

---

## 9. Scaling Considerations

| Consideration | Recommendation |
|---|---|
| Administrative list views retrieve a type-scoped set of records and filter within the application | Pagination is planned as data volume grows — see Product Backlog |
| No caching layer currently sits in front of frequently-read, rarely-written data (product catalog, theme/category metadata) | A content delivery layer or in-memory caching is a reasonable future enhancement |

---

## 10. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 11. References

- WP-ERD-001 — Entity-Relationship Diagram (conceptual model this document implements physically)

---

*End of Database Design Document. Next document in sequence: API Documentation.*
