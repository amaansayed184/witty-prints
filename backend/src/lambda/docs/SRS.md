---
title: Software Requirements Specification — Witty Prints
---

# Software Requirements Specification (SRS)
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-SRS-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-BRD-001, WP-PRD-001 |
| Format Basis | IEEE 830-1998, adapted |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |

This document introduces the **`FR-xxx`** identifier for a system-level functional requirement — the technical elaboration of a `PF-xxx` Product Feature (WP-PRD-001) into what the software must do. Detailed behavior, validation rules, and edge cases for each `FR-xxx` are specified in the companion **Functional Requirements Specification (WP-FRS-001)**; this SRS defines the requirement, not its full behavioral detail.

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [Overall Description](#2-overall-description)
3. [System Features (Functional Requirements)](#3-system-features-functional-requirements)
4. [External Interface Requirements](#4-external-interface-requirements)
5. [Non-Functional Requirements Summary](#5-non-functional-requirements-summary)
6. [Design Constraints](#6-design-constraints)
7. [Other Requirements](#7-other-requirements)
8. [Assumptions & Dependencies](#8-assumptions--dependencies)
9. [Glossary](#9-glossary)
10. [References](#10-references)

---

## 1. Introduction

### 1.1 Purpose

This SRS specifies the software-level requirements for the Witty Prints platform: a web-based storefront and administrative application, backed by a secure, cloud-hosted service layer. It is the bridge between the business and product intent (WP-BRD-001, WP-PRD-001) and the detailed functional and non-functional specifications that follow it (WP-FRS-001, WP-NFR-001).

### 1.2 Intended Audience

The implementation team responsible for building and maintaining the platform; quality assurance staff designing test coverage against a stable requirement baseline; the solution architect maintaining the system architecture documentation.

### 1.3 Scope

The system in scope is the entirety of the application: the public storefront, the customer account area, the administrative panel, and the service layer that serves all three. Third-party systems (the payment gateway, cloud infrastructure services, the reviews and testimonials platform) are in scope as *external interfaces* (§4); their own internal implementations are out of scope for this document.

---

## 2. Overall Description

### 2.1 Product Perspective

The system is a purpose-built e-commerce platform designed around the business's product catalog, personalization workflow, and operational needs.

```mermaid
flowchart TB
    subgraph Client["Client Layer"]
        Browser["Customer / Admin Browser<br/>Web Application"]
    end
    subgraph Edge["Content Delivery"]
        Site["Storefront Hosting<br/>(Secure HTTPS Delivery)"]
    end
    subgraph API["API Layer"]
        APIGW["API Layer"]
        Services["Application Services<br/>(Catalog, Cart & Checkout, Orders,<br/>Accounts, Payments, Media)"]
    end
    subgraph Data["Data Layer"]
        DB["Database<br/>(Catalog, Orders, Accounts)"]
        MediaProduct["Media Storage<br/>(Product Images)"]
        MediaCustomer["Media Storage<br/>(Customer Uploads, Private)"]
    end
    subgraph Identity["Identity"]
        IDP["Identity & Access<br/>Management Service"]
    end
    subgraph External["External Services"]
        Payment["Payment Gateway"]
        Config["Secure Configuration Store"]
    end

    Browser -->|HTTPS| Site
    Browser -->|API calls| APIGW
    APIGW --> Services
    Services --> DB
    Services --> MediaProduct
    Services --> MediaCustomer
    Services -->|Identity verification| IDP
    Services -->|Order creation,<br/>payment confirmation| Payment
    Services -->|Read credentials| Config
    Browser -->|Login / register| IDP
```

### 2.2 Product Functions (Summary)

A complete function list is in §3; at a summary level the system provides: catalog browsing and search, product personalization, cart and checkout, payment collection, promotional pricing, order lifecycle management including customer self-cancellation, customer account management, and a full administrative back office.

### 2.3 User Classes and Characteristics

| User Class | Technical Sophistication | Access Level |
|---|---|---|
| Guest Visitor | None assumed | Public catalog, search, guest order tracking |
| Registered Customer | None assumed | Guest access + cart, checkout, own order history, own profile/addresses |
| Administrator | Basic web application literacy assumed | Full admin panel; every customer-level capability is also available to an admin acting on their own account |

### 2.4 Operating Environment

- **Client:** any modern desktop or mobile web browser; no native app exists or is planned.
- **Server:** cloud-hosted, serverless application infrastructure — there is no server the business needs to provision or maintain.
- **Data Center Region:** local to the platform's primary market, India.

### 2.5 Design Constraints

See §6.

### 2.6 Assumptions and Dependencies

See §8; identical in substance to WP-BRD-001 §11.

---

## 3. System Features (Functional Requirements)

Each `FR-xxx` maps to exactly one `PF-xxx` (WP-PRD-001). Full behavioral specification (inputs, processing, outputs, validation, error handling) is in WP-FRS-001; this section states *what* the system must do.

### 3.1 MOD-CAT — Catalog & Discovery

| ID | Maps To | Requirement |
|---|---|---|
| FR-1 | PF-1 | The system shall list products filtered by a given festival, retrieved from the catalog data store. |
| FR-2 | PF-2 | The system shall list products filtered by a given category, spanning every festival, and shall present the result grouped by festival. |
| FR-3 | PF-3 | The system shall return, for a given product, its full set of color variants, each with its own ordered image gallery. |
| FR-4 | PF-3 | The system shall ensure a product's colors are drawn only from the set available for its category. |
| FR-5 | PF-4 | The system shall accept a free-text search query and return matching products by name, title, or SKU. |
| FR-6 | PF-5 | The system shall present a curated, non-empty set of products as featured products. |
| FR-7 | PF-6 | The system shall track, per visitor, which products have been viewed, and shall present them back on later visits. |
| FR-8 | PF-7 | The system shall retrieve theme and category homepage content from business-managed data rather than fixed content. |

### 3.2 MOD-PERS — Personalization

| ID | Maps To | Requirement |
|---|---|---|
| FR-9 | PF-8 | The system shall accept an optional custom name when a product is added to the cart. |
| FR-10 | PF-9 | The system shall accept an optional image upload associated with a specific cart line item, storing it securely in a location scoped to the customer. |
| FR-11 | PF-10 | The system shall carry the custom name and photo reference from the cart item into the order record at checkout, and shall display them on every subsequent view of that order. |

### 3.3 MOD-CART — Cart & Checkout

| ID | Maps To | Requirement |
|---|---|---|
| FR-12 | PF-11 | The system shall persist a logged-in customer's cart, independent of the browser or device used. |
| FR-13 | PF-12 | The system shall present a checkout form capturing billing address fields and, unless "ship to same address" is selected, a distinct set of shipping address fields. |
| FR-14 | PF-13 | The system shall, only on explicit customer opt-in, save a checkout address to the customer's saved address book. |
| FR-15 | PF-14 | The system shall, for every item in a checkout request, price it from the authoritative catalog record and shall disregard any price value supplied by the client. |
| FR-16 | PF-15 | The system shall reject an order-placement request that does not include acceptance of the current terms and conditions. |

### 3.4 MOD-PAY — Payments

| ID | Maps To | Requirement |
|---|---|---|
| FR-17 | PF-16 | The system shall create a payment order with the payment gateway before persisting any local order record, whenever production payment mode is active. |
| FR-18 | PF-17 | The system shall independently verify a completed payment's authenticity with the payment gateway before marking any order as paid. |
| FR-19 | PF-18 | The system shall, when Test Payment Mode is enabled by configuration, complete the purchase journey without engaging the production payment gateway, and shall present a clear on-screen notice whenever this mode is active. |

### 3.5 MOD-PROMO — Promotions & Pricing

| ID | Maps To | Requirement |
|---|---|---|
| FR-20 | PF-19 | The system shall compute a tiered discount based on cart subtotal, applying the single highest qualifying tier, and shall reflect this in the order total. |
| FR-21 | PF-20 | The system shall accept a coupon code at checkout, validate it against its type, expiry, activation state, minimum cart value, and usage limit, and shall compute its discount. |
| FR-22 | PF-21 | The system shall waive the standard shipping fee when the order subtotal meets or exceeds the configured free-shipping threshold. |

### 3.6 MOD-ORD — Order Management

| ID | Maps To | Requirement |
|---|---|---|
| FR-23 | PF-22 | The system shall assign every order one of a fixed set of status values and shall expose the current status on every order-bearing view. |
| FR-24 | PF-23 | The system shall permit a customer to cancel their own order only while its status is within a defined cancellable set, and shall reject the request otherwise with a clear reason. |
| FR-25 | PF-23 | The system shall, upon cancelling an order that was already paid, flag it for refund handling. |
| FR-26 | PF-24 | The system shall allow lookup of an order's status by order number and the associated email address, without requiring an account. |
| FR-27 | PF-25 | The system shall generate a printable invoice from an order's stored data, accessible to both the owning customer and an administrator. |
| FR-28 | PF-26 | The system shall compute and store order totals once, at order-creation time, and every subsequent view shall read those stored values. |

### 3.7 MOD-ACCT — Customer Account

| ID | Maps To | Requirement |
|---|---|---|
| FR-29 | PF-27 | The system shall allow a new user to register a secure account and subsequently authenticate with email and password. |
| FR-30 | PF-27 | The system shall maintain an authenticated session and shall renew it automatically ahead of expiry, without interrupting the customer. |
| FR-31 | PF-28 | The system shall allow an authenticated customer to view and update their own profile fields and change their password. |
| FR-32 | PF-28 | The system shall allow an authenticated customer to create, update, and delete multiple saved addresses, distinguished by billing/shipping type. |
| FR-33 | PF-29 | The system shall list every order belonging to the authenticated customer, most recent first, with full order detail available inline. |

### 3.8 MOD-ADMIN — Administrative Operations

| ID | Maps To | Requirement |
|---|---|---|
| FR-34 | PF-30 | The system shall allow an administrator to create, update, and delete product records, including per-color-variant image galleries, keeping the storefront display consistent with every update. |
| FR-35 | PF-31 | The system shall allow an administrator to list, search, filter, and update the status of any order in the system. |
| FR-36 | PF-32 | The system shall allow an administrator to create, update, and toggle the active state of coupon records. |
| FR-37 | PF-33 | The system shall allow an administrator to activate a promotional theme, automatically deactivating any previously active theme, so exactly zero or one theme is active at any time. |
| FR-38 | PF-34 | The system shall allow an administrator to search, filter, view detail on, and change the role of any customer account, with a safeguard preventing removal of the last remaining administrator. |
| FR-39 | PF-35 | The system shall generate a downloadable export of order data reflecting whatever filter is currently applied in the admin order list. |
| FR-40 | PF-36 | The system shall present, on the admin dashboard, live counts of products, orders, and users. |
| FR-41 | — (cross-cutting) | The system shall restrict every administrative capability to verified administrator accounts, independently confirmed on every request. |

---

## 4. External Interface Requirements

### 4.1 User Interfaces

The system provides two web user interfaces served by the same application, gated by route and role: the public/customer storefront and the administrative panel.

### 4.2 Software Interfaces

| Interface | Purpose |
|---|---|
| Storefront ↔ API Layer | All application data operations |
| API Layer ↔ Database | Persistent data storage and retrieval |
| API Layer ↔ Identity Service | User authentication and session verification |
| API Layer ↔ Media Storage (Product Images) | Product image storage and retrieval |
| API Layer ↔ Media Storage (Customer Uploads) | Private customer photo storage |
| API Layer ↔ Payment Gateway | Payment order creation and confirmation |
| API Layer ↔ Secure Configuration Store | Retrieval of payment gateway credentials |
| Storefront ↔ Payment Gateway Checkout Widget | Payment collection interface |
| Storefront ↔ Reviews & Testimonials Service | Customer review display |

### 4.3 Communications Interfaces

All application traffic shall be delivered over secure, encrypted connections (HTTPS).

---

## 5. Non-Functional Requirements Summary

Full detail is specified in the companion **Non-Functional Requirements Document (WP-NFR-001)**. Summary categories: Performance, Security, Availability, Scalability, Usability, Maintainability, Compliance.

---

## 6. Design Constraints

| Constraint | Detail |
|---|---|
| Cloud-based, serverless architecture | The platform runs on managed cloud infrastructure requiring no dedicated server provisioning or maintenance. |
| Consolidated data model | Core business entities (products, orders, accounts, promotions) are managed within a unified data platform for consistency and performance. |
| Infrastructure as Code | The platform's infrastructure is defined and deployed in a reproducible, version-controlled manner. |
| Regional hosting | All platform data and services are hosted within a data center region aligned to the primary market. |

---

## 7. Other Requirements

None beyond those stated above and in the referenced companion documents.

---

## 8. Assumptions & Dependencies

Identical in substance to WP-BRD-001 §11; not restated here to avoid drift.

## 9. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 10. References

- WP-BRD-001 — Business Requirements Document
- WP-PRD-001 — Product Requirements Document
- Functional Requirements Specification
- Non-Functional Requirements
- Database Design Document

---

*End of Software Requirements Specification. Next document in sequence: Functional Requirements Specification (FRS).*
