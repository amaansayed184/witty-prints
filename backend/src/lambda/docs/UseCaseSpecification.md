---
title: Use Case Specification — Witty Prints
---

# Use Case Specification
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-UC-001 |
| Version | 1.2 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-FRS-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |
| 1.1 | 2026-08-05 | Added UC-19–UC-24: wishlist management, recently-viewed products, order invoice printing, bulk catalog import, administrator photo review, and administrator account creation. These use cases elaborate FR-42–FR-45 (WP-FRS-001 §9a) plus two requirements (FR-7, FR-27) that already existed but had no use case. |
| 1.2 | 2026-08-05 | Added UC-25–UC-28: customer detail view, account password change, account block/unblock, and role promotion/demotion — broken out from UC-16, which previously covered all of them in one generalized flow. UC-16 is unchanged and remains valid as the general entry point; these four give each a fully specified flow, matching FR-46–FR-49 (WP-FRS-001 §9b). |

---

## Table of Contents

1. [Actors](#1-actors)
2. [Use Case Index](#2-use-case-index)
3. [Customer-Facing Use Cases](#3-customer-facing-use-cases)
4. [Administrative Use Cases](#4-administrative-use-cases)
5. [Glossary](#5-glossary)
6. [References](#6-references)

---

## 1. Actors

| Actor | Description |
|---|---|
| **Guest** | An unauthenticated site visitor |
| **Customer** | An authenticated registered user |
| **Administrator** | An authenticated user with verified administrator access |
| **Payment Gateway** | External payment processing system |
| **System** | The Witty Prints platform, acting autonomously (e.g., price verification) |

---

## 2. Use Case Index

| ID | Name | Primary Actor | Module |
|---|---|---|---|
| UC-1 | Browse Catalog by Festival or Category | Guest, Customer | MOD-CAT |
| UC-2 | Search Products | Guest, Customer | MOD-CAT |
| UC-3 | View & Personalize a Product | Guest, Customer | MOD-CAT, MOD-PERS |
| UC-4 | Add Item to Cart | Customer | MOD-CART |
| UC-5 | Checkout and Place an Order | Customer | MOD-CART, MOD-PROMO |
| UC-6 | Complete Payment | Customer, Payment Gateway, System | MOD-PAY |
| UC-7 | Track an Order as a Guest | Guest | MOD-ORD |
| UC-8 | Cancel an Order | Customer | MOD-ORD |
| UC-9 | View Order History | Customer | MOD-ORD, MOD-ACCT |
| UC-10 | Register and Log In | Guest | MOD-ACCT |
| UC-11 | Manage Profile and Addresses | Customer | MOD-ACCT |
| UC-12 | Manage Products | Administrator | MOD-ADMIN |
| UC-13 | Manage Orders | Administrator | MOD-ADMIN |
| UC-14 | Manage Coupons | Administrator | MOD-ADMIN |
| UC-15 | Manage Promotional Theme | Administrator | MOD-ADMIN |
| UC-16 | Manage Users | Administrator | MOD-ADMIN |
| UC-17 | Export Order Data | Administrator | MOD-ADMIN |
| UC-18 | View Dashboard Summary | Administrator | MOD-ADMIN |
| UC-19 | Manage Wishlist | Customer | MOD-ACCT |
| UC-20 | View Recently Viewed Products | Guest, Customer | MOD-CAT |
| UC-21 | Print Order Invoice | Customer, Administrator | MOD-ORD |
| UC-22 | Bulk Import Product Catalog | Administrator | MOD-ADMIN |
| UC-23 | Review Customer Personalization Photo | Administrator | MOD-ADMIN |
| UC-24 | Create Administrator Account | Administrator | MOD-ADMIN |
| UC-25 | View Customer Detail (360 View) | Administrator | MOD-ADMIN |
| UC-26 | Change Account Password | Customer | MOD-ACCT |
| UC-27 | Block or Unblock a Customer Account | Administrator | MOD-ADMIN |
| UC-28 | Promote or Demote User Role | Administrator | MOD-ADMIN |

---

## 3. Customer-Facing Use Cases

### UC-1 — Browse Catalog by Festival or Category

| Field | Detail |
|---|---|
| Primary Actor | Guest, Customer |
| Preconditions | None |
| Main Flow | 1. Actor opens the homepage or navigation menu. 2. Actor selects a festival (e.g., Bakra Eid) or a category (e.g., Romper). 3. System retrieves and displays matching products. |
| Alternate Flow | 3a. If browsing by category, System groups results into festival-labeled sections. |
| Postconditions | Product list is displayed |
| Exceptions | No matches: an empty state is shown, not an error |
| Related | FR-1, FR-2, BRULE-1, BRULE-2 |

### UC-2 — Search Products

| Field | Detail |
|---|---|
| Primary Actor | Guest, Customer |
| Preconditions | None |
| Main Flow | 1. Actor enters a keyword in the search box. 2. System matches against product name and identifier. 3. Results are displayed. |
| Alternate Flow | 2a. Empty query returns an empty result. |
| Postconditions | Search results displayed |
| Related | FR-5 |

### UC-3 — View & Personalize a Product

| Field | Detail |
|---|---|
| Primary Actor | Guest, Customer |
| Preconditions | Product exists and is active |
| Main Flow | 1. Actor opens a product detail page. 2. Actor selects a color and size. 3. Actor optionally enters a custom name. 4. Actor optionally uploads a photo (requires login — see Alternate Flow). 5. Actor adds the item to cart. |
| Alternate Flow | 4a. If not logged in and the actor attempts a photo upload, System prompts login first, since the upload requires a secure, customer-scoped storage location. |
| Postconditions | A configured, optionally-personalized cart item exists |
| Exceptions | Unsupported file type/size for photo upload is rejected before any upload attempt |
| Related | FR-3, FR-9, FR-10, BRULE-3, BRULE-6 |

### UC-4 — Add Item to Cart

| Field | Detail |
|---|---|
| Primary Actor | Customer |
| Preconditions | Customer is authenticated |
| Main Flow | 1. Actor adds a configured item from a product page (see UC-3) or re-adds from a listing card. 2. System persists the item to the customer's cart. |
| Postconditions | Cart is updated and visible across sessions/devices |
| Exceptions | An unauthenticated request is rejected |
| Related | FR-12 |

### UC-5 — Checkout and Place an Order

| Field | Detail |
|---|---|
| Primary Actor | Customer |
| Preconditions | Cart is non-empty; Customer is authenticated |
| Main Flow | 1. Actor navigates to Checkout. 2. Actor enters or selects a billing address. 3. Actor either checks "ship to same address" or enters a distinct shipping address. 4. Actor optionally applies a coupon code (System validates via UC-5a). 5. Actor reviews the order total, including any automatic Festival Savings. 6. Actor accepts terms and conditions. 7. Actor submits "Place Order." 8. System re-verifies every price, computes the authoritative total, creates a payment order with the payment gateway, and creates the local order record. |
| Alternate Flow (5a) | Coupon validation: System checks the coupon's active state, expiry, minimum cart value, and usage limit; if invalid, a specific reason is shown and checkout is not blocked. |
| Postconditions | An order record exists in Pending status; the actor proceeds to UC-6 |
| Exceptions | Any referenced product/variant no longer available is rejected with a specific message naming the item; terms not accepted blocks submission |
| Related | FR-13, FR-14, FR-15, FR-16, FR-20, FR-21, FR-22, BRULE-7, BRULE-11, BRULE-12, BRULE-13 |

### UC-6 — Complete Payment

| Field | Detail |
|---|---|
| Primary Actor | Customer |
| Secondary Actors | Payment Gateway, System |
| Preconditions | An order exists in Pending status (from UC-5) |
| Main Flow | 1. System opens the payment interface against the order (or, in Test Payment Mode, simulates the step — see Alternate Flow). 2. Actor completes payment via their chosen method. 3. The payment gateway returns a payment confirmation to the client. 4. System independently verifies the confirmation with the payment gateway. 5. On success, order becomes Confirmed and Paid; cart is cleared; Actor is shown the confirmation screen. |
| Alternate Flow (1a, Test Payment Mode) | System skips the production payment interface, shows a labeled "Test Payment Mode" simulated processing state, and proceeds directly to step 4 with test-mode values. |
| Alternate Flow (2a, Payment Cancelled) | Actor closes the payment interface without paying; order remains Pending; cart is preserved for retry. |
| Alternate Flow (2b, Payment Unsuccessful) | Payment gateway reports failure; Actor is shown a retry message; cart is preserved. |
| Postconditions | Order is Confirmed and Paid, or remains Pending with cart preserved |
| Exceptions | Any verification mismatch at step 4 results in a rejection with no state change |
| Related | FR-17, FR-18, FR-19, BRULE-8, BRULE-9, BRULE-10 |

### UC-7 — Track an Order as a Guest

| Field | Detail |
|---|---|
| Primary Actor | Guest |
| Preconditions | Actor has an order number and the email used at checkout |
| Main Flow | 1. Actor opens the public Track Order page. 2. Actor enters order number and email. 3. System matches both and returns the current order status. |
| Postconditions | Order status displayed |
| Exceptions | A mismatch (wrong order number or wrong email) returns a generic "not found" response |
| Related | FR-26 |

### UC-8 — Cancel an Order

| Field | Detail |
|---|---|
| Primary Actor | Customer |
| Preconditions | Customer is authenticated and owns the order; order status is Pending, Confirmed, or Processing |
| Main Flow | 1. Actor opens My Orders. 2. Actor clicks "Cancel" on an eligible order. 3. Actor confirms the action (a stronger warning is shown if the order was already paid). 4. System sets status to Cancelled; if the order was paid, System also flags it for refund handling. |
| Postconditions | Order is Cancelled; the Cancel action is no longer available for it |
| Exceptions | Attempting to cancel an ineligible order (already shipped, delivered, cancelled, or returned) is rejected with the current status named |
| Related | FR-24, FR-25, BRULE-15, BRULE-16 |

### UC-9 — View Order History

| Field | Detail |
|---|---|
| Primary Actor | Customer |
| Preconditions | Customer is authenticated |
| Main Flow | 1. Actor opens My Orders. 2. System lists every order belonging to the Customer, most recent first, each expandable to full detail (items, addresses, cost breakdown). |
| Postconditions | Order history displayed |
| Exceptions | No orders yet: an informative empty state with a link to browse products is shown |
| Related | FR-33 |

### UC-10 — Register and Log In

| Field | Detail |
|---|---|
| Primary Actor | Guest |
| Preconditions | None |
| Main Flow (Register) | 1. Actor opens the Sign In drawer and selects "Create an Account." 2. Actor enters name, email, password. 3. System creates a secure account and signs the Actor in immediately. |
| Main Flow (Log In) | 1. Actor enters email and password. 2. System authenticates and issues a session. |
| Postconditions | Actor is authenticated as a Customer |
| Exceptions | Invalid credentials are rejected with a generic error; a session nearing expiry is silently renewed on the next request rather than forcing re-login |
| Related | FR-29, FR-30, BRULE-18 |

### UC-11 — Manage Profile and Addresses

| Field | Detail |
|---|---|
| Primary Actor | Customer |
| Preconditions | Customer is authenticated |
| Main Flow | 1. Actor opens Account Details or Addresses. 2. Actor edits profile fields or an address and saves. 3. System persists the change. |
| Postconditions | Profile/address book reflects the change |
| Exceptions | A password-change request that fails the platform's password policy is rejected with the specific reason |
| Related | FR-31, FR-32, BRULE-19 |

### UC-19 — Manage Wishlist

| Field | Detail |
|---|---|
| Primary Actor | Customer |
| Preconditions | Customer is authenticated |
| Main Flow | 1. Actor selects the save/heart control on a product card or product detail page. 2. System adds the product to the Actor's wishlist. 3. Actor later opens the wishlist from the account area to view or remove saved products. |
| Postconditions | Wishlist reflects the change, visible from any device on the same account |
| Exceptions | An unauthenticated attempt to save an item prompts login first |
| Related | FR-42 |

### UC-20 — View Recently Viewed Products

| Field | Detail |
|---|---|
| Primary Actor | Guest, Customer |
| Preconditions | None |
| Main Flow | 1. Actor views one or more product detail pages. 2. System records each view to a capped, most-recent-first history. 3. On a later visit, the homepage's "Recently Viewed" section reads this history. |
| Postconditions | Recently Viewed rail reflects real browsing history |
| Exceptions | A first-time visitor with no history sees no such section, not an empty or broken one |
| Related | FR-7 |

### UC-21 — Print Order Invoice

| Field | Detail |
|---|---|
| Primary Actor | Customer, Administrator |
| Preconditions | Order data is loaded in the current view — a Customer's own order, or, for an Administrator, any order |
| Main Flow | 1. Actor opens an order (My Orders for a Customer; order detail for an Administrator). 2. Actor selects "Print Invoice." 3. System formats the order's stored items, addresses, and cost breakdown into a print-ready view. |
| Postconditions | A printable/PDF-savable invoice is produced |
| Related | FR-27 |

### UC-26 — Change Account Password

| Field | Detail |
|---|---|
| Primary Actor | Customer |
| Preconditions | Customer is authenticated |
| Main Flow | 1. Actor opens Account Details. 2. Actor enters their current password and a new password. 3. System verifies the current password and, if valid, updates it. |
| Postconditions | Password updated; Actor remains signed in — no forced logout |
| Exceptions | An incorrect current password, or a new password failing the platform's password policy, is rejected with the specific reason |
| Related | FR-47 |

---

## 4. Administrative Use Cases

### UC-12 — Manage Products

| Field | Detail |
|---|---|
| Primary Actor | Administrator |
| Preconditions | Administrator is authenticated with verified administrator access |
| Main Flow | 1. Actor opens admin Products. 2. Actor creates or edits a product, including per-color image galleries. 3. System saves the product and its variants, keeping the display name consistent. |
| Postconditions | Storefront reflects the change immediately |
| Exceptions | The admin form loads existing images before allowing a save, so editing an unrelated field cannot accidentally remove a color's images |
| Related | FR-34, BRULE-20 |

### UC-13 — Manage Orders

| Field | Detail |
|---|---|
| Primary Actor | Administrator |
| Preconditions | Administrator is authenticated with verified administrator access |
| Main Flow | 1. Actor opens admin Orders. 2. Actor searches/filters by status or keyword. 3. Actor opens an order and updates its status. |
| Postconditions | Order status change is immediately visible to the customer |
| Related | FR-35 |

### UC-14 — Manage Coupons

| Field | Detail |
|---|---|
| Primary Actor | Administrator |
| Preconditions | Administrator is authenticated with verified administrator access |
| Main Flow | 1. Actor opens admin Coupons. 2. Actor creates or edits a coupon (type, value, expiry, minimum cart value, usage limit). 3. Actor may toggle active/inactive independently. |
| Postconditions | Coupon is immediately usable (or blocked) at checkout |
| Related | FR-36, BRULE-12 |

### UC-15 — Manage Promotional Theme

| Field | Detail |
|---|---|
| Primary Actor | Administrator |
| Preconditions | Administrator is authenticated with verified administrator access |
| Main Flow | 1. Actor opens admin Themes. 2. Actor activates a theme. 3. System deactivates whichever theme was previously active in the same operation. |
| Postconditions | Exactly one theme is active |
| Related | FR-37, BRULE-21 |

### UC-16 — Manage Users

| Field | Detail |
|---|---|
| Primary Actor | Administrator |
| Preconditions | Administrator is authenticated with verified administrator access |
| Main Flow | 1. Actor opens admin Users. 2. Actor searches/filters. 3. Actor views a user's detail, edits non-sensitive profile fields, or changes their role. |
| Postconditions | User record updated |
| Exceptions | A role-change request that would demote the last remaining administrator is rejected |
| Related | FR-38, BRULE-22 |

### UC-17 — Export Order Data

| Field | Detail |
|---|---|
| Primary Actor | Administrator |
| Preconditions | Administrator is authenticated with verified administrator access; an order list is loaded |
| Main Flow | 1. Actor optionally filters the order list. 2. Actor clicks "Export." 3. System generates and downloads a file reflecting exactly the currently-loaded/filtered list. |
| Postconditions | File downloaded |
| Related | FR-39 |

### UC-18 — View Dashboard Summary

| Field | Detail |
|---|---|
| Primary Actor | Administrator |
| Preconditions | Administrator is authenticated with verified administrator access |
| Main Flow | 1. Actor opens the admin Dashboard. 2. System displays live counts of products, orders, and users. |
| Postconditions | Dashboard displayed |
| Related | FR-40, BRULE-5 |

### UC-22 — Bulk Import Product Catalog

| Field | Detail |
|---|---|
| Primary Actor | Administrator |
| Preconditions | Administrator is authenticated with verified administrator access |
| Main Flow | 1. Actor opens admin Bulk Upload. 2. Actor selects a CSV file. 3. System parses it and previews the resulting rows for review. 4. Actor confirms the import. 5. System creates or updates the corresponding products and variants. |
| Alternate Flow | 3a. A structurally invalid row (missing a required field, a non-numeric price, etc.) is flagged individually and skipped rather than aborting the whole import. |
| Postconditions | Import summary shown; catalog updated for every row that passed validation |
| Related | FR-43 |

### UC-23 — Review Customer Personalization Photo

| Field | Detail |
|---|---|
| Primary Actor | Administrator |
| Preconditions | Administrator is authenticated with verified administrator access; the order being fulfilled contains a photo reference |
| Main Flow | 1. Actor opens an order containing a photo-personalized item. 2. Actor selects "View Photo." 3. System issues a short-lived, read-only link scoped to that specific photo. |
| Postconditions | Photo is viewable for fulfillment purposes only |
| Exceptions | There is no general browse of customers' uploaded photos — access is always scoped to one order's specific reference |
| Related | FR-44, BRULE-6 |

### UC-24 — Create Administrator Account

| Field | Detail |
|---|---|
| Primary Actor | Administrator |
| Preconditions | Administrator is authenticated with verified administrator access |
| Main Flow | 1. Actor opens admin Users. 2. Actor selects "Create Admin." 3. Actor enters the new account's name and email. 4. System creates the account with administrator access and a one-time temporary password, shown once. |
| Postconditions | New administrator account exists and can sign in |
| Exceptions | Not reachable without an already-verified administrator caller — there is no self-service path to administrator access |
| Related | FR-45, BRULE-18 |

### UC-25 — View Customer Detail (360 View)

| Field | Detail |
|---|---|
| Primary Actor | Administrator |
| Preconditions | Administrator is authenticated with verified administrator access |
| Main Flow | 1. Actor opens admin Users and selects a customer. 2. System assembles and returns the customer's profile, billing/shipping addresses, order history with summary counts, total spent, wishlist, and coupon usage in one response. |
| Postconditions | Full customer detail displayed |
| Related | FR-46 |

### UC-27 — Block or Unblock a Customer Account

| Field | Detail |
|---|---|
| Primary Actor | Administrator |
| Preconditions | Administrator is authenticated with verified administrator access |
| Main Flow | 1. Actor opens a customer's detail view (see UC-25). 2. Actor selects "Block" or "Unblock." 3. System updates the account's ability to sign in accordingly. |
| Postconditions | Account status updated; a blocked account's next sign-in attempt is rejected |
| Related | FR-48 |

### UC-28 — Promote or Demote User Role

| Field | Detail |
|---|---|
| Primary Actor | Administrator |
| Preconditions | Administrator is authenticated with verified administrator access |
| Main Flow | 1. Actor opens a customer's detail view (see UC-25). 2. Actor changes the account's role. 3. System applies the change immediately. |
| Postconditions | Role updated |
| Exceptions | A demotion request that would leave zero remaining administrators is rejected |
| Related | FR-49, BRULE-22 |

---

## 5. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 6. References

- WP-FRS-001 (parent document — every use case here elaborates one or more `FR-xxx`)
- Use Case Diagrams (forward reference, visualizes this same use case index)

---

*End of Use Case Specification. Next document in sequence: Use Case Diagrams.*
