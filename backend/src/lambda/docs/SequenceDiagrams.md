---
title: Sequence Diagrams — Witty Prints
---

# Sequence Diagrams
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-SEQ-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-FRS-001, WP-DBD-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |

---

## Table of Contents

1. [Checkout & Payment (Production Mode)](#1-checkout--payment-production-mode)
2. [Checkout & Payment (Test Payment Mode)](#2-checkout--payment-test-payment-mode)
3. [Authentication & Session Renewal](#3-authentication--session-renewal)
4. [Photo Upload for Personalization](#4-photo-upload-for-personalization)
5. [Admin Product Update with Variants](#5-admin-product-update-with-variants)
6. [Order Cancellation](#6-order-cancellation)
7. [Glossary](#7-glossary)
8. [References](#8-references)

---

## 1. Checkout & Payment (Production Mode)

```mermaid
%%{init: {'theme': 'dark'}}%%
sequenceDiagram
    actor C as Customer
    participant FE as Storefront
    participant API as Application Service
    participant DB as Database
    participant PG as Payment Gateway

    C->>FE: Click "Place Order"
    FE->>API: Submit checkout (items, addresses, coupon code)
    API->>DB: Look up product/variant prices for every item
    DB-->>API: Authoritative prices
    API->>API: Compute subtotal, Festival Savings, coupon discount, shipping
    API->>PG: Create payment order
    PG-->>API: Payment order reference
    API->>DB: Save order (status = pending, payment reference)
    API-->>FE: Order created, payment details returned
    FE->>FE: Load the payment interface
    FE->>PG: Open payment interface with the order reference
    C->>PG: Complete payment (card / UPI / net banking)
    PG-->>FE: Payment confirmation
    FE->>API: Submit payment confirmation
    API->>API: Independently verify the confirmation with the payment gateway
    API->>API: Cross-check the payment reference matches the one stored at creation
    API->>DB: Update order (paymentStatus = paid, status = confirmed, paidAt)
    DB-->>API: Confirmed
    API-->>FE: Verified
    FE->>FE: Clear cart, navigate to confirmation
    FE-->>C: Order confirmation screen
```

---

## 2. Checkout & Payment (Test Payment Mode)

```mermaid
%%{init: {'theme': 'dark'}}%%
sequenceDiagram
    actor C as Customer
    participant FE as Storefront
    participant API as Application Service
    participant PG as Payment Gateway Interface (Test Payment Mode)
    participant DB as Database

    C->>FE: Click "Place Order"
    FE->>API: Submit checkout (items, addresses, coupon code)
    API->>DB: Look up product/variant prices
    DB-->>API: Authoritative prices
    API->>PG: Create payment order
    Note over PG: Test Payment Mode is active —<br/>the production payment gateway is not engaged
    PG-->>API: Test-mode payment order reference
    API->>DB: Save order (status = pending, payment reference)
    API-->>FE: Order created, payment details returned (test mode)
    FE->>FE: Detect test mode
    FE-->>C: Show "Test Payment Mode — simulating payment" (no production interface opens)
    Note over FE: fixed short delay
    FE->>API: Submit test-mode payment confirmation
    API->>PG: Verify payment reference
    PG->>PG: Reference is test-mode AND Test Payment Mode is active?
    PG-->>API: Confirmed (trusted only under both conditions)
    API->>DB: Update order (paymentStatus = paid, status = confirmed, paidAt)
    API-->>FE: Verified
    FE-->>C: Order confirmation screen<br/>(identical to production-payment flow)
```

---

## 3. Authentication & Session Renewal

```mermaid
%%{init: {'theme': 'dark'}}%%
sequenceDiagram
    actor C as Customer
    participant FE as Storefront
    participant IDP as Identity Service
    participant API as Application Service

    C->>FE: Submit login (email, password)
    FE->>IDP: Authenticate
    IDP-->>FE: Session credentials issued
    FE->>FE: Store session credentials securely

    Note over FE,API: ...time passes, session nears expiry...

    FE->>API: Request account details
    API->>API: Verify session — expired
    API-->>FE: Rejected — session expired
    FE->>FE: Detect expiry, not already a retry
    alt No renewal already in progress
        FE->>IDP: Request session renewal
        IDP-->>FE: New session credentials
    else Renewal already in progress (concurrent requests)
        FE->>FE: Await the single shared renewal
    end
    FE->>API: Retry the original request with the renewed session
    API-->>FE: Account details returned
```

---

## 4. Photo Upload for Personalization

```mermaid
%%{init: {'theme': 'dark'}}%%
sequenceDiagram
    actor C as Customer
    participant FE as Storefront
    participant API as Application Service
    participant MS as Media Storage (Customer Uploads, private)

    C->>FE: Select a photo on the product page
    FE->>FE: Validate type (JPEG/PNG/WebP) and size (up to 10MB)
    FE->>API: Request a secure upload location
    API->>API: Verify caller identity
    API->>MS: Generate a secure, time-limited, customer-scoped upload location
    MS-->>API: Upload location
    API-->>FE: Upload location and reference
    FE->>MS: Upload file directly
    MS-->>FE: Upload confirmed
    FE->>FE: Attach the photo reference to the cart item

    Note over FE,API: ...later, at checkout...

    FE->>API: Submit checkout, including the photo reference
    API->>API: Verify the photo reference belongs to the caller
    alt Reference does not belong to caller
        API-->>FE: Rejected
    else Reference belongs to caller
        API->>API: Proceed with checkout (FR-15 pricing, etc.)
    end
```

---

## 5. Admin Product Update with Variants

```mermaid
%%{init: {'theme': 'dark'}}%%
sequenceDiagram
    actor A as Administrator
    participant FE as Admin Panel
    participant API as Application Service
    participant DB as Database

    A->>FE: Open existing product for edit
    FE->>API: Request product detail
    API->>DB: Retrieve product record and all color variants
    DB-->>API: Product detail and variants
    API-->>FE: Product with full variant detail
    FE->>FE: Populate form, including existing per-color images

    A->>FE: Edit price, add a new color, save
    FE->>API: Submit product update, including variants
    API->>API: Keep the storefront display name and admin title consistent
    API->>DB: Update product record
    API->>DB: Replace the product's variant records with the submitted set
    API-->>FE: Product updated
    FE-->>A: Confirmation shown
    Note over DB: Storefront reads are immediately<br/>consistent with the new variant set
```

---

## 6. Order Cancellation

```mermaid
%%{init: {'theme': 'dark'}}%%
sequenceDiagram
    actor C as Customer
    participant FE as Storefront
    participant API as Application Service
    participant DB as Database

    C->>FE: Click "Cancel" on an eligible order
    FE->>FE: Confirm action — extra warning if already paid
    C->>FE: Confirm
    FE->>API: Submit cancellation request
    API->>DB: Retrieve the order
    DB-->>API: Order record
    API->>API: Confirm the order belongs to the caller
    API->>API: Confirm the order is in a cancellable status
    API->>DB: Update order (status = cancelled, cancelledAt, cancelledBy)
    alt Order was paid
        API->>DB: Flag order for refund handling
    end
    API-->>FE: Order updated
    FE->>API: Reload order list
    API-->>FE: Updated order list
    FE-->>C: "Cancelled" status shown, refund notice if applicable
```

---

## 7. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 8. References

- WP-FRS-001 — Functional Requirements Specification
- WP-DBD-001 — Database Design Document (forward reference; entity shapes referenced above)
- WP-API-001 — API Documentation (forward reference)

---

*End of Sequence Diagrams. Next document in sequence: State Diagrams.*
