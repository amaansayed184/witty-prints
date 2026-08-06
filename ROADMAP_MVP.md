# Roadmap 1 — Production Deployment (10 Days)

**Status (2026-08-05):** A.1–A.10 and P.1–P.4 are all done and live-verified (see [SPRINT_STATUS.md](SPRINT_STATUS.md) and [SECURITY.md](SECURITY.md)). D.1–D.2 and D.4 are done for everything reachable without a real Razorpay account; D.3 (domain/DNS) and the real-payment portion of D.4 are blocked on external, account-specific dependencies (AWS CloudFront verification, Razorpay account creation on the main AWS account), not on remaining engineering work. This document is kept as the original day-by-day plan for reference — it is no longer the live tracker.

**Objective:** ship a secure, stable, deployable MVP in 10 days. Everything here is scoped against one test: *does this block a safe production launch?* If not, it's in [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md), not here.

Full finding detail lives in [SECURITY.md](SECURITY.md), [ARCHITECTURE.md](ARCHITECTURE.md), [DATABASE.md](DATABASE.md), and [PIPELINE.md](PIPELINE.md) — this document only carries what's in scope for the 10-day window and cross-references the rest.

## Scope decisions this roadmap assumes

- **Deferred entirely, per your instruction:** wallet/loyalty points, gift cards, referral program, admin theme CRUD, coupon list/edit UI, user-management mutation actions, RBAC tiers, audit logging, order invoice/print, inline S3 upload in the product modal, enterprise analytics, granular rate limiting, DynamoDB pagination, CloudWatch alarms, automated test suite, CI/CD pipeline, dead-code deletion, frontend perf refactor (Zustand selectors/memoization).
- **Wallet special case — revised to a single kill switch.** The wallet *system* is deferred, and its existing redemption endpoint is live today with a double-spend bug (see [SECURITY.md](SECURITY.md)) — a real payment-fraud vector, not just a missing feature. Rather than surgically disabling only redemption while leaving earning active (which means auditing every place a "points" value could render, and testing two code paths — one live, one dead), **turn off the entire wallet module behind one feature flag**: hide every wallet-related UI element (earn display, redeem control, signup bonus) and have the backend reject any wallet-related request outright while the flag is off. This is less implementation and review surface under time pressure, not more caution than needed — one flag to verify instead of a checklist of "is this specific surface safe to leave on." It's fully reversible: flip the flag back on post-launch once the double-spend fix ([ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) Milestone P1) lands. No technical debt is introduced by this — the wallet code itself isn't touched insecurely, it's switched off pending its proper fix.
- **Razorpay — design principle, not just a timing note:** the payment architecture must be built exactly as it will exist in production. The *only* difference between the temporary AWS account and the production account is the value of `RAZORPAY_KEY_SECRET`/`RAZORPAY_KEY_ID` in SSM — never an `if (isProd)` branch, a different code path, a different verification function, or "we'll harden this properly after migration." Test-mode Razorpay keys exercise the exact same signature-verification code as live keys; if A.4 is implemented as a genuine environment-agnostic integration, migrating AWS accounts later is a config change (swap the SSM parameter value, redeploy), not a second round of payment engineering. Treat any shortcut here — a dev-only bypass flag, a TODO to "add real verification later," an environment check anywhere in the payment path — as a rejected approach, not a time-saver: it's exactly the kind of thing that causes a second, harder refactor under pressure later.
- **Multi-language support and location detection** were both "Yes/Included" in the original client proposal but aren't in your postponed-features list or your Category A/B security framing. I've defaulted to treating them as out of scope for this 10-day window (they're additive customer-facing features, not stability/security work) — flag if that's wrong, since the client proposal does commit to them.

---

## Category A tasks (the only things that must happen before launch)

| # | Task | Effort | Depends on |
|---|---|---|---|
| A.1 | Attach a Cognito User Pool Authorizer to API Gateway (CDK has a built-in construct for this — faster than hand-rolling JWT verification); update `api.js`'s `getUserId()` to read the verified claims API Gateway now injects, and delete the unsigned-token / `x-user-id` fallback paths entirely | 1–1.5 days | — |
| A.2 | Add a role check (reading the verified claim, not a header) to every `/admin/*` route in `api.js`, `bulkUpload.js`, `imageUpload.js` | 1 day | A.1 |
| A.3 | Lock down `admin-create-user`: require the caller to already be an authenticated admin; stop trusting client-supplied `role` | 0.5 day | A.1, A.2 |
| A.4 | Fix Razorpay verification: require signature fields unconditionally (no more "omit them to skip"), remove the "no secret = skip" dev-mode fallback entirely (no environment check replaces it — the code must behave identically regardless of which keys are loaded), provision `RAZORPAY_KEY_SECRET`/`RAZORPAY_KEY_ID` via SSM SecureString parameters (holding Razorpay *test* keys for now, swapped for live keys post-migration with zero code change), add the auth check from A.1 to `/checkout/verify` | 1 day | A.1 |
| A.5 | Add a prefix/allowlist check to S3 delete-by-key in `imageUpload.js` | 0.5 day | A.2 |
| A.6 | Delete the `AdminLoginPage.jsx` demo-login backdoor entirely | 0.5 hr | — |
| A.7 | Add one `WALLET_ENABLED` feature flag (env var, read by both frontend and backend); gate every wallet UI element behind it and have the backend reject wallet-related requests outright while off — whole-module kill switch, not a surgical per-endpoint disable | 0.25–0.5 day | — |
| A.8 | Add a CloudFront distribution in front of the site and images S3 buckets (HTTPS via CloudFront's default `*.cloudfront.net` domain — don't block this on custom-domain DNS, see risk notes below). **Adapt the CloudFront construct already written in the orphaned `infrastructure/lib/stacks/storage.stack.ts`** rather than authoring new CDK from scratch — it already implements OAC and private-bucket access correctly; the only reason it isn't live is that it belongs to the abandoned modular stack, not that it's wrong. Porting proven code into the live stack is faster and no lower quality than writing it fresh. | 0.5–1 day | — |
| A.9 | Restrict CORS (API Gateway + S3 images bucket) to the real CloudFront origin instead of `*` | 0.5 day | A.8 |
| A.10 | Enable DynamoDB PITR + switch `mainTable`'s removal policy to `RETAIN` | 1 hr | — |

**Category A total: ~6.5–8 days of engineering effort at first pass — see the simplifications below, which bring it closer to ~6–7.5 days** for one developer. That's still most of the 10-day budget — see the risk notes further down for why this is tighter than the raw hours suggest.

## Lead's call: three simplifications for the 10-day window

You asked the right question — if I had to ship this in 10 days, here's what I'd actually change versus the first-pass plan above, and why none of these compromise production quality:

1. **Build the CloudFront distribution by adapting the CDK construct that already exists in the orphaned `infrastructure/lib/stacks/storage.stack.ts`, instead of authoring it fresh.** That code already implements Origin Access Control and private-bucket access correctly — the only reason it isn't live is that it belongs to an abandoned stack, not that it's wrong. Reusing proven code instead of rewriting it from a blank CDK file is a real time save (roughly a half day) with zero quality tradeoff — it's arguably *better* than writing it from scratch under deadline pressure, since it's already been designed once with care. This is folded into A.8 above.

2. **Turn the wallet off with one feature flag covering the whole module (earning and redemption together), not a surgical disable of just the risky redemption path.** The original plan asked you to carefully verify no wallet UI element anywhere still displays a fabricated value while redemption is off — that's more surfaces to check under time pressure, not fewer. One flag, one code path to verify, fully reversible later. This is folded into A.7 above.

3. **Replace open-ended "regression test everything" with execution of a fixed, bounded checklist** ([PRODUCTION_CHECKLIST.md](PRODUCTION_CHECKLIST.md)) as the actual go/no-go gate, rather than unscoped exploratory QA that can silently consume the Day 7 and Day 9 buffer with no clear stopping point. A checklist doesn't reduce the amount of real testing that needs to happen — it bounds it, gives you a concrete definition of "done," and is repeatable if you have to re-test after a late fix.

Net effect: these shave roughly half a day to a day off the critical path and reduce risk in two of the highest-uncertainty tasks (CloudFront, wallet), but they don't fundamentally change the answer to your bigger question below — this is closer to "the deadline is genuinely tight" than "the audit overestimated the work." The security fixes (A.1–A.6) are the actual floor: none of them are candidates for simplification, because simplifying authentication/authorization/payment-verification work is exactly the kind of shortcut this plan should refuse to take.

I'll also fold in your idea directly: statistical/sampling-based catalog validation (P.1, revised above) is the right call for the same reason — it gets you real confidence without spending a day on manual review, and it isn't a quality compromise since a broken seeding script produces *systemic* errors that a representative sample will catch just as reliably as reviewing all 504 records by hand.

## Non-security, launch-blocking work

| # | Task | Effort | Depends on | Why it's here |
|---|---|---|---|---|
| P.1 | **Validate the existing 504-product catalog statistically, not exhaustively.** Write a short script that structurally checks *every* record (SKU format/uniqueness, price is numeric and > 0, colour/size variant counts match the attribute definitions, image URLs point at your S3/CDN domain and not the old WordPress domain, parent↔variation linkage is intact) — this is cheap to run against all 504 records since it's code, not eyeballing. Then manually eyeball a representative *sample* (at least one product per festival × per category — roughly 15–25 products) to confirm images actually load and look right, prices are sane, and names aren't garbled. **Only escalate to a full manual review if either pass finds an anomaly.** | 0.5 day | — | This project's own status docs have already been shown to overstate completion elsewhere (CloudFront, admin Users page) — confirm the catalog you're launching with is real, but don't burn a full day doing it by hand when a script can check every record structurally in minutes |
| P.2 | Fix `download-csv-images.js`'s parent-SKU bug (reads the wrong column for variation rows) | 1 hr | — | Needed to correctly import the new Relationship-romper CSV (and any other pending festival CSVs) with proper shared-parent image paths |
| P.3 | Do a minimal, targeted field-mapping fix (or a short one-off script) so the real WooCommerce CSV columns (`Type`, `Parent`, `Attribute 1/2 value(s)`, `Images`) map correctly into DynamoDB for whatever catalog must be live at launch — **do not attempt the full three-pipeline consolidation from the original roadmap**, that's post-launch scope | 1–1.5 days | P.1, P.2 | Without this, importing new catalog data seeds fabricated prices/colors with no images (see [PIPELINE.md](PIPELINE.md)) |
| P.4 | **Timeboxed review (not rebuild) of the admin surfaces used daily**: Product CRUD, Bulk Upload UX, Order management, Search/filtering, Dashboard layout, Image management. Flag usability friction and real bugs; fix anything cheap (typos, obviously broken states, confusing labels). **Anything that would require real feature work (new fields, redesigned flows) gets logged into [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) Milestone P2, not fixed now** — these surfaces already work per [ADMIN_PANEL.md](ADMIN_PANEL.md), this is a polish/bug pass, not new scope. | 0.5 day | A.1–A.3 (review real admin auth, not the backdoor) | These are the screens used every single day post-launch — worth a bounded look even though deeper admin features (themes, coupons UI, RBAC) are deferred |
| D.1 | `cdk bootstrap` + `cdk deploy --all` against the hardened stack | 0.5 day | A.1–A.10 | Obviously required to go live |
| D.2 | Seed/import the verified product catalog into the deployed environment | 0.5 day | P.3, D.1 | — |
| D.3 | Point `wittyprints.in` DNS at CloudFront **if** the client has provided registrar access in time; otherwise launch on CloudFront's default domain and cut over later — this is a third-party dependency, not engineering work, don't let it block the code-complete date | 0.5 day (engineering side) | A.8 | See risk notes |
| D.4 | End-to-end smoke test, **executed against [PRODUCTION_CHECKLIST.md](PRODUCTION_CHECKLIST.md) as a fixed, bounded script** rather than open-ended exploratory testing — full customer journey (browse → customize → cart → checkout with a real Razorpay *test* payment → order confirmation) and full admin journey (login as a real Cognito admin now that the backdoor is gone → edit a product → update an order status) | 1 day | A.1–A.10, D.1, D.2 | Non-negotiable before go-live. Running it against a checklist instead of ad hoc exploration bounds the effort and doubles as your go/no-go artifact. |

---

## Suggested day-by-day sequencing

This assumes one developer working full, uninterrupted days. Days 7 and 10 are deliberately buffer, not additional scope — that's not padding, it's realistic planning given the auth rewrite touches every route in the app.

| Day | Focus |
|---|---|
| 1 | A.1 (Cognito authorizer + rewire `getUserId()`). A.6 (delete demo backdoor — do this first, it's free). |
| 2 | A.2, A.3 (admin route auth + lock down admin-create-user). |
| 3 | A.4 (Razorpay fix + SSM secret — remember: config-only difference between test and live keys, no environment branches), A.5 (S3 delete allowlist). |
| 4 | A.7 (wallet kill switch — now a half-day task, not a surgical disable). Start A.8 (CloudFront, adapted from `storage.stack.ts`). |
| 5 | Finish A.8 (should land faster than a from-scratch build), verify HTTPS end-to-end. A.9 (CORS restriction). A.10 (PITR/RETAIN — trivial, slot in anywhere). If time remains, start P.1. |
| 6 | P.1 (statistical catalog validation — script + representative sample, not exhaustive review), P.2 (fix parent-SKU bug), start P.3 (real CSV import fix). |
| 7 | Finish P.3. P.4 (timeboxed admin daily-ops review). Regression-test every customer and admin flow against the new auth wiring — a broken authorizer can lock out the whole app, this needs real testing, not just code review. This day has more headroom than the original plan thanks to the A.7/A.8 time saved above; treat any leftover time as buffer, not an invitation to add scope. |
| 8 | D.1 (deploy to the AWS account), D.2 (seed real catalog data). |
| 9 | D.3 (domain/DNS if ready), D.4 (full smoke test executed against [PRODUCTION_CHECKLIST.md](PRODUCTION_CHECKLIST.md)), fix anything broken. |
| 10 | Final pass against [PRODUCTION_CHECKLIST.md](PRODUCTION_CHECKLIST.md), go/no-go, launch. Buffer for last-minute AWS/Razorpay account issues. |

---

## Answers to your five questions

**1. Can this project realistically be deployed in 10 days?**
Tight, but yes — *if* the scope cuts above hold and nothing external goes wrong. Category A work is ~6–7.5 days of focused engineering after the simplifications above, which still leaves thin margin in a 10-day window once you add catalog validation, the admin review, deployment, and checklist-driven smoke testing. Call it **achievable with disciplined scope, moderate confidence** — the code changes themselves aren't hard, but the auth rewrite touches every route in the live API, and that class of change needs real regression testing, not just a quick patch and ship. To be direct about your own suspicion: this is mostly "the deadline is genuinely tight," not "the audit overestimated the effort" — the simplifications above recovered maybe a day, not three or four.

**2. If not, what's preventing it?**
Three things, in order of risk:
- The auth fix (A.1–A.3) is a systemic change to how every request identifies its caller, not an isolated patch — under-testing it is the most likely way this slips or ships broken.
- Uncertainty about how the existing 504 products were actually seeded (P.1) — this project's own status docs have already been shown wrong elsewhere (CloudFront, admin Users page), so it's worth verifying rather than assuming, and if it's broken too, that's late-discovered scope.
- Third-party dependencies outside engineering's control: AWS account verification and DNS/domain access. This project has already hit an AWS-verification delay once (the original CloudFront blocker in `CHECKLIST.md`). That risk doesn't go away just because you're on a temporary account now — budget for it, don't assume it away.

**3. Which features should be removed from current scope?**
Everything in your postponed list, plus (as a direct consequence, not a new decision) the wallet redemption *endpoint* should be disabled rather than fixed, since disabling is cheaper than properly closing its race condition and the feature itself is deferred anyway. Also removed from this window: full dead-code deletion (do it later, when there's no deadline pressure — deleting things under time pressure risks breaking something a grep missed), full three-pipeline consolidation (do the narrow P.1–P.3 fix instead), and granular rate limiting (Cognito + existing API Gateway throttling already cover the baseline).

**4. Which milestones are absolutely required before deployment?**
The Category A security list ([SECURITY.md](SECURITY.md)), the narrow catalog-import fix and admin daily-ops review (P.1–P.4), and deployment + checklist-driven smoke testing (D.1–D.4, against [PRODUCTION_CHECKLIST.md](PRODUCTION_CHECKLIST.md)). Nothing else. Note that P.4 (admin review) is explicitly scoped as *review and cheap fixes only* — anything requiring real feature work gets logged to Roadmap 2, not built now, even if found during the review.

**5. Which milestones can safely wait until after launch?**
Everything in [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md): wallet/gift-card/referral completion (including the wallet double-spend fix needed to re-enable the module), admin panel polish (themes, coupons UI, user management, RBAC, audit log, invoice/print), dead-code cleanup, full pipeline consolidation, frontend performance work, granular rate limiting, DynamoDB pagination, CloudWatch alarms, and the automated test suite / CI/CD pipeline.

---

## Tracking progress

[SPRINT_STATUS.md](SPRINT_STATUS.md) is the living tracker for this sprint — updated after each completed task with what's done, revised estimates for what's left, current blockers, an overall completion percentage, and the recommended next task. Check it before starting a session to see where things stand; update it before ending one.

## Standing rule for this sprint

Assume this project will never have another 10-day window: implementation should be production-quality and extensible even under deadline pressure. No shortcut that creates technical debt gets taken silently — if one is proposed (by me or anyone else working on this), its long-term consequence gets explained before it's taken, and it needs your explicit approval. The three simplifications above are deliberately *not* that kind of shortcut — they're reuse, scope reduction on already-deferred features, and bounded testing, not corner-cutting on the code that ships. If a genuine tradeoff ever comes up (e.g., "we could ship auth faster by doing X, but it means Y later"), it'll be flagged the same way, not folded quietly into an estimate.
