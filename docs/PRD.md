---
title: Product Requirements Document — Witty Prints
---

# Product Requirements Document (PRD)
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-PRD-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-BRD-001 (Business Requirements Document) |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |

This document maps every Business Requirement (`BR-xxx`) from WP-BRD-001 into product-level features (`PF-xxx`), describes them from the user's point of view, and sequences them into releases. It reuses the module taxonomy (`MOD-xxx`) defined in WP-BRD-001 §7 without modification.

---

## Table of Contents

1. [Product Vision](#1-product-vision)
2. [Target Users & Personas](#2-target-users--personas)
3. [Product Principles](#3-product-principles)
4. [Feature Inventory](#4-feature-inventory)
5. [User Journeys](#5-user-journeys)
6. [Release Plan](#6-release-plan)
7. [Feature Prioritization](#7-feature-prioritization)
8. [Planned Enhancements](#8-planned-enhancements)
9. [Assumptions & Dependencies](#9-assumptions--dependencies)
10. [Glossary](#10-glossary)
11. [References](#11-references)
12. [UI Reference — Storefront Screens](#12-ui-reference--storefront-screens)

---

## 1. Product Vision

**For** parents and family members shopping for baby and kids' clothing to mark a festival or family occasion, **Witty Prints is** a direct-to-consumer personalization storefront **that** lets them choose a product, add their own child's name or photo, and receive a custom-printed garment. The product succeeds when a customer can go from "I want to buy something for Bakra Eid with my baby's name on it" to a confirmed, correctly-priced order in under five minutes, and when the business's own staff can run the catalog, promotions, and fulfillment entirely through the admin panel without technical assistance.

---

## 2. Target Users & Personas

| Persona | Description | Primary Goal | Relevant Modules |
|---|---|---|---|
| **Priya, the Gifting Parent** | 28–40, buying personalized apparel for her own child or as a gift for a relative's baby, shopping from a phone, price-sensitive but willing to pay for personalization | Find the right occasion-themed product fast, personalize it correctly, trust that checkout is safe | MOD-CAT, MOD-PERS, MOD-CART, MOD-PAY |
| **Amaan, the Repeat Customer** | Has ordered before, wants to reorder for a new occasion, expects his saved address and order history to be there | Fast repeat checkout, visibility into past and current orders | MOD-ACCT, MOD-ORD |
| **Guest Shopper** | Wants to check delivery status of an order without creating an account (e.g., ordered as a one-off gift) | Look up an order by number and email | MOD-ORD |
| **Fatima, the Operations Admin** | Business-side staff managing the live catalog, fulfilling orders, running promotions, day to day | Self-service control without waiting on technical support | MOD-ADMIN |
| **The Business Owner** | Owns the commercial outcome, approves catalog content and promotions | Confidence the platform is secure, accurate, and ready for customer transactions | MOD-INFRA, all |

---

## 3. Product Principles

These principles guide every product decision:

1. **Customer Trust.** Every number, status, and confirmation the customer sees reflects what actually happened — pricing, order status, and payment confirmation are always accurate and never approximate or assumed.
2. **Reliable Checkout.** The price a customer agrees to is the price they are charged, and no order is confirmed until payment is genuinely secured.
3. **Personalization by Default.** Every product in the catalog supports the customer adding their own name or photo — personalization is a core part of the experience, not an add-on.
4. **Simplicity First.** The customer journey from discovery to confirmed order is kept short and clear, with minimal steps between choosing a product and completing a purchase.
5. **Operational Self-Service.** The business's own staff can manage catalog, pricing, promotions, and order fulfillment independently, without needing technical support for routine changes.
6. **Mobile-First Experience.** The storefront is designed to work well on the phone-first shopping behavior of the platform's target customers.

---

## 4. Feature Inventory

Each Product Feature (`PF-xxx`) maps to one or more Business Requirements from WP-BRD-001.

### 4.1 MOD-CAT — Catalog & Discovery

| ID | Feature | Maps To | User-Facing Description |
|---|---|---|---|
| PF-1 | Festival Collections | BR-1 | Browse products grouped by Bakra Eid, Ramadan Eid, Mother's Day, or Relationship |
| PF-2 | Category Browsing | BR-2 | Browse Onesies, Rompers, Sleep Suits, or T-Shirts across every festival at once |
| PF-3 | Color Variant Gallery | BR-3, BR-4 | See every available color for a product, each with its own photos, limited to colors available for that product type |
| PF-4 | Site Search | BR-5 | Type a keyword and get matching products |
| PF-5 | Featured Products Rail | BR-6 | A homepage row of featured products |
| PF-6 | Recently Viewed Rail | BR-7 | A homepage row of products the visitor has looked at |
| PF-7 | Shop by Theme / Shop by Category (Homepage) | BR-8 | Two homepage entry points into the catalog, image-led |

### 4.2 MOD-PERS — Personalization

| ID | Feature | Maps To | User-Facing Description |
|---|---|---|---|
| PF-8 | Name Personalization | BR-9 | A text field on the product page for the name to be printed |
| PF-9 | Photo Upload | BR-10 | An optional file upload for a photo to be used in the print |
| PF-10 | Personalization Persistence | BR-11 | Whatever was entered follows the item through cart, checkout, and every order view |

### 4.3 MOD-CART — Cart & Checkout

| ID | Feature | Maps To | User-Facing Description |
|---|---|---|---|
| PF-11 | Persistent Cart | BR-12 | Cart contents survive a page reload or return visit while logged in |
| PF-12 | Address Capture | BR-13 | Billing and (optionally distinct) shipping address forms at checkout |
| PF-13 | Save Address to Profile | BR-14 | A checkbox to keep an address for next time |
| PF-14 | Accurate Pricing Guarantee | BR-15 | Guarantee (invisible to the customer, but foundational) that the price charged always matches the current catalog price |
| PF-15 | Terms Acceptance | BR-16 | A required checkbox before placing an order |

### 4.4 MOD-PAY — Payments

| ID | Feature | Maps To | User-Facing Description |
|---|---|---|---|
| PF-16 | Secure Payment Checkout | BR-17 | A payment interface supporting card, net-banking, UPI, and other common payment methods |
| PF-17 | Payment Confirmation | BR-18 | Invisible to the customer: no order is confirmed as paid until payment is independently confirmed with the payment provider |
| PF-18 | Test Payment Mode | BR-19 | A clearly-labeled mode used to validate the purchase journey ahead of go-live |

### 4.5 MOD-PROMO — Promotions & Pricing

| ID | Feature | Maps To | User-Facing Description |
|---|---|---|---|
| PF-19 | Festival Savings Banner | BR-20 | An automatic discount that appears and grows as the cart total crosses set thresholds |
| PF-20 | Coupon Code Entry | BR-21, BR-22 | A field at checkout to apply a promo code |
| PF-21 | Free Shipping Threshold | BR-23 | Shipping cost drops to zero above a set order value |

### 4.6 MOD-ORD — Order Management

| ID | Feature | Maps To | User-Facing Description |
|---|---|---|---|
| PF-22 | Order Status Tracking | BR-24 | A visible status (Pending/Confirmed/Processing/Shipped/Delivered/Cancelled/Returned) on every order |
| PF-23 | Self-Service Cancellation | BR-25, BR-26 | A "Cancel" button on eligible orders, with a refund-handling note if it was already paid |
| PF-24 | Guest Order Tracking | BR-27 | A public page to look up any order by number + email |
| PF-25 | Invoice Print/Download | BR-28 | A formatted, printable invoice from any order view |
| PF-26 | Consistent Order Totals | BR-29 | The same, correct total shown everywhere an order appears |

### 4.7 MOD-ACCT — Customer Account

| ID | Feature | Maps To | User-Facing Description |
|---|---|---|---|
| PF-27 | Registration & Login | BR-30 | Create an account or sign in, via a drawer accessible from any page |
| PF-28 | Profile & Address Book | BR-31 | Edit personal details, change password, manage multiple saved addresses |
| PF-29 | Order History | BR-32 | A full list of the customer's own past and current orders |

### 4.8 MOD-ADMIN — Administrative Operations

| ID | Feature | Maps To | User-Facing Description |
|---|---|---|---|
| PF-30 | Product Management | BR-33 | Create/edit/delete products, manage color variants and image galleries |
| PF-31 | Order Management Console | BR-34 | Search, filter, and update the status of any order |
| PF-32 | Coupon Management | BR-35 | Create, edit, activate/deactivate coupons |
| PF-33 | Theme Management | BR-36 | Set which promotional theme is currently active |
| PF-34 | User Management | BR-37 | View/edit customer accounts, manage administrator access |
| PF-35 | Reporting Export | BR-38 | Download order data for offline use |
| PF-36 | Admin Dashboard | BR-39 | At-a-glance counts of products, orders, users |

---

## 5. User Journeys

### 5.1 Primary Journey — Personalized Purchase (Priya)

```mermaid
journey
    title Priya buys a personalized Bakra Eid onesie
    section Discover
      Lands on homepage: 4: Priya
      Taps "Bakra Eid" theme: 5: Priya
    section Choose
      Browses festival collection: 4: Priya
      Opens a onesie product page: 5: Priya
      Picks a color and size: 5: Priya
    section Personalize
      Types baby's name: 5: Priya
      Skips the photo upload: 3: Priya
      Adds to cart: 5: Priya
    section Checkout
      Signs in (returning customer): 4: Priya
      Confirms saved address: 5: Priya
      Applies a coupon code: 4: Priya
      Reviews Festival Savings applied: 5: Priya
    section Pay
      Completes secure payment: 5: Priya
      Sees order confirmation: 5: Priya
```

### 5.2 Secondary Journey — Guest Order Tracking

A one-off gift buyer who checked out without creating an account later wants to know if their order has shipped. They navigate to the public **Track Order** page, enter their order number and the email address used at checkout, and see the current status without needing to log in.

### 5.3 Secondary Journey — Admin Fulfillment

Fatima logs into the admin panel each morning, opens **Orders**, filters to confirmed orders, and works through the list — updating each to processing and then shipped as garments are printed and dispatched, occasionally exporting the day's orders for the print shop floor.

---

## 6. Release Plan

| Release | Scope |
|---|---|
| **Release 1 — Core Commerce Platform** | Secure account creation and login; festival and category browsing with search; product personalization with name and photo; persistent cart and address-aware checkout; secure payment processing; automatic Festival Savings and coupon codes; full order lifecycle with customer self-service cancellation and guest tracking; complete administrative back office for catalog, orders, coupons, themes, and users |
| **Release 2 — Visual & Content Refresh** | Refreshed occasion imagery, product-type thumbnails, and theme navigation across the storefront |
| **Release 3 — Production Launch Readiness** *(Planned)* | Full production payment processing, secure content delivery, and production domain configuration |
| **Release 4 — Feature Expansion** *(Planned)* | Loyalty rewards program, gift cards, referral program, automated customer notifications, automated refund processing |

---

## 7. Feature Prioritization

MoSCoW view across the whole feature inventory (not repeated per-feature here — see WP-BRD-001 §8 for the authoritative per-requirement priority). At the feature-inventory level, every `PF-xxx` listed in §4 above is **Must** or **Should**; nothing in §4 is speculative. Enhancements planned for a future release are tracked exclusively in §8 below, not mixed into the current inventory.

---

## 8. Planned Enhancements

| Feature | Status |
|---|---|
| Loyalty / rewards program | Planned |
| Gift cards | Planned |
| Referral program | Planned |
| Multi-language storefront | Future Release |
| Delivery location detection | Future Release |
| Automated refund processing | Planned |
| Automated customer email notifications | Planned |
| Product video | Future Release |
| Admin action audit log | Future Release |
| Extended administrator role tiers | Future Release |

---

## 9. Assumptions & Dependencies

Identical to WP-BRD-001 §11; refer to WP-BRD-001 for the authoritative list.

## 10. Glossary

Refer to WP-BRD-001 §14 for the authoritative business and technical glossary, reused without modification throughout this documentation set.

## 11. References

- WP-BRD-001 — Business Requirements Document (parent document)
- Software Requirements Specification
- Business Rules Document

---

## 12. UI Reference — Storefront Screens

This appendix captures the live storefront on both desktop and mobile viewports, evidencing the Primary Journey (§5.1) end-to-end and Product Principle 6 (Mobile-First Experience, §3). Screens are grouped by journey stage; each stage shows the desktop capture followed by its mobile counterpart. Captured 2026-07-31.

### 12.1 Homepage & Discovery — PF-1, PF-5, PF-6, PF-7

**Desktop**

| | |
|---|---|
| ![Homepage hero — Customize Onesie/Romper](../assets/screenshots/desktop/01-homepage-hero.png) | ![Shop by Category / Shop by Theme](../assets/screenshots/desktop/02-homepage-shop-by-category-theme.png) |
| ![Monthly promo — Festival Savings rail](../assets/screenshots/desktop/03-homepage-monthly-promo.png) | ![Best Sellers rail](../assets/screenshots/desktop/04-homepage-best-sellers.png) |
| ![Why Parents Love Us + Google reviews](../assets/screenshots/desktop/05-homepage-trust-testimonials.png) | ![Get in Touch — contact, map, FAQ](../assets/screenshots/desktop/06-homepage-contact-faq.png) |

**Mobile**

| | |
|---|---|
| ![Homepage hero, Shop by Category, Shop by Theme](../assets/screenshots/mobile/01-homepage-hero-category-theme.png) | ![Shop by Theme + Festive Bundle Offers](../assets/screenshots/mobile/02-homepage-theme-offers.png) |
| ![Monthly promo — Festival Savings rail](../assets/screenshots/mobile/03-homepage-monthly-promo.png) | ![Best Sellers grid](../assets/screenshots/mobile/04-homepage-best-sellers.png) |
| ![Why Parents Love Us](../assets/screenshots/mobile/05-homepage-why-parents-love-us.png) | ![Testimonials + Get in Touch](../assets/screenshots/mobile/06-homepage-testimonials-contact.png) |
| ![Map + FAQ accordion](../assets/screenshots/mobile/07-homepage-map-faq.png) | |

### 12.2 Festival Collections & Catalog Browsing — PF-1, PF-2, PF-4

**Desktop**

| | |
|---|---|
| ![Ramadan Eid collection — Shop by Product, countdown](../assets/screenshots/desktop/07-festival-collection-ramadan-eid.png) | ![Product listing — Featured Collection](../assets/screenshots/desktop/08-product-listing-featured-collection.png) |
| ![Product listing — filtered by category](../assets/screenshots/desktop/09-product-listing-filtered.png) | |

**Mobile**

| | |
|---|---|
| ![Mother's Day collection page with countdown](../assets/screenshots/mobile/14-festival-collection-mothers-day.png) | ![Mother's Day best sellers + Festive Bundle Offers](../assets/screenshots/mobile/15-festival-best-sellers-offers.png) |

### 12.3 Product Personalization — PF-8, PF-9, PF-3

**Desktop**

![Product detail page — color/size selection, name field, photo upload](../assets/screenshots/desktop/10-product-details-personalization.png)

*No mobile capture of the product detail/personalization screen was provided in this batch.*

### 12.4 Cart & Checkout — PF-11 through PF-16, PF-19, PF-20

**Desktop**

| | |
|---|---|
| ![Cart — Festival Savings progress, coupon field](../assets/screenshots/desktop/11-cart.png) | ![Checkout — billing/shipping address, order summary, Razorpay](../assets/screenshots/desktop/12-checkout.png) |

**Mobile**

| | |
|---|---|
| ![Cart](../assets/screenshots/mobile/08-cart.png) | ![Checkout order summary — Festival Savings, Razorpay](../assets/screenshots/mobile/09-checkout-order-summary.png) |

### 12.5 Order Confirmation — PF-17

**Desktop**

![Order confirmation — Thank You, order number, totals](../assets/screenshots/desktop/13-order-confirmation.png)

**Mobile**

![Order confirmation — Thank You, order number, totals](../assets/screenshots/mobile/10-order-confirmation.png)

### 12.6 Customer Account — PF-27, PF-28, PF-29

**Desktop**

| | |
|---|---|
| ![Account dashboard](../assets/screenshots/desktop/17-account-dashboard.png) | ![Order history — status, cancel, view, print](../assets/screenshots/desktop/14-account-orders.png) |
| ![Wishlist](../assets/screenshots/desktop/15-account-wishlist.png) | ![Saved billing/shipping addresses](../assets/screenshots/desktop/16-account-addresses.png) |

**Mobile**

| | |
|---|---|
| ![Order history](../assets/screenshots/mobile/11-account-orders.png) | ![Saved billing/shipping addresses](../assets/screenshots/mobile/12-account-addresses.png) |
| ![Wishlist](../assets/screenshots/mobile/13-account-wishlist.png) | |

---

*End of Product Requirements Document. Next document in sequence: Software Requirements Specification (SRS).*
