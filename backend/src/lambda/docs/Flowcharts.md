---
title: Flowcharts — Witty Prints
---

# Flowcharts
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-FC-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-FRS-001, WP-BRULE-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |

Where WP-AD-001 (Activity Diagrams) models actor-facing workflows, this document models the decision logic inside the platform's key processes.

---

## Table of Contents

1. [Checkout Price Verification](#1-checkout-price-verification)
2. [Festival Savings Tier Selection](#2-festival-savings-tier-selection)
3. [Shipping Fee Calculation](#3-shipping-fee-calculation)
4. [Category Color Allowlist Validation](#4-category-color-allowlist-validation)
5. [Session Verification](#5-session-verification)
6. [Administrator Access Resolution](#6-administrator-access-resolution)
7. [Order Cancellation Eligibility](#7-order-cancellation-eligibility)
8. [Glossary](#8-glossary)
9. [References](#9-references)

---

## 1. Checkout Price Verification

*(Ref: FR-15, BRULE-7)*

```mermaid
flowchart TD
    A([For each item in checkout]) --> B{Item has a<br/>color specified?}
    B -->|Yes| C[Look up the color variant record]
    B -->|No| D[Look up the product record]
    C --> E{Variant found?}
    D --> F{Product found<br/>and active?}
    E -->|No| G[Reject item, naming it]
    F -->|No| G
    E -->|Yes| H[Read the variant's price]
    F -->|Yes| I[Read the product's price]
    H --> J[Discard any price<br/>submitted by the client]
    I --> J
    J --> K[Validate quantity is a<br/>positive integer]
    K --> L{Valid?}
    L -->|No| G
    L -->|Yes| M[Item accepted with<br/>authoritative price]
    M --> N([Next item, or proceed<br/>to total calculation])
```

---

## 2. Festival Savings Tier Selection

*(Ref: FR-20, BRULE-11)*

```mermaid
flowchart TD
    A([Input: verified subtotal]) --> B{subtotal >= 2399?}
    B -->|Yes| C[Discount = 300]
    B -->|No| D{subtotal >= 1799?}
    D -->|Yes| E[Discount = 200]
    D -->|No| F{subtotal >= 1199?}
    F -->|Yes| G[Discount = 100]
    F -->|No| H[Discount = 0]
    C --> I([Return discount])
    E --> I
    G --> I
    H --> I
```

---

## 3. Shipping Fee Calculation

*(Ref: FR-22, BRULE-13)*

```mermaid
flowchart TD
    A([Input: verified subtotal,<br/>coupon evaluation result]) --> B{Coupon grants<br/>free shipping?}
    B -->|Yes| C[Shipping = 0]
    B -->|No| D{subtotal >= 999?}
    D -->|Yes| C
    D -->|No| E[Shipping = 49]
    C --> F([Return shipping fee])
    E --> F
```

---

## 4. Category Color Allowlist Validation

*(Ref: FR-4, BRULE-3)*

```mermaid
flowchart TD
    A([Input: discovered color,<br/>product category]) --> B{Category ==<br/>T-Shirt?}
    B -->|Yes| C{Color in<br/>White, Black?}
    B -->|No| D{Category ==<br/>Sleep Suit?}
    D -->|Yes| E{Color == Black?}
    D -->|No| F["Category is Onesie or Romper<br/>— all colors allowed"]
    C -->|Yes| G([Accept color])
    C -->|No| H([Flag for review<br/>— not silently dropped])
    E -->|Yes| H
    E -->|No| G
    F --> G
```

---

## 5. Session Verification

*(Ref: FR-30, BRULE-18)*

```mermaid
flowchart TD
    A([Incoming request with<br/>a session token]) --> B{Token present<br/>and well-formed?}
    B -->|No| Z1([Rejected])
    B -->|Yes| C[Verify cryptographic signature]
    C --> D{Signature valid?}
    D -->|No| Z1
    D -->|Yes| E{Token expired?}
    E -->|Yes| Z1
    E -->|No| F{Issued by this<br/>platform's identity service?}
    F -->|No| Z1
    F -->|Yes| G{Token type is<br/>a valid session token?}
    G -->|No| Z1
    G -->|Yes| H{Issued for<br/>this application?}
    H -->|No| Z1
    H -->|Yes| I([Identity established])
```

---

## 6. Administrator Access Resolution

*(Ref: FR-41, BRULE-18)*

```mermaid
flowchart TD
    A([Request to an administrative capability]) --> B[Resolve caller identity<br/>via Session Verification — §5]
    B --> C{Identity resolved?}
    C -->|No| Z1([Rejected — not authenticated])
    C -->|Yes| D[Read the caller's own<br/>account record]
    D --> E{Account record exists?}
    E -->|No| Z2([Rejected — access denied])
    E -->|Yes| F{Account has<br/>administrator access?}
    F -->|No| Z2
    F -->|Yes| G([Request proceeds<br/>with verified administrator identity])
```

---

## 7. Order Cancellation Eligibility

*(Ref: FR-24, BRULE-15)*

```mermaid
flowchart TD
    A([Order cancellation request]) --> B[Load the order]
    B --> C{Order exists and<br/>belongs to the caller?}
    C -->|No| Z1([Rejected])
    C -->|Yes| D{Status is<br/>Pending, Confirmed,<br/>or Processing?}
    D -->|No| Z2([Rejected — current status named])
    D -->|Yes| E[Set status to Cancelled]
    E --> F{Order was paid?}
    F -->|Yes| G[Flag for refund handling]
    F -->|No| H[No refund flag needed]
    G --> I([Order returned with updated fields])
    H --> I
```

---

## 8. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 9. References

- WP-FRS-001 — Functional Requirements Specification (source logic for every flowchart above)
- WP-BRULE-001 — Business Rules Document

---

*End of Flowcharts. Next document in sequence: Sequence Diagrams.*
