---
title: Activity Diagrams — Witty Prints
---

# Activity Diagrams
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-AD-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-UC-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |

Each diagram models the full activity flow — including decision points and parallel/alternate paths — for one of the platform's key workflows, using Mermaid flowcharts with subgraph "swim lanes" per actor/system.

---

## Table of Contents

1. [Checkout & Payment](#1-checkout--payment)
2. [Order Cancellation](#2-order-cancellation)
3. [Admin Product Creation with Variants](#3-admin-product-creation-with-variants)
4. [Coupon Application at Checkout](#4-coupon-application-at-checkout)
5. [Registration & Session Continuity](#5-registration--session-continuity)
6. [Glossary](#6-glossary)
7. [References](#7-references)

---

## 1. Checkout & Payment

```mermaid
flowchart LR
    subgraph Customer["Customer"]
        A1([Start: cart is non-empty]) --> A2[Enter billing address]
        A2 --> A3{Ship to same address?}
        A3 -->|Yes| A5[Skip shipping form]
        A3 -->|No| A4[Enter shipping address]
        A4 --> A5
        A5 --> A6{Have a coupon?}
        A6 -->|Yes| A7[Enter coupon code]
        A6 -->|No| A8[Review total]
        A7 --> A8
        A8 --> A9[Accept terms]
        A9 --> A10[Click Place Order]
    end

    subgraph Backend["System"]
        B1[Re-verify every item price]
        B2{Coupon valid?}
        B3[Compute discount]
        B4[Compute Festival Savings]
        B5[Compute shipping fee]
        B6{Test Payment<br/>Mode enabled?}
        B7[Create payment order<br/>with payment gateway]
        B8[Create test-mode order reference]
        B9[Create order record<br/>status = pending]
    end

    subgraph Payment["Payment Step"]
        C1{Test Payment Mode?}
        C2[Open payment interface]
        C3[Show simulated<br/>test payment step]
        C4[Customer completes payment]
        C5[Payment gateway returns<br/>confirmation]
        C6[System independently verifies<br/>payment with gateway]
        C7{Verified?}
        C8[Order confirmed / paid<br/>cart cleared]
        C9[Show confirmation screen]
        C10[Show error, preserve cart<br/>order stays pending]
    end

    A10 --> B1
    B1 --> B2
    B2 -->|Yes| B3
    B2 -->|No / not applied| B4
    B3 --> B4
    B4 --> B5
    B5 --> B6
    B6 -->|No| B7
    B6 -->|Yes| B8
    B7 --> B9
    B8 --> B9
    B9 --> C1
    C1 -->|No| C2
    C1 -->|Yes| C3
    C2 --> C4 --> C5 --> C6
    C3 --> C6
    C6 --> C7
    C7 -->|Yes| C8 --> C9
    C7 -->|No| C10
```

---

## 2. Order Cancellation

```mermaid
flowchart LR
    subgraph Customer["Customer"]
        A1([Start: viewing My Orders]) --> A2{Order status is<br/>Pending / Confirmed / Processing?}
        A2 -->|No| A3([Cancel button not shown — end])
        A2 -->|Yes| A4[Click Cancel]
        A4 --> A5[Confirm in dialog]
        A5 --> A6{Confirmed?}
        A6 -->|No| A7([End — no action taken])
    end

    subgraph Backend["System"]
        B1[Verify caller owns the order]
        B2{Order still<br/>cancellable?}
        B3[Reject, current<br/>status named]
        B4[Set status to Cancelled]
        B5{Order was paid?}
        B6[Flag for refund handling]
        B7[No refund flag needed]
    end

    subgraph Result["Result"]
        C1[Order list refreshed]
        C2{Refund flag set?}
        C3[Show notice:<br/>refund being processed]
        C4[No refund notice shown]
        C5[Admin order view reflects<br/>cancelled status + flag]
    end

    A6 -->|Yes| B1
    B1 --> B2
    B2 -->|No| B3 --> A_end([Error shown to customer])
    B2 -->|Yes| B4
    B4 --> B5
    B5 -->|Yes| B6
    B5 -->|No| B7
    B6 --> C1
    B7 --> C1
    C1 --> C2
    C2 -->|Yes| C3
    C2 -->|No| C4
    C3 --> C5
    C4 --> C5
```

---

## 3. Admin Product Creation with Variants

```mermaid
flowchart LR
    subgraph Admin["Administrator"]
        A1([Start: open admin Products]) --> A2[Click Add Product]
        A2 --> A3[Enter name, category, festival,<br/>base price, sale price]
        A3 --> A4[Add a color variant]
        A4 --> A5{Color allowed<br/>for this category?}
        A5 -->|No| A6[Validation warning shown]
        A6 --> A4
        A5 -->|Yes| A7[Upload one or more images<br/>for this color]
        A7 --> A8{Add another color?}
        A8 -->|Yes| A4
        A8 -->|No| A9[Set default color / thumbnail]
        A9 --> A10[Click Save]
    end

    subgraph Backend["System"]
        B1[Save product record]
        B2[Synchronize display name/title]
        B3[Replace prior color variant records]
        B4[Save one variant record<br/>per submitted color]
    end

    subgraph Result["Result"]
        C1([Product live on storefront<br/>immediately])
    end

    A10 --> B1 --> B2 --> B3 --> B4 --> C1
```

---

## 4. Coupon Application at Checkout

```mermaid
flowchart LR
    A([Customer enters coupon code]) --> B[Coupon validation requested]
    B --> C{Coupon exists?}
    C -->|No| D1[Show: code not found]
    C -->|Yes| E{Coupon active?}
    E -->|No| D2[Show: coupon inactive]
    E -->|Yes| F{Within validity window?}
    F -->|No| D3[Show: coupon expired]
    F -->|Yes| G{Subtotal meets<br/>minimum value?}
    G -->|No| D4[Show: minimum order value not met]
    G -->|Yes| H{Usage limit<br/>not reached?}
    H -->|No| D5[Show: coupon usage limit reached]
    H -->|Yes| I[Compute discount by type:<br/>percentage / flat / free shipping]
    I --> J[Show real discount amount<br/>to customer before order placed]
    J --> K([Customer proceeds to Place Order])
    K --> L[Checkout re-validates<br/>the same coupon]
    L --> M{Still valid at<br/>submission time?}
    M -->|Yes| N[Apply discount to order total,<br/>record coupon usage]
    M -->|No| O[Order still succeeds,<br/>discount not applied]
```

---

## 5. Registration & Session Continuity

```mermaid
flowchart LR
    subgraph Registration["Registration"]
        A1([Guest opens Sign In drawer]) --> A2[Choose Create an Account]
        A2 --> A3[Enter name, email, password]
        A3 --> A4[System creates a secure account]
        A4 --> A5[Authenticated session issued]
        A5 --> A6([Customer is signed in])
    end

    subgraph SessionLife["Ongoing Session"]
        B1([Customer makes a request]) --> B2{Session<br/>still valid?}
        B2 -->|Yes| B3[Request proceeds normally]
        B2 -->|No, expired| B4[Client detects expiry]
        B4 --> B5{Renewal already<br/>in progress?}
        B5 -->|Yes| B6[Await the shared<br/>renewal]
        B5 -->|No| B7[Request session renewal]
        B7 --> B8{Renewal<br/>succeeded?}
        B6 --> B8
        B8 -->|Yes| B9[Retry original request<br/>with renewed session]
        B8 -->|No| B10[Clear session,<br/>redirect to login]
    end

    A6 --> B1
```

---

## 6. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 7. References

- WP-UC-001 — Use Case Specification
- WP-FRS-001 — Functional Requirements Specification (source of the underlying logic each diagram visualizes)

---

*End of Activity Diagrams. Next document in sequence: Flowcharts.*
