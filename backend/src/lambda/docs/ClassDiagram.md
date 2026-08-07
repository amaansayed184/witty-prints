---
title: Class Diagram — Witty Prints
---

# Class Diagram
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-CLASS-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-COMP-001, WP-ERD-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |

---

## Table of Contents

1. [Applicability Note](#1-applicability-note)
2. [Domain Model (Conceptual Class View)](#2-domain-model-conceptual-class-view)
3. [Frontend State Shape (Zustand Store)](#3-frontend-state-shape-zustand-store)
4. [Glossary](#4-glossary)
5. [References](#5-references)

---

## 1. Applicability Note

The Witty Prints codebase is **not object-oriented** in either its backend or frontend. The backend is a set of stateless functional application handlers operating directly on plain JavaScript objects read from and written to the database — there are no domain classes, no inheritance hierarchies, and no instantiated objects with behavior in the traditional OOP sense. The frontend is built entirely from React **functional components** (not class components) with a global store, itself a plain object with functions, not a class instance.

A literal UML class diagram of "classes with methods" would therefore misrepresent the system. What follows instead is the closest genuinely useful equivalent for each layer:

- §2 — a **conceptual domain model**, expressing each core entity (already defined structurally in WP-ERD-001) as a class-shaped view with its attributes and the operations that are meaningfully associated with it (even though those operations are implemented as standalone functions, not methods) — useful for a new engineer reasoning about "what can happen to an Order," for example.
- §3 — the actual shape of the one piece of the system that does behave like a stateful object: the frontend's global Zustand store.

---

## 2. Domain Model (Conceptual Class View)

```mermaid
classDiagram
    direction LR
    class Product {
        +String productId
        +String name
        +String title
        +String category
        +String festival
        +Decimal basePrice
        +Decimal salePrice
        +String defaultColor
        +String status
        +String featuredImage
        +getVariants() Variant[]
        +isColorAllowed(color) Boolean
    }

    class Variant {
        +String productId
        +String color
        +String colorCode
        +String sku
        +Integer stock
        +String[] images
    }

    class Order {
        +String orderId
        +String orderNumber
        +String userId
        +OrderItem[] items
        +Decimal subtotal
        +Decimal festivalSavings
        +Decimal discount
        +Decimal shipping
        +Decimal total
        +String status
        +String paymentStatus
        +String refundStatus
        +String paymentOrderReference
        +computeStatus() String
        +isCancellableByCustomer() Boolean
        +requiresManualRefund() Boolean
    }

    class OrderItem {
        +String productId
        +String name
        +String image
        +Decimal salePrice
        +Integer quantity
        +String color
        +String size
        +String customName
        +String customPhotoKey
    }

    class CustomerProfile {
        +String userId
        +String email
        +String name
        +String phone
        +String role
        +Boolean phoneVerified
        +isAdmin() Boolean
    }

    class Address {
        +String addressId
        +String userId
        +String type
        +String fullName
        +String phone
        +String addressLine1
        +String city
        +String state
        +String postalCode
        +String country
    }

    class Coupon {
        +String code
        +String type
        +Decimal value
        +Decimal minCartValue
        +Integer usageLimit
        +Integer usageCount
        +Boolean isActive
        +Date expiryDate
        +evaluate(subtotal) CouponResult
    }

    class CouponResult {
        +Boolean valid
        +String reason
        +Decimal discount
        +Boolean freeShipping
    }

    class Theme {
        +String themeSlug
        +String name
        +String description
        +String bannerImage
        +Boolean isActive
    }

    Product "1" *-- "0..*" Variant : has
    Order "1" *-- "1..*" OrderItem : contains
    OrderItem ..> Product : snapshots at checkout time
    CustomerProfile "1" -- "0..*" Address : owns
    CustomerProfile "1" -- "0..*" Order : places
    Order ..> Coupon : may reference
    Coupon ..> CouponResult : produces
```

---

## 3. Frontend State Shape (Global Store)

```mermaid
classDiagram
    direction LR
    class NavigationStore {
        +Boolean isLoggedIn
        +User user
        +CartItem[] cartItems
        +Boolean loginDrawerOpen
        +Boolean cartOpen
        +loginUser(email, tokens, profile) void
        +logoutUser() void
        +addToCart(item) void
        +clearCart() void
        +addOrder(order) void
        +setCartOpen(open) void
        +setLoginDrawerOpen(open) void
    }

    class CartItem {
        +String productId
        +String color
        +String size
        +Integer quantity
        +Decimal price
        +String image
        +String customName
        +String customPhotoKey
    }

    class User {
        +String userId
        +String email
        +String name
        +String role
    }

    NavigationStore "1" *-- "0..*" CartItem : cartItems
    NavigationStore "1" -- "0..1" User : user
```

---

## 4. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 5. References

- WP-COMP-001, WP-ERD-001 (parent documents)

---

*End of Class Diagram. Next document in sequence: Test Strategy.*
