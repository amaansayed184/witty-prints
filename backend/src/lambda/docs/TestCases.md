---
title: Detailed Test Cases — Witty Prints
---

# Detailed Test Cases
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-TESTCASES-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-SCENARIOS-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |

This document elaborates the highest-priority scenarios from WP-SCENARIOS-001 into full step-by-step test cases. Cases marked **Executed** reflect an actual run against the deployed system, with the observed result recorded. Cases marked **Planned** are written ready to execute for WP-TESTPLAN-001 Cycle 2.

---

## Table of Contents

1. [Test Case Format](#1-test-case-format)
2. [TC-1 — Client-Tampered Checkout Price Is Ignored (TS-13)](#2-tc-1--client-tampered-checkout-price-is-ignored-ts-13)
3. [TC-2 — Payment Verification Rejects a Tampered Signature (TS-17)](#3-tc-2--payment-verification-rejects-a-tampered-signature-ts-17)
4. [TC-3 — Payment Order Reference Cross-Check Prevents Replay (TS-18)](#4-tc-3--payment-order-reference-cross-check-prevents-replay-ts-18)
5. [TC-4 — Test Payment Mode Full Checkout Journey (TS-20)](#5-tc-4--test-payment-mode-full-checkout-journey-ts-20)
6. [TC-5 — Order Self-Cancellation, Unpaid Order (TS-31, TS-34)](#6-tc-5--order-self-cancellation-unpaid-order-ts-31-ts-34)
7. [TC-6 — Order Self-Cancellation, Paid Order (TS-31, TS-33)](#7-tc-6--order-self-cancellation-paid-order-ts-31-ts-33)
8. [TC-7 — Cancellation Rejected Once Shipped (TS-32)](#8-tc-7--cancellation-rejected-once-shipped-ts-32)
9. [TC-8 — Forged Identity Header Is Rejected (TS-53)](#9-tc-8--forged-identity-header-is-rejected-ts-53)
10. [TC-9 — Non-Admin Cannot Reach Admin Routes (TS-54)](#10-tc-9--non-admin-cannot-reach-admin-routes-ts-54)
11. [TC-10 — Media Deletion Allowlist, Location-Confusion Attempt (TS-56)](#11-tc-10--media-deletion-allowlist-location-confusion-attempt-ts-56)
12. [TC-11 — Admin Edit Does Not Erase Existing Variant Images (TS-46)](#12-tc-11--admin-edit-does-not-erase-existing-variant-images-ts-46)
13. [TC-12 — Last Administrator Cannot Be Demoted (TS-49)](#13-tc-12--last-administrator-cannot-be-demoted-ts-49)
14. [TC-13 — Guest Order Tracking, Correct and Mismatched Email (TS-35, TS-36)](#14-tc-13--guest-order-tracking-correct-and-mismatched-email-ts-35-ts-36)
15. [TC-14 — Festival Savings Tier Boundaries (TS-23, TS-24)](#15-tc-14--festival-savings-tier-boundaries-ts-23-ts-24)
16. [TC-15 — Order Totals Are Identical Across Every View (TS-30)](#16-tc-15--order-totals-are-identical-across-every-view-ts-30)
17. [Glossary](#17-glossary)
18. [References](#18-references)

---

## 1. Test Case Format

Each case states: preconditions, numbered steps, expected result, and (for Executed cases) the observed result.

---

## 2. TC-1 — Client-Tampered Checkout Price Is Ignored (TS-13)

| Field | Detail |
|---|---|
| Status | **Executed** |
| Preconditions | An authenticated customer session; a catalog product with a known real price (₹750) |
| Steps | 1. Build a checkout request for the product, quantity 3. 2. Manually set the item price to ₹1 in the request body. 3. Submit the checkout request. |
| Expected Result | The server computes the subtotal from the real price (₹750 × 3 = ₹2,250), disregarding the submitted value |
| Observed Result | Confirmed: subtotal computed as ₹2,250 using the real catalog price; the submitted value was ignored entirely |

## 3. TC-2 — Payment Verification Rejects a Tampered Signature (TS-17)

| Field | Detail |
|---|---|
| Status | **Executed** |
| Preconditions | A `pending` order exists with a real payment order reference |
| Steps | 1. Submit a verification request with a correct order ID and payment confirmation ID, but an incorrect payment signature. |
| Expected Result | Verification fails; order remains unpaid; no state change |
| Observed Result | Confirmed rejected with no order-state change |

## 4. TC-3 — Payment Order Reference Cross-Check Prevents Replay (TS-18)

| Field | Detail |
|---|---|
| Status | **Executed** |
| Preconditions | Two `pending` orders exist, each with its own payment order reference; a valid signature exists for Order A's payment order |
| Steps | 1. Submit a verification request for Order B, using Order A's valid payment order reference and its valid signature. |
| Expected Result | Rejected — the submitted payment order reference does not match the one stored on Order B at creation time |
| Observed Result | Confirmed rejected; this is the specific scenario the order-reference cross-check (BRULE-9) exists to prevent |

## 5. TC-4 — Test Payment Mode Full Checkout Journey (TS-20)

| Field | Detail |
|---|---|
| Status | **Executed** |
| Preconditions | Test Payment Mode enabled; a fresh customer account; a product in the catalog |
| Steps | 1. Register a new account. 2. Add a product to cart. 3. Complete checkout with a real address. 4. Observe the Test Payment Mode notice. 5. Place the order. 6. Observe the simulated processing state. 7. Confirm the order lands on the confirmation screen. |
| Expected Result | No production payment interface opens; a real order is created with server-verified pricing; the order is confirmed and marked paid using synthetic payment values only trusted because Test Payment Mode is genuinely on |
| Observed Result | Confirmed: a test order was created with the correct total (item price plus shipping), `paymentStatus: paid`, `status: confirmed`, visible correctly in both customer order history and the admin panel |

## 6. TC-5 — Order Self-Cancellation, Unpaid Order (TS-31, TS-34)

| Field | Detail |
|---|---|
| Status | **Executed** |
| Preconditions | An order in `pending` status, `paymentStatus: pending` |
| Steps | 1. Customer opens My Orders. 2. Clicks Cancel on the eligible order. 3. Confirms the dialog. |
| Expected Result | `status → cancelled`; `refundStatus` remains unset (nothing was collected) |
| Observed Result | Confirmed: `status: cancelled`, `refundStatus: null` |

## 7. TC-6 — Order Self-Cancellation, Paid Order (TS-31, TS-33)

| Field | Detail |
|---|---|
| Status | **Executed** |
| Preconditions | An order in `confirmed` status, `paymentStatus: paid` |
| Steps | 1. Customer opens My Orders. 2. Clicks Cancel. 3. Confirms the stronger warning dialog (already-paid case). |
| Expected Result | `status → cancelled`; `refundStatus → pending_manual_refund`; customer sees an on-screen manual-refund notice; admin panel reflects both the cancelled status and the flag |
| Observed Result | Confirmed: `status: cancelled`, `paymentStatus: paid`, `refundStatus: pending_manual_refund`; UI notice rendered exactly as specified; admin Orders list showed `cancelled` |

## 8. TC-7 — Cancellation Rejected Once Shipped (TS-32)

| Field | Detail |
|---|---|
| Status | **Planned** |
| Preconditions | An order in `shipped` status |
| Steps | 1. Attempt to cancel the order directly (bypassing the interface, which should already hide the button). |
| Expected Result | Rejected with an error naming the current status (`shipped`); no state change |

## 9. TC-8 — Forged Identity Header Is Rejected (TS-53)

| Field | Detail |
|---|---|
| Status | **Executed** |
| Preconditions | A real administrator's account identifier is known |
| Steps | 1. Send a request to a protected route with a forged identity header set to the administrator's real identifier, and no valid session token. |
| Expected Result | Rejected — the header is never trusted as identity |
| Observed Result | Confirmed rejected against the deployed API |

## 10. TC-9 — Non-Admin Cannot Reach Admin Routes (TS-54)

| Field | Detail |
|---|---|
| Status | **Executed** |
| Preconditions | A valid, real customer access token (role = `user`) |
| Steps | 1. Send a request to an admin-only route with the valid customer token. |
| Expected Result | Access denied |
| Observed Result | Confirmed rejected, one of a set of hand-built admin-authorization test cases |

## 11. TC-10 — Media Deletion Allowlist, Location-Confusion Attempt (TS-56)

| Field | Detail |
|---|---|
| Status | **Executed** |
| Preconditions | A real admin token |
| Steps | 1. Send a deletion request with a key of `productsXYZ/evil.jpg` — a value starting with the literal string `products` but not the required `products/` prefix. |
| Expected Result | Rejected — does not match the true `products/` prefix |
| Observed Result | Confirmed correctly rejected, one of a set of hand-built allowlist test cases |

## 12. TC-11 — Admin Edit Does Not Erase Existing Variant Images (TS-46)

| Field | Detail |
|---|---|
| Status | **Planned** (regression) |
| Preconditions | A product with at least one color variant carrying real images |
| Steps | 1. Open the product in the admin edit form. 2. Change only the price (do not touch color/image fields). 3. Save. 4. Reload the product and inspect its variant images. |
| Expected Result | The variant's images are unchanged — the edit form must load and re-submit existing images, not submit an empty set for an untouched color |
| Rationale | This test case guards against variant images being unintentionally cleared during a product edit that doesn't touch images |

## 13. TC-12 — Last Administrator Cannot Be Demoted (TS-49)

| Field | Detail |
|---|---|
| Status | **Planned** |
| Preconditions | Exactly one administrator account exists in the target environment |
| Steps | 1. As that administrator, attempt to change their own role to a non-admin role (or the only other admin account, if testing against a multi-admin environment reduced to one). |
| Expected Result | Rejected with an explicit error; role remains `admin` |

## 14. TC-13 — Guest Order Tracking, Correct and Mismatched Email (TS-35, TS-36)

| Field | Detail |
|---|---|
| Status | **Planned** |
| Preconditions | A real order exists with a known order number and customer email |
| Steps (Positive) | 1. Submit a tracking request with the correct order number and email. |
| Expected Result (Positive) | Order status returned |
| Steps (Negative) | 2. Submit a tracking request with the correct order number but a wrong email. |
| Expected Result (Negative) | A generic "not found" response — does not reveal that the order number itself was correct |

## 15. TC-14 — Festival Savings Tier Boundaries (TS-23, TS-24)

| Field | Detail |
|---|---|
| Status | **Planned** |
| Preconditions | Ability to construct a cart of an exact subtotal |
| Steps | 1. Checkout at subtotal = ₹1,198.99 → expect ₹0 discount. 2. At exactly ₹1,199 → expect ₹100. 3. At exactly ₹1,799 → expect ₹200. 4. At exactly ₹2,399 → expect ₹300. 5. At ₹5,000 (qualifies for every tier) → expect exactly ₹300, not a sum of all three. |
| Expected Result | Discount matches WP-BRULE-001 BRULE-11 exactly at every boundary, with no stacking |

## 16. TC-15 — Order Totals Are Identical Across Every View (TS-30)

| Field | Detail |
|---|---|
| Status | **Executed** (spot-checked on the Test Payment Mode order from TC-4) |
| Preconditions | A completed order with a non-trivial cost breakdown (subtotal, shipping, no coupon in this instance) |
| Steps | 1. Read the order total on the confirmation screen. 2. Read it again on the customer's Order History (expanded detail). 3. Read it on the admin order detail view. 4. Generate the invoice and read it there. |
| Expected Result | Subtotal, shipping, and total are identical across all four views |
| Observed Result | Confirmed identical across the confirmation screen, customer order history, and admin order detail; invoice view not independently re-checked in this pass — recommended for WP-TESTPLAN-001 Cycle 2 |

---

## 17. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 18. References

- WP-SCENARIOS-001 (parent document)
- WP-SEC-001 §7 — source of the security-related Executed cases above

---

*End of Detailed Test Cases. Next document in sequence: Regression Test Suite.*
