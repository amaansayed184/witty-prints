---
title: Non-Functional Requirements — Witty Prints
---

# Non-Functional Requirements (NFR)
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-NFR-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-SRS-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |

---

## Table of Contents

1. [Performance](#1-performance)
2. [Scalability](#2-scalability)
3. [Availability & Reliability](#3-availability--reliability)
4. [Security](#4-security)
5. [Usability](#5-usability)
6. [Maintainability](#6-maintainability)
7. [Portability & Compatibility](#7-portability--compatibility)
8. [Compliance & Data Residency](#8-compliance--data-residency)
9. [Observability](#9-observability)
10. [Assumptions & Dependencies](#10-assumptions--dependencies)
11. [Glossary](#11-glossary)
12. [References](#12-references)

---

## 1. Performance

| ID | Requirement |
|---|---|
| NFR-1 | Catalog browsing and search shall respond within a time budget suitable for interactive use on a typical mobile connection. |
| NFR-2 | Product images shall be served directly from dedicated media storage, minimizing latency on the image-serving path. |
| NFR-3 | Payment gateway credentials shall be retrieved efficiently, avoiding an unnecessary round-trip to secure configuration storage on every checkout request. |
| NFR-4 | Session verification shall not require a network call on every request beyond periodic key retrieval. |
| NFR-5 | The homepage shall render its primary content without waiting on non-critical third-party content, such as the customer review display. |

## 2. Scalability

| ID | Requirement |
|---|---|
| NFR-6 | The platform shall scale to handle increased request volume without manual server provisioning. |
| NFR-7 | The primary data store shall scale read/write throughput without requiring a schema migration. |
| NFR-8 | Administrative list views (Products, Orders, Users) shall support pagination as data volume grows, so response times remain consistent regardless of catalog or order history size. |
| NFR-9 | The catalog content pipeline shall be safely re-runnable without manual cleanup, skipping already-processed assets on retry. |

## 3. Availability & Reliability

| ID | Requirement |
|---|---|
| NFR-10 | The primary data store shall have point-in-time recovery enabled, so accidental data loss is recoverable. |
| NFR-11 | A significant catalog update shall be preceded by a full data backup, in addition to continuous recovery capability. |
| NFR-12 | Historical order data shall remain accurate even after a referenced product is later modified or removed, since order records capture item name, image, and price at the time of purchase. |
| NFR-13 | All storefront and application traffic shall be delivered over secure, encrypted (HTTPS) connections. |

## 4. Security

Full detail is in the companion **Security Architecture Document**; this section states the requirement-level targets.

| ID | Requirement |
|---|---|
| NFR-14 | Every authenticated request shall be independently verified — no unverified or client-supplied identity claim shall ever be trusted. |
| NFR-15 | Administrator authorization shall be resolved from the account's own verified record, never from a client-supplied claim or header. |
| NFR-16 | Checkout pricing shall never be accepted from the client; it shall always be derived from the current catalog. |
| NFR-17 | Payment confirmation shall never be accepted without independent verification with the payment gateway. |
| NFR-18 | Media storage deletion operations shall be restricted to an allowlist of application-generated locations, rejecting any attempt to reference a path outside that allowlist. |
| NFR-19 | Cross-origin access to write-capable application functions shall be restricted to the platform's own deployed origin. |
| NFR-20 | Customer-uploaded photos shall be stored privately, accessible only through short-lived, customer-scoped access links. |
| NFR-21 | Product imagery, which is intentionally public for storefront display, shall be stored entirely separately from private customer data, so its public accessibility can never extend to customer information. |

## 5. Usability

| ID | Requirement |
|---|---|
| NFR-22 | The storefront shall be usable across both desktop and mobile screen sizes. |
| NFR-23 | Every hard-to-reverse customer action (such as order cancellation) shall require an explicit confirmation step before executing. |
| NFR-24 | Error messages shall explain what went wrong in plain language rather than surfacing a raw technical error. |
| NFR-25 | The administrative panel shall be operable by staff with general web application literacy, without requiring specialized technical training. |

## 6. Maintainability

| ID | Requirement |
|---|---|
| NFR-26 | The platform's infrastructure shall be defined and deployed in a reproducible, version-controlled manner. |
| NFR-27 | The codebase shall maintain exactly one implementation of each system capability, avoiding duplicate or parallel implementations. |
| NFR-28 | Every code change shall be validated against the deployed environment prior to release. |
| NFR-29 | Configuration that differs by deployment environment (payment credentials, content delivery domain, identity service configuration) shall never require an application code change to update. |

## 7. Portability & Compatibility

| ID | Requirement |
|---|---|
| NFR-30 | The storefront shall run in any modern web browser, with no browser-specific functionality. |
| NFR-31 | The platform shall have no dependency on a specific operating system for development or deployment. |

## 8. Compliance & Data Residency

| ID | Requirement |
|---|---|
| NFR-32 | All customer and order data shall reside within a data center region in India. |
| NFR-33 | Payment card data shall never be handled, stored, or transmitted directly by the platform — it is entered only into the payment gateway's own secure interface. |
| NFR-34 | The platform shall support compliance with applicable data-protection regulations for its operating market. |

## 9. Observability

| ID | Requirement |
|---|---|
| NFR-35 | Every application component shall emit logs sufficient to trace a failed request. |
| NFR-36 | The platform shall not display any figure to a customer or administrator that does not reflect real, current data. |

---

## 10. Assumptions & Dependencies

Identical in substance to WP-BRD-001 §11; not restated here.

## 11. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 12. References

- WP-BRD-001, WP-SRS-001 (parent documents)
- Security Architecture Document

---

*End of Non-Functional Requirements. Next document in sequence: Business Rules Document.*
