---
title: Test Plan — Witty Prints
---

# Test Plan
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-TESTPLAN-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-TESTSTRAT-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue, covering both the end-to-end pass already completed and the formal pre-launch pass still planned. |

---

## Table of Contents

1. [Test Cycle 1: Functional & Integration Verification (Completed)](#1-test-cycle-1-functional--integration-verification-completed)
2. [Test Cycle 2: Pre-Commercial-Launch Verification (Planned)](#2-test-cycle-2-pre-commercial-launch-verification-planned)
3. [Resources](#3-resources)
4. [Schedule](#4-schedule)
5. [Risks to the Test Effort](#5-risks-to-the-test-effort)
6. [Glossary](#6-glossary)
7. [References](#7-references)

---

## 1. Test Cycle 1: Functional & Integration Verification (Completed)

| Field | Detail |
|---|---|
| Objective | Verify the full customer and administrative journey against the deployed system, using Test Payment Mode where production payment credentials were not yet applicable |
| Scope | Registration, catalog browsing, personalization, cart, checkout, payment (Test Payment Mode), order confirmation, order history, order cancellation, admin order visibility |
| Out of Scope | Live payment collection with production credentials; load/performance testing |
| Environment | The deployed environment (frontend and backend together) |
| Result | **Passed.** A real account was registered, a real product added to cart with full checkout, Test Payment Mode payment completed, order confirmed with server-verified pricing, order visible correctly in both customer order history and the admin panel, and subsequently cancelled with correct refund-flag behavior — all cross-checked directly against stored data, not just the interface. |

---

## 2. Test Cycle 2: Pre-Commercial-Launch Verification (Planned)

This is the formal, exhaustive pass referenced as planned in WP-BACKLOG-001 — a superset of §1, adding edge cases and every item on the go-live checklist not yet individually re-verified.

| Field | Detail |
|---|---|
| Objective | Confirm production launch readiness with production payment credentials in place |
| Preconditions | Production payment credentials configured; content-delivery hardening complete; catalog import finalized |
| Scope | Everything in §1, plus: live payment collection (success, failure, cancellation), end-to-end encrypted content delivery, transactional email delivery, mobile responsiveness across a defined device matrix, admin bulk upload, coupon edge cases (expired, exhausted, minimum-not-met), concurrent-cancellation handling, media-deletion allowlist adversarial cases, cross-origin adversarial cases |
| Out of Scope | Wallet, gift cards, referrals (Planned Enhancements — not yet built) |
| Environment | Production environment |
| Entry Criteria | See WP-TESTSTRAT-001 §6 |
| Exit Criteria | Every go-live checklist item addressed or explicitly accepted as a Planned Enhancement; WP-UAT-001 signed off |
| Test Basis | WP-SCENARIOS-001, WP-TESTCASES-001, WP-REGRESSION-001 |

---

## 3. Resources

| Resource | Role |
|---|---|
| Engineering Team | Test design, execution, defect resolution, live verification |
| Business Owner / Operations Staff | UAT execution and sign-off (WP-UAT-001) |

A dedicated QA function is a Planned Enhancement as the team scales; both cycles are engineering-executed with business-side UAT as the independent check.

---

## 4. Schedule

| Milestone | Status |
|---|---|
| Test Cycle 1 (Functional & Integration) | Complete |
| Test Cycle 2 (Pre-Commercial-Launch) | Planned, pending production payment credentials and content-delivery hardening |

---

## 5. Risks to the Test Effort

| Risk | Mitigation |
|---|---|
| Without a dedicated staging environment, Test Cycle 2 carries more weight as the final check before launch | Careful, reviewed deployment practice (see WP-DEPLOY-001 §5); point-in-time recovery and pre-migration backups as a safety net |
| Registration-flow testing volume is bounded by the identity service's baseline sending limits during Test Cycle 1-style testing | Not a constraint for Test Cycle 2, once production email sending is configured (WP-BACKLOG-001) |
| No dedicated QA function to independently challenge engineering's own test coverage | UAT (WP-UAT-001) is the primary independent check; an independent security review (WP-SEC-001 §6) is recommended before commercial launch |

---

## 6. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 7. References

- WP-TESTSTRAT-001 (parent document)
- WP-SCENARIOS-001, WP-TESTCASES-001, WP-REGRESSION-001, WP-UAT-001 (forward references)

---

*End of Test Plan. Next document in sequence: Test Scenarios.*
