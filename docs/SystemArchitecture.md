---
title: System Architecture Document — Witty Prints
---

# System Architecture Document
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-ARCH-001 |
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

1. [Architectural Style](#1-architectural-style)
2. [Technology Stack](#2-technology-stack)
3. [Layered Architecture](#3-layered-architecture)
4. [Application Service Responsibilities](#4-application-service-responsibilities)
5. [Frontend Module Structure](#5-frontend-module-structure)
6. [Key Architectural Decisions](#6-key-architectural-decisions)
7. [Glossary](#7-glossary)
8. [References](#8-references)

---

## 1. Architectural Style

Witty Prints is a **serverless, event-driven, single-page-application (SPA) architecture**. There is no persistent server process anywhere in the system — every backend unit of work runs as an independently-scaled application function, invoked either synchronously through the API layer (the request/response path used by the storefront and admin panel) or asynchronously through a message queue (provisioned for future order-event processing — see §4). The frontend is a single React SPA that serves both the customer storefront and the administrative panel from one deployed build, gated by route and role rather than being two separate applications.

---

## 2. Technology Stack

| Layer | Technology | Notes |
|---|---|---|
| Frontend Framework | React 19 | Functional components, hooks throughout |
| Frontend Build Tool | Vite | Chunked, content-hashed production builds |
| Frontend Styling | Tailwind CSS | Utility-first, no separate CSS-in-JS runtime |
| Frontend State | Zustand | Lightweight global store for cart/auth/UI state |
| Frontend Routing | React Router | Client-side routing across storefront and admin |
| Backend Compute | Serverless application functions (Node.js) | One or more functions per logical concern (see §4) |
| API Layer | Managed API Gateway | REST API, proxy integration to application functions |
| Primary Datastore | Managed NoSQL database service | Single-table design (see WP-DBD-001) plus dedicated cart and session tables |
| Identity & Access | Managed identity service | User pool with app client; signed-token issuance |
| Media Storage | Cloud object storage | Separate public-read (product images) and private (customer uploads) locations |
| Content Delivery | Content delivery network | Live, with a managed TLS certificate covering the apex domain and all subdomains |
| Domain Name System (DNS) | External DNS host (current) → managed DNS service (production target) | Currently managed via a third-party DNS host (Hostinger); the production plan is to migrate DNS management to a managed cloud DNS service (Amazon Route 53) — see WP-DEPLOY-001 §2a |
| Secure Configuration | Secure configuration/secrets store | Payment gateway credentials |
| Async Messaging | Managed message queue | Provisioned for future order-event processing (see §4) |
| Infrastructure as Code | Declarative infrastructure tooling | Single infrastructure definition, version-controlled |
| Payment Gateway | Third-party payment gateway | Server-to-server order creation plus a client-side checkout widget |
| CI | Automated CI pipeline | Frontend lint/build, backend verification checks, infrastructure validation |

---

## 3. Layered Architecture

```mermaid
flowchart LR
    subgraph L1["Presentation Layer"]
        Storefront["Customer Storefront<br/>(React, public + authenticated routes)"]
        AdminUI["Admin Panel<br/>(React, role-gated routes)"]
    end

    subgraph L2["API Layer"]
        Gateway["API Gateway<br/>REST, proxy integration"]
    end

    subgraph L3["Application / Domain Layer"]
        ApiHandler["Core Application Service —<br/>primary request handling"]
        AuthH["Authentication Service —<br/>registration, login, token refresh"]
        ImgH["Media Upload Service —<br/>secure upload locations, allowlisted delete"]
        BulkH["Bulk Import Service —<br/>catalog import"]
        Domain["Domain Services —<br/>address, customer, account status"]
        Authz["Authorization Module"]
        Jwt["Token Verification Module"]
        Pay["Payment Integration Module"]
    end

    subgraph L4["Data & Infrastructure Layer"]
        Dynamo["Database"]
        S3I["Media Storage — Product Images"]
        S3U["Media Storage — Customer Uploads"]
        Idp["Identity Service"]
        Cfg["Secure Configuration Store"]
    end

    subgraph L5["External Systems"]
        PayAPI["Payment Gateway"]
    end

    Storefront --> Gateway
    AdminUI --> Gateway
    Gateway --> ApiHandler
    Gateway --> AuthH
    Gateway --> ImgH
    Gateway --> BulkH
    ApiHandler --> Authz
    ApiHandler --> Domain
    ApiHandler --> Pay
    Authz --> Jwt
    Jwt --> Idp
    ApiHandler --> Dynamo
    Domain --> Dynamo
    ImgH --> S3I
    ImgH --> S3U
    Pay --> Cfg
    Pay --> PayAPI
    AuthH --> Idp
    AuthH --> Dynamo
```

---

## 4. Application Service Responsibilities

| Service | Responsibility |
|---|---|
| Core Application Service | The primary request handler and the largest set of endpoints — catalog, cart, checkout, orders, account, and admin routes for products, orders, coupons, themes, users, and dashboard statistics. Delegates to the Authentication, Media Upload, and Bulk Import services for their specific concerns. |
| Authentication Service | Registration, login, token refresh, password change, and administrator account bootstrap. |
| Media Upload Service | Issues secure, time-limited upload locations for personalization photos and product images; enforces an explicit allowlist for any delete operation. |
| Bulk Import Service | Admin bulk product import, reusing the secure-upload pattern. |
| Order Event Processing Service | Provisioned for asynchronous order-lifecycle events (created, paid, shipped, delivered, cancelled) — notifications, inventory, and analytics hooks. Connecting this to the live checkout path is a Planned Enhancement (see WP-BACKLOG-001). |
| Authorization Module | Shared identity-resolution and administrator-check logic used by every other service that needs it. |
| Token Verification Module | Independent signature verification of every incoming session token against the identity service's published signing keys. |
| Payment Integration Module | Payment gateway order creation and signature verification, including Test Payment Mode. |
| Domain Services | Address management and the billing/shipping preference logic; server-side aggregation for the admin customer view; account status helpers. |

---

## 5. Frontend Module Structure

| Module | Responsibility |
|---|---|
| `home/` | Homepage sections: hero, Shop by Category, Shop by Theme, Best Sellers, Recently Viewed, testimonials, FAQ |
| `productListing/` | Festival/category listing pages, the Shop By Product carousel |
| `checkout/` | Cart-adjacent checkout page, address forms, payment flow (production and Test Payment Mode) |
| `account/` | Customer account area: profile, addresses, order history |
| `admin/` | Full administrative panel: products, orders, coupons, themes, users, dashboard |
| `shared/` | Cross-cutting components, shared utilities, and the global store |
| `services/` | The application's HTTP client (including the session-renewal logic) and catalog-specific request shaping |
| `config/` | Build-time feature flags controlling optional modules and Test Payment Mode |

---

## 6. Key Architectural Decisions

| ID | Decision | Rationale |
|---|---|---|
| ADR-1 | Single-table design for the primary datastore | Enumerable, well-understood access patterns favor a single-table pattern over per-entity tables, minimizing the number of queries per operation |
| ADR-2 | Separate dedicated tables for cart and session data | These entities have a different access pattern and lifecycle (highly mutable) from the core catalog/order/user entities |
| ADR-3 | Token and signature verification implemented against the platform's core runtime rather than an external verification package | Keeps the deployed application package minimal and fully test-covered using only built-in capabilities |
| ADR-4 | Administrator role resolved from a stored profile record, never from a session-token claim | The identity token carries no custom role claim in this configuration, and a client-mutable attribute is not a trustworthy authorization source — a database-backed check is the only trustworthy source |
| ADR-5 | Account-specific configuration (payment gateway credentials, content-delivery domain, identity service settings) is always environment-driven, never hardcoded | Enables deployment and reconfiguration as a configuration change only, without code changes |
| ADR-6 | Test Payment Mode as an explicit, clearly labeled flag rather than any implicit fallback behavior | Consistent with the platform's standing principle against silently fabricated success states — an unavailable production payment path produces a clearly-labeled test mode, never a silent, unlabeled bypass |
| ADR-7 | Order line items snapshot product data at checkout time rather than referencing the live product record | Guarantees historical order accuracy independent of later catalog changes |
| ADR-8 | One React SPA serves both storefront and admin panel, rather than two separate applications | Shares the API client, design system, and build pipeline; role-gating is handled at the route level rather than by deploying separately |
| ADR-9 | DNS is managed via a third-party host (Hostinger) for the current stage, with a planned migration to a managed cloud DNS service (Amazon Route 53) for production | Keeps day-to-day DNS changes low-friction during active development; the eventual migration co-locates DNS management with the rest of the AWS-hosted infrastructure, but is deliberately staged separately (new zone built and verified first, nameservers switched only once confirmed) since it is a higher-blast-radius change than a routine record edit |

---

## 7. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 8. References

- WP-SRS-001 (parent document)
- WP-DEPLOY-001 — Deployment Architecture (forward reference)
- WP-SEC-001 — Security Architecture (forward reference)

---

*End of System Architecture Document. Next document in sequence: Deployment Architecture.*
