---
title: Regression Test Suite — Witty Prints
---

# Regression Test Suite
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-REGRESSION-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-TESTCASES-001, WP-SCENARIOS-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |

This suite is organized by **trigger** — which area of change should cause which subset of tests to be rerun — rather than as one flat list, since re-running everything on every change is neither necessary nor efficient. An automated suite covers the always-run checks in CI on every change; the remaining cases are currently manual and are prioritized for automation in the order shown in §7.

---

## Table of Contents

1. [Always-Run Suite (Every Backend Change)](#1-always-run-suite-every-backend-change)
2. [Triggered Suite: Authentication / Authorization Changes](#2-triggered-suite-authentication--authorization-changes)
3. [Triggered Suite: Checkout / Pricing Changes](#3-triggered-suite-checkout--pricing-changes)
4. [Triggered Suite: Order Lifecycle Changes](#4-triggered-suite-order-lifecycle-changes)
5. [Triggered Suite: Admin Product/Catalog Changes](#5-triggered-suite-admin-productcatalog-changes)
6. [Triggered Suite: Infrastructure Changes](#6-triggered-suite-infrastructure-changes)
7. [Automation Status](#7-automation-status)
8. [Glossary](#8-glossary)
9. [References](#9-references)

---

## 1. Always-Run Suite (Every Backend Change)

Automated in CI: authentication/admin route rejection, optional-module flag enforcement (both states), token refresh, cart persistence, media-delete authorization, coupon validation (including a real percent-type coupon computing a genuine nonzero discount).

| Suite Item | Reference |
|---|---|
| Unauthenticated request to a protected route is rejected | TC-8 (pattern) |
| Unauthenticated request to an admin route is rejected | TS-52 |
| An optional module disabled by its feature flag rejects its endpoints correctly | — |
| Token refresh produces a genuinely valid new access token | TS-40 |
| Cart add/get round-trip succeeds | TS-11 (pattern) |
| Media deletion outside the allowlist is rejected | TC-10 |
| A real percent-type coupon computes a nonzero discount | TS-25 |

---

## 2. Triggered Suite: Authentication / Authorization Changes

*(Re-run on any change to token verification, authorization, or identity-service configuration)*

| Test | Reference |
|---|---|
| Valid token → identity resolved correctly | — |
| Tampered token → rejected | — |
| Expired token → rejected, then silently refreshed on retry | TS-40, TS-41 |
| Wrong issuer / wrong client ID / unknown signing key / malformed token → rejected | — |
| Forged identity header → never trusted | TC-8, TS-53 |
| Non-admin token on an admin route → rejected | TC-9, TS-54 |
| Admin token with no corresponding profile record → rejected | — |
| Administrator account creation unreachable without an authenticated admin | TS-57 |
| Forged origin header never reflected in cross-origin responses | TS-55 |

## 3. Triggered Suite: Checkout / Pricing Changes

*(Re-run on any change to checkout processing, price verification, Festival Savings computation, coupon evaluation, or payment integration)*

| Test | Reference |
|---|---|
| Client-tampered price ignored | TC-1, TS-13 |
| Festival Savings tier boundaries, no stacking | TC-14, TS-23, TS-24 |
| Coupon: valid, expired, exhausted, minimum-not-met | TS-25 – TS-27 |
| Free-shipping coupon waives shipping | TS-28 |
| Shipping threshold boundary (₹999) | TS-29 |
| Payment order created before local order record | — |
| Tampered payment signature rejected | TC-2, TS-17 |
| Payment order reference cross-check prevents replay | TC-3, TS-18 |
| Idempotent verify (no double-processing on retry) | TS-19 |
| Test Payment Mode full journey, no production payment gateway call made | TC-4, TS-20 |
| Synthetic test-mode payment reference rejected when Test Payment Mode is off | TS-21 |
| Order totals identical across every view | TC-15, TS-30 |

## 4. Triggered Suite: Order Lifecycle Changes

*(Re-run on any change to order cancellation, order status handling, or the admin order status control)*

| Test | Reference |
|---|---|
| Self-cancel from each cancellable status (`pending`, `confirmed`, `processing`) | TC-5, TC-6, TS-31 |
| Self-cancel rejected once `shipped` | TC-7, TS-32 |
| Paid cancellation sets `refundStatus` | TC-6, TS-33 |
| Unpaid cancellation does not set `refundStatus` | TC-5, TS-34 |
| Guest tracking, correct and mismatched credentials | TC-13, TS-35, TS-36 |
| Admin status update reflects immediately in customer order history | — |

## 5. Triggered Suite: Admin Product/Catalog Changes

*(Re-run on any change to product update/create handling, the admin product form, or the catalog import process)*

| Test | Reference |
|---|---|
| New product with variants is immediately visible on the storefront | TS-44 |
| Renaming a product reaches the storefront (name sync) | TS-45 |
| Editing an unrelated field does not erase existing variant images | TC-11, TS-46 |
| Color allowlist enforcement per category | — |
| Single-active-theme invariant on activation | TS-48 |
| Last-administrator demotion rejected | TC-12, TS-49 |

## 6. Triggered Suite: Infrastructure Changes

*(Re-run — via a pre-apply change review, not application-level tests — on any change to the infrastructure definition)*

| Check | Detail |
|---|---|
| The change review shows only the intended resource(s) changing | No unexpected replacements |
| No data-store replacement without explicit intent | Recovery and retention settings preserved |
| Type-checking and infrastructure validation clean | CI-enforced |
| Post-deploy smoke: unauthenticated request rejected, real admin token succeeds | Confirms the deploy didn't silently break authentication |

---

## 7. Automation Status

| Coverage | Status |
|---|---|
| §1 Always-Run Suite | Automated, CI-enforced |
| §2–§5 Triggered Suites | Currently manual, executed by engineering judgment at the time of the relevant change |
| §6 Infrastructure | Partially automated (type-checking and validation in CI); change review is manual |

**Recommendation:** promote the highest-value cases from §2–§4 (identity/authorization, price verification, payment signature verification, order cancellation eligibility) into the automated suite next, since these are the platform's most security- and trust-critical behaviors.

---

## 8. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 9. References

- WP-TESTCASES-001, WP-SCENARIOS-001 (parent documents)

---

*End of Regression Test Suite. Next document in sequence: UAT Test Cases.*
