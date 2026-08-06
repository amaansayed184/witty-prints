---
title: API Documentation — Witty Prints
---

# API Documentation
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-API-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-DBD-001, WP-FRS-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |

---

## Table of Contents

1. [Conventions](#1-conventions)
2. [Authentication](#2-authentication)
3. [Catalog Endpoints](#3-catalog-endpoints)
4. [Cart Endpoints](#4-cart-endpoints)
5. [Checkout & Payment Endpoints](#5-checkout--payment-endpoints)
6. [Order Endpoints (Customer)](#6-order-endpoints-customer)
7. [Account Endpoints](#7-account-endpoints)
8. [Coupon Endpoint](#8-coupon-endpoint)
9. [Admin Endpoints](#9-admin-endpoints)
10. [Error Response Format](#10-error-response-format)
11. [Glossary](#11-glossary)
12. [References](#12-references)

---

## 1. Conventions

- **Format:** All requests and responses are JSON.
- **Auth header:** A bearer session token on every endpoint marked **Auth: Customer** or **Auth: Admin** below.
- **Cross-origin access:** Restricted to the platform's own deployed origin; the API never reflects an arbitrary origin back.

---

## 2. Authentication

### `POST /auth`

| Field | Detail |
|---|---|
| Auth | None |
| Body (`action: "register"`) | `{action, name, email, password}` |
| Body (`action: "login"`) | `{action, email, password}` |
| Body (`action: "refresh"`) | `{action, refreshToken}` |
| Body (`action: "change-password"`) | `{action, oldPassword, newPassword}` — requires an authenticated caller |
| Body (`action: "admin-create-user"`) | `{action, email, password, name, role}` — requires an authenticated administrator caller (FR-41) |
| Response (login/register) | `{tokens: {accessToken, idToken, refreshToken}, profile: {...}}` |
| Errors | Invalid credentials; insufficient access for `admin-create-user`; malformed request |

---

## 3. Catalog Endpoints

| Method & Path | Auth | Query / Body | Description |
|---|---|---|---|
| `GET /products` | None | `?category=&festival=&search=&page=&limit=` | List/search products (FR-1, FR-2, FR-5) |
| `GET /products/:id` | None | — | Full product detail including all color variants (FR-3) |
| `GET /products/category/:categorySlug` | None | — | Category listing, festival-grouped (FR-2) |
| `GET /categories` | None | — | List of categories with image/product count (FR-8) |
| `GET /themes` | None | — | List of themes (FR-8) |
| `GET /search` | None | `?q=` | Keyword search (FR-5) |

**Response shape — `GET /products/:id`:**

```json
{
  "product": {
    "id": "MOTHERSDAY-ONESIE-2000",
    "slug": "mothersday-onesie-2000",
    "name": "Our first mother's day mummy & sofia 2026 Customized Onesie",
    "category": "onesie",
    "festival": "mothers-day",
    "basePrice": 900,
    "salePrice": 675,
    "defaultColor": "White",
    "featuredImage": "https://media.wittyprints.example/products/.../white/main.jpg",
    "variants": [
      { "color": "White", "colorCode": "#FFFFFF", "sku": "...", "stock": 100, "images": ["...", "..."] }
    ]
  }
}
```

---

## 4. Cart Endpoints

| Method & Path | Auth | Body | Description |
|---|---|---|---|
| `GET /cart` | Customer | — | Retrieve the caller's cart (FR-12) |
| `POST /cart` | Customer | `{productId, color, size, quantity, customName?, customPhotoKey?}` | Add/update a cart line item |
| `DELETE /cart` | Customer | — | Clear the entire cart |
| `DELETE /cart/:productId/:color` | Customer | — | Remove a single line item |

---

## 5. Checkout & Payment Endpoints

### `POST /checkout`

| Field | Detail |
|---|---|
| Auth | Customer |
| Body | `{items?, subtotal, total, couponCode?, shippingAddress, billingAddress, customerName, customerEmail, customerPhone, orderNotes?, paymentMethod, addressId?}` — `items` is optional when checking out from the saved cart; when supplied directly, each item still has its price re-verified (FR-15) |
| Processing | See WP-FRS-001 FR-15, FR-17, FR-20, FR-21, FR-22 and WP-SEQ-001 §1/§2 |
| Response (Created) | `{order: {...full order shape...}, paymentDetails: {amount, currency, paymentOrderReference, gatewayKey, testMode}}` |
| Errors | Invalid/unavailable item (named specifically); unauthenticated; payment order creation unsuccessful ("Unable to start payment. Please try again in a moment.") |

### `POST /checkout/verify`

| Field | Detail |
|---|---|
| Auth | Customer |
| Body | `{orderId, paymentConfirmationId, paymentOrderReference, paymentSignature}` — all four required unconditionally |
| Processing | See WP-FRS-001 FR-18 and WP-BRULE-001 BRULE-9 |
| Response (OK) | `{message: "Payment verified"}` |
| Errors | Missing field; unauthenticated; order does not belong to caller; order not found; verification unsuccessful ("Unable to verify payment right now. Please try again.") |

---

## 6. Order Endpoints (Customer)

| Method & Path | Auth | Description |
|---|---|---|
| `GET /orders` | Customer | List the caller's own orders, most recent first, full detail (FR-33) |
| `GET /orders/:id` | Customer | Get one of the caller's own orders; not found if not owned |
| `POST /orders/:id/cancel` | Customer | Cancel an eligible order (FR-24, FR-25) |
| `POST /track-order` | None | `{orderId, email}` — guest lookup (FR-26) |

**Response shape — `GET /orders`:**

```json
{
  "orders": [
    {
      "orderId": "ORD-...",
      "orderNumber": "WP......",
      "items": [ { "productId": "...", "name": "...", "color": "Black", "size": "0-3 Months", "salePrice": 675, "quantity": 1, "customName": null, "customPhotoKey": null } ],
      "subtotal": 675, "discount": 0, "festivalSavings": 0, "shipping": 49, "total": 724,
      "status": "confirmed", "paymentStatus": "paid", "paymentMethod": "card",
      "shippingAddress": { "...": "..." }, "billingAddress": { "...": "..." },
      "customerName": "...", "customerEmail": "...", "customerPhone": "...",
      "orderNotes": null, "createdAt": "...", "refundStatus": null
    }
  ]
}
```

**`POST /orders/:id/cancel` — Response (OK):**

```json
{ "message": "Order cancelled", "order": { "...": "...", "status": "cancelled", "cancelledAt": "...", "cancelledBy": "customer", "refundStatus": "pending_manual_refund" } }
```

Errors: order not in a cancellable status (current status named); not found or not owned by caller.

---

## 7. Account Endpoints

| Method & Path | Auth | Body | Description |
|---|---|---|---|
| `GET /account` | Customer | — | Get own profile |
| `PUT /account` | Customer | `{name?, displayName?, phone?}` | Profile update, affecting only submitted fields (FR-31) |
| `GET /account/addresses` | Customer | — | List saved addresses |
| `POST /account/addresses` | Customer | `{type, fullName, phone, addressLine1, ...}` | Add an address |
| `PUT /account/addresses/:id` | Customer | Same shape as POST | Update an address |
| `DELETE /account/addresses/:id` | Customer | — | Delete an address |
| `PUT /account/addresses/preference` | Customer | `{useBillingAsShipping: boolean}` | Set the checkout convenience preference |
| `POST /photo-upload-url` | Customer | `{fileName, contentType}` | Request a secure upload location for a personalization photo (FR-10) |

---

## 8. Coupon Endpoint

### `POST /coupons/validate`

| Field | Detail |
|---|---|
| Auth | Customer |
| Body | `{code, subtotal}` |
| Response (OK) | `{valid: true, code, discount, freeShipping}` |
| Errors | `{valid: false, reason: "..."}` (inactive, expired, minimum not met, usage limit reached, not found) |

---

## 9. Admin Endpoints

All endpoints in this section require **Auth: Admin** (FR-41 — resolved server-side from the caller's own account record, never a client claim).

| Method & Path | Body / Query | Description |
|---|---|---|
| `GET /admin/products` | `?category=&search=` | Server-side filtered product list |
| `POST /admin/products` | Full product shape incl. `variants[]` | Create a product |
| `GET /admin/products/:id` | — | Product detail including variants |
| `PUT /admin/products/:id` | Partial or full product shape incl. `variants[]` | Update a product; variants are replaced from the submitted array (FR-34) |
| `DELETE /admin/products/:id` | — | Delete a product |
| `GET /admin/orders` | `?status=&search=` | Server-side filtered order list (FR-35) |
| `PUT /admin/orders/:id` | `{status}` | Update order status |
| `GET /admin/coupons` | — | List coupons |
| `POST /admin/coupons` | Coupon shape | Create a coupon |
| `PUT /admin/coupons/:code` | Partial coupon shape | Edit or toggle a coupon (FR-36) |
| `GET /admin/themes` | — | List themes |
| `POST /admin/themes` | Theme shape | Create a theme |
| `PUT /admin/themes/:slug` | `{isActive?, ...}` | Activate/edit a theme; activating deactivates any other (FR-37) |
| `DELETE /admin/themes/:slug` | — | Delete a theme |
| `GET /admin/users` | `?role=&status=&search=` | Server-side filtered user list (FR-38) |
| `GET /admin/users/:id` | — | User detail incl. addresses |
| `PUT /admin/users/:id/role` | `{role}` | Promote/demote; rejected if it would remove the last administrator (BRULE-22) |
| `PUT /admin/users/:id/profile` | `{name?, phone?}` | Edit non-sensitive profile fields |
| `GET /admin/stats` | — | Dashboard summary counts (FR-40) |
| `POST /admin/bulk-upload` | Multipart/CSV | Bulk product import |
| `DELETE /admin/images` | `{key}` | Delete a product image; key must fall under an allowlisted location |
| `GET /photo-view` | `?key=` | Generate a secure, time-limited view link for a customer personalization photo, for order fulfillment |

---

## 10. Error Response Format

Every error response follows the same envelope:

```json
{
  "error": "Human-readable message",
  "requestId": "optional-trace-id",
  "code": "optional-machine-readable-code"
}
```

| Category | Meaning | Typical Cause |
|---|---|---|
| Bad Request | Missing/invalid field, business-rule rejection (e.g., ineligible cancellation) |
| Unauthorized | Missing, expired, or invalid session |
| Forbidden | Valid session but insufficient access, or ownership check failed where distinguishing from "not found" is intentional |
| Not Found | Resource does not exist, or (deliberately, for ownership checks) exists but does not belong to the caller |
| Service Unavailable | An external dependency (such as the payment gateway) did not respond successfully |

---

## 11. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 12. References

- WP-FRS-001, WP-DBD-001 (parent documents)

---

*End of API Documentation. Next document in sequence: System Architecture Document.*
