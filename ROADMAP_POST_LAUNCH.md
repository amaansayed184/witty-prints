# Roadmap 2 — Post-Launch Improvements

**Status (2026-08-05):** Milestone P3 (dead code cleanup) is mostly done — see its section below for what's left. A few items originally scoped for post-launch shipped early, opportunistically, during the MVP sprint instead: PITR/RETAIN (P5), token-refresh (P6), and admin Coupons/Users/Themes CRUD + inline S3 upload + order invoice/print (P2) — see [PROJECT_STATUS.md](PROJECT_STATUS.md) and [ADMIN_PANEL.md](ADMIN_PANEL.md) for current status of each. Everything else below is still open exactly as scoped.

Everything here was deliberately cut from the 10-day MVP window (see [ROADMAP_MVP.md](ROADMAP_MVP.md)) because none of it blocks a secure, stable production launch. Nothing here is cancelled — it's sequenced for after go-live, once real traffic and real usage can inform priority instead of guessing.

## Milestone P1 — Deferred product features
Everything on your explicit postpone list, plus what's needed to properly re-enable the one piece that already exists (wallet redemption, disabled for launch per [ROADMAP_MVP.md](ROADMAP_MVP.md) A.7).

| Task | Effort | Notes |
|---|---|---|
| Fix the wallet-redemption double-spend race (`ConditionExpression`/transaction on balance updates) **and** move the wallet debit from checkout-time to payment-confirmation-time (found while building the real Razorpay flow on Day 3 — currently a cancelled/failed payment still leaves points deducted with nothing to show for it), then re-enable the checkout control disabled at launch | 0.5–1 day | This is the only wallet-related work that's actually security/correctness-relevant; the rest below is feature completion |
| Wallet admin surface (set reward rules, view/adjust balances) | 1.5–2 days | — |
| Gift card system (generation, assignment, customer redemption, admin tracking) | 4–5 days | Currently 0% built — no admin surface, no customer UI, no handler found anywhere |
| Referral program (both referrer/referee reward logic, admin surface) | 2.5–3 days | Currently 0% built |
| Multi-language support (translation layer, locale switching) | 3–5 days | Proposal-required; flagged in [ROADMAP_MVP.md](ROADMAP_MVP.md) as excluded from the 10-day window by default — confirm this is acceptable, since the client proposal does commit to it |
| Location detection (delivery estimation/personalization) | 1–2 days | Same proposal-required, same flag |
| Web push notifications | 3–4 days | Deferred 2026-09-26 — no offers to announce yet. The PWA worker is already `injectManifest`, so this is additive: VAPID keys (private key in SSM/Secrets Manager), `push`/`notificationclick` handlers in `frontend/src/sw.js`, a DynamoDB subscriptions table (link to user when logged in), a send Lambda using `web-push` that deletes subscriptions on 404/410, an admin compose screen, and an opt-in prompt shown after a user action (never on page load). Start with order-status updates to one customer plus admin broadcasts. iOS only delivers push to an *installed* PWA (16.4+). Cost is negligible (DynamoDB + Lambda). |

## Milestone P2 — Admin panel completion
Full detail in [ADMIN_PANEL.md](ADMIN_PANEL.md).

| Task | Effort | Notes |
|---|---|---|
| ~~Theme CRUD~~ | — | **Done, 2026-07-29.** Full create/edit/activate/delete, single-active-theme invariant enforced server-side. Scheduling (start/end-date auto-activation) is the one piece still not built — see below |
| Theme *scheduling* (start/end dates, auto-revert to default) | 2–3 days (revised down — CRUD foundation already exists) | The calendar/auto-activation layer on top of the now-real CRUD |
| ~~Coupon list/edit/deactivate~~ | — | **Done, 2026-07-29.** `PUT /admin/coupons/:code` + edit modal + activate/deactivate toggle |
| ~~Users page mutation actions~~ | — | **Done, 2026-07-29.** Edit name/phone, promote/demote (blocked from demoting the last admin), block/unblock via real Cognito `AdminEnableUser`/`AdminDisableUser` |
| ~~Inline S3 image upload in the product modal~~ | — | **Done, 2026-07-29.** Reused the presigned-upload infra proven in Bulk Upload, no new backend endpoint needed |
| ~~Order invoice/print~~ | — | **Done, 2026-07-29.** Shared `printOrderInvoice()` utility, wired into both admin order detail and customer order history |
| Role-based permission tiers (beyond boolean is-admin) | 2 days | Still open |
| Admin action audit log | 1.5 days | Still open |
| Gift card and referral admin surfaces | — (see Milestone P1 below) | Still 0% built — the largest remaining gap in this milestone |

## Milestone P3 — Dead code cleanup

**Mostly done.** The dead Express-MVC backend, the dead TS handler set, the orphaned modular CDK stack, and the dead `frontend/src/services/api.ts` duplicate were all deleted during the MVP sprint (2026-07-25, see [CLAUDE.md](CLAUDE.md) "The one thing you must not forget"), once it was confirmed via CDK/entry-point tracing that they had zero live consumers. The stale planning docs (`DYNAMODB_ARCHITECTURE.md`, `IMPLEMENTATION_PLAN.md`, root `CHECKLIST.md`) were removed in the same cleanup pass rather than reconciled, since the audit docs (`ARCHITECTURE.md`, `DATABASE.md`, `SECURITY.md`, `PIPELINE.md`) already supersede everything they claimed.

What's left, all small:

| Task | Effort |
|---|---|
| Delete dead `backend/src/lambda/sitemap.js` (the live `/sitemap.xml` route is actually handled inline in `api.js` — this file has no live consumer) and any orphaned `lambda.js`/`lambda.ts` entry points | 0.5 hr |
| Decide whether to wire the order-processing SQS queue into real use or remove it | 0.5 day |
| Add `.gitignore` entries (`infrastructure/`, `*.zip`), clean up committed `cdk.out2`–`5` | 0.5 hr |

## Milestone P4 — Full product-pipeline consolidation
Full detail in [PIPELINE.md](PIPELINE.md). The MVP window ships a narrow, correct fix for the catalogs needed at launch (P.1–P.3 in [ROADMAP_MVP.md](ROADMAP_MVP.md)); this generalizes it.

| Task | Effort |
|---|---|
| Port the Python `CSVScanner`'s correct WooCommerce parent/variation/attribute parsing into the live Node/DynamoDB path (or vice versa), replacing the narrow fix from the MVP sprint with a properly generalized importer | 2–3 days |
| Add full validation (required fields, duplicate SKUs, orphaned variations, numeric price checks) to the chosen canonical path | 1 day |
| Fix the Python validator's hardcoded "Relationship"-only asset-type check so it works for any festival | 0.5 day |
| Retire `migrate.js`/`migrate-images.js` (Aurora/MySQL) and the unused JSON-file output path | 0.5 day |

## Milestone P5 — Infrastructure hardening beyond launch minimum
Full detail in [SECURITY.md](SECURITY.md)'s Category B list and [DATABASE.md](DATABASE.md).

| Task | Effort |
|---|---|
| Granular rate limiting using the already-provisioned sessions table (per-endpoint, per-user) | 1–1.5 days |
| DynamoDB pagination on all list/search queries (becomes higher-priority as the catalog/order volume actually grows past current scale — not urgent at 504 products) | 1.5–2 days |
| SQS dead-letter queues (revisit if the order-processing queue gets wired into real use per P3) | 2 hrs |
| CloudWatch alarms (Lambda errors, DynamoDB throttling, API Gateway 5xx rate) — note that the underlying metrics already exist by default; this is just adding proactive alerting on top | 0.5 day |
| Custom-domain cutover if it wasn't ready during the MVP window | 0.5 day (engineering side, pending DNS access) |
| GSI1 write-sharding for festival-traffic hot partitions — only worth doing once a real festival-scale load test shows it's actually needed | 1 day |

## Milestone P6 — Frontend performance & cleanup
Full detail in [ARCHITECTURE.md](ARCHITECTURE.md) and [PROJECT_STATUS.md](PROJECT_STATUS.md).

| Task | Effort |
|---|---|
| Split the flat Zustand store and/or add selectors at all 27 call sites (fixes app-wide re-renders on unrelated state changes) | 1.5–2 days |
| Add `React.memo`/`useMemo` to list-heavy components | 1 day |
| ~~Add a token-refresh flow~~ — **Done, 2026-07-29.** `apiRequest` catches a 401, retries once via a silent refresh, de-dupes concurrent refreshes into one in-flight call — verified live with a real refresh-token exchange | — |
| Fix `logout()` wiping locally-cached order history | 0.5 hr |
| Responsive `srcset`/`sizes` on images; remove the redundant shadow-`Image()` double-fetch | 1 day |
| Source the "points earned at signup" value from the API instead of a client-fabricated default (relevant once wallet is re-enabled per P1) | 0.5 day |

## Milestone P7 — Testing & CI/CD
Full detail in original audit findings — zero automated coverage exists on the live backend today.

| Task | Effort |
|---|---|
| Unit tests for the live `backend/src/lambda/*.js` handlers | 3–4 days |
| Integration tests for the consolidated import pipeline (once P4 lands) | 1–1.5 days |
| Frontend component/unit tests for cart, checkout, and admin CRUD flows | 3–4 days |
| GitHub Actions: lint + test on PR, CDK synth check, frontend build check | 1–1.5 days |
| GitHub Actions: staged deploy pipeline (staging → manual approval → prod) | 1.5–2 days |

---

## Rough sequencing after launch

There's no hard dependency forcing a strict order across P1–P7 the way there was in the MVP roadmap — pick based on what real usage tells you post-launch. That said, two natural next steps stand out: **P3 (dead-code cleanup)** is cheap and removes ongoing confusion risk for whoever touches this code next, and **P5's PITR/pagination items already shipped in the MVP window** so what's left in P5 is genuinely lower urgency. If the business wants gift cards/referrals to drive a marketing push, prioritize P1 over P2; if internal ops friction (managing themes/coupons by hand) is the bigger pain, flip that order.
