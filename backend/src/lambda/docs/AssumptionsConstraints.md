---
title: Assumptions & Constraints — Witty Prints
---

# Assumptions & Constraints
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-AC-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-BRD-001 §11 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue — elaborates WP-BRD-001 §11 with impact-if-wrong analysis. |

---

## Table of Contents

1. [Assumptions — Full Analysis](#1-assumptions--full-analysis)
2. [Constraints — Full Analysis](#2-constraints--full-analysis)
3. [Assumption/Constraint Validation Status](#3-assumptionconstraint-validation-status)
4. [Glossary](#4-glossary)
5. [References](#5-references)

---

## 1. Assumptions — Full Analysis

### A-1 — Production Payment and Hosting Configuration Will Be Finalized

**Assumption:** The business will finalize production payment gateway credentials and complete content-delivery hardening before accepting customer payments at scale.

**Impact if wrong:** If this is delayed indefinitely, requirements currently dependent on production configuration (live payment collection, end-to-end encrypted content delivery) would need to be re-scoped as ongoing, open items rather than near-term completions.

### A-2 — Production Payment Gateway Credentials Will Be Established

**Impact if wrong:** Test Payment Mode would need to remain the platform's mechanism for demonstrating checkout, which is not viable as a permanent mechanism for real commerce.

### A-3 — A Production Domain Will Be Available

**Impact if wrong:** The site would need to remain on its default hosting domain indefinitely, which is workable technically but undesirable for brand/marketing purposes.

### A-4 — Catalog Content Is Business-Supplied

**Impact if wrong:** If the business expects the platform itself to generate product photography, pricing, or copy, that is a materially different (and currently unbuilt) capability — the platform is a storefront and admin tool, not a content-generation system.

### A-5 — India Is the Sole Initial Market

**Impact if wrong:** Currency (₹), address structure (Indian states), and "PAN India" shipping language are all built-in assumptions throughout the platform. Expanding to another market would require real internationalization work — this is precisely why multi-language support (BR-46) and location detection (BR-47) are Planned Enhancements, not a small tweak.

### A-6 — Administrative Staff Have Basic Web Literacy

**Impact if wrong:** No training material or in-app guidance currently exists for the admin panel; if operations staff need more support than assumed, a training/documentation investment would be needed before the admin panel is genuinely self-service in practice.

### A-7 — Wallet/Gift Cards/Referrals Remain Deferred

**Impact if wrong:** If the business's competitive position turns out to depend on one of these sooner than expected, the relevant backlog theme would need re-prioritization — each is a genuine, non-trivial build, not a quick configuration change.

---

## 2. Constraints — Full Analysis

### C-1 — No Dedicated Staging Environment

**Constraint:** Changes are validated in the same environment that serves the live site; there is no separate staging tier.

**Consequence:** Elaborated fully as RISK-4 in WP-RISK-001; the practical mitigation is disciplined pre-deploy review, not a staging environment.

### C-2 — No Dedicated QA Function

**Constraint:** Verification has been performed by engineering via automated tests and manual/automated end-to-end testing, not an independent QA team.

**Consequence:** WP-TESTSTRAT-001 §5 names the Business Owner's UAT (WP-UAT-001) as the primary independent check in the absence of dedicated QA; an independent security review is separately recommended (WP-RISK-001 RISK-6) precisely because internal-only verification, however thorough, cannot substitute for an independent adversarial review.

### C-3 — No Dedicated Analytics/BI System

**Constraint:** The admin dashboard provides basic operational counts only.

**Consequence:** WP-BRD-001 §12's recommended KPIs are largely not yet measurable — each KPI entry there states exactly what would need to be built. This is the direct reason a lightweight reporting layer is included in WP-BACKLOG-001 as a planned platform enhancement.

---

## 3. Assumption/Constraint Validation Status

| ID | Type | Validation Status |
|---|---|---|
| A-1 | Assumption | Unvalidated — pending business decision/action |
| A-2 | Assumption | Unvalidated — pending business action |
| A-3 | Assumption | Unvalidated — pending business action |
| A-4 | Assumption | Validated — confirmed true throughout the catalog build-out (all content was business-supplied) |
| A-5 | Assumption | Validated — true for the entire delivered scope to date |
| A-6 | Assumption | Unvalidated — no formal usability test with real operations staff performed |
| A-7 | Assumption | Validated — confirmed as the business's explicit, standing decision |
| C-1 | Constraint | Active |
| C-2 | Constraint | Active |
| C-3 | Constraint | Active |

---

## 4. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 5. References

- WP-BRD-001 §11 (the source this document elaborates)
- WP-RISK-001 (several constraints/assumptions here are directly cross-referenced to a corresponding risk)

---

*End of Assumptions & Constraints. Next document in sequence: Future Roadmap.*
