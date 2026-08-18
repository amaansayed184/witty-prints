---
title: Enterprise Documentation Index — Witty Prints
---

# Witty Prints — Enterprise Documentation Set

32 documents, `WP-*-001`, covering the platform end-to-end: business rationale, product/functional/non-functional requirements, business rules, user stories and backlog, use cases and every requested diagram type, database and API design, system/deployment/security architecture, and the full testing and risk documentation. Every document reflects the platform's current implementation — Planned Enhancements are explicitly labeled as such throughout, never presented as already available.

Read in this order; each document's footer names the next one.

## Requirements & Planning

| # | Document | Code |
|---|---|---|
| 1 | [Business Requirements Document](BRD.md) | WP-BRD-001 |
| 2 | [Product Requirements Document](PRD.md) | WP-PRD-001 |
| 3 | [Software Requirements Specification](SRS.md) | WP-SRS-001 |
| 4 | [Functional Requirements Specification](FRS.md) | WP-FRS-001 |
| 5 | [Non-Functional Requirements](NFR.md) | WP-NFR-001 |
| 6 | [Business Rules Document](BusinessRules.md) | WP-BRULE-001 |
| 7 | [User Stories](UserStories.md) | WP-US-001 |
| 8 | [Product Backlog](ProductBacklog.md) | WP-BACKLOG-001 |

## Use Cases & Diagrams

| # | Document | Code |
|---|---|---|
| 9 | [Use Case Specification](UseCaseSpecification.md) | WP-UC-001 |
| 10 | [Use Case Diagrams](UseCaseDiagrams.md) | WP-UCD-001 |
| 11 | [Activity Diagrams](ActivityDiagrams.md) | WP-AD-001 |
| 12 | [Flowcharts](Flowcharts.md) | WP-FC-001 |
| 13 | [Sequence Diagrams](SequenceDiagrams.md) | WP-SEQ-001 |
| 14 | [State Diagrams](StateDiagrams.md) | WP-SD-001 |
| 15 | [Entity-Relationship Diagram](ERDiagram.md) | WP-ERD-001 |

## Design & Architecture

| # | Document | Code |
|---|---|---|
| 16 | [Database Design Document](DatabaseDesign.md) | WP-DBD-001 |
| 17 | [API Documentation](APIDocumentation.md) | WP-API-001 |
| 18 | [System Architecture Document](SystemArchitecture.md) | WP-ARCH-001 |
| 19 | [Deployment Architecture](DeploymentArchitecture.md) | WP-DEPLOY-001 |
| 20 | [Security Architecture Document](SecurityArchitecture.md) | WP-SEC-001 |
| 21 | [Data Flow Diagrams](DataFlowDiagrams.md) | WP-DFD-001 |
| 22 | [Component Diagram](ComponentDiagram.md) | WP-COMP-001 |
| 23 | [Class Diagram](ClassDiagram.md) | WP-CLASS-001 |

## Testing

| # | Document | Code |
|---|---|---|
| 24 | [Test Strategy](TestStrategy.md) | WP-TESTSTRAT-001 |
| 25 | [Test Plan](TestPlan.md) | WP-TESTPLAN-001 |
| 26 | [Test Scenarios](TestScenarios.md) | WP-SCENARIOS-001 |
| 27 | [Detailed Test Cases](TestCases.md) | WP-TESTCASES-001 |
| 28 | [Regression Test Suite](RegressionTestSuite.md) | WP-REGRESSION-001 |
| 29 | [UAT Test Cases](UATTestCases.md) | WP-UAT-001 |

## Risk & Roadmap

| # | Document | Code |
|---|---|---|
| 30 | [Risk Assessment](RiskAssessment.md) | WP-RISK-001 |
| 31 | [Assumptions & Constraints](AssumptionsConstraints.md) | WP-AC-001 |
| 32 | [Future Roadmap](FutureRoadmap.md) | WP-ROADMAP-001 |

---

## Conventions used throughout

- **ID scheme:** `BR-xxx` (business requirement) → `PF-xxx` (product feature) → `FR-xxx` (functional requirement) → `BRULE-xxx` (business rule) → `UC-xxx` (use case) → `US-xxx` (user story) → `TS-xxx`/`TC-xxx` (test scenario/case) → `RISK-xxx`. Defined in WP-BRD-001's front matter; reused identically everywhere.
- **Module taxonomy:** `MOD-CAT`, `MOD-PERS`, `MOD-CART`, `MOD-PAY`, `MOD-PROMO`, `MOD-ORD`, `MOD-ACCT`, `MOD-ADMIN`, `MOD-INFRA`, `MOD-FUTURE` — defined in WP-BRD-001 §7, used to organize every subsequent document.
- **Planned Enhancements:** wallet/loyalty, gift cards, referrals, multi-language, delivery location detection, automated refunds, transactional email, product video — every one of these is labeled a Planned Enhancement everywhere it appears, never described as currently available.
- **Diagrams:** all in Mermaid, embedded directly in each document. The one exception is WP-PRD-001 §12, a UI reference appendix of desktop/mobile storefront screenshots stored under `../assets/screenshots/`.
