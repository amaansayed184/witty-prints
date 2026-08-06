---
title: User Stories — Witty Prints
---

# User Stories
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-US-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-PRD-001, WP-FRS-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |

Each story below describes an implemented capability and cites the `FR-xxx`/`PF-xxx` it fulfils, except where marked **Planned Enhancement**. Acceptance criteria are written in Given/When/Then form.

---

## Table of Contents

1. [Story Format](#1-story-format)
2. [Epic: Catalog & Discovery](#2-epic-catalog--discovery)
3. [Epic: Personalization](#3-epic-personalization)
4. [Epic: Cart & Checkout](#4-epic-cart--checkout)
5. [Epic: Payments](#5-epic-payments)
6. [Epic: Promotions](#6-epic-promotions)
7. [Epic: Order Management](#7-epic-order-management)
8. [Epic: Customer Account](#8-epic-customer-account)
9. [Epic: Administrative Operations](#9-epic-administrative-operations)
10. [Epic: Planned Enhancements](#10-epic-planned-enhancements)
11. [Glossary](#11-glossary)
12. [References](#12-references)

---

## 1. Story Format

`US-xxx | As a <persona>, I want <capability>, so that <benefit>.`

---

## 2. Epic: Catalog & Discovery *(MOD-CAT)*

**US-1.** As Priya (Gifting Parent), I want to browse products by the festival I'm shopping for, so that I only see relevant, occasion-appropriate items. *(FR-1)*
- **Given** I select "Bakra Eid" from the Shop by Theme section, **when** the page loads, **then** I see only products belonging to the Bakra Eid festival.

**US-2.** As a Customer, I want to browse a product category (e.g., all rompers) across every festival at once, so that I can compare options regardless of occasion. *(FR-2)*
- **Given** I open the Categories menu and choose "Romper," **when** the page loads, **then** products are shown grouped into sections by festival, not as one mixed grid.

**US-3.** As a Customer, I want to see every color a product is available in, with real photos for each, so that I can choose the one I actually want. *(FR-3)*
- **Given** a product has 3 color variants, **when** I view its detail page, **then** I can switch between all 3 and see that color's own photos.

**US-4.** As a Customer, I want to search for a product by keyword, so that I don't have to browse the whole catalog. *(FR-5)*
- **Given** I type "onesie" into the search box, **when** I submit, **then** I see every matching product.

**US-5.** As a Customer, I want to see products I've recently looked at, so that I can easily return to something I was considering. *(FR-7)*
- **Given** I viewed 3 products in this browser earlier, **when** I return to the homepage, **then** I see those 3 products in a "Recently Viewed" row, most recent first.

---

## 3. Epic: Personalization *(MOD-PERS)*

**US-6.** As Priya, I want to add my baby's name to a product before ordering, so that the printed garment is personalized. *(FR-9)*
- **Given** I am on a product page, **when** I type a name into the personalization field and add the item to my cart, **then** the name travels with that cart item.

**US-7.** As Priya, I want to optionally upload a photo to be used in the print, so that I can further personalize the gift. *(FR-10)*
- **Given** I select a JPEG under 10MB, **when** I upload it, **then** it is attached to my cart item and stored privately, accessible only to me and platform staff handling my order.

**US-8.** As Priya, I want my personalization choices to appear correctly on my order confirmation and in my order history, so that I can verify they were captured correctly. *(FR-11)*
- **Given** I ordered an item with a custom name, **when** I view the order confirmation, order history, or invoice, **then** the same name appears every time.

---

## 4. Epic: Cart & Checkout *(MOD-CART)*

**US-9.** As a Customer, I want my cart to persist if I leave and come back, so that I don't lose my selections. *(FR-12)*
- **Given** I add an item to my cart while logged in, **when** I close the browser and return later on any device, **then** the item is still in my cart.

**US-10.** As Amaan (Repeat Customer), I want to reuse a saved address at checkout, so that I don't have to retype it every time. *(FR-13, FR-14)*
- **Given** I saved an address on a previous order, **when** I reach checkout, **then** I can select it instead of typing a new one.

**US-11.** As a Customer, I want confidence that I'm only ever charged the real, current price, so that I trust the storefront. *(FR-15)*
- **Given** a product's price changes after I added it to my cart, **when** I check out, **then** I am charged the current price, not a stale one.

---

## 5. Epic: Payments *(MOD-PAY)*

**US-12.** As a Customer, I want to pay securely, so that I can complete my purchase using a card or net-banking method I already trust. *(FR-17)*
- **Given** I click "Place order," **when** the payment interface opens, **then** I can pay with any supported method.

**US-13.** As the Business Owner, I want a payment to only ever be trusted after independent verification, so that no order can be marked paid incorrectly. *(FR-18)*
- **Given** a payment confirmation is received, **when** the platform checks it, **then** the order is only marked paid once verification with the payment gateway succeeds.

**US-14.** As the implementation team, I want a way to fully test the checkout flow ahead of go-live, so that the whole purchase journey can be verified end-to-end before production payment processing begins. *(FR-19)*
- **Given** Test Payment Mode is enabled, **when** I place an order, **then** I see a clearly-labeled simulated payment step and a real order is created and confirmed, with no production payment gateway call made.

---

## 6. Epic: Promotions *(MOD-PROMO)*

**US-15.** As a Customer, I want to automatically receive a discount for a larger order, so that I'm incentivized to buy more. *(FR-20)*
- **Given** my cart subtotal is ₹1,800, **when** I reach checkout, **then** I see a ₹200 Festival Savings discount applied automatically.

**US-16.** As a Customer, I want to apply a coupon code, so that I can redeem a promotion I was given. *(FR-21)*
- **Given** I have a valid, active coupon code, **when** I enter it at checkout, **then** I see the real discount it grants before I place the order.

**US-17.** As a Customer, I want free shipping above a certain order value, so that I'm rewarded for a larger purchase. *(FR-22)*
- **Given** my subtotal is ₹999 or more, **when** I check out, **then** my shipping fee is ₹0.

---

## 7. Epic: Order Management *(MOD-ORD)*

**US-18.** As Amaan, I want to see the current status of my order, so that I know where it is in fulfillment. *(FR-23)*
- **Given** an admin marks my order "Shipped," **when** I view my order history, **then** I see "Shipped" immediately.

**US-19.** As a Customer, I want to cancel my own order if I change my mind before it ships, so that I don't have to contact support for something I can do myself. *(FR-24)*
- **Given** my order is still "Confirmed," **when** I click Cancel and confirm, **then** its status becomes "Cancelled" without any staff involvement.

**US-20.** As a Customer, I want to be told clearly if my cancelled order needs a refund, so that I know what to expect next. *(FR-25)*
- **Given** I cancel an order I already paid for, **when** the cancellation completes, **then** I see a notice that my refund is being handled by the team.

**US-21.** As a Guest, I want to check my order status without creating an account, so that I can track a one-off purchase easily. *(FR-26)*
- **Given** I have my order number and the email I used, **when** I submit them on the Track Order page, **then** I see my order's current status.

**US-22.** As a Customer, I want to print or save my order invoice, so that I have a record for my own purposes. *(FR-27)*
- **Given** I am viewing a past order, **when** I click "Print Invoice," **then** a formatted, printable invoice opens.

---

## 8. Epic: Customer Account *(MOD-ACCT)*

**US-23.** As a new visitor, I want to create an account, so that I can check out faster next time and see my order history. *(FR-29)*
- **Given** I provide a name, email, and password, **when** I submit registration, **then** a real account is created and I am signed in.

**US-24.** As a Customer, I want to stay logged in without being interrupted mid-session, so that a long browsing session doesn't force me to log in again. *(FR-30)*
- **Given** my session is nearing expiry while I'm active on the site, **when** I make my next request, **then** it is silently renewed and I never notice an interruption.

**US-25.** As a Customer, I want to manage my saved addresses, so that I always have accurate delivery information ready. *(FR-32)*
- **Given** I have two saved addresses, **when** I edit one, **then** the change is reflected the next time I check out.

**US-26.** As Amaan, I want to see my full order history in one place, so that I can review everything I've ever ordered. *(FR-33)*
- **Given** I have placed 5 orders, **when** I open "My Orders," **then** I see all 5, most recent first, each with full detail available.

---

## 9. Epic: Administrative Operations *(MOD-ADMIN)*

**US-27.** As Fatima (Operations Admin), I want to add and edit products myself, so that I don't need to wait for technical support to update the catalog. *(FR-34)*
- **Given** I open the admin Products page, **when** I create a new product with color variants and images, **then** it appears live on the storefront immediately.

**US-28.** As Fatima, I want to search and filter orders, so that I can quickly find the ones I need to act on. *(FR-35)*
- **Given** I filter the order list to confirmed orders, **when** the results load, **then** I only see orders awaiting fulfillment action.

**US-29.** As Fatima, I want to create and manage coupon codes, so that I can run promotions independently. *(FR-36)*
- **Given** I create a 20%-off coupon, **when** a customer applies it at checkout, **then** they receive exactly that discount.

**US-30.** As Fatima, I want to set which promotional theme is live on the storefront, so that I can align the homepage with the current campaign. *(FR-37)*
- **Given** I activate the "Ramadan Eid" theme, **when** the change saves, **then** whichever theme was previously active is automatically turned off.

**US-31.** As Fatima, I want to view and manage customer accounts, so that I can help with account issues and control admin access. *(FR-38)*
- **Given** I need to give a colleague admin access, **when** I promote their account, **then** they can immediately access the admin panel.

**US-32.** As Fatima, I want to export order data to a spreadsheet, so that I can share it with the print shop floor or do offline analysis. *(FR-39)*
- **Given** I have a filtered order list open, **when** I click "Export," **then** a spreadsheet download starts reflecting exactly that filtered list.

**US-33.** As the Business Owner, I want confidence that only genuine administrators can access the admin panel, so that catalog and order data stay protected. *(FR-41)*
- **Given** a request is made to any administrative capability, **when** the platform checks it, **then** access is granted only to a verified administrator account.

---

## 10. Epic: Planned Enhancements

The following stories describe capabilities scoped for a future phase.

**US-34 *(Planned Enhancement)*.** As a Customer, I want to earn and redeem loyalty points, so that repeat purchases are rewarded. *(BR-45)*

**US-35 *(Planned Enhancement)*.** As a Customer, I want to buy or redeem a gift card, so that I can give the gift of choice to someone else. *(BR-46)*

**US-36 *(Planned Enhancement)*.** As a Customer, I want to refer a friend and receive a reward, so that I'm incentivized to share the platform. *(BR-47)*

**US-37 *(Planned Enhancement)*.** As a Customer, I want to receive an email when my order is confirmed, shipped, or cancelled, so that I don't have to keep checking the site manually. *(BR-50)*

**US-38 *(Planned Enhancement)*.** As Fatima, I want a cancelled, paid order's refund to be processed automatically through the payment gateway, so that I don't have to handle it manually. *(Related to BRULE-16)*

---

## 11. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 12. References

- WP-PRD-001, WP-FRS-001 (parent documents)
- Product Backlog (forward reference; carries the sequencing for the Planned Enhancement stories in §10)

---

*End of User Stories. Next document in sequence: Product Backlog.*
