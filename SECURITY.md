# Security Audit — Witty Prints

**Originally audited 2026-07-25 as a critical, unfixed-vulnerability report. Updated 2026-08-05** to reflect the fixes actually shipped and live-verified during the MVP sprint (tracked task-by-task in [SPRINT_STATUS.md](SPRINT_STATUS.md)). The original findings are kept below with their status, not deleted, so the record of what was found and how it was fixed stays intact.

## 2026-10-08 security review - READ THIS FIRST (supersedes the claims below where they conflict)

A fresh static review of the backend (three reviewers: access control, payments/orders, data layer/infra/frontend; the two criticals were re-verified by hand against the code) found that the "admin authorization is fixed" claims below were **not true in practice**: the admin check trusts `profile.role` in DynamoDB, and two customer-reachable routes let any registered user write that field.

**Fixed and deployed 2026-10-08** (live code verified identical to the repository; unit tests in `backend/tests/allowlist.test.js`):
1. **`PUT /account` mass assignment (Critical).** The whole request body was written to the user's profile, so `{"role":"admin"}` made any customer an admin. Now only `firstName`, `lastName`, `displayName`, `name`, `phone` are accepted (`domain/fieldAllowlist.js`), and the update is conditional on the profile existing.
2. **`POST /account/addresses` arbitrary item overwrite (Critical).** The body was spread over the item's own keys (`PK`/`SK`), allowing overwrite of any record (product price, order payment status, another user's profile). Now only address fields are accepted, system keys are written last, creates are `attribute_not_exists(PK)`, and updates are `attribute_exists(PK)`.

Forensic read of the live data (2026-10-08, before the fix): 12 user profiles (3 admins - owner to confirm they are known), no misplaced address records, no `role` on non-profile items, no products priced 0/1. One COD order (`ORD-178836781462`) is marked paid with no Razorpay payment id - owner to confirm it was an admin action. Request logs are not retained, so past exploitation cannot be fully ruled out.

**Still open (prioritised, from the same review):**
- High: unused Cognito Identity Pool (`ap-south-1:c8776d96-...`) whose authenticated role can read/write the whole main table - delete it.
- High/Medium: OTP verify attempt counter is not atomic (brute-force race) and the code uses `Math.random`; registration auto-confirms with no email verification; `request-otp` can be used to email-bomb.
- Medium: order-confirmation email interpolates unescaped client values and sends to a client-supplied address; `getVerifiedPrice` accepts price 0/negative and inactive/deleted products; coupon `usageCount` is racy and consumed before payment; `/checkout/verify` has no order-state guard and is not atomic; no Razorpay webhook / stock handling; no WAF or per-route throttling; no CloudFront security headers; auth tokens in `localStorage`; raw `err.message` returned from `auth.js`.
- Low: admin routes mass-assign (`PUT /admin/orders`, coupons, themes); unsanitised S3 key parts in `imageUpload.js`; `*.wittyprints.in` CloudFront alias is broader than needed; frontend `npm audit` shows 7 high (mostly build-time; `axios` is unused and should be removed).
- Stale in this document: `RAZORPAY_MOCK_ENABLED` is now `'false'` and CloudFront/HTTPS is live.

---

## Bottom line (updated)

**All six Category-A critical findings from the original audit are fixed, deployed, and confirmed closed via live adversarial smoke tests** (not just code review — a forged `x-user-id` header, the original critical vulnerability, was re-tested against the real API and rejected as recently as the 2026-07-29 regression pass). The API now has real authentication (Cognito JWT signature verification), real admin authorization (DynamoDB-role-backed, centrally gated), and a Razorpay verification path with no bypass in its own code.

**Two things remain genuinely open, both flagged clearly rather than silently shipped:**
1. **`RAZORPAY_MOCK_ENABLED` is currently `'true'`** in the deployed stack (`witty-prints-stack.ts`'s `lambdaEnvironment`) — a deliberate, UI-labeled "Demo Mode" bypass added 2026-07-29 so checkout could be exercised end-to-end before real Razorpay keys existed on the temporary AWS account. This is not the same bug as the original finding #4 (that was an *unconditional, unlabeled* bypass baked into the verification function itself with no flag and no UI disclosure) — but it is a real payment bypass while it's on, and **must be flipped back to `'false'` before any deployment that should take real money.** Treat this as the single most important line item to check before go-live on the main account.
2. **CloudFront/HTTPS is still not live** — code-complete, blocked on an AWS Support account-verification ticket (external, not a code gap), currently serving the frontend over plain HTTP.

Three real correctness/fraud bugs were found *after* this audit, during later feature work, and are already fixed — listed in "Found and fixed after the original audit" below, since they're squarely in this document's scope even though they weren't in the original findings list.

---

## Category A findings — original status vs. current status

| # | Finding | 2026-07-25 status | 2026-08-05 status |
|---|---|---|---|
| 1 | Forgeable user identity (unsigned token / `x-user-id` header trusted) | Open, critical | **Fixed (A.1).** `getUserId()` now calls `verifyJwt.js`, real RS256 signature check against Cognito JWKS. No fallback path left. Verified live: forged `x-user-id` header → 401. |
| 2 | Admin API has zero authorization | Open, critical | **Fixed (A.2).** `requireAdmin()` in `authz.js`, DynamoDB-role lookup, gates the entire `/admin/*` block in `api.js` in one place — covers `bulkUpload.js`/`imageUpload.js` delegates too, they need no internal changes. |
| 3 | Unauthenticated admin-user creation | Open, critical | **Fixed (A.3).** `admin-create-user` now requires `requireAdmin()`; `role` restricted to an allowlist (`user`/`admin`). |
| 4 | Razorpay verification bypass (unset secret = skip check) | Open, critical | **Fixed (A.4)**, but see the `RAZORPAY_MOCK_ENABLED` caveat above — that's a new, deliberate, flagged bypass for demo purposes, not a resurgence of this bug. The underlying `verifySignature()` HMAC check itself has no unconditional-pass path anymore. |
| 5 | Arbitrary S3 object deletion | Open, critical | **Fixed (A.5).** `handleDeleteImage()` rejects any key containing `..`, a leading `/`, or outside `products/`/`uploads/` — including a "prefix confusion" case (`productsXYZ/...`). |
| 6 | Client-side admin demo-login backdoor | Open, critical | **Fixed (A.6).** `handleDemoLogin()`, the `mode` state, and the UI button are deleted outright from `AdminLoginPage.jsx` — not disabled, removed. |
| — | Wallet double-spend race | Open, high | **Mitigated (A.7).** Whole wallet module (earning + redemption) disabled behind `WALLET_ENABLED=false` on both frontend and backend — verified live that redemption is rejected, no points credited, `wallet: null` on `/account`. The race condition itself is unfixed code, but unreachable while the flag is off. Proper fix (atomic `ConditionExpression`) is deferred to [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) Milestone P1, required before re-enabling. |
| — | No CloudFront / no HTTPS | Open | **Code-complete, not yet live** — external AWS account-verification blocker, see bottom line above. |
| — | Wildcard CORS | Open | **Fixed (A.9).** API Gateway + all 6 Lambda response headers now use `process.env.SITE_URL` instead of `*`. Verified live: a forged `Origin` header is not reflected back. |
| — | No PITR / `DESTROY` removal policy on main table | Open | **Fixed (A.10).** PITR enabled, `RemovalPolicy.RETAIN`. Verified via `aws dynamodb describe-continuous-backups` against the real deployed table. |

## Found and fixed after the original audit (not in the original findings list)

- **Untrusted checkout pricing — a customer could pay ₹1 for anything.** `handleCheckout()` took every item's price directly from the request body with no server-side comparison to the real product record. Fixed by adding `getVerifiedPrice()`, which re-derives price from DynamoDB and ignores whatever the client submits entirely. Proven live with a real request submitting `salePrice: 1` against a ₹750 product — server computed the real price, ignoring the submitted value. See [PROJECT_STATUS.md](PROJECT_STATUS.md) §3 Problem 1e.
- **Coupon type-string mismatch silently zeroed every percent-based discount.** Not an authorization bug, but a real correctness/fraud-adjacent issue (a coupon advertised as "20% off" silently applied ₹0 off for every customer, indefinitely, until found and fixed). See §3 Problem 7a there.
- **Cart items were unreachable via `GET /cart`** due to a GSI3-vs-table mismatch — not itself a vulnerability, but relevant here because it masked the checkout-pricing fix's blast radius during testing. Fixed, see §3 Problem 5a there.

None of these three needed a design change — same pattern as the original audit's closing note: missing checks, not a rearchitecture.

---

## Remaining Category B items (deferred, unchanged from original triage — see [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md))

- No fine-grained rate limiting beyond Cognito's built-in throttling + API Gateway's blanket stage limit (100 rps/200 burst) — the `wittyprints-sessions` table exists for this purpose but is still unread/unwritten.
- No Cognito admin-group backstop (role is still a mutable custom attribute) — moot in practice since every route now independently checks a DynamoDB-resolved role rather than trusting the attribute, but worth doing as defense-in-depth.
- No SQS dead-letter queue on either queue — lower risk than originally flagged, since the order-processing queue still has no live producer (see [DATABASE.md](DATABASE.md)), so nothing is actually flowing through it to lose yet.
- Plaintext Cognito tokens in `localStorage` — standard SPA risk, unchanged, accepted for MVP.
- Unsanitized `sku`/`folder` in S3 keys, generic top-level error handling with no correlation IDs — unchanged, low practical risk.
- `.env` hygiene — **fixed**: `frontend/.env` is now untracked and gitignored (kept locally, not committed going forward).

## New operational item found this sprint (not a code vulnerability)

**Cognito's default per-day email-send quota is exhausted on the temporary demo account** (no SES configured), surfacing as `"Exceeded daily email limit"` on registration after enough throwaway test accounts were created during live verification passes. Not a security bug — logins and any non-registration flow are unaffected. Practical implication: `live-smoke.test.js` registers a fresh customer per test run, so re-running it too often in a short window can produce failures that look like regressions but are this quota, not new breakage. See [PROJECT_STATUS.md](PROJECT_STATUS.md) §3 Problem 12.

---

## What's actually solid (unchanged, still true)

IAM policies use `grantReadWriteData`/`grantReadData` and resource-scoped ARNs throughout — no wildcard `Resource: "*"` anywhere in the live stack, including the newer SSM and Cognito `Admin*` grants added this sprint (scoped to the exact parameter path / exact six actions needed). S3 images bucket's public-read grant is scoped to `GetObject` only. The new customer-photo-uploads bucket is fully private (`BLOCK_ALL`), presigned-URL-only, verified live that anonymous `GetObject` returns 403. DynamoDB billing mode (on-demand) remains appropriate. Route-level code-splitting on the frontend is implemented well.

## Go-live checklist for this document specifically

Before any deployment intended to take real payments or real customer data:
1. Confirm `RAZORPAY_MOCK_ENABLED` is `'false'` and both real SSM Razorpay parameters are populated.
2. Confirm `CLOUDFRONT_ENABLED` is `'true'` (or accept HTTP-only as a conscious, documented risk — not recommended for a payment flow).
3. Re-run the adversarial checks in [PRODUCTION_CHECKLIST.md](PRODUCTION_CHECKLIST.md)'s Security section against the target account — a security fix verified on the temporary account is not automatically verified again on a new AWS account/user pool/table set.

Full day-by-day history of how the Category A list was implemented is in [SPRINT_STATUS.md](SPRINT_STATUS.md); the original task breakdown is in [ROADMAP_MVP.md](ROADMAP_MVP.md).
