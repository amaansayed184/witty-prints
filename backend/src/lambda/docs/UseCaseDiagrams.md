---
title: Use Case Diagrams — Witty Prints
---

# Use Case Diagrams
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-UCD-001 |
| Version | 1.2 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-UC-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |
| 1.1 | 2026-08-05 | Added UC-19–UC-24 to all three diagrams, matching WP-UC-001 v1.1. |
| 1.2 | 2026-08-05 | Added UC-25–UC-28 to all three diagrams, matching WP-UC-001 v1.2. |

**Notation note:** Mermaid has no native UML use-case diagram renderer. The diagrams below use Mermaid flowcharts with an actor node connected to rounded use-case nodes, grouped by subgraph — a widely-used practical substitute that preserves the actor/use-case relationship a formal use-case diagram conveys. Every use case ID matches WP-UC-001 exactly.

---

## Table of Contents

1. [System-Level Overview](#1-system-level-overview)
2. [Customer & Guest Use Cases](#2-customer--guest-use-cases)
3. [Administrator Use Cases](#3-administrator-use-cases)
4. [Glossary](#4-glossary)
5. [References](#5-references)

---

## 1. System-Level Overview

```mermaid
flowchart LR
    Guest((Guest))
    Customer((Customer))
    Admin((Administrator))
    PaymentGateway((Payment Gateway))

    subgraph System["Witty Prints Platform"]
        direction TB
        subgraph Storefront["Storefront"]
            UC1[UC-1 Browse Catalog]
            UC2[UC-2 Search Products]
            UC3[UC-3 View & Personalize]
            UC7[UC-7 Track Order as Guest]
            UC20[UC-20 View Recently Viewed]
        end
        subgraph AccountArea["Customer Account Area"]
            UC4[UC-4 Add to Cart]
            UC5[UC-5 Checkout]
            UC6[UC-6 Complete Payment]
            UC8[UC-8 Cancel Order]
            UC9[UC-9 View Order History]
            UC10[UC-10 Register / Log In]
            UC11[UC-11 Manage Profile & Addresses]
            UC19[UC-19 Manage Wishlist]
            UC21[UC-21 Print Order Invoice]
            UC26[UC-26 Change Account Password]
        end
        subgraph AdminPanel["Admin Panel"]
            UC12[UC-12 Manage Products]
            UC13[UC-13 Manage Orders]
            UC14[UC-14 Manage Coupons]
            UC15[UC-15 Manage Theme]
            UC16[UC-16 Manage Users]
            UC17[UC-17 Export Data]
            UC18[UC-18 View Dashboard]
            UC22[UC-22 Bulk Import Catalog]
            UC23[UC-23 Review Personalization Photo]
            UC24[UC-24 Create Administrator Account]
            UC25[UC-25 View Customer Detail]
            UC27[UC-27 Block/Unblock Account]
            UC28[UC-28 Promote/Demote Role]
        end
    end

    Guest --> UC1
    Guest --> UC2
    Guest --> UC3
    Guest --> UC7
    Guest --> UC10
    Guest --> UC20

    Customer --> UC1
    Customer --> UC2
    Customer --> UC3
    Customer --> UC4
    Customer --> UC5
    Customer --> UC6
    Customer --> UC8
    Customer --> UC9
    Customer --> UC11
    Customer --> UC19
    Customer --> UC20
    Customer --> UC21
    Customer --> UC26

    Admin --> UC12
    Admin --> UC13
    Admin --> UC14
    Admin --> UC15
    Admin --> UC16
    Admin --> UC17
    Admin --> UC18
    Admin --> UC21
    Admin --> UC22
    Admin --> UC23
    Admin --> UC24
    Admin --> UC25
    Admin --> UC27
    Admin --> UC28
    Admin -.->|"acting as a customer<br/>on their own account"| AccountArea

    UC6 <--> PaymentGateway
```

---

## 2. Customer & Guest Use Cases

```mermaid
flowchart TD
    Guest((Guest))
    Customer((Customer))

    UC1[UC-1 Browse Catalog<br/>by Festival or Category]
    UC2[UC-2 Search Products]
    UC3[UC-3 View & Personalize a Product]
    UC4[UC-4 Add Item to Cart]
    UC5[UC-5 Checkout & Place Order]
    UC6[UC-6 Complete Payment]
    UC7[UC-7 Track Order as Guest]
    UC8[UC-8 Cancel an Order]
    UC9[UC-9 View Order History]
    UC10[UC-10 Register & Log In]
    UC11[UC-11 Manage Profile & Addresses]
    UC19[UC-19 Manage Wishlist]
    UC20[UC-20 View Recently Viewed Products]
    UC21[UC-21 Print Order Invoice]
    UC26[UC-26 Change Account Password]

    Guest --> UC1 --> UC3
    Guest --> UC2 --> UC3
    Guest --> UC7
    Guest --> UC20
    Guest -.->|"upgrade path"| UC10

    UC3 -->|"requires login to add"| UC10
    UC3 -.->|"extends"| UC19
    UC10 --> Customer

    Customer --> UC4 --> UC5 --> UC6
    Customer --> UC8
    Customer --> UC9
    UC9 -.->|"extends"| UC21
    Customer --> UC11
    UC11 -.->|"extends"| UC26
    Customer --> UC19
    Customer --> UC20

    UC5 -.->|"extends"| UC5a["apply coupon<br/>(part of UC-5)"]
    UC5 -.->|"extends"| UC5b["auto-apply Festival Savings<br/>(part of UC-5)"]
```

---

## 3. Administrator Use Cases

```mermaid
flowchart TD
    Admin((Administrator))

    UC12[UC-12 Manage Products]
    UC13[UC-13 Manage Orders]
    UC14[UC-14 Manage Coupons]
    UC15[UC-15 Manage Theme]
    UC16[UC-16 Manage Users]
    UC17[UC-17 Export Order Data]
    UC18[UC-18 View Dashboard]
    UC21[UC-21 Print Order Invoice]
    UC22[UC-22 Bulk Import Product Catalog]
    UC23[UC-23 Review Personalization Photo]
    UC24[UC-24 Create Administrator Account]
    UC25[UC-25 View Customer Detail]
    UC27[UC-27 Block/Unblock Account]
    UC28[UC-28 Promote/Demote Role]

    Auth{{"Administrator Authorization Gate<br/>(FR-41, BRULE-18)"}}

    Admin --> Auth
    Auth -->|access verified| UC12
    Auth -->|access verified| UC13
    Auth -->|access verified| UC14
    Auth -->|access verified| UC15
    Auth -->|access verified| UC16
    Auth -->|access verified| UC18
    Auth -->|access verified| UC22
    Auth -->|access verified| UC23
    Auth -->|access verified| UC24
    Auth -->|access verified| UC25
    UC13 -.->|"extends"| UC17
    UC13 -.->|"extends"| UC21
    UC13 -.->|"extends"| UC23
    UC12 -.->|"extends"| UC22
    UC16 -.->|"extends"| UC24
    UC16 -.->|"extends"| UC25
    UC25 -.->|"extends"| UC27
    UC25 -.->|"extends"| UC28
    Auth -->|access not verified| Reject(["Access Denied"])
```

---

## 4. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 5. References

- WP-UC-001 — Use Case Specification (parent document; every UC-xxx here is defined there in full)

---

*End of Use Case Diagrams. Next document in sequence: Activity Diagrams.*
