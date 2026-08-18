---
title: Security Architecture Document — Witty Prints
---

# Security Architecture Document
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-SEC-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-ARCH-001, WP-BRULE-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |

---

## Table of Contents

1. [Security Posture Summary](#1-security-posture-summary)
2. [Identity & Access Management](#2-identity--access-management)
3. [Data Protection](#3-data-protection)
4. [Network & Transport Security](#4-network--transport-security)
5. [Payment Security](#5-payment-security)
6. [Planned Enhancements](#6-planned-enhancements)
7. [Testing Approach](#7-testing-approach)
8. [Glossary](#8-glossary)
9. [References](#9-references)

---

## 1. Security Posture Summary

This document describes the security controls in place across identity and access management, data protection, network and transport security, and payment processing. Each control is described in terms of the risk it addresses and how it is enforced.

---

## 2. Identity & Access Management

```mermaid
flowchart LR
    A([Client presents session token]) --> B{Token structurally<br/>well-formed?}
    B -->|No| R1([Rejected])
    B -->|Yes| C[Fetch the identity service's<br/>published signing key]
    C --> D[Verify signature]
    D --> E{Signature, expiry,<br/>issuer, and audience<br/>all valid?}
    E -->|No| R1
    E -->|Yes| F([Identity established])
    F --> G{Route requires<br/>admin role?}
    G -->|No| H([Proceed as authenticated customer])
    G -->|Yes| I[Read caller's own<br/>profile record]
    I --> J{Profile role is admin?}
    J -->|No| R2([Access denied])
    J -->|Yes| K([Proceed as verified administrator])
```

| Control | Detail |
|---|---|
| Token issuance | Managed identity service issues access, ID, and refresh tokens on successful authentication |
| Token verification | Independent signature verification against the identity service's published signing keys, including expiry, issuer, and audience checks |
| Role resolution | Never taken from a token claim — always a fresh read of the caller's own profile record, keyed by the token's verified identity |
| Session continuity | A silent, single-flight renewal-and-retry on an expired session, sharing one in-flight renewal across concurrent requests |
| Least-privilege access | Each application service's permissions are scoped narrowly to the specific resources it needs, rather than a broad access policy |

---

## 3. Data Protection

| Data Class | Protection |
|---|---|
| Customer personalization photos | Stored in a dedicated **private** location, never the public product-images location; accessed only via short-lived, time-limited links; every reference to a stored photo is checked server-side to belong to the requesting customer |
| Customer profile & address data | Regional database storage with point-in-time recovery enabled; profile updates are always partial merges, never a full-record replace, preventing accidental field loss |
| Payment card data | Never received, stored, or transmitted by the platform at all — entered only into the payment gateway's own hosted interface; the platform only ever handles a payment order reference, a payment confirmation identifier, and a signature |
| Product images | Public-read by design (needed for direct storefront image display) — a deliberate, scoped exception, kept fully separate from any private data |
| Media deletion | Restricted to an explicit allowlist of locations the application itself generates; rejects path-traversal and location-confusion attempts |

---

## 4. Network & Transport Security

| Control | Detail |
|---|---|
| API traffic | HTTPS-only |
| Cross-origin access | Restricted to the platform's own deployed origin for state-changing requests; the API never reflects an arbitrary requesting origin back — it always returns the fixed configured origin regardless of what the client claims. Public product-image access remains open to any origin by design (embeddable product imagery). |
| Content delivery encryption | End-to-end encrypted content delivery via a content delivery network is a Planned Enhancement (see WP-BACKLOG-001) |

---

## 5. Payment Security

| Control | Detail |
|---|---|
| No client-trusted pricing | Every checkout price is re-derived server-side from the authoritative product/variant record; a client-submitted price is never used (BRULE-7) |
| Order-before-payment sequencing | The payment gateway order is created before any local order record exists, so a failed gateway call never leaves behind a fake-success order (BRULE-8) |
| Independent signature verification | Verification against the payment gateway's own signature formula, with no fallback path that treats an unverified payment as successful (BRULE-9) |
| Cross-order replay prevention | The submitted payment order reference is cross-checked against the one the platform itself created at checkout, preventing a valid signature from a different, unrelated payment order from being replayed against someone else's order |
| Idempotent verification | A retried verification call on an already-verified order does not double-process |
| Test Payment Mode isolation | A test-mode payment reference is only ever trusted when Test Payment Mode is genuinely active at verification time — a test reference submitted while the mode is off is rejected exactly like any other invalid signature |

---

## 6. Planned Enhancements

| Item | Detail |
|---|---|
| Independent security review | An independent third-party security review is recommended ahead of a large-scale commercial launch and is not yet scheduled |
| Formal data-privacy compliance review | A formal review against applicable data-protection regulation for the platform's markets has not yet been performed |
| Rate limiting | Beyond the identity and API layers' built-in baseline throttling, additional rate limiting on public endpoints (catalog browsing, search, coupon validation) is a Planned Enhancement |
| Administrative action audit log | A dedicated, independently-queryable log of administrator actions (beyond each record's own last-updated timestamp) is a Planned Enhancement |
| End-to-end content delivery encryption | See §4 |

---

## 7. Testing Approach

Security testing covers three layers:

| Test Type | Coverage |
|---|---|
| Targeted verification cases | Identity token verification, administrator authorization, media-deletion allowlist enforcement, checkout and payment integrity, and feature-flag enforcement |
| Adversarial verification | Forged identity headers, forged origin headers, unauthenticated access to every protected route class, and client-tampered checkout pricing |
| Regression verification | Every control above is re-confirmed not to interfere with the corresponding legitimate path |

An independent third-party security review has not yet been performed (§6).

---

## 8. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 9. References

- WP-ARCH-001, WP-BRULE-001 (parent documents)
- WP-RISK-001 — Risk Assessment (forward reference)

---

*End of Security Architecture Document. Next document in sequence: Data Flow Diagrams.*
