# Roadmap — Index

**Status (2026-08-05):** the Category A security list, P.1–P.4, and D.1–D.4 are done — see [SPRINT_STATUS.md](SPRINT_STATUS.md) for the live tracker. What remains is entirely external to engineering: an AWS Support ticket to unblock CloudFront, and the main-account migration for real Razorpay keys. This index and the plan below are kept as the historical record of what was scoped and why — check [SPRINT_STATUS.md](SPRINT_STATUS.md) first for current state.

The roadmap was originally a single set of milestones assuming full feature completion with no deadline. That's no longer the operating constraint: the project has a **10-day production deadline**, and scope has been deliberately cut to a secure, stable MVP. The roadmap is now split into two documents to keep those two modes of work from bleeding into each other:

- **[ROADMAP_MVP.md](ROADMAP_MVP.md) — Roadmap 1: Production Deployment (10 Days).** Only what's required to safely ship. Start here.
- **[ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) — Roadmap 2: Post-Launch Improvements.** Everything deferred — wallet/gift-card/referral completion, admin panel polish, dead-code cleanup, full pipeline consolidation, performance work, testing/CI.

If you arrived here from an older cross-reference to a numbered "Milestone" (e.g. "ROADMAP.md Milestone 4"), here's where that content moved:

| Old milestone | New location |
|---|---|
| Milestone 0 — Security Lockdown | Trimmed to Category A only → [ROADMAP_MVP.md](ROADMAP_MVP.md). Full classification (including what got cut and why) is in [SECURITY.md](SECURITY.md)'s reprioritization table. |
| Milestone 1 — Dead Code Cleanup | [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) Milestone P3 |
| Milestone 2 — Pipeline Consolidation | Narrowed to a launch-blocking minimum → [ROADMAP_MVP.md](ROADMAP_MVP.md) (tasks P.1–P.3). Full generalization → [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) Milestone P4. |
| Milestone 3 — Infra Hardening | Split: CloudFront/HTTPS, CORS, PITR are launch-blocking → [ROADMAP_MVP.md](ROADMAP_MVP.md). Pagination, DLQs, alarms, GSI sharding → [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) Milestone P5. |
| Milestone 4 — Admin Panel Completion | [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) Milestone P2 (entirely deferred per explicit scope decision) |
| Milestone 5 — Frontend Cleanup & Performance | [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) Milestone P6 |
| Milestone 6 — Testing & CI/CD | [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) Milestone P7 |
| Milestone 7 — Deployment | Folded into [ROADMAP_MVP.md](ROADMAP_MVP.md)'s day-by-day plan (tasks D.1–D.4) |

**Recommended next step:** review [ROADMAP_MVP.md](ROADMAP_MVP.md) in full, including its answers to the five estimation questions at the bottom, before starting Day 1.
