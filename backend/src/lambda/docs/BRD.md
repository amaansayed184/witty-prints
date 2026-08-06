---
title: Business Requirements Document — Witty Prints
---

# Business Requirements Document (BRD)
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

---

## Document Control

| Field | Value |
|---|---|
| Document Title | Business Requirements Document — Witty Prints Platform |
| Document Code | WP-BRD-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Prepared For | Witty Hubs Print & Studio |

### Version History

| Version | Date | Description of Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |

### Document Conventions

This document establishes identifier and terminology conventions that every subsequent document in the Witty Prints documentation set (Product Requirements, Software Requirements, Functional Requirements, Business Rules, User Stories, Use Cases, Test documents, etc.) reuses without contradiction.

| Prefix | Meaning | Defined In |
|---|---|---|
| `BR-xxx` | Business Requirement | This document |
| `MOD-xxx` | Functional Module | This document, §7 |
| `STK-xxx` | Stakeholder | This document, §5 |
| `KPI-xxx` | Success Metric | This document, §12 |
| `BRULE-xxx` | Business Rule | Business Rules Document |
| `RISK-xxx` | Risk | Risk Register |

---

## Table of Contents

1. [Purpose of This Document](#1-purpose-of-this-document)
2. [Executive Summary](#2-executive-summary)
3. [Business Background](#3-business-background)
4. [Business Objectives](#4-business-objectives)
5. [Stakeholders](#5-stakeholders)
6. [Scope](#6-scope)
7. [Functional Module Taxonomy](#7-functional-module-taxonomy)
8. [Business Requirements](#8-business-requirements)
9. [Business Process Overview](#9-business-process-overview)
10. [Business Rules Summary](#10-business-rules-summary)
11. [Assumptions & Dependencies](#11-assumptions--dependencies)
12. [Success Metrics (KPIs)](#12-success-metrics-kpis)
13. [Key Business Risks](#13-key-business-risks)
14. [Glossary](#14-glossary)
15. [References](#15-references)
16. [Approval](#16-approval)

---

## 1. Purpose of This Document

This Business Requirements Document (BRD) defines why the Witty Prints platform exists, what business capabilities it must provide, and the boundaries of its current scope. It is intended for the business owner and any party evaluating or extending the platform, and serves as the foundation for the Product Requirements, Software Requirements, and Functional Requirements documents that follow it.

Requirements marked **Planned Enhancement** are intentionally scoped for a later phase and are not part of the current release.

---

## 2. Executive Summary

Witty Prints (trading as **Witty Hubs Print & Studio**) is a business selling **personalized, custom-printed baby and kids apparel** — onesies, rompers, sleep suits, and t-shirts — themed around festivals and family occasions such as Bakra Eid, Ramadan Eid, Mother's Day, and general relationship/family-bond gifting.

The platform is a modern, cloud-native e-commerce solution supporting the full customer journey — browsing a themed catalog, personalizing a product with a name or photograph, checking out securely, and tracking or managing an order — alongside a complete administrative back office giving business staff self-service control over the product catalog, promotions, orders, and customer accounts.

This document defines the business requirements the platform is built to satisfy. Certain features — a loyalty rewards program, gift cards, and a referral program — are documented as **Planned Enhancements** for a future phase and are outside the current scope.

---

## 3. Business Background

### 3.1 The Business

Witty Hubs Print & Studio specializes in personalizing baby and kids' clothing with a customer's chosen text — most commonly a baby's name — and, optionally, an uploaded photograph. The product range is organized around festival and family-occasion gifting: a customer shopping for Bakra Eid, Ramadan Eid, Mother's Day, or a general family occasion can browse a curated catalog for that occasion and personalize the exact product before ordering.

### 3.2 Platform Direction

The platform has been built as a modern, cloud-native e-commerce solution designed for reliability, security, and scalability, replacing an earlier website. This is an intentional, permanent direction for the business's digital storefront.

---

## 4. Business Objectives

| # | Objective |
|---|---|
| BO-1 | Provide customers with a secure, reliable, and scalable e-commerce platform for personalized apparel. |
| BO-2 | Protect customer data and payment information to a high security standard at every stage of the purchase journey. |
| BO-3 | Preserve and present the business's product catalog accurately, with correct pricing, imagery, and availability at all times. |
| BO-4 | Give business and operations staff self-service control over catalog, pricing, promotions, and order fulfillment without requiring technical involvement for routine changes. |
| BO-5 | Support the business's festival and seasonal calendar as a recurring merchandising mechanism, not a one-time campaign. |
| BO-6 | Provide a platform architecture that can scale with order volume and expand to new markets, product lines, and features over time. |
| BO-7 | Sequence feature investment so that the core transactional platform is fully proven before additional programs (loyalty, gift cards, referrals) are introduced. |

---

## 5. Stakeholders

| ID | Stakeholder | Role | Interest / Responsibility |
|---|---|---|---|
| STK-1 | Business Owner (Witty Hubs Print & Studio) | Client / Product Owner | Approves scope, supplies catalog content (photography, pricing, copy), owns the payment gateway and hosting relationships |
| STK-2 | End Customer | Primary User (Storefront) | Browses the catalog, personalizes and purchases apparel, manages their own account, orders, and addresses |
| STK-3 | Guest Visitor | Secondary User (Storefront) | Browses the catalog and can track an existing order without creating an account |
| STK-4 | Administrator / Operations Staff | Primary User (Admin Panel) | Manages the product catalog, processes and fulfills orders, manages coupons and promotions, manages customer accounts |
| STK-5 | Solution Provider | Implementation & Support | Designs, builds, and maintains the platform on behalf of the Business Owner |
| STK-6 | Payment Gateway Provider | Payment Service Provider | Processes customer payments |
| STK-7 | Cloud Infrastructure Provider | Infrastructure Provider | Hosts the platform's compute, storage, and networking |
| STK-8 | Reviews & Testimonials Provider | Third-Party Service | Supplies the customer testimonial display shown on the storefront |

### RACI — Key Business Decisions

| Decision Area | Business Owner | Admin Staff | Solution Provider |
|:---|:---:|:---:|:---:|
| Catalog content (photos, pricing, copy) | A / R | C | I |
| Scope trade-offs (defer/build a feature) | A | C | R |
| Day-to-day order fulfillment | I | R / A | I |
| Coupon & promotion configuration | A | R | I |
| Platform architecture & security | C | I | A / R |

*(R = Responsible, A = Accountable, C = Consulted, I = Informed)*

---

## 6. Scope

### 6.1 In Scope

The platform provides the following business capabilities, expanded into full Business Requirements in §8:

- A festival- and category-organized product catalog with multiple color variants per product and rich imagery.
- Per-order personalization: a customer-supplied name and an optional uploaded photograph, attached to the specific item ordered.
- Shopping cart, address-aware checkout, and accurate, currently-valid pricing at the point of purchase.
- Secure payment collection through an integrated payment gateway.
- Automatic tiered promotional pricing ("Festival Savings") and administrator-managed coupon codes.
- A complete order lifecycle: placement, payment confirmation, fulfillment status progression, customer self-service cancellation within defined limits, and order tracking for both registered customers and guests.
- Customer account management: profile, saved billing/shipping addresses, and order history.
- A full administrative back office: product management (including multi-image color variants), order management, coupon management, promotional theme management, customer account management, reporting export, and a summary dashboard.
- Homepage merchandising: theme- and category-based browsing entry points, a curated featured-products selection, and a personalized "recently viewed" section.
- Site-wide product search.

### 6.2 Planned Enhancements

The following capabilities are scoped for a future phase and are not part of the current release:

| Capability | Description |
|---|---|
| Loyalty / rewards program | Customers earn and redeem points on purchases. |
| Gift card system | Customers purchase and redeem gift cards. |
| Referral program | Customers refer other customers for a reward. |
| Multi-language storefront | Support for languages beyond the current default. |
| Delivery location detection | Automatic delivery-timeline estimation based on customer location. |
| Automated refund processing | Direct, automated refunds through the payment gateway for cancelled orders. |
| Automated customer email notifications | Order confirmation, shipping, and cancellation emails sent automatically. |
| Product video | Video media alongside product photography. |
| Extended access control | Role-based permission tiers beyond a single administrator/customer distinction. |
| Administrative activity log | A detailed log of administrative actions for audit purposes. |

---

## 7. Functional Module Taxonomy

Every Business Requirement in §8 belongs to exactly one of the following modules. This taxonomy is the organizing structure for every subsequent document in the set.

| Module ID | Module Name | Summary |
|---|---|---|
| MOD-CAT | Catalog & Discovery | Product catalog, festival/category taxonomy, search, homepage merchandising |
| MOD-PERS | Personalization | Custom name and photo upload attached to a purchased item |
| MOD-CART | Cart & Checkout | Shopping cart, address capture, order placement |
| MOD-PAY | Payments | Payment gateway integration, pricing accuracy, payment confirmation |
| MOD-PROMO | Promotions & Pricing | Festival Savings tiered discount, coupon codes |
| MOD-ORD | Order Management | Order lifecycle, status, cancellation, tracking, invoicing |
| MOD-ACCT | Customer Account | Registration, authentication, profile, saved addresses |
| MOD-ADMIN | Administrative Operations | Product/order/coupon/theme/user management, dashboard, reporting export |
| MOD-INFRA | Platform | Hosting, security, scalability |
| MOD-FUTURE | Planned Enhancements | Loyalty, gift cards, referrals, and other future-phase capabilities |

---

## 8. Business Requirements

Each requirement is stated as a business need. Priority follows MoSCoW (**Must**, **Should**, **Could**, **Won't-this-release**).

### 8.1 MOD-CAT — Catalog & Discovery

| ID | Requirement | Priority |
|---|---|---|
| BR-1 | The business shall be able to organize its product catalog by festival/occasion so customers can shop by the occasion they are buying for. | Must |
| BR-2 | The business shall be able to organize its product catalog by product category independent of festival, so a customer can browse a category across every occasion. | Must |
| BR-3 | Each product shall support multiple color variants, each with its own image gallery and a designated default color. | Must |
| BR-4 | The catalog shall enforce which colors are valid for which product category, reflecting the business's manufacturing and printing capabilities. | Should |
| BR-5 | Customers shall be able to search the catalog by keyword. | Must |
| BR-6 | The homepage shall surface a curated featured-products selection to guide undecided customers. | Should |
| BR-7 | The homepage shall show a customer their own recently viewed products to support return visits. | Should |
| BR-8 | The homepage shall present theme- and category-based browsing sections backed by content the business itself manages. | Must |

### 8.2 MOD-PERS — Personalization

| ID | Requirement | Priority |
|---|---|---|
| BR-9 | A customer shall be able to attach a custom name to a product before adding it to their cart. | Must |
| BR-10 | A customer shall be able to optionally upload a photograph to be used in the product's print, stored securely and associated only with their own account and order. | Should |
| BR-11 | Personalization details entered at the product page shall persist through cart, checkout, and the final order record, and shall be visible to both the customer and administrative staff on every order view. | Must |

### 8.3 MOD-CART — Cart & Checkout

| ID | Requirement | Priority |
|---|---|---|
| BR-12 | A customer shall be able to add products to a persistent cart that survives across sessions while logged in. | Must |
| BR-13 | Checkout shall capture a billing address and, optionally, a distinct shipping address, with a convenience option to reuse the billing address for shipping. | Must |
| BR-14 | A returning customer shall be able to save an address to their profile for reuse on future orders, as an explicit choice. | Should |
| BR-15 | The price a customer is charged shall always be the current catalog price at the time of purchase. | Must |
| BR-16 | A customer shall accept the site's terms and conditions before an order can be placed. | Must |

### 8.4 MOD-PAY — Payments

| ID | Requirement | Priority |
|---|---|---|
| BR-17 | The platform shall collect payment through an integrated payment gateway supporting card, net-banking, and other common payment methods. | Must |
| BR-18 | An order shall only be treated as paid after the payment is independently confirmed with the payment gateway. | Must |
| BR-19 | The platform shall support a controlled test payment environment for pre-launch validation of the purchase journey. | Should |

### 8.5 MOD-PROMO — Promotions & Pricing

| ID | Requirement | Priority |
|---|---|---|
| BR-20 | The platform shall offer an automatic, tiered promotional discount that increases as a customer's cart subtotal crosses defined thresholds. | Should |
| BR-21 | The business shall be able to create, edit, activate/deactivate, and set usage limits on coupon codes, supporting percentage, flat-amount, and free-shipping discount types. | Must |
| BR-22 | A coupon's discount shall be validated and applied at checkout based on its current, authoritative configuration. | Must |
| BR-23 | Standard shipping shall be free above a defined order value and a flat fee below it. | Must |

### 8.6 MOD-ORD — Order Management

| ID | Requirement | Priority |
|---|---|---|
| BR-24 | Every order shall progress through a defined status lifecycle (Pending, Confirmed, Processing, Shipped, Delivered, Cancelled, or Returned) visible to both the customer and administrative staff. | Must |
| BR-25 | A customer shall be able to cancel their own order while it has not yet been shipped, without needing to contact support. | Should |
| BR-26 | If a customer cancels an order that has already been paid, the platform shall flag it for refund handling by staff. | Must |
| BR-27 | Both a registered customer and a guest shall be able to look up the status of an order using the order number and the email address used to place it. | Should |
| BR-28 | A customer and administrative staff shall each be able to print or download a formatted invoice for any order. | Should |
| BR-29 | Order totals shall be presented consistently across every place an order is shown — confirmation, order history, administrative detail, and invoice. | Must |

### 8.7 MOD-ACCT — Customer Account

| ID | Requirement | Priority |
|---|---|---|
| BR-30 | A visitor shall be able to register a customer account and log in securely. | Must |
| BR-31 | A logged-in customer shall be able to view and edit their profile, change their password, and manage multiple saved addresses. | Must |
| BR-32 | A logged-in customer shall be able to view their full order history with full detail on each past order. | Must |

### 8.8 MOD-ADMIN — Administrative Operations

| ID | Requirement | Priority |
|---|---|---|
| BR-33 | Administrative staff shall be able to create, edit, and delete products, including managing multiple color variants and each variant's image gallery. | Must |
| BR-34 | Administrative staff shall be able to view, search, filter, and update the status of every order in the system. | Must |
| BR-35 | Administrative staff shall be able to manage coupons. | Must |
| BR-36 | Administrative staff shall be able to manage the active promotional theme shown on the storefront, with the platform ensuring only one theme is active at a time. | Should |
| BR-37 | Administrative staff shall be able to view and manage customer accounts, including administrator access and non-sensitive profile fields. | Must |
| BR-38 | Administrative staff shall be able to export order data for offline reporting. | Should |
| BR-39 | Administrative staff shall have a dashboard summarizing key operational counts at a glance. | Should |
| BR-40 | Access to every administrative capability shall be restricted to verified administrator accounts. | Must |

### 8.9 MOD-INFRA — Platform

| ID | Requirement | Priority |
|---|---|---|
| BR-41 | The platform shall be built on a scalable architecture that supports growth in traffic and order volume without service disruption. | Must |
| BR-42 | Customer authentication shall be handled by an industry-standard identity and access management approach. | Must |
| BR-43 | The platform shall be built and deployed in a reproducible, well-documented manner. | Must |
| BR-44 | The platform shall support secure, encrypted delivery of content to customers. | Must |

### 8.10 MOD-FUTURE — Planned Enhancements

| ID | Requirement | Priority |
|---|---|---|
| BR-45 | Customers should be able to earn and redeem loyalty points on purchases. | Could |
| BR-46 | The business should be able to sell and customers should be able to redeem gift cards. | Could |
| BR-47 | Customers should be able to refer friends for a reward. | Could |
| BR-48 | The storefront should support multiple languages. | Won't (this release) |
| BR-49 | The platform should detect a customer's location to estimate delivery timelines. | Won't (this release) |
| BR-50 | Order status changes should trigger automated customer email notifications. | Should |

---

## 9. Business Process Overview

The following diagram represents the end-to-end business process for a standard customer purchase.

```mermaid
flowchart TD
    A([Customer visits storefront]) --> B{Browsing by\nfestival or category?}
    B -->|Festival| C[Browse festival collection]
    B -->|Category| D[Browse category across all festivals]
    C --> E[Select a product]
    D --> E
    E --> F[Choose color, size]
    F --> G{Personalize?}
    G -->|Yes| H[Enter name / upload photo]
    G -->|No| I[Add to cart]
    H --> I
    I --> J{Continue shopping\nor checkout?}
    J -->|Continue| E
    J -->|Checkout| K[Enter billing / shipping address]
    K --> L{Have a coupon?}
    L -->|Yes| M[Apply coupon]
    L -->|No| N[Review order total]
    M --> N
    N --> O[Accept terms & place order]
    O --> P[Complete payment]
    P --> Q{Payment confirmed?}
    Q -->|Yes| R[Order confirmed]
    Q -->|No| S[Payment unsuccessful — cart preserved, retry]
    R --> T[Order fulfillment by staff]
    T --> U[Status progresses: Processing → Shipped → Delivered]
    R -.->|"Before shipment"| V[Customer may self-cancel]
    V --> W{Was it paid?}
    W -->|Yes| X[Flagged for refund handling]
    W -->|No| Y[Cancelled — no refund required]
```

---

## 10. Business Rules Summary

The full, authoritative set of business rules is maintained in the companion **Business Rules Document**. The rules with the broadest business impact are summarized here.

- **Festival Savings tiers** are fixed at ₹100 off orders of ₹1,199+, ₹200 off orders of ₹1,799+, and ₹300 off orders of ₹2,399+, applied automatically and non-stacking with the highest qualifying tier only.
- **Free shipping** applies to orders of ₹999 or more; a flat ₹49 shipping fee applies below that threshold.
- **Order cancellation** is available to a customer while an order's status is Pending, Confirmed, or Processing. Once an order is Shipped, self-service cancellation is no longer offered.
- **Refunds for cancelled, paid orders** are handled by staff as part of the order-management process.
- **Product color availability is category-specific**, reflecting the business's manufacturing and printing capabilities.
- **Only one promotional theme may be active on the storefront at a time**; activating a new theme automatically deactivates the previous one.
- **Administrator access is always independently verified** and never determined by client-supplied information.

---

## 11. Assumptions & Dependencies

### Assumptions

| # | Assumption |
|---|---|
| A-1 | Product catalog content (photography, pricing, descriptions) is supplied and approved by the Business Owner. |
| A-2 | The current market is served in Indian Rupees (₹), with addresses and shipping structured around India. |
| A-3 | Administrative staff have general web application literacy sufficient to operate the admin panel. |
| A-4 | Loyalty, gift card, and referral features remain unavailable to customers until explicitly prioritized for a future phase. |

### Dependencies

| # | Dependency |
|---|---|
| D-1 | Payment gateway account provisioning and credentials, to be completed before production payment processing goes live. |
| D-2 | A production domain name, to be registered or provided by the Business Owner. |
| D-3 | Ongoing supply of product photography and catalog data for any future festival/category expansion. |
| D-4 | Third-party customer review integration for the homepage testimonial display. |

---

## 12. Success Metrics (KPIs)

| ID | Metric | Definition |
|---|---|---|
| KPI-1 | Monthly Revenue | Total value of completed orders per month |
| KPI-2 | Average Order Value (AOV) | Mean order total across a period |
| KPI-3 | Conversion Rate | Orders placed ÷ storefront visits |
| KPI-4 | Repeat Customer Rate | Customers with 2+ orders ÷ total customers |
| KPI-5 | Order Fulfillment Time | Time from order confirmation to shipment |
| KPI-6 | Customer Satisfaction | Customer feedback and review ratings |
| KPI-7 | Coupon Redemption Rate | Orders using a coupon ÷ total orders |

---

## 13. Key Business Risks

Full risk detail, likelihood/impact scoring, and mitigation ownership are maintained in the companion **Risk Register**.

| ID | Risk |
|---|---|
| RISK-1 | Delay in production launch readiness |
| RISK-2 | Payment gateway approval or onboarding delays |
| RISK-3 | Gaps in customer communication (e.g., order status notifications) |
| RISK-4 | Catalog data accuracy as the product range grows |
| RISK-5 | Operational scalability as order volume increases |

---

## 14. Glossary

| Term | Definition |
|---|---|
| Festival / Theme | An occasion-based merchandising grouping used to organize the catalog and homepage |
| Category | A product-type grouping independent of festival |
| Personalization | A customer-supplied name and/or photo attached to a specific ordered item |
| Festival Savings | The platform's automatic, tiered order-value discount |
| Coupon | An administrator-created, code-based discount a customer applies at checkout |
| Featured Products | A curated homepage product selection |
| Recently Viewed | A homepage section showing products the visiting customer has viewed |
| Guest | A site visitor who has not created or logged into an account |
| Test Payment Environment | A controlled environment used to validate the purchase journey prior to production launch |
| Planned Enhancement | A capability scoped for a future phase, not part of the current release |

---

## 15. References

- Product Requirements Document
- Software Requirements Specification
- Functional Requirements Specification
- Business Rules Document
- Risk Register

---

## 16. Approval

| Role | Name | Signature | Date |
|---|---|---|---|
| Business Owner | Witty Hubs Print & Studio | | |
| Solution Provider | | | |

---

*End of Business Requirements Document.*
