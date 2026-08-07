---
title: Data Flow Diagrams — Witty Prints
---

# Data Flow Diagrams (DFD)
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-DFD-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-ARCH-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |

**Notation note:** Mermaid has no native DFD shape set (circle=process, rectangle=external entity, open rectangle=data store). The diagrams below use Mermaid flowcharts with a consistent shape convention, stated once here: **rounded rectangles** are processes, **stadium shapes** are external entities, and **cylinder shapes** are data stores.

---

## Table of Contents

1. [Level 0 — Context Diagram](#1-level-0--context-diagram)
2. [Level 1 — Catalog & Discovery](#2-level-1--catalog--discovery)
3. [Level 1 — Checkout & Payment](#3-level-1--checkout--payment)
4. [Level 1 — Order Management](#4-level-1--order-management)
5. [Level 1 — Administrative Catalog Management](#5-level-1--administrative-catalog-management)
6. [Glossary](#6-glossary)
7. [References](#7-references)

---

## 1. Level 0 — Context Diagram

```mermaid
flowchart LR
    Guest(["Guest Visitor"])
    Customer(["Customer"])
    Admin(["Administrator"])
    PayGw(["Payment Gateway"])
    Idp(["Identity Service"])

    System("0.0<br/>Witty Prints Platform")

    Guest -->|browse, search, track order| System
    System -->|catalog data, order status| Guest

    Customer -->|browse, personalize, cart,<br/>checkout, manage account| System
    System -->|order confirmations,<br/>account data| Customer

    Admin -->|manage catalog, orders,<br/>coupons, themes, users| System
    System -->|reports, dashboard data| Admin

    System -->|create order, verify payment| PayGw
    PayGw -->|payment confirmation| System

    System -->|verify token signature| Idp
    Idp -->|signing keys, session tokens| System
```

---

## 2. Level 1 — Catalog & Discovery

```mermaid
flowchart LR
    Guest(["Guest / Customer"])

    P1("1.1<br/>Browse / Search<br/>Catalog")
    P2("1.2<br/>Retrieve Product Detail<br/>& Variants")
    P3("1.3<br/>Track Recently Viewed")

    DS1[("Product & Variant<br/>Records")]
    DS2[("Category / Theme<br/>Metadata")]
    DS3[("Browsing History<br/>(client-side)")]

    Guest -->|festival / category / keyword| P1
    P1 --> DS1
    P1 --> DS2
    DS1 -->|matching products| P1
    DS2 -->|theme/category data| P1
    P1 -->|catalog results| Guest

    Guest -->|product ID| P2
    P2 --> DS1
    DS1 -->|full product + variants| P2
    P2 -->|product detail| Guest

    Guest -->|page view event| P3
    P3 --> DS3
    DS3 -->|view history| P3
    P3 -->|Recently Viewed rail| Guest
```

---

## 3. Level 1 — Checkout & Payment

```mermaid
flowchart LR
    Customer(["Customer"])
    PayGw(["Payment Gateway"])

    P1("2.1<br/>Verify Item Prices")
    P2("2.2<br/>Evaluate Coupon &<br/>Festival Savings")
    P3("2.3<br/>Create Payment Order")
    P4("2.4<br/>Verify Payment<br/>Signature")

    DS1[("Product & Variant<br/>Records")]
    DS2[("Coupon<br/>Records")]
    DS3[("Order<br/>Records")]

    Customer -->|"checkout request<br/>(items, addresses, coupon)"| P1
    P1 --> DS1
    DS1 -->|authoritative prices| P1
    P1 -->|verified subtotal| P2
    P2 --> DS2
    DS2 -->|coupon validity| P2
    P2 -->|final total| P3
    P3 -->|order create request| PayGw
    PayGw -->|payment order reference| P3
    P3 --> DS3
    DS3 -->|order stored, status=pending| P3
    P3 -->|payment interface parameters| Customer

    Customer -->|payment confirmation + signature| P4
    P4 -->|verify| PayGw
    P4 --> DS3
    DS3 -->|order updated,<br/>status=confirmed, paid| P4
    P4 -->|confirmation| Customer
```

---

## 4. Level 1 — Order Management

```mermaid
flowchart LR
    Customer(["Customer"])
    Guest(["Guest"])
    Admin(["Administrator"])

    P1("3.1<br/>List / View<br/>Own Orders")
    P2("3.2<br/>Cancel Order")
    P3("3.3<br/>Track Order<br/>(Guest)")
    P4("3.4<br/>Update Order Status<br/>(Admin)")

    DS1[("Order<br/>Records")]

    Customer -->|request| P1
    P1 --> DS1
    DS1 -->|customer's own orders| P1
    P1 -->|order list / detail| Customer

    Customer -->|cancel request| P2
    P2 --> DS1
    DS1 -->|current order state| P2
    P2 -->|updated status,<br/>refund flag if paid| DS1
    P2 -->|confirmation| Customer

    Guest -->|order # + email| P3
    P3 --> DS1
    DS1 -->|matching order| P3
    P3 -->|status| Guest

    Admin -->|status update| P4
    P4 --> DS1
    P4 -->|new status| DS1
    P4 -->|confirmation| Admin
```

---

## 5. Level 1 — Administrative Catalog Management

```mermaid
flowchart LR
    Admin(["Administrator"])

    P1("4.1<br/>Create / Edit Product")
    P2("4.2<br/>Manage Color Variants<br/>& Images")
    P3("4.3<br/>Manage Coupons")
    P4("4.4<br/>Manage Promotional<br/>Theme")

    DS1[("Product & Variant<br/>Records")]
    DS2[("Coupon<br/>Records")]
    DS3[("Theme<br/>Records")]
    DS4[("Media Storage —<br/>Product Images")]

    Admin -->|product fields| P1
    P1 --> DS1
    P1 -->|name/title sync| DS1

    Admin -->|image files| P2
    P2 --> DS4
    DS4 -->|image URLs| P2
    P2 -->|"variant records<br/>(delete-then-recreate)"| DS1

    Admin -->|coupon fields| P3
    P3 --> DS2

    Admin -->|activate theme| P4
    P4 --> DS3
    DS3 -->|previously active theme| P4
    P4 -->|deactivate old,<br/>activate new| DS3
```

---

## 6. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 7. References

- WP-ARCH-001 (parent document)
- WP-SEQ-001 — Sequence Diagrams (the technical, message-level view of the same flows)

---

*End of Data Flow Diagrams. Next document in sequence: Component Diagram.*
