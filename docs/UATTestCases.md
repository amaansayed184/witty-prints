---
title: UAT Test Cases — Witty Prints
---

# User Acceptance Testing (UAT) Test Cases
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-UAT-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-US-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |

**Purpose:** these cases are written for the **Business Owner and operations staff** to execute themselves on the live site, in plain language, with no technical knowledge required. Each one confirms that a business capability actually works the way it was asked for. Sign-off on this document is the final gate before treating the platform as ready for commercial launch (alongside WP-TESTPLAN-001 Cycle 2).

---

## Table of Contents

1. [How to Use This Document](#1-how-to-use-this-document)
2. [Customer Journey Acceptance](#2-customer-journey-acceptance)
3. [Operations / Admin Acceptance](#3-operations--admin-acceptance)
4. [Sign-Off](#4-sign-off)
5. [Glossary](#5-glossary)
6. [References](#6-references)

---

## 1. How to Use This Document

For each row, actually perform the described action on the live site and check whether the "What You Should See" column matches reality. Note any mismatch in the Result column with a short description — do not just mark it "Fail" without saying what actually happened.

---

## 2. Customer Journey Acceptance

| # | As a customer, I want to... | What You Should See | Result |
|---|---|---|---|
| UAT-1 | ...browse products for a specific festival (e.g., Bakra Eid) | Only products for that festival, with the correct occasion banner and imagery | ☐ Pass ☐ Fail |
| UAT-2 | ...browse "all Rompers" regardless of occasion | Rompers from every festival, grouped clearly by occasion | ☐ Pass ☐ Fail |
| UAT-3 | ...see every color a product comes in | Real photos for each color, not the same photo repeated | ☐ Pass ☐ Fail |
| UAT-4 | ...add my baby's name to a product | The name I type shows up correctly all the way through to my final order confirmation | ☐ Pass ☐ Fail |
| UAT-5 | ...upload a photo for the print | The upload works for a normal photo file, and I can tell it was accepted | ☐ Pass ☐ Fail |
| UAT-6 | ...create an account | I can register with my name, email, and a password, and I'm signed in right away | ☐ Pass ☐ Fail |
| UAT-7 | ...check out with my address | I can enter my billing address, and either reuse it for shipping or enter a different one | ☐ Pass ☐ Fail |
| UAT-8 | ...see a discount for a bigger order | Placing a large-enough order, I see the discount appear automatically before I pay | ☐ Pass ☐ Fail |
| UAT-9 | ...use a coupon code | Entering a real, active code shows me the exact discount before I place the order | ☐ Pass ☐ Fail |
| UAT-10 | ...pay for my order | I can pay with a card/UPI/net-banking, or through a clearly-labeled Test Payment Mode where configured, and either way see a real, correct order confirmation | ☐ Pass ☐ Fail |
| UAT-11 | ...see my order confirmed | The confirmation screen shows the correct items, price, and address — matching exactly what I ordered | ☐ Pass ☐ Fail |
| UAT-12 | ...see my past orders | Every order I've placed shows up in "My Orders," with the right status | ☐ Pass ☐ Fail |
| UAT-13 | ...cancel an order I haven't received yet | I can cancel it myself, with a clear confirmation step, without calling or emailing anyone | ☐ Pass ☐ Fail |
| UAT-14 | ...know what happens if I cancel something I already paid for | I'm told clearly that a refund will be handled manually, not left wondering | ☐ Pass ☐ Fail |
| UAT-15 | ...check my order status as a guest (no account) | I can look it up with just my order number and email | ☐ Pass ☐ Fail |
| UAT-16 | ...print my invoice | A clean, correct invoice opens that I can print or save | ☐ Pass ☐ Fail |

---

## 3. Operations / Admin Acceptance

| # | As an operations admin, I want to... | What You Should See | Result |
|---|---|---|---|
| UAT-17 | ...add a new product myself | I can create it with multiple colors and photos, and it shows up on the live site right away, without asking a developer | ☐ Pass ☐ Fail |
| UAT-18 | ...edit an existing product's price | I can change just the price, and everything else about the product (photos, colors) stays exactly as it was | ☐ Pass ☐ Fail |
| UAT-19 | ...rename a product | The new name shows up for customers on the actual site, not just in my admin screen | ☐ Pass ☐ Fail |
| UAT-20 | ...find a specific order quickly | I can search or filter the order list and get exactly the orders I'm looking for | ☐ Pass ☐ Fail |
| UAT-21 | ...update an order's status as I fulfill it | The customer sees the new status on their end right away | ☐ Pass ☐ Fail |
| UAT-22 | ...create a coupon | I can set it up with a discount type, minimum order, and usage limit, and it works correctly at checkout | ☐ Pass ☐ Fail |
| UAT-23 | ...switch which promotion is featured on the homepage | Activating a new one automatically turns off whichever was showing before | ☐ Pass ☐ Fail |
| UAT-24 | ...give a colleague admin access | Once I promote them, they can get into the admin panel immediately | ☐ Pass ☐ Fail |
| UAT-25 | ...export today's orders to a spreadsheet | The download reflects exactly what's currently on my screen (filtered or not) | ☐ Pass ☐ Fail |
| UAT-26 | ...get a quick sense of how the store is doing | The dashboard shows real, current counts — not stale or made-up numbers | ☐ Pass ☐ Fail |
| UAT-27 | ...trust that only real admins can get into the admin panel | I cannot find any way for a regular customer account to reach admin features | ☐ Pass ☐ Fail |

---

## 4. Sign-Off

| Role | Name | Result | Date |
|---|---|---|---|
| Business Owner | _Pending_ | ☐ Accepted ☐ Accepted with noted exceptions ☐ Not accepted | |
| Operations Lead | _Pending_ | ☐ Accepted ☐ Accepted with noted exceptions ☐ Not accepted | |

Any item marked "Fail" or "Accepted with noted exceptions" should be logged against WP-BACKLOG-001 with enough detail (what was expected vs. what happened) for engineering to reproduce it.

---

## 5. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 6. References

- WP-US-001 — User Stories (every UAT case above traces to a story there)
- WP-TESTPLAN-001 — Test Plan (UAT sign-off is a named exit criterion for commercial launch readiness)

---

*End of UAT Test Cases. Next document in sequence: Risk Assessment.*
