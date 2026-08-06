---
title: Functional Requirements Specification — Witty Prints
---

# Functional Requirements Specification (FRS)
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-FRS-001 |
| Version | 1.1 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-SRS-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |
| 1.1 | 2026-08-05 | Added FR-42–FR-45 (§9a) — wishlist management, bulk catalog import, administrator review of a customer's personalization photo, and administrator account creation. These capabilities existed in the platform at 1.0 but had no formal requirement entry; added here rather than left implicit. |
| 1.2 | 2026-08-05 | Added FR-46–FR-49 (§9b) — customer detail aggregation, account password change, account block/unblock, and role promotion/demotion. Previously folded implicitly into FR-38; broken out since each is independently triggerable and independently significant (block/unblock revokes sign-in; role change is privilege-affecting). |

This document provides the full behavioral specification for every `FR-xxx` introduced in WP-SRS-001 §3: inputs, processing logic, outputs, validation, and error handling. Each entry uses a fixed template so the document remains scannable across all 49 requirements.

---

## Table of Contents

1. [How to Read This Document](#1-how-to-read-this-document)
2. [MOD-CAT — Catalog & Discovery](#2-mod-cat--catalog--discovery)
3. [MOD-PERS — Personalization](#3-mod-pers--personalization)
4. [MOD-CART — Cart & Checkout](#4-mod-cart--checkout)
5. [MOD-PAY — Payments](#5-mod-pay--payments)
6. [MOD-PROMO — Promotions & Pricing](#6-mod-promo--promotions--pricing)
7. [MOD-ORD — Order Management](#7-mod-ord--order-management)
8. [MOD-ACCT — Customer Account](#8-mod-acct--customer-account)
9. [MOD-ADMIN — Administrative Operations](#9-mod-admin--administrative-operations)
9a. [Additional Requirements — Added in Version 1.1](#9a-additional-requirements--added-in-version-11)
9b. [Additional Requirements — Added in Version 1.2](#9b-additional-requirements--added-in-version-12)
10. [Glossary](#10-glossary)
11. [References](#11-references)

---

## 1. How to Read This Document

Every requirement below follows this structure:

- **Actor** — who initiates the behavior
- **Trigger** — the action that starts it
- **Preconditions** — what must be true before the behavior can proceed
- **Processing** — the system's logic, in the order it executes
- **Postconditions / Output** — the resulting state and response
- **Validation & Error Handling** — every rejection path and its cause
- **Related Business Rule(s)** — cross-reference into the Business Rules Document (`BRULE-xxx`)

---

## 2. MOD-CAT — Catalog & Discovery

### FR-1 — Festival-Filtered Product Listing

| Field | Detail |
|---|---|
| Actor | Guest or Customer |
| Trigger | Requesting a festival-scoped product listing |
| Preconditions | Festival is one of the four active festivals (Relationship, Bakra Eid, Ramadan Eid, Mother's Day) |
| Processing | Retrieve the product catalog and filter by matching festival |
| Output | List of product summaries (id, slug, name, thumbnail, price, sale price) |
| Validation & Errors | An unrecognized festival returns an empty result set, not an error, so a mistyped or retired festival never surfaces a broken page to a browsing customer |
| Related Rule | BRULE-1 (Festival Taxonomy) |

### FR-2 — Category-Filtered, Festival-Grouped Listing

| Field | Detail |
|---|---|
| Actor | Guest or Customer |
| Trigger | Requesting a category-scoped product listing |
| Preconditions | Category normalizes to one of Onesie, Romper, Sleep Suit, T-Shirt (plural/hyphen aliases accepted and normalized) |
| Processing | Retrieve products by category across all festivals; group results by festival, preserving a natural, first-seen order so the grouped sections read consistently |
| Output | Products grouped into festival-labeled sections (e.g., "Relationship," "Bakra Eid") |
| Validation & Errors | If no products match, an empty grouped result is returned |
| Related Rule | BRULE-2 (Category Slug Normalization) |

### FR-3 / FR-4 — Color Variant Retrieval & Category Color Allowlist

| Field | Detail |
|---|---|
| Actor | Guest or Customer (retrieval); Administrator / Catalog Pipeline (allowlist enforcement) |
| Trigger | Requesting product detail for retrieval; product creation/import for allowlist enforcement |
| Preconditions | Product exists with at least one color variant |
| Processing (retrieval) | Retrieve each color variant's color, color code, identifier, stock level, and ordered image gallery |
| Processing (allowlist) | Compare each discovered/entered color against the category's allowed set (Onesie: all; Romper: all; Sleep Suit: all except Black; T-Shirt: White and Black only) |
| Output | Full variant list on retrieval; a validation flag (not a silent drop) on an out-of-allowlist color during catalog import |
| Validation & Errors | An import-time color outside the allowlist is recorded in the validation report, not silently discarded and not silently allowed |
| Related Rule | BRULE-3 (Category Color Allowlist) |

### FR-5 — Site Search

| Field | Detail |
|---|---|
| Actor | Guest or Customer |
| Trigger | Search query submission |
| Preconditions | Non-empty query string |
| Processing | Case-insensitive match against product name, title, and identifier fields |
| Output | Matching product summaries |
| Validation & Errors | Empty query returns an empty result set; no minimum-length restriction is enforced |
| Related Rule | — |

### FR-6 — Featured Products Selection

| Field | Detail |
|---|---|
| Actor | Guest or Customer (viewer) |
| Trigger | Homepage load |
| Preconditions | At least one active product exists |
| Processing | Select a curated set of products, refreshed on each page load |
| Output | Featured product cards |
| Validation & Errors | If fewer products exist than the display count, all available products are shown |
| Related Rule | BRULE-4 (Featured Products Selection Basis) |

### FR-7 — Recently Viewed Tracking

| Field | Detail |
|---|---|
| Actor | Guest or Customer |
| Trigger | Any product detail page view |
| Preconditions | None |
| Processing | Record the product to a capped, deduplicated, most-recent-first view history; the homepage "Recently Viewed" section reads this history, excluding the product currently being viewed if applicable |
| Output | A rendered rail of previously viewed products; the section is omitted entirely for a first-time visitor with no history |
| Validation & Errors | No error state — absence of history is a valid, expected state |
| Related Rule | — |

### FR-8 — Theme / Category Homepage Data

| Field | Detail |
|---|---|
| Actor | Guest or Customer |
| Trigger | Homepage load |
| Preconditions | At least one active theme or category record exists |
| Processing | Retrieve theme and category content managed through the administrative panel, each including a banner image |
| Output | Rendered "Shop by Theme" and "Shop by Category" homepage sections |
| Validation & Errors | If no records exist, the section renders nothing rather than falling back to placeholder content |
| Related Rule | BRULE-5 (No Placeholder Content) |

---

## 3. MOD-PERS — Personalization

### FR-9 — Custom Name Field

| Field | Detail |
|---|---|
| Actor | Customer |
| Trigger | "Add to Cart" on a product detail page |
| Preconditions | A product and (where applicable) color/size have been selected |
| Processing | The entered text is attached to the cart line item; it is optional and validated for length and character content at the input layer |
| Output | Cart item carries the custom name |
| Validation & Errors | An empty value is valid — personalization is optional |
| Related Rule | — |

### FR-10 — Photo Upload

| Field | Detail |
|---|---|
| Actor | Customer |
| Trigger | "Upload Custom Design/Photo" control on the product detail page |
| Preconditions | Customer is authenticated (upload requires a secure, customer-scoped storage destination) |
| Processing | A secure, time-limited upload location is issued, scoped to the customer's own account; the file (JPEG/PNG/WebP, up to 10MB) is uploaded directly to secure storage; the resulting reference is attached to the cart item |
| Output | Cart item carries a photo reference; the photo file itself is never routed through the application's own request handling |
| Validation & Errors | File type/size rejected client-side before an upload location is requested; server-side, any request to view or reference a photo is rejected unless it belongs to the requesting customer's own account |
| Related Rule | BRULE-6 (Photo Ownership Scoping) |

### FR-11 — Personalization Persistence Through Order Lifecycle

| Field | Detail |
|---|---|
| Actor | System (checkout process) |
| Trigger | Order creation |
| Preconditions | A cart or direct checkout submission containing personalization on one or more items |
| Processing | Each item's personalization fields are copied into the order record at checkout time and are not re-derived or looked up later |
| Output | Every subsequent view of the order (customer order history, admin order detail, invoice) reflects the exact personalization captured at checkout |
| Validation & Errors | A checkout attempt to reference a photo not owned by the requesting customer is rejected, mirroring FR-10's ownership check |
| Related Rule | BRULE-6 |

---

## 4. MOD-CART — Checkout

### FR-12 — Persistent Cart

| Field | Detail |
|---|---|
| Actor | Customer |
| Trigger | Add/remove/update cart item; cart page load |
| Preconditions | Customer is authenticated |
| Processing | Cart items are stored and retrieved against the customer's own account |
| Output | Cart contents consistent across devices and sessions for the same account |
| Validation & Errors | An unauthenticated cart request is rejected |
| Related Rule | — |

### FR-13 — Address Capture

| Field | Detail |
|---|---|
| Actor | Customer |
| Trigger | Checkout page load and submission |
| Preconditions | Cart is non-empty |
| Processing | Billing address fields are always required; shipping address fields are required unless "Ship to the same address" is checked, in which case the billing address is duplicated into the shipping address at submission time |
| Output | Billing and shipping address details attached to the checkout submission |
| Validation & Errors | Missing required fields (full name, phone, address line 1, city, state, postal code, country) block submission before any request is sent |
| Related Rule | — |

### FR-14 — Save Address to Profile (Opt-In)

| Field | Detail |
|---|---|
| Actor | Customer |
| Trigger | "Save this address to my profile" checkbox at checkout |
| Preconditions | Customer is authenticated |
| Processing | Only if explicitly checked, the billing (and, if distinct, shipping) address is written to the customer's saved address book, updating an existing entry of that type or creating one |
| Output | Address book updated |
| Validation & Errors | A failure to save the address does not block checkout — it is treated as a non-fatal notice, since the order itself already carries the address independently |
| Related Rule | — |

### FR-15 — Accurate Checkout Pricing

| Field | Detail |
|---|---|
| Actor | System (checkout process) |
| Trigger | Checkout submission |
| Preconditions | Cart or direct-item checkout submission received |
| Processing | For every item, the system looks up the current catalog record and reads its authoritative price; any price value supplied by the client is disregarded |
| Output | Subtotal, Festival Savings, discount, shipping, and total are all computed from authoritative catalog prices only |
| Validation & Errors | If a referenced product or variant is no longer available, the item is rejected, naming the specific item |
| Related Rule | BRULE-7 (Catalog Price Authority) |

### FR-16 — Terms Acceptance Gate

| Field | Detail |
|---|---|
| Actor | Customer |
| Trigger | "Place order" submission |
| Preconditions | — |
| Processing | The order-placement form will not submit unless the terms-and-conditions checkbox is checked |
| Output | Submission proceeds only once checked |
| Validation & Errors | Unchecked state shows an inline validation message and blocks submission |
| Related Rule | — |

---

## 5. MOD-PAY — Payments

### FR-17 — Payment Order Creation

| Field | Detail |
|---|---|
| Actor | System (checkout process) |
| Trigger | Checkout submission, after accurate pricing (FR-15) succeeds |
| Preconditions | Production payment mode is active; payment gateway credentials are available |
| Processing | A payment order is created with the payment gateway, authenticated with secure merchant credentials, before any local order record is written |
| Output | A payment order reference, returned to the client for use in the payment interface |
| Validation & Errors | If payment order creation fails for any reason, the checkout submission fails and no local order record is created — no partial or false success state is possible |
| Related Rule | BRULE-8 (Payment Order Precedes Local Order) |

### FR-18 — Payment Confirmation Verification

| Field | Detail |
|---|---|
| Actor | System (post-payment confirmation) |
| Trigger | Payment confirmation submission |
| Preconditions | Caller is authenticated; the referenced order exists and belongs to the caller |
| Processing | Independently verifies the payment's authenticity with the payment gateway using a cryptographic signature check, and cross-checks that the submitted payment order reference matches the one stored on the order at creation time, preventing a valid confirmation for a *different* order from being applied to this one |
| Output | On success: order marked paid and confirmed, with a payment timestamp recorded |
| Validation & Errors | Any mismatch (signature, reference cross-check, ownership, missing field) results in a rejection with no state change; the operation is idempotent — a repeated confirmation on an already-verified order does not process twice |
| Related Rule | BRULE-9 (Independent Payment Verification) |

### FR-19 — Test Payment Mode

| Field | Detail |
|---|---|
| Actor | System |
| Trigger | Same as FR-17/FR-18, when Test Payment Mode is enabled by configuration |
| Preconditions | Test Payment Mode enabled |
| Processing | The purchase journey completes without engaging the production payment gateway; the interface presents a clear "Test Payment Mode" notice and a short simulated processing step, then proceeds through the same confirmation path as a production payment |
| Output | A fully realistic order-confirmation experience with no production payment gateway involvement |
| Validation & Errors | Test-mode payment references are only ever accepted while Test Payment Mode is genuinely active |
| Related Rule | BRULE-10 (Test Mode Is Explicitly Labeled and Configuration-Gated) |

---

## 6. MOD-PROMO — Promotions & Pricing

### FR-20 — Festival Savings Calculation

| Field | Detail |
|---|---|
| Actor | System |
| Trigger | Checkout submission |
| Preconditions | Accurate subtotal (FR-15) is available |
| Processing | Applies the single highest qualifying tier: ₹300 off ≥ ₹2,399; else ₹200 off ≥ ₹1,799; else ₹100 off ≥ ₹1,199; else ₹0 |
| Output | Festival Savings value included in the order total |
| Validation & Errors | Tiers do not stack; a subtotal qualifying for multiple tiers only receives the highest one |
| Related Rule | BRULE-11 (Festival Savings Tiers) |

### FR-21 — Coupon Validation & Application

| Field | Detail |
|---|---|
| Actor | Customer (entry), System (validation) |
| Trigger | Checkout preview and, again, order submission |
| Preconditions | A coupon code is supplied |
| Processing | Checks: coupon exists, is active, is within any configured validity window, meets the minimum cart value, and has not reached its usage limit; computes the discount by type (percentage, flat amount, free shipping) |
| Output | A discount amount and, where applicable, a shipping waiver, applied to the order total; on successful checkout, the coupon's usage count is incremented |
| Validation & Errors | An invalid, expired, or exhausted coupon does not block checkout at the final submission step, but is explicitly rejected with a reason at the preview step, so the customer is told why before placing the order |
| Related Rule | BRULE-12 (Coupon Types & Evaluation) |

### FR-22 — Free Shipping Threshold

| Field | Detail |
|---|---|
| Actor | System |
| Trigger | Checkout submission |
| Preconditions | Accurate subtotal available |
| Processing | Shipping is waived if subtotal meets the free-shipping threshold, or a coupon grants free shipping; otherwise the standard fee applies |
| Output | Shipping value included in the order total |
| Validation & Errors | — |
| Related Rule | BRULE-13 (Shipping Threshold) |

---

## 7. MOD-ORD — Order Management

### FR-23 — Order Status Lifecycle

| Field | Detail |
|---|---|
| Actor | System / Administrator |
| Trigger | Order creation, payment confirmation, and administrative status updates |
| Preconditions | — |
| Processing | An order is created as Pending; upon payment confirmation it becomes Confirmed; an administrator may subsequently move it through Processing → Shipped → Delivered, or set Cancelled/Returned |
| Output | The current status, rendered consistently (see FR-28) |
| Related Rule | BRULE-14 (Order Status Values) |

### FR-24 — Customer Self-Service Cancellation Eligibility

| Field | Detail |
|---|---|
| Actor | Customer |
| Trigger | Order cancellation request |
| Preconditions | Caller is authenticated and owns the order |
| Processing | Reject unless the order's current status is Pending, Confirmed, or Processing; if eligible, set status to Cancelled and record who cancelled it and when |
| Output | Updated order record; the Cancel action is no longer offered once ineligible |
| Validation & Errors | An order already Shipped, Delivered, Cancelled, or Returned is rejected, naming the current status |
| Related Rule | BRULE-15 (Cancellable Statuses) |

### FR-25 — Refund Flagging

| Field | Detail |
|---|---|
| Actor | System |
| Trigger | Successful cancellation (FR-24) of an order that was already paid |
| Preconditions | Cancellation eligibility already confirmed |
| Processing | The order is flagged for refund handling; no automated refund transaction is initiated |
| Output | Order flagged; customer sees an on-screen note that a refund is being processed; the flag is visible to staff for follow-up |
| Validation & Errors | An unpaid order cancellation does not set this flag, since nothing was collected to refund |
| Related Rule | BRULE-16 (Refund Handling) |

### FR-26 — Guest Order Tracking

| Field | Detail |
|---|---|
| Actor | Guest |
| Trigger | Order tracking submission (order number and email) |
| Preconditions | Both fields supplied |
| Processing | Looks up the order and confirms the supplied email matches the order's customer email; no account is required |
| Output | Order status and summary detail |
| Validation & Errors | A mismatched email or non-existent order number returns a generic "not found" response |
| Related Rule | — |

### FR-27 — Invoice Generation

| Field | Detail |
|---|---|
| Actor | Customer or Administrator |
| Trigger | "Print Invoice" action on any order view |
| Preconditions | Order data is loaded in the current view |
| Processing | Formats the order's stored data (items, addresses, cost breakdown) into a print-ready view |
| Output | A printable/PDF-savable invoice |
| Related Rule | — |

### FR-28 — Consistent Order Totals Across Views

| Field | Detail |
|---|---|
| Actor | System |
| Trigger | Any order-bearing view render (confirmation, order history, admin detail, invoice, order tracking) |
| Preconditions | — |
| Processing | Every view reads the same stored order figures rather than recomputing or reconstructing them |
| Output | Identical totals on every surface for the same order |
| Related Rule | BRULE-17 (Single Source of Truth for Order Totals) |

---

## 8. MOD-ACCT — Customer Account

### FR-29 / FR-30 — Registration, Authentication, and Session Continuity

| Field | Detail |
|---|---|
| Actor | Guest / Customer |
| Trigger | Registration or login submission; any subsequent authenticated request |
| Preconditions | — |
| Processing | Registration creates a secure account record; login authenticates and issues a session; every authenticated request's session is independently verified; on session expiry, the client automatically attempts one silent renewal before retrying, sharing a single renewal across concurrent requests |
| Output | A working authenticated session that continues beyond a single session token's lifetime without the customer needing to log in again |
| Validation & Errors | An unverifiable or expired session results in a prompt to log in again |
| Related Rule | BRULE-18 (Independently Verified Identity) |

### FR-31 — Profile Management

| Field | Detail |
|---|---|
| Actor | Customer |
| Trigger | Profile update submission |
| Preconditions | Authenticated |
| Processing | Updates name, display name, and phone fields on the existing profile without affecting other fields; a separate action handles password change |
| Output | Updated profile |
| Validation & Errors | Updates only ever affect the submitted fields, so unrelated profile data (such as account role) is never affected by a routine edit |
| Related Rule | BRULE-19 (Profile Updates Never Affect Unrelated Fields) |

### FR-32 — Address Book Management

| Field | Detail |
|---|---|
| Actor | Customer |
| Trigger | Address create/update/delete request |
| Preconditions | Authenticated |
| Processing | Full management of billing/shipping address records scoped to the caller; a "use billing as shipping" preference is tracked separately and honored at checkout |
| Output | Current address book state |
| Validation & Errors | An address not belonging to the caller is rejected |
| Related Rule | — |

### FR-33 — Order History Listing

| Field | Detail |
|---|---|
| Actor | Customer |
| Trigger | Order history page load |
| Preconditions | Authenticated |
| Processing | Retrieve every order belonging to the customer, most recent first, with full detail available inline |
| Output | Array of the customer's own orders |
| Related Rule | — |

---

## 9. MOD-ADMIN — Administrative Operations

### FR-34 — Product & Variant Management

| Field | Detail |
|---|---|
| Actor | Administrator |
| Trigger | Product create/update/delete |
| Preconditions | Caller is a verified administrator (FR-41) |
| Processing | Creates or updates the product record, keeping the storefront-facing name consistent with the admin-entered title on every update; variant updates replace the full set of color variants from the submitted data, each carrying its own image gallery |
| Output | Updated product and variant records, immediately reflected on the storefront |
| Validation & Errors | The administrative interface loads existing variant images into the edit form before allowing a save, to prevent accidental loss of existing images when editing an unrelated field |
| Related Rule | BRULE-20 (Product Name Consistency) |

### FR-35 — Order Search, Filter & Status Update

| Field | Detail |
|---|---|
| Actor | Administrator |
| Trigger | Order list search/filter; order status update |
| Preconditions | Caller is a verified administrator |
| Processing | Filtering by status and by a search term matching customer name, email, or order number; status update accepts any of the fixed status values |
| Output | Filtered order list; updated order status, immediately visible to the customer on their own order history |
| Related Rule | — |

### FR-36 — Coupon Management

| Field | Detail |
|---|---|
| Actor | Administrator |
| Trigger | Coupon create/update |
| Preconditions | Caller is a verified administrator |
| Processing | Create/edit coupon fields (type, value, expiry, minimum cart value, usage limit, active state); a dedicated toggle flips the active state without requiring a full edit |
| Output | Updated coupon, immediately usable (or blocked) at checkout |
| Related Rule | BRULE-12 |

### FR-37 — Single Active Theme Enforcement

| Field | Detail |
|---|---|
| Actor | Administrator |
| Trigger | Theme activation |
| Preconditions | Caller is a verified administrator |
| Processing | Activating a theme also deactivates whichever theme was previously active, in the same operation |
| Output | Exactly zero or one active theme at all times |
| Related Rule | BRULE-21 (Single Active Theme) |

### FR-38 — User Search, Role Management & Safeguard

| Field | Detail |
|---|---|
| Actor | Administrator |
| Trigger | User list search/filter; role or profile update |
| Preconditions | Caller is a verified administrator |
| Processing | Filtering by role, status, and search term; a demotion request is rejected if it would leave zero remaining administrators |
| Output | Updated user record |
| Validation & Errors | Demoting the last administrator is rejected with an explicit message |
| Related Rule | BRULE-22 (At Least One Administrator Must Always Exist) |

### FR-39 — Reporting Export

| Field | Detail |
|---|---|
| Actor | Administrator |
| Trigger | "Export" action on the admin Orders page |
| Preconditions | An order list is currently loaded (filtered or unfiltered) |
| Processing | Generates an export from whatever is currently loaded/filtered, including customer, billing, shipping, items, coupon, and cost-breakdown detail |
| Output | A downloadable spreadsheet file |
| Related Rule | — |

### FR-40 — Admin Dashboard Summary Counts

| Field | Detail |
|---|---|
| Actor | Administrator |
| Trigger | Admin dashboard page load |
| Preconditions | Caller is a verified administrator |
| Processing | Aggregates live counts of products, orders, and users at request time |
| Output | Dashboard summary tiles reflecting real, current figures |
| Related Rule | BRULE-5 |

### FR-41 — Administrative Authorization Gate (Cross-Cutting)

| Field | Detail |
|---|---|
| Actor | System |
| Trigger | Every request to an administrative capability |
| Preconditions | — |
| Processing | Independently resolves the caller's verified identity, then confirms that account's administrator status against its own stored record |
| Output | Access is granted only when both checks pass; otherwise the request is rejected |
| Related Rule | BRULE-18 |

---

## 9a. Additional Requirements — Added in Version 1.1

These four requirements existed in the running platform at Version 1.0 but had no formal entry — added here rather than left implicit, per the same standard applied to every other requirement in this document.

### FR-42 — Wishlist Management (MOD-ACCT)

| Field | Detail |
|---|---|
| Actor | Customer |
| Trigger | Save/heart control on a product card or product detail page; "Remove" from the wishlist view |
| Preconditions | Customer is authenticated |
| Processing | Adds or removes the product from the customer's own saved list; the list is scoped to the authenticated account, not a device or browser session |
| Output | Updated wishlist, visible from the account area and reflected on any product card already showing a saved state |
| Validation & Errors | An unauthenticated request is rejected |
| Related Rule | — |

### FR-43 — Bulk Catalog Import (MOD-ADMIN)

| Field | Detail |
|---|---|
| Actor | Administrator |
| Trigger | CSV file selected on the admin Bulk Upload page |
| Preconditions | Caller is a verified administrator |
| Processing | Parses the uploaded file and previews the resulting rows for review before anything is committed; on confirmation, creates or updates the corresponding product and variant records |
| Output | Import summary (rows processed, rows skipped, and why); catalog updated for every row that passed validation |
| Validation & Errors | A structurally invalid row (a missing required field, a non-numeric price, etc.) is skipped and reported individually rather than aborting the entire import |
| Related Rule | — |

### FR-44 — Administrator Review of a Customer's Personalization Photo (MOD-ADMIN)

| Field | Detail |
|---|---|
| Actor | Administrator |
| Trigger | "View Photo" action on an order containing a photo-personalized item |
| Preconditions | Caller is a verified administrator; the order contains a photo reference |
| Processing | Issues a short-lived, read-only link to the specific photo referenced by the order being fulfilled |
| Output | The photo is viewable for order-fulfillment purposes |
| Validation & Errors | Access is always scoped to the specific photo referenced by an existing order — there is no general browse of customers' uploaded photos |
| Related Rule | BRULE-6 (Photo Ownership Scoping) — this is the one explicit, server-controlled exception to it |

### FR-45 — Administrator Account Creation (MOD-ADMIN)

| Field | Detail |
|---|---|
| Actor | Administrator |
| Trigger | "Create Admin" action on the admin Users page |
| Preconditions | Caller is a verified administrator (FR-41) |
| Processing | Creates a new account with administrator access and a one-time temporary password, shown once at creation |
| Output | New administrator account, able to sign in and required to set a permanent password |
| Validation & Errors | Only reachable by an already-verified administrator — there is no unauthenticated or self-service path to administrator access |
| Related Rule | BRULE-18 (Independently Verified Identity) |

---

## 9b. Additional Requirements — Added in Version 1.2

FR-38 (User Search, Role Management & Safeguard) originally folded detail-view, block/unblock, and role-change together. Broken out here into four independently-triggerable requirements — each has its own actor trigger and, for block/unblock and role change, its own real-world consequence (sign-in is revoked; privilege changes) that deserves its own line rather than being implicit inside a broader requirement.

### FR-46 — Customer Detail Aggregation (MOD-ADMIN)

| Field | Detail |
|---|---|
| Actor | Administrator |
| Trigger | Selecting a customer from the admin Users list |
| Preconditions | Caller is a verified administrator |
| Processing | Server-side aggregation of the customer's profile, billing/shipping addresses, order history with summary counts, total spent, wishlist, and coupon usage into a single response |
| Output | One aggregated customer detail payload — never assembled client-side from separate calls |
| Related Rule | — |

### FR-47 — Account Password Change (MOD-ACCT)

| Field | Detail |
|---|---|
| Actor | Customer |
| Trigger | "Change Password" action in Account Details |
| Preconditions | Customer is authenticated and supplies their current password |
| Processing | Verifies the current password; if valid, sets the new password against the platform's password policy |
| Output | Password updated; existing sessions remain valid, no forced logout |
| Validation & Errors | An incorrect current password, or a new password failing the platform's password policy, is rejected with the specific reason |
| Related Rule | — |

### FR-48 — Block or Unblock a Customer Account (MOD-ADMIN)

| Field | Detail |
|---|---|
| Actor | Administrator |
| Trigger | "Block" / "Unblock" action on a customer's detail view |
| Preconditions | Caller is a verified administrator |
| Processing | Enables or disables the account's ability to sign in, independent of any profile data change |
| Output | Updated account status; a blocked account's next sign-in attempt is rejected |
| Related Rule | — |

### FR-49 — Promote or Demote User Role (MOD-ADMIN)

| Field | Detail |
|---|---|
| Actor | Administrator |
| Trigger | Role change action on a customer's detail view |
| Preconditions | Caller is a verified administrator |
| Processing | Updates the target account's role between customer and administrator |
| Output | Updated role, effective immediately |
| Validation & Errors | A request that would leave zero remaining administrators is rejected |
| Related Rule | BRULE-22 (At Least One Administrator Must Always Exist) |

---

## 10. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 11. References

- WP-BRD-001, WP-PRD-001, WP-SRS-001 (parent documents)
- Business Rules Document (every `BRULE-xxx` cited above is defined there)

---

*End of Functional Requirements Specification. Next document in sequence: Non-Functional Requirements (NFR).*
