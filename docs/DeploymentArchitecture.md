---
title: Deployment Architecture — Witty Prints
---

# Deployment Architecture
## Witty Prints — Personalized Baby & Kids Apparel E-Commerce Platform

## Document Control

| Field | Value |
|---|---|
| Document Code | WP-DEPLOY-001 |
| Version | 1.0 |
| Status | Final |
| Classification | Confidential — Client Deliverable |
| Depends On | WP-ARCH-001 |

### Version History

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-07-30 | Initial issue. |

---

## Table of Contents

1. [Environment Model](#1-environment-model)
2. [Infrastructure Composition](#2-infrastructure-composition)
   - [2a. Domain Name System (DNS) Management](#2a-domain-name-system-dns-management)
3. [Deployment Process](#3-deployment-process)
4. [CI Pipeline](#4-ci-pipeline)
5. [Rollback Approach](#5-rollback-approach)
6. [Glossary](#6-glossary)
7. [References](#7-references)

---

## 1. Environment Model

The platform's infrastructure is defined entirely as code, so the full environment — application services, database, identity service, media storage, and API layer — can be provisioned consistently and repeatably. This removes manual configuration drift as a source of environment-specific defects and makes the platform straightforward to reproduce for a new environment as the business requires.

```mermaid
flowchart LR
    Def["Infrastructure Definition<br/>(version-controlled)"] -->|"Provision"| Env["Deployed Environment"]
    Env --> App["Application Services"]
    Env --> DB["Database"]
    Env --> Idp["Identity Service"]
    Env --> Media["Media Storage"]
```

---

## 2. Infrastructure Composition

The infrastructure definition provisions these resource groups:

| Group | Resources |
|---|---|
| 1. Media Storage | Product images (public-read) and customer uploads (private) |
| 2. Identity Service | User pool and application client |
| 3. Database | Primary table plus dedicated cart and session tables |
| 4. Message Queues | Bulk-import queue and order-processing queue |
| 5. Application Services | Core request handler plus delegated services for authentication, media upload, and bulk import |
| 6. API Layer | REST API with proxy integration to the core application service |
| 7. Content Delivery | Content delivery network fronting the storefront and media storage, with a managed TLS certificate covering the apex domain and all subdomains |
| 8. Static Hosting | Storefront static assets |
| 9. Domain Name System | Currently an external DNS host; planned migration to a managed cloud DNS service — see §2a |

A single, environment-driven configuration set is supplied to every application service — table names, storage locations, identity service settings, the site URL, payment gateway credential references (never the credential values themselves), and feature flags including Test Payment Mode.

---

## 2a. Domain Name System (DNS) Management

DNS for the production domain is currently managed via a third-party DNS host (Hostinger). This is appropriate for the current stage — day-to-day record changes (adding a subdomain, a domain-verification record, etc.) are low-friction and don't require coordinating a larger migration.

The production plan is to migrate DNS management to a managed cloud DNS service (Amazon Route 53), co-locating DNS with the rest of the AWS-hosted infrastructure. This migration is deliberately staged rather than done as a single cutover, since switching a domain's nameservers affects resolution for the entire domain at once, not just one record:

```mermaid
flowchart LR
    A([Build the new DNS zone<br/>in Route 53]) --> B["Recreate every existing<br/>record there (mail, domain<br/>verification, subdomains)"]
    B --> C["Verify the new zone<br/>resolves correctly"]
    C --> D{Verified<br/>correct?}
    D -->|No| B
    D -->|Yes| E["Switch the domain's<br/>nameservers at the registrar"]
    E --> F([DNS now served from Route 53])
```

Until this migration happens, any content-delivery or application-layer change that depends on a DNS record (e.g. a new subdomain, a certificate-validation record) is made directly in the current DNS host, with the same record set planned to be reproduced in Route 53 at migration time.

---

## 3. Deployment Process

Every deployment follows a reviewed, controlled process:

```mermaid
flowchart LR
    A([Backend/infrastructure code change]) --> B["Review the exact change<br/>before applying"]
    B --> C{Change is expected<br/>and safe?}
    C -->|No| D[Investigate before proceeding]
    C -->|Yes| E["Apply the infrastructure/application update"]
    E --> F([Application services + infrastructure updated])

    G([Frontend code change]) --> H["Production build"]
    H --> I["Publish build to static hosting"]
    I --> J([Static site updated])

    F -.->|"if a frontend configuration<br/>value changed too"| G
```

Every infrastructure change is reviewed against its expected effect before being applied, with particular attention to confirming a change updates a resource in place rather than replacing it, since a replacement can affect resource identifiers relied on elsewhere.

---

## 4. CI Pipeline

The CI pipeline runs on every code change and performs verification only:

| Job | Steps |
|---|---|
| Frontend | Install dependencies → lint → production build |
| Backend | Verify every application service handler → run the automated test suite |
| Infrastructure | Install dependencies → type-check → validate the infrastructure definition |

---

## 5. Rollback Approach

| Scenario | Rollback Mechanism |
|---|---|
| A bad application service deployment | The infrastructure platform retains prior deployment history, allowing a revert to the last known-good deployment; redeploying the prior known-good code change is the standard path, since every change is already reviewed before being applied |
| A bad frontend deployment | Rebuild and republish the prior known-good build; content-hashed asset filenames mean old and new assets don't collide, though the entry page is always overwritten, so the prior version must be rebuilt and republished |
| A bad catalog import | Restore from the most recent data export, or fall back to the database's own point-in-time recovery capability as the last resort |
| A bad infrastructure change | Pre-apply review is the primary defense; the infrastructure platform's automatic rollback-on-failure handles a failed update cleanly, reverting to the last known-good state with no side effects on unrelated resources |

---

## 6. Glossary

Refer to WP-BRD-001 §14 (authoritative, reused throughout).

## 7. References

- WP-ARCH-001 (parent document)

---

*End of Deployment Architecture. Next document in sequence: Security Architecture.*
