# Witty Prints — Project Context for AI Assistants

Read this before touching code in this repo.

## Current constraint: 10-day production deadline

The company has given a 10-day window to ship a production MVP. Scope is deliberately cut — see [ROADMAP_MVP.md](ROADMAP_MVP.md). **Wallet, gift cards, referrals, and most admin-panel polish are explicitly out of scope until after launch** ([ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md)). Don't build or extend any of those unless asked — it's not that they were forgotten, they were deliberately deferred. Razorpay is running on test/sandbox keys until the project migrates to the client's main AWS account, at which point production keys get swapped in via config, not code changes.

If you're picking up mid-sprint: check [SPRINT_STATUS.md](SPRINT_STATUS.md) first — it's the living tracker (completed/remaining/blockers/% complete/next task), updated after every completed task. [PRODUCTION_CHECKLIST.md](PRODUCTION_CHECKLIST.md) is the go/no-go gate for launch — nothing ships until it's fully checked or every open item is explicitly accepted as post-launch.

**Standing rule for this sprint: assume this project never gets another 10-day window.** Implementation must be production-quality and extensible even under deadline pressure. Never take a shortcut that creates technical debt silently — if one seems tempting (a `TODO: fix properly later`, an environment-specific code branch, a "we'll harden this after launch" comment), stop and explain its long-term consequence to the user first, and get explicit approval before taking it. Scope reduction (deferring a whole feature, disabling a module behind a flag, reusing already-written code, bounding a test pass with a checklist) is not the same thing as a quality shortcut — those are fine and encouraged; corner-cutting on what actually ships is not.

## What this is

A rebuild of `festival.wittyprints.in` (WordPress/WooCommerce) as a serverless AWS app: React 19 + Vite + Tailwind frontend, AWS Lambda + API Gateway + DynamoDB + Cognito + S3 backend, deployed via CDK. Custom-print baby/kids clothing e-commerce (rompers, onesies, sleep suits, t-shirts) with festival/seasonal theming, wallet/rewards, coupons, and gift cards.

The original client proposal (`Witty_Prints_Ecommerce_Proposal_Requirements_Final.pdf`) specifies PHP/Laravel + MySQL — the project has since deliberately pivoted to the AWS serverless stack described above. That pivot is intentional; don't "fix" it back.

## Read these before making changes

**Start with [HANDOVER.md](HANDOVER.md)** (written 16 Oct 2026 at the end of the internship): what is live, recent changes, open items. The festival theme system is documented in [docs/FESTIVAL_THEMES.md](docs/FESTIVAL_THEMES.md).

A full audit was done 2026-07-25. Start here, not with `CHECKLIST.md`/`IMPLEMENTATION_PLAN.md` — those two docs contain self-reported claims that don't match the deployed code in places (documented in [ARCHITECTURE.md](ARCHITECTURE.md) §3).

- [PROJECT_STATUS.md](PROJECT_STATUS.md) — current completed/partial/missing features, tech debt, bugs, performance issues
- [ARCHITECTURE.md](ARCHITECTURE.md) — **read this first if you're about to touch `backend/` or `infrastructure/`**
- [SECURITY.md](SECURITY.md) — security audit history; auth and admin checks are fixed, but read the 2026-10-08 section for the still-open items and the go-live checklist before taking real payments
- [DATABASE.md](DATABASE.md) — DynamoDB schema as actually deployed
- [PIPELINE.md](PIPELINE.md) — product CSV import, three unfinished parallel paths
- [ADMIN_PANEL.md](ADMIN_PANEL.md) — admin module status
- [ROADMAP_MVP.md](ROADMAP_MVP.md) — **the active plan** — 10-day MVP scope, day-by-day sequencing
- [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) — everything deferred past launch
- [SPRINT_STATUS.md](SPRINT_STATUS.md) — **check this first when resuming work** — live progress tracker
- [PRODUCTION_CHECKLIST.md](PRODUCTION_CHECKLIST.md) — the go/no-go gate before launch

## The one thing you must not forget

**(Historical — resolved 2026-07-25.)** This repo used to contain the remains of at least two abandoned architecture pivots (a dead Express-MVC backend, a second dead TS handler set, a dead VPC/Aurora CDK stack set, a dead frontend API client duplicate, and a dead Python catalog-import pipeline), left in place alongside the live code with nothing marking which was which. All of it has been deleted — confirmed via CDK/entry-point tracing before removal, and `tsc --noEmit` in `infrastructure/` went from several pre-existing errors to zero once the dead stacks were gone. What remains is exactly what's live:

- Backend: `backend/src/lambda/*.js` (+ `backend/src/lambda/domain/` for the address/customer service layer), referenced directly by `infrastructure/lib/witty-prints-stack.ts`'s `lambda.Code.fromAsset()`. No other backend source tree exists anymore.
- Infra: `infrastructure/lib/witty-prints-stack.ts` is now the only file in `infrastructure/lib/`.
- Frontend API client: `frontend/src/services/api.js` — no dead `.ts` duplicate anymore.
- Data-migration tooling: `backend/scripts/*` (kept — this is where the future clean migration's tools live, e.g. `reseed-relationship-category.js`). The old Python `pipeline/` directory is gone; it had zero live consumers and the plan is a from-scratch parser anyway (see [PIPELINE.md](PIPELINE.md), now describing removed code for historical context).

If a future session finds itself wondering "is this the live path," the answer going forward should just be yes — there's only one of each thing now. If that stops being true, re-verify via CDK/entry-point tracing before assuming either way.

## Workflow expectations

- Don't implement features or refactor without discussing the approach first — this project is being run milestone-by-milestone with review at each step (see [ROADMAP_MVP.md](ROADMAP_MVP.md) during the sprint, [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) after).
- When in doubt about whether something is live or dead code, verify by tracing CDK/entry-point references — don't assume based on file recency or which directory looks more "finished."
- **Deploy the frontend with `frontend/deploy.sh`** — never a bare `aws s3 sync`. It enforces the two-tier cache-control (entry points `no-cache`, everything else immutable), explicit content types for `sw.js`/manifest, and CloudFront invalidation. The build bakes in the gitignored `frontend/.env`; the script aborts if it points at the wrong API/site. CloudFront returns `index.html` with a 200 for any missing file, so "it returned 200" proves nothing — check content types.
- The site is a PWA (`frontend/src/sw.js`, `frontend/src/pwa/`; see [ARCHITECTURE.md](ARCHITECTURE.md) §4). Never cache auth/cart/orders/wishlist/admin/payments in the worker, never cache an HTML response for a file request, and bump `CACHE_VERSION` in `sw.js` if cache rules change.
- Update the relevant doc above when a milestone changes the facts it describes — these are meant to stay accurate, not to be a one-time snapshot.
