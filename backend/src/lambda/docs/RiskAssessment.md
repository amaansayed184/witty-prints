---
title: Risk Assessment — Witty Prints
---

# Risk Assessment
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-RISK-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-BRD-001 §13, WP-SEC-001 §6 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue, elaborating WP-BRD-001 §13 with full likelihood/impact scoring and mitigation ownership. |

---

## Table of Contents

1. [Scoring Method](#1-scoring-method)
2. [Risk Register](#2-risk-register)
3. [Risk Matrix](#3-risk-matrix)
4. [Glossary](#4-glossary)
5. [References](#5-references)

---

## 1. Scoring Method

**Likelihood:** Low / Medium / High — the chance the risk materializes without further mitigation. **Impact:** Low / Medium / High — the business consequence if it does. **Severity = Likelihood × Impact**, expressed qualitatively as Low / Medium / High / Critical.

---

## 2. Risk Register

### RISK-1 — Static Content Delivery Not Yet End-to-End Encrypted

| Field | Detail |
|---|---|
| Description | The storefront's static content is not yet served through an end-to-end encrypted content delivery network; API traffic carrying customer data and authentication is already encrypted end-to-end |
| Likelihood | High (current state) |
| Impact | Medium — a weaker trust/SEO posture for a commercial storefront; not itself a data-breach vector since customer data and authentication already travel encrypted |
| Severity | **High** |
| Mitigation | Complete content delivery network rollout (Planned Enhancement, WP-BACKLOG-001) |
| Owner | Engineering |
| Status | Planned |

### RISK-2 — Transactional Email Not Yet Connected

| Field | Detail |
|---|---|
| Description | Order confirmation/shipping/cancellation emails are not yet sent to customers; the messaging infrastructure exists but is not yet connected to the live checkout flow |
| Likelihood | High (current state) |
| Impact | Medium — a customer-trust/expectation gap at commercial launch, but does not block a transaction from completing correctly |
| Severity | **High** |
| Mitigation | Configure the email-sending service, then connect it to checkout, payment verification, and cancellation events (WP-BACKLOG-001) |
| Owner | Engineering |
| Status | Planned |

### RISK-3 — No Automated Refund Flow

| Field | Detail |
|---|---|
| Description | Every cancelled-and-paid order requires manual staff follow-up outside the platform; no automated payment-gateway refund integration exists yet |
| Likelihood | Medium — depends on cancellation-after-payment volume, which is currently low but will grow with order volume |
| Impact | Medium — an operational burden that does not scale, but each individual case is currently handled correctly (flagged, not silently dropped) |
| Severity | **Medium** |
| Mitigation | Build an automated refund integration with the payment gateway (WP-BACKLOG-001) |
| Owner | Engineering |
| Status | Planned |

### RISK-4 — No Dedicated Staging Environment

| Field | Detail |
|---|---|
| Description | Changes are validated in the same environment that serves the live site; there is no separate staging tier |
| Likelihood | Medium — every change is already reviewed carefully before deploy, reducing but not eliminating the risk |
| Impact | Medium — a bad deploy is user-visible immediately, with no staging buffer to catch it first |
| Severity | **Medium** |
| Mitigation | Disciplined pre-deploy review (already practiced); a dedicated staging environment is a reasonable addition once team size/change velocity justifies the added operational overhead |
| Owner | Engineering |
| Status | Accepted risk for current team size |

### RISK-5 — Unfiltered/Unpaginated Admin List Views

| Field | Detail |
|---|---|
| Description | Admin product, order, and user list views fetch the full dataset and filter within the application |
| Likelihood | Low today, rising over time as data volume grows |
| Impact | Medium — degraded admin panel performance and higher data-read cost at scale, not a correctness issue |
| Severity | **Low** (today), rising |
| Mitigation | Add true pagination before data volume grows meaningfully (WP-BACKLOG-001) |
| Owner | Engineering |
| Status | Monitored |

### RISK-6 — No Independent Security Review

| Field | Detail |
|---|---|
| Description | The platform's internal security work (WP-SEC-001) has not been independently verified by a third-party review |
| Likelihood | Unknown by definition — this risk is about unknown unknowns |
| Impact | High if an unfound vulnerability exists in a system processing real customer payments |
| Severity | **Medium-High** |
| Mitigation | Commission an independent security review before large-scale commercial launch |
| Owner | Business Owner (commissioning), Engineering (remediation) |
| Status | Recommended before launch |

### RISK-7 — No Formal Data-Privacy Compliance Review

| Field | Detail |
|---|---|
| Description | No documented assessment of the platform's readiness against applicable data-protection regulation for its markets |
| Likelihood | Medium — depends on regulatory enforcement timelines and the business's own risk tolerance |
| Impact | High if a compliance gap is later found to be material |
| Severity | **Medium** |
| Mitigation | Commission a formal compliance review |
| Owner | Business Owner |
| Status | Planned |

### RISK-8 — Wallet Module Double-Spend Condition (Dormant)

| Field | Detail |
|---|---|
| Description | The wallet redemption logic has a known, unresolved double-spend race condition; the module is fully disabled via its feature flag, which fully mitigates the risk while off |
| Likelihood | Zero while disabled; would become material immediately upon re-enabling without a fix |
| Impact | High if re-enabled unfixed — direct financial loss vector |
| Severity | **Low** (current, disabled state) / **Critical** (if re-enabled without the fix) |
| Mitigation | Never re-enable the wallet module without first completing the fix (WP-BACKLOG-001); this constraint is documented in multiple places so it cannot be casually forgotten |
| Owner | Engineering |
| Status | Contained (disabled); fix not started |

---

## 3. Risk Matrix

```mermaid
quadrantChart
    title Risk Severity Matrix
    x-axis Low Impact --> High Impact
    y-axis Low Likelihood --> High Likelihood
    quadrant-1 Monitor Closely
    quadrant-2 Act Now
    quadrant-3 Low Priority
    quadrant-4 Plan Mitigation
    RISK-1 Content Delivery: [0.48, 0.8]
    RISK-2 Transactional Email: [0.6, 0.9]
    RISK-3 No Auto Refund: [0.4, 0.48]
    RISK-4 No Staging: [0.58, 0.6]
    RISK-5 Admin Pagination: [0.48, 0.2]
    RISK-6 No Security Review: [0.72, 0.35]
    RISK-7 Data Privacy: [0.85, 0.55]
    RISK-8 Wallet Race: [0.87, 0.06]
```

---

## 4. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 5. References

- WP-BRD-001 §13 (parent — this document elaborates every high-level risk listed there)
- WP-SEC-001 §6 (source of the security-specific risks)
- WP-BACKLOG-001 (mitigation items referenced throughout)

---

*End of Risk Assessment. Next document in sequence: Assumptions & Constraints.*
