---
title: Test Scenarios — Witty Prints
---

# Test Scenarios
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-SCENARIOS-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-FRS-001, WP-TESTPLAN-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |

Each scenario (`TS-xxx`) is a one-line statement of *what* is being verified; step-by-step execution detail for the highest-priority scenarios is in WP-TESTCASES-001. A ✅ marks a scenario already verified (per WP-TESTPLAN-001 §1 or the security testing recorded in WP-SEC-001 §7); an unmarked scenario is planned for WP-TESTPLAN-001 §2.

---

## Table of Contents

1. [Catalog & Discovery](#1-catalog--discovery)
2. [Personalization](#2-personalization)
3. [Cart & Checkout](#3-cart--checkout)
4. [Payments](#4-payments)
5. [Promotions](#5-promotions)
6. [Order Management](#6-order-management)
7. [Customer Account](#7-customer-account)
8. [Administrative Operations](#8-administrative-operations)
9. [Security & Authorization](#9-security--authorization)
10. [Glossary](#10-glossary)
11. [References](#11-references)

---

## 1. Catalog & Discovery

| ID | Scenario | Status |
|---|---|---|
| TS-1 | Browsing a festival shows only that festival's products | ✅ |
| TS-2 | Browsing a category groups results by festival | ✅ |
| TS-3 | A product's color variants each show their own distinct images | ✅ |
| TS-4 | Searching an exact SKU returns that product | Planned |
| TS-5 | Searching a term with no matches returns an empty state, not an error | Planned |
| TS-6 | Best Sellers selection changes across separate page loads | ✅ |
| TS-7 | Recently Viewed is empty for a first-time visitor and populates after viewing products | ✅ |

## 2. Personalization

| ID | Scenario | Status |
|---|---|---|
| TS-8 | Adding a custom name persists it through to the order confirmation | Planned |
| TS-9 | Uploading a photo under 10MB succeeds; over 10MB is rejected client-side | Planned |
| TS-10 | A forged personalization photo reference belonging to another user is rejected at checkout | Planned (adversarial) |

## 3. Cart & Checkout

| ID | Scenario | Status |
|---|---|---|
| TS-11 | Cart persists across a logout/login cycle on the same account | Planned |
| TS-12 | "Ship to same address" correctly duplicates billing into shipping | ✅ |
| TS-13 | A client-tampered item price is ignored and the real price is charged | ✅ |
| TS-14 | Checkout is blocked until terms are accepted | Planned |
| TS-15 | Checking out with a product/variant that no longer exists is rejected, naming the item | Planned |

## 4. Payments

| ID | Scenario | Status |
|---|---|---|
| TS-16 | A valid payment signature results in a confirmed, paid order | ✅ |
| TS-17 | A tampered/invalid payment signature is rejected with no state change | ✅ |
| TS-18 | A payment for a different payment order cannot be replayed against this order | ✅ |
| TS-19 | A retried, already-successful verify call does not double-process | ✅ |
| TS-20 | Test Payment Mode simulates success end-to-end with no production payment gateway call made | ✅ |
| TS-21 | A synthetic test-mode payment reference is rejected if Test Payment Mode is off | Planned (adversarial) |
| TS-22 | Cancelling the payment interface preserves the cart and leaves the order `pending` | Planned |

## 5. Promotions

| ID | Scenario | Status |
|---|---|---|
| TS-23 | Subtotal exactly at each Festival Savings threshold applies the correct tier | Planned |
| TS-24 | Subtotal qualifying for two tiers only applies the higher one | Planned |
| TS-25 | A valid, active coupon applies its correct discount | ✅ |
| TS-26 | An expired coupon is rejected with a specific reason at preview, and silently unapplied at checkout | Planned |
| TS-27 | A coupon at its usage limit is rejected | Planned |
| TS-28 | Free-shipping coupon waives shipping regardless of subtotal | Planned |
| TS-29 | Subtotal below ₹999 charges ₹49 shipping; at or above waives it | Planned |

## 6. Order Management

| ID | Scenario | Status |
|---|---|---|
| TS-30 | Order totals are identical across confirmation, order history, admin detail, and invoice | ✅ |
| TS-31 | An order in `pending`/`confirmed`/`processing` can be self-cancelled by its owner | ✅ |
| TS-32 | An order already `shipped` cannot be self-cancelled | Planned |
| TS-33 | Cancelling a paid order sets `refundStatus = pending_manual_refund` | ✅ |
| TS-34 | Cancelling an unpaid order does not set a refund flag | ✅ |
| TS-35 | A guest can track an order with the correct order number + email | Planned |
| TS-36 | A guest tracking with a mismatched email gets a generic not-found response | Planned |
| TS-37 | Invoice print reflects the correct, final order data | Planned |

## 7. Customer Account

| ID | Scenario | Status |
|---|---|---|
| TS-38 | Registration creates a real identity-service account and profile record | ✅ |
| TS-39 | Login with correct credentials succeeds; incorrect credentials fail generically | Planned |
| TS-40 | An expired access token is silently refreshed without interrupting the user | ✅ |
| TS-41 | Concurrent requests during a token refresh share one in-flight refresh | ✅ (by design review) |
| TS-42 | A profile update only changes the submitted fields, leaving `role` intact | ✅ |
| TS-43 | Address CRUD operations are correctly scoped to the owning customer | Planned |

## 8. Administrative Operations

| ID | Scenario | Status |
|---|---|---|
| TS-44 | Creating a product with variants makes it immediately visible on the storefront | ✅ |
| TS-45 | Renaming a product in the admin form updates the storefront-facing name | ✅ |
| TS-46 | Saving a product edit without re-adding images does not silently erase existing images | Planned (regression) |
| TS-47 | Admin order search/filter returns the correct subset | Planned |
| TS-48 | Activating a theme deactivates whichever was previously active | Planned |
| TS-49 | Demoting the last remaining administrator is rejected | Planned |
| TS-50 | Data export reflects the currently-applied filter, not the full unfiltered list | Planned |
| TS-51 | Dashboard shows live counts, with no fabricated growth/trend figures | ✅ |

## 9. Security & Authorization

| ID | Scenario | Status |
|---|---|---|
| TS-52 | An unauthenticated request to any protected route is rejected | ✅ |
| TS-53 | A forged identity header is never trusted | ✅ |
| TS-54 | A non-admin authenticated user cannot reach any admin route | ✅ |
| TS-55 | A forged origin header is never reflected back in cross-origin responses | ✅ |
| TS-56 | A media-deletion request outside the allowed locations is rejected, including location-confusion attempts | ✅ |
| TS-57 | Administrator account creation is unreachable without an existing authenticated admin | ✅ |

---

## 10. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 11. References

- WP-FRS-001, WP-TESTPLAN-001 (parent documents)
- WP-TESTCASES-001 — Detailed Test Cases (forward reference; step-by-step detail for the highest-priority scenarios)
- WP-SEC-001 §7 (source of every ✅ security-related scenario above)

---

*End of Test Scenarios. Next document in sequence: Detailed Test Cases.*
