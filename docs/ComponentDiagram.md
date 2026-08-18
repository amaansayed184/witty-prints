---
title: Component Diagram — Witty Prints
---

# Component Diagram
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-COMP-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-ARCH-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |

This document shows component boundaries and their provided/required interfaces — a finer grain than WP-ARCH-001's layered view, coarser than a class-level design.

---

## Table of Contents

1. [Frontend Component Map](#1-frontend-component-map)
2. [Backend Component Map](#2-backend-component-map)
3. [Component Interface Summary](#3-component-interface-summary)
4. [Glossary](#4-glossary)
5. [References](#5-references)

---

## 1. Frontend Component Map

```mermaid
flowchart LR
    subgraph Shell["App Shell"]
        Router["Router"]
        Store["Global Store<br/>(cart, auth, UI state)"]
        AdminGuard["Admin Guard<br/>(route-level role gate)"]
    end

    subgraph Storefront["Storefront Modules"]
        Home["home/*"]
        Listing["productListing/*"]
        Checkout["checkout/*"]
        Account["account/*"]
    end

    subgraph AdminModule["Admin Module"]
        AdminPages["admin/pages/*"]
    end

    subgraph Shared["Shared Components & Services"]
        UIComp["shared/components<br/>(ProductCard, CategoryCard, Container)"]
        Utils["shared/utils<br/>(invoice printing, recently viewed, data export)"]
        ApiClient["HTTP Client<br/>(auth header injection + session renewal)"]
        ProductSvc["Catalog Request Service"]
        Features["Feature Flags<br/>(optional modules, Test Payment Mode)"]
    end

    Router --> Home & Listing & Checkout & Account & AdminPages
    AdminGuard --> AdminPages
    Home & Listing & Checkout & Account --> UIComp
    Home & Listing & Checkout & Account --> Store
    AdminPages --> Store
    Home & Listing --> ProductSvc
    Checkout & Account & AdminPages --> ApiClient
    ProductSvc --> ApiClient
    Checkout --> Features
    Account --> Features
    Checkout & Account --> Utils
```

## 2. Backend Component Map

```mermaid
flowchart LR
    Gateway["API Gateway"]

    subgraph ApiComponent["Core Application Service"]
        Router2["Route Dispatcher"]
        CatalogH["Catalog Handlers"]
        CartH["Cart Handlers"]
        CheckoutH["Checkout Handlers"]
        OrderH["Order Handlers"]
        AccountH["Account Handlers"]
        AdminH["Admin Handlers"]
    end

    AuthComp["Authentication Service"]
    ImgComp["Media Upload Service"]
    BulkComp["Bulk Import Service"]
    OrderQComp["Order Event Processing Service<br/>(Planned Enhancement)"]

    subgraph SharedComp["Shared Backend Components"]
        AuthzComp["Authorization Module"]
        JwtComp["Token Verification Module"]
        PayComp["Payment Integration Module"]
        QueryComp["Data Access Helpers"]
        DomainComp["Domain Services —<br/>address, customer, account status"]
    end

    Gateway --> Router2
    Gateway --> AuthComp
    Gateway --> ImgComp
    Gateway --> BulkComp

    Router2 --> CatalogH & CartH & CheckoutH & OrderH & AccountH & AdminH

    CheckoutH & OrderH & AccountH & AdminH --> AuthzComp
    AuthzComp --> JwtComp
    CheckoutH --> PayComp
    CatalogH & CartH & CheckoutH & OrderH & AccountH & AdminH --> QueryComp
    AccountH --> DomainComp
    AdminH --> DomainComp

    ImgComp --> QueryComp
    BulkComp --> QueryComp
    AuthComp --> QueryComp

    OrderQComp -.->|"provisioned,<br/>connection is a Planned Enhancement"| QueryComp
```

---

## 3. Component Interface Summary

| Component | Provides | Requires |
|---|---|---|
| HTTP Client (frontend) | A single request wrapper with auth header injection and automatic session renewal | Session tokens from the global store |
| Catalog Request Service (frontend) | Catalog-shaped request helpers, slug normalization | The HTTP Client |
| Authorization Module (backend) | Identity resolution, administrator-check helpers | Token Verification Module, a profile lookup |
| Token Verification Module (backend) | Independent signature verification of session tokens | Network access to the identity service's published signing keys |
| Payment Integration Module (backend) | Payment order creation, signature verification | Secure Configuration Store (production mode) or nothing (Test Payment Mode) |
| Data Access Helpers (backend) | Primitive read/write/query operations against the primary datastore | Table/index names from the environment configuration |
| Domain Services — Customer (backend) | An aggregated customer view (profile + addresses + orders + wishlist + wallet + verification state) in one call | Data Access Helpers, identity service account calls |

---

## 4. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 5. References

- WP-ARCH-001 (parent document)
- WP-CLASS-001 — Class Diagram (forward reference; the finer-grained view within selected components)

---

*End of Component Diagram. Next document in sequence: Class Diagram.*
