---
title: Business Rules Document — Witty Prints
---

# Business Rules Document
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-BRULE-001 |
| Version | 1.2 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-BRD-001, WP-FRS-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue, consolidating every `BRULE-xxx` cited in WP-FRS-001. |
| 1.1 | 2026-08-05 | Clarified BRULE-6's scope to name the one explicit administrator exception, now that FR-44 (WP-FRS-001 §9a) formally documents it. No change to the rule itself. |
| 1.2 | 2026-08-05 | Traceability matrix: added FR-49 to BRULE-22's row, now that role promotion/demotion has its own requirement entry (WP-FRS-001 §9b). No change to the rule itself. |

This document is the **single authoritative source** for every business rule enforced by the Witty Prints platform. Every `BRULE-xxx` cited elsewhere in this documentation set (FRS, Use Cases, Test Cases) matches its definition here exactly.

---

## Table of Contents

1. [Rule Format](#1-rule-format)
2. [Catalog & Product Rules](#2-catalog--product-rules)
3. [Personalization & Data Ownership Rules](#3-personalization--data-ownership-rules)
4. [Pricing & Payment Rules](#4-pricing--payment-rules)
5. [Promotion Rules](#5-promotion-rules)
6. [Order Lifecycle Rules](#6-order-lifecycle-rules)
7. [Identity & Authorization Rules](#7-identity--authorization-rules)
8. [Administrative Rules](#8-administrative-rules)
9. [Rule Traceability Matrix](#9-rule-traceability-matrix)
10. [Glossary](#10-glossary)
11. [References](#11-references)

---

## 1. Rule Format

Each rule states: the rule itself, why it exists, where it applies, and how exceptions are handled.

---

## 2. Catalog & Product Rules

### BRULE-1 — Festival Taxonomy

**Rule:** The catalog recognizes four active festivals: Relationship, Bakra Eid, Ramadan Eid, and Mother's Day. Additional festival entries may appear in navigation as forward-looking entries without corresponding catalog data.

**Rationale:** These are the festivals the business currently maintains photographed, priced product data for.

**Applies To:** Catalog content management and product listing.

**Exception Handling:** A navigation link to a festival with no catalog data returns an empty product list rather than an error.

### BRULE-2 — Category Slug Normalization

**Rule:** The catalog recognizes four product categories: Onesie, Romper, Sleep Suit, T-Shirt. Common alternate spellings are normalized to the standard category before any catalog query.

**Rationale:** Ensures a consistent catalog view regardless of which part of the interface a customer arrives from.

**Applies To:** Product listing and navigation.

**Exception Handling:** An unrecognized category returns an empty result rather than an error.

### BRULE-3 — Category Color Allowlist

**Rule:** A product's available colors are constrained by its category:

| Category | Allowed Colors |
|---|---|
| Onesie | All catalog colors |
| Romper | All catalog colors |
| Sleep Suit | All catalog colors **except Black** |
| T-Shirt | **White and Black only** |

**Rationale:** Reflects the business's manufacturing and printing capabilities — these are not arbitrary interface restrictions but a direct encoding of what can be produced.

**Applies To:** Catalog content management and import.

**Exception Handling:** A color outside the allowlist for its category is flagged for review rather than silently accepted or discarded, catching data-entry inconsistencies before they reach customers.

### BRULE-4 — Featured Products Selection Basis

**Rule:** The "Best Sellers" homepage sections present a curated, rotating selection of products, refreshed regularly. They are not ranked by a sales-performance metric.

**Rationale:** Presents an appealing, varied selection to customers while the business's sales-analytics capability is developed further.

**Applies To:** Homepage merchandising.

**Exception Handling:** None — a permanent characteristic of the feature until a sales-ranking capability is introduced (see Future Roadmap).

### BRULE-5 — No Placeholder Content

**Rule:** Any section of the interface driven by business-managed data (Shop by Theme, Shop by Category, dashboard metrics) displays nothing when the underlying data is genuinely empty, rather than substituting placeholder content.

**Rationale:** Ensures customers and staff only ever see genuine, current information.

**Applies To:** Homepage merchandising and the administrative dashboard.

**Exception Handling:** None.

---

## 3. Personalization & Data Ownership Rules

### BRULE-6 — Photo Ownership Scoping

**Rule:** A customer-uploaded personalization photo is stored in a location scoped to the uploading customer's own account. Any request to reference a photo not scoped to the requesting customer's own account is rejected.

**Rationale:** Protects each customer's uploaded images from being accessed or used by any other account.

**Applies To:** Personalization, cart, and checkout.

**Exception Handling:** One explicit, server-controlled exception: a verified administrator fulfilling a specific order may retrieve a short-lived, read-only link to the photo referenced by that order only (FR-44). This is not a general administrator override — there is no path to browse or list a customer's photos outside the context of one order being fulfilled.

---

## 4. Pricing & Payment Rules

### BRULE-7 — Catalog Price Authority

**Rule:** The price charged for any item is always the current price held in the catalog, applied at checkout time. A price value submitted by the customer's browser is never used in any total calculation.

**Rationale:** Guarantees pricing integrity regardless of what a customer's device sends, protecting both the business and the customer from pricing inconsistencies.

**Applies To:** Checkout.

**Exception Handling:** If a referenced product or variant cannot be found, the specific item is rejected and named, rather than a price being assumed or the item silently dropped.

### BRULE-8 — Payment Order Precedes Local Order

**Rule:** A payment order is created with the payment gateway before any local order record is written. If payment order creation is unsuccessful, no local order record exists.

**Rationale:** Ensures an order is never shown as placed unless a corresponding payment process has genuinely begun.

**Applies To:** Checkout.

**Exception Handling:** None.

### BRULE-9 — Independent Payment Verification

**Rule:** An order is only marked as paid after the platform independently verifies the payment with the payment gateway, including a cryptographic signature check and cross-referencing the specific order the payment belongs to. A client-reported "payment succeeded" is never sufficient on its own.

**Rationale:** Payment confirmation must always be independently established, not assumed from what the customer's browser reports, and must be tied specifically to the order it was collected for.

**Applies To:** Checkout and payment confirmation.

**Exception Handling:** None; this check is also idempotent — a repeated confirmation on an already-verified order does not process twice.

### BRULE-10 — Test Mode Is Explicitly Labeled and Configuration-Gated

**Rule:** When Test Payment Mode is enabled, the platform never behaves as though a production payment occurred. Every simulated payment is visibly labeled to the customer, and the platform never accepts a test-mode payment reference as valid unless Test Payment Mode is genuinely active at the point of verification.

**Rationale:** Test Payment Mode exists solely to validate the purchase journey ahead of production go-live, and must never be mistaken for, or left active during, production operation.

**Applies To:** Checkout and payment confirmation.

**Exception Handling:** None — an all-or-nothing configuration with no partial state.

---

## 5. Promotion Rules

### BRULE-11 — Festival Savings Tiers

**Rule:** The platform applies a single, non-stacking automatic discount based on cart subtotal:

| Subtotal Threshold | Discount |
|---|---|
| ≥ ₹2,399 | ₹300 off |
| ≥ ₹1,799 (and < ₹2,399) | ₹200 off |
| ≥ ₹1,199 (and < ₹1,799) | ₹100 off |
| < ₹1,199 | No discount |

**Rationale:** A merchandising mechanism to encourage a larger basket size, applied consistently so the amount charged always matches what the customer is shown.

**Applies To:** Checkout.

**Exception Handling:** None; tiers never stack.

### BRULE-12 — Coupon Types & Evaluation

**Rule:** A coupon has one of three types — percentage, flat amount, or free shipping — and is valid only if it is active, within any configured validity window, the cart subtotal meets its minimum value, and its usage limit has not been reached.

**Rationale:** A single evaluation process is used both for the checkout preview and the final checkout step, so what a customer is shown before submitting always matches what actually happens.

**Applies To:** Checkout.

**Exception Handling:** An invalid coupon is explicitly rejected with a reason at the preview step; if a coupon becomes invalid between preview and final submission, the order still succeeds without the discount rather than blocking checkout.

### BRULE-13 — Shipping Threshold

**Rule:** Standard shipping is free for orders with a subtotal of ₹999 or more; otherwise a flat ₹49 fee applies. A free-shipping coupon waives the fee regardless of subtotal.

**Rationale:** A standard incentive to increase basket size.

**Applies To:** Checkout.

**Exception Handling:** None.

---

## 6. Order Lifecycle Rules

### BRULE-14 — Order Status Values

**Rule:** An order's fulfillment status is one of seven values: Pending, Confirmed, Processing, Shipped, Delivered, Cancelled, Returned. Payment status (Pending / Paid) is tracked separately and is never conflated with fulfillment status — an order can be Confirmed without yet being Paid (for example, during Test Payment Mode validation).

**Rationale:** Order fulfillment progress and payment collection are genuinely independent concerns and are tracked as such.

**Applies To:** Order management, throughout the customer and administrative interfaces.

**Exception Handling:** None.

### BRULE-15 — Cancellable Statuses

**Rule:** A customer may cancel their own order only while its status is Pending, Confirmed, or Processing. Once Shipped, Delivered, Cancelled, or Returned, self-service cancellation is not offered.

**Rationale:** Once a garment is shipped, cancellation becomes a logistics and returns process rather than a simple status change, and is outside self-service scope.

**Applies To:** Order management.

**Exception Handling:** A cancellation attempt against an ineligible order is rejected, naming the current status.

### BRULE-16 — Refund Handling

**Rule:** Cancelling an order that was already paid flags it for refund handling by staff. No automated refund transaction is initiated by the platform.

**Rationale:** Ensures every cancelled, paid order is clearly and visibly routed for follow-up, rather than being left unresolved.

**Applies To:** Order cancellation.

**Exception Handling:** An unpaid order's cancellation does not set this flag, since nothing was collected.

### BRULE-17 — Single Source of Truth for Order Totals

**Rule:** An order's cost breakdown (subtotal, Festival Savings, discount, shipping, total) is computed once, at order-creation time, and stored on the order record. Every later view of that order — confirmation screen, order history, administrative detail, invoice, order tracking — reads the stored values.

**Rationale:** Guarantees the customer, the business, and every system view of an order always agree on its total.

**Applies To:** Order management, throughout every order-bearing view.

**Exception Handling:** None.

---

## 7. Identity & Authorization Rules

### BRULE-18 — Independently Verified Identity

**Rule:** A user's identity is only ever established through independent, cryptographic verification of their authenticated session. An unverified or client-supplied identity claim is never trusted. Administrator status is resolved by reading the account's own verified record — never assumed from a session token alone.

**Rationale:** This is the platform's foundational security invariant: every action taken on behalf of a user, and every administrator capability, depends on identity being independently and verifiably established, not merely asserted.

**Applies To:** Every authenticated and administrative capability across the platform.

**Exception Handling:** None — there is no legitimate bypass of this rule.

### BRULE-19 — Profile Updates Never Affect Unrelated Fields

**Rule:** Any update to a customer's profile modifies only the fields explicitly submitted in that update, leaving every other stored field — including account role — unaffected.

**Rationale:** Ensures a routine profile edit (such as updating a name or phone number) can never have an unintended effect on unrelated account data.

**Applies To:** Customer account management.

**Exception Handling:** None.

---

## 8. Administrative Rules

### BRULE-20 — Product Name Consistency

**Rule:** A product's storefront-facing name and its administrative title are kept consistent. An update to one is reflected in the other.

**Rationale:** Ensures a product rename made by staff is always reflected on the live storefront, not only within the administrative view.

**Applies To:** Product management.

**Exception Handling:** None.

### BRULE-21 — Single Active Theme

**Rule:** At most one promotional theme is active on the storefront at any time. Activating a theme automatically deactivates whichever theme was previously active.

**Rationale:** The storefront's theme-driven merchandising is designed around exactly one live theme at a time, keeping the customer experience unambiguous.

**Applies To:** Theme management.

**Exception Handling:** None.

### BRULE-22 — At Least One Administrator Must Always Exist

**Rule:** A request to remove administrator access from the platform's last remaining administrator is rejected.

**Rationale:** Ensures administrative access to the platform can never be inadvertently lost.

**Applies To:** User management.

**Exception Handling:** The rejection is explicit and visible to the acting administrator.

---

## 9. Rule Traceability Matrix

| Rule | Related Functional Requirement(s) | Related Business Requirement(s) |
|---|---|---|
| BRULE-1 | FR-1 | BR-1 |
| BRULE-2 | FR-2 | BR-2 |
| BRULE-3 | FR-3, FR-4 | BR-4 |
| BRULE-4 | FR-6 | BR-6 |
| BRULE-5 | FR-8, FR-40 | BR-8, BR-39 |
| BRULE-6 | FR-10, FR-11, FR-44 | BR-10, BR-11 |
| BRULE-7 | FR-15 | BR-15 |
| BRULE-8 | FR-17 | BR-17 |
| BRULE-9 | FR-18 | BR-18 |
| BRULE-10 | FR-19 | BR-19 |
| BRULE-11 | FR-20 | BR-20 |
| BRULE-12 | FR-21 | BR-21, BR-22 |
| BRULE-13 | FR-22 | BR-23 |
| BRULE-14 | FR-23 | BR-24 |
| BRULE-15 | FR-24 | BR-25 |
| BRULE-16 | FR-25 | BR-26 |
| BRULE-17 | FR-28 | BR-29 |
| BRULE-18 | FR-29, FR-30, FR-41, FR-45 | BR-40, BR-42 |
| BRULE-19 | FR-31 | BR-31 |
| BRULE-20 | FR-34 | BR-33 |
| BRULE-21 | FR-37 | BR-36 |
| BRULE-22 | FR-38, FR-49 | BR-37 |

---

## 10. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 11. References

- WP-BRD-001, WP-FRS-001 (parent documents)

---

*End of Business Rules Document. Next document in sequence: User Stories.*
