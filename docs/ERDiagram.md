---
title: Entity-Relationship Diagram — Witty Prints
---

# Entity-Relationship (ER) Diagram
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-ERD-001 |
| Version | 1.1 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-FRS-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |
| 1.1 | 2026-08-07 | Split the single 15-entity diagram into three domain-scoped diagrams (Catalog, User & Engagement, Order & Fulfillment) — the combined diagram rendered as an unreadably tall single column. No entities, attributes, or relationships were removed; cross-domain references (e.g. `ORDER_ITEM` → `PRODUCT`) are shown as abbreviated stub entities with a pointer to the diagram holding the full definition. |

**Modeling note:** this diagram presents the **logical/conceptual entity model** the application enforces, independent of the specific physical storage technology. The physical implementation is specified separately in WP-DBD-001, the Database Design Document.

---

## Table of Contents

1. [Conceptual Entity-Relationship Diagram](#1-conceptual-entity-relationship-diagram)
   - [1a. Catalog Domain](#1a-catalog-domain)
   - [1b. User & Engagement Domain](#1b-user--engagement-domain)
   - [1c. Order & Fulfillment Domain](#1c-order--fulfillment-domain)
2. [Entity Notes](#2-entity-notes)
3. [Glossary](#3-glossary)
4. [References](#4-references)

---

## 1. Conceptual Entity-Relationship Diagram

Split into three diagrams along real domain boundaries, each small enough to read at a glance. Where an entity is referenced from outside its owning domain (e.g. `ORDER_ITEM` snapshotting a `PRODUCT`), it appears as an abbreviated stub showing only its primary key — the full attribute list is defined once, in its owning domain's diagram.

### 1a. Catalog Domain

```mermaid
erDiagram
    direction LR
    PRODUCT ||--|{ VARIANT : "offered in"
    PRODUCT }o--|| CATEGORY : "belongs to"
    PRODUCT }o--|| FESTIVAL : "belongs to"
    THEME ||--o{ FESTIVAL : "promotes"

    PRODUCT {
        string productId PK
        string name
        string title
        string category FK
        string festival FK
        decimal basePrice
        decimal salePrice
        string defaultColor
        string status
        string featuredImage
    }

    VARIANT {
        string productId FK
        string color PK
        string colorCode
        string sku
        int stock
        array images
    }

    CATEGORY {
        string categorySlug PK
        string name
        string image
        int productCount
    }

    FESTIVAL {
        string festivalSlug PK
        string displayName
    }

    THEME {
        string themeSlug PK
        string name
        string description
        string bannerImage
        boolean isActive
    }
```

### 1b. User & Engagement Domain

```mermaid
erDiagram
    direction LR
    USER ||--o{ ADDRESS : "has saved"
    USER ||--o{ CART_ITEM : "owns (active cart)"
    USER ||--o{ WISHLIST_ITEM : "saves"
    USER ||--o| WALLET : "has (Planned Enhancement)"
    USER ||--o{ RECENTLY_VIEWED : "generates"
    CART_ITEM }o--|| PRODUCT : "references"

    USER {
        string userId PK
        string email
        string name
        string phone
        string role "user or admin"
        boolean phoneVerified
    }

    ADDRESS {
        string addressId PK
        string userId FK
        string type "billing or shipping"
        string fullName
        string phone
        string addressLine1
        string addressLine2
        string city
        string state
        string postalCode
        string country
    }

    CART_ITEM {
        string userId FK
        string productId FK
        string color
        string size
        int quantity
        string customName "personalization, optional"
        string customPhotoKey "personalization, optional"
    }

    WISHLIST_ITEM {
        string userId FK
        string productId FK
        datetime addedAt
    }

    RECENTLY_VIEWED {
        string userId FK "or anonymous browser"
        string productId FK
        datetime viewedAt
    }

    WALLET {
        string userId FK
        decimal balance
        string status "Planned Enhancement"
    }

    PRODUCT["PRODUCT (stub — full definition in §1a Catalog Domain)"] {
        string productId PK
    }
```

### 1c. Order & Fulfillment Domain

```mermaid
erDiagram
    direction LR
    USER ||--o{ ORDER : "places"
    ORDER ||--|{ ORDER_ITEM : "contains"
    ORDER_ITEM }o--|| PRODUCT : "snapshots at order time"
    ORDER }o--o| COUPON : "may apply"
    ORDER ||--o| PHOTO_UPLOAD : "may reference (personalization)"

    ORDER {
        string orderId PK
        string orderNumber
        string userId FK
        string status
        string paymentStatus
        string refundStatus "nullable"
        decimal subtotal
        decimal festivalSavings
        decimal discount
        decimal shipping
        decimal total
        string couponCode FK
        string paymentOrderReference
        string paymentId
        datetime createdAt
        datetime paidAt "nullable"
        datetime cancelledAt "nullable"
    }

    ORDER_ITEM {
        string orderId FK
        string productId FK
        string name "snapshotted"
        string image "snapshotted"
        decimal salePrice "snapshotted"
        int quantity
        string color
        string size
        string customName "nullable"
        string customPhotoKey "nullable"
    }

    COUPON {
        string code PK
        string type "percent, flat, or free_shipping"
        decimal value
        decimal minCartValue
        int usageLimit
        int usageCount
        boolean isActive
        date expiryDate
    }

    PHOTO_UPLOAD {
        string photoKey PK
        string userId FK
        string storageLocation
    }

    USER["USER (stub — full definition in §1b User & Engagement Domain)"] {
        string userId PK
    }

    PRODUCT["PRODUCT (stub — full definition in §1a Catalog Domain)"] {
        string productId PK
    }
```

---

## 2. Entity Notes

| Entity | Note |
|---|---|
| `ORDER_ITEM` | Modeled here as a distinct entity for clarity, though physically embedded within the order record. It is a **snapshot** at checkout time (name/image/price copied in, never re-derived), so a later product change never retroactively changes historical order data. |
| `VARIANT` | Related to its parent `PRODUCT`, one record per color. |
| `WALLET` | Present in the data model and code but the entire module is currently disabled — see WP-BRD-001 §6.2 (Planned Enhancement). |
| `FESTIVAL` | Not a separately-managed entity in the admin panel — it is an attribute value on `PRODUCT` and `THEME`, constrained to the four values in BRULE-1. Modeled here as an entity purely to express the relationship clearly. |
| `RECENTLY_VIEWED` | For an anonymous (guest) visitor, this is tracked in the browser only, not stored server-side — the `userId` reference applies only to the authenticated-customer case. |
| `PHOTO_UPLOAD` | The stored file itself is the entity's "row" — there is no separate record tracking uploaded photos independently of the cart/order item that references it. |
| `CART_ITEM` | Stored separately from every other entity above, reflecting its different access pattern and lifecycle (see WP-DBD-001). |

---

## 3. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 4. References

- WP-FRS-001 (parent document)
- WP-DBD-001 — Database Design Document (forward reference; authoritative for physical implementation)

---

*End of Entity-Relationship Diagram. Next document in sequence: Database Design Document.*
