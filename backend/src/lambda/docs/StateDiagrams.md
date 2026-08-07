---
title: State Diagrams — Witty Prints
---

# State Diagrams
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-SD-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-BRULE-001, WP-FRS-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |

---

## Table of Contents

1. [Order Status Lifecycle](#1-order-status-lifecycle)
2. [Order Payment Status](#2-order-payment-status)
3. [Coupon State](#3-coupon-state)
4. [Promotional Theme State](#4-promotional-theme-state)
5. [Customer Session State](#5-customer-session-state)
6. [Glossary](#6-glossary)
7. [References](#7-references)

---

## 1. Order Status Lifecycle

*(Ref: BRULE-14, BRULE-15 — the `status` field)*

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Pending: Order created (checkout)
    Pending --> Confirmed: Payment verified (FR-18)
    Confirmed --> Processing: Admin updates status
    Processing --> Shipped: Admin updates status
    Shipped --> Delivered: Admin updates status
    Shipped --> Returned: Admin updates status

    Pending --> Cancelled: Customer self-cancels (FR-24)
    Confirmed --> Cancelled: Customer self-cancels (FR-24)
    Processing --> Cancelled: Customer self-cancels (FR-24)
    Pending --> Cancelled: Admin cancels
    Confirmed --> Cancelled: Admin cancels
    Processing --> Cancelled: Admin cancels
    Shipped --> Cancelled: Admin cancels
    Delivered --> Cancelled: Admin cancels

    Cancelled --> [*]
    Delivered --> [*]
    Returned --> [*]

    note right of Cancelled
        Customer self-service cancellation
        (FR-24) is only reachable from
        Pending / Confirmed / Processing.
        An administrator may cancel from
        any non-terminal state.
    end note
```

---

## 2. Order Payment Status

*(Ref: BRULE-14 — the `paymentStatus` field, deliberately independent of `status`)*

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Pending: Order created
    Pending --> Paid: Payment verified (FR-18)
    Pending --> Paid: Test Payment Mode verified (FR-19)

    note right of Pending
        Order status and payment status
        are modeled as two independent
        fields — an order's fulfillment
        status only becomes Confirmed
        together with its payment status
        becoming Paid, but the two concerns
        are tracked separately throughout
        the system.
    end note
```

---

## 3. Coupon State

*(Ref: BRULE-12 — a `COUPON` record's usable lifecycle)*

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Draft: Admin creates coupon
    Draft --> Active: Admin sets isActive = true
    Active --> Inactive: Admin toggles isActive = false
    Inactive --> Active: Admin re-toggles

    state Active {
        [*] --> Usable
        Usable --> ExhaustedByUsageLimit: usageCount reaches usageLimit
        Usable --> ExpiredByDate: current date exceeds validity window
    }

    ExhaustedByUsageLimit --> [*]
    ExpiredByDate --> [*]

    note right of Active
        A coupon inside the Active state
        is only actually redeemable
        (evaluateCoupon() returns valid)
        while in the inner Usable sub-state.
    end note
```

---

## 4. Promotional Theme State

*(Ref: BRULE-21 — enforced single-active-theme invariant)*

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Inactive: Theme created
    Inactive --> Active: Admin activates this theme
    Active --> Inactive: Admin activates a DIFFERENT theme<br/>(automatic side effect)
    Active --> Inactive: Admin deactivates explicitly

    note right of Active
        At most one Theme record is
        ever in the Active state platform-
        wide. Activating any theme
        transitions every other theme
        currently Active back to Inactive
        in the same operation.
    end note
```

---

## 5. Customer Session State

*(Ref: FR-30, BRULE-18 — client-side authentication session)*

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Anonymous: Page load, no tokens present
    Anonymous --> Authenticating: Submit login / register
    Authenticating --> Authenticated: Identity service issues session credentials
    Authenticating --> Anonymous: Invalid credentials

    Authenticated --> TokenExpiring: Access token nears/hits expiry
    TokenExpiring --> RefreshInFlight: First request triggers refresh
    TokenExpiring --> AwaitingSharedRefresh: Concurrent request while<br/>a refresh is already in flight
    RefreshInFlight --> Authenticated: Refresh succeeds
    AwaitingSharedRefresh --> Authenticated: Shared refresh succeeds
    RefreshInFlight --> SessionExpired: Refresh fails<br/>(refresh token itself expired/invalid)
    AwaitingSharedRefresh --> SessionExpired: Shared refresh fails

    SessionExpired --> Anonymous: Client clears stored tokens,<br/>redirects to login

    Authenticated --> Anonymous: Explicit logout
```

---

## 6. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 7. References

- WP-BRULE-001, WP-FRS-001 (parent documents)

---

*End of State Diagrams. Next document in sequence: ER Diagram.*
