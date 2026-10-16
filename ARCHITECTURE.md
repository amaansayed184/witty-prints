# Architecture — Witty Prints

> **Handover note (16 Oct 2026):** this document was last updated before the festival theme system, video preloader, cart redesign and October security fixes. Read [HANDOVER.md](HANDOVER.md) section 5 for what changed since.

**Originally audited 2026-07-25; rewritten 2026-08-05** to describe the codebase as it actually stands today. The original audit's biggest finding — three parallel backend implementations and two competing CDK stacks, with nothing marking which was live — is now historical: all dead code was deleted during the MVP sprint (2026-07-25/26, see [CLAUDE.md](CLAUDE.md) "The one thing you must not forget" and [PROJECT_STATUS.md](PROJECT_STATUS.md) §3 Problem 8), confirmed via directory listing for this rewrite — `backend/src/` contains only `lambda/` and `data/`, `infrastructure/lib/` contains only `witty-prints-stack.ts`, `frontend/src/services/` contains only `api.js`. **There is exactly one of each thing now.** If a future session finds itself wondering "is this the live path," the answer is yes by default — re-verify via CDK/entry-point tracing only if that stops being true.

## 1. High-level shape

React SPA → CloudFront / S3 static hosting for the frontend; API Gateway → one proxy-integrated Lambda for almost everything; DynamoDB for data; Cognito for identity; S3 for images and customer uploads; SQS provisioned for order processing but not yet wired into the live checkout path. A full visual diagram of every managed service and connection, produced alongside this rewrite (2026-08-05), is at [`assets/diagrams/architecture-overview.svg`](assets/diagrams/architecture-overview.svg).

**DNS:** currently managed via Hostinger (the project's third-party DNS host) — fine for the current stage, since day-to-day record changes (a new subdomain, a certificate-validation record) don't need more than that. The production plan is to migrate DNS management to **Amazon Route 53**, so it's co-located with the rest of the AWS-hosted infrastructure. That migration is a bigger, more deliberate step than a routine record edit — build the Route 53 zone and reproduce every existing record there first, verify it resolves correctly, *then* switch the domain's nameservers at the registrar — because a nameserver switch affects resolution for the whole domain at once.

## 2. Backend — one live implementation

`backend/src/lambda/` — plain Node.js (no framework), one Lambda per concern:

| File | Role |
|---|---|
| `api.js` | The main handler. Hand-rolled `pathSegments`/`httpMethod` dispatcher covering products, categories, themes, cart, checkout, account, addresses, wishlist, coupons, search, sitemap, and the entire `/admin/*` surface (gated centrally at the top of the admin branch — every admin sub-route, including the ones delegated to `bulkUpload.js`/`imageUpload.js`, passes through one `requireAdmin()` check before any handler runs). 38 `handle*` functions as of this writing. |
| `auth.js` | Register/login/refresh/forgot-password/confirm/change-password/admin-create-user, against Cognito. |
| `authz.js` | Shared identity/authorization: `getUserId()` (verified Cognito identity resolution) and `requireAdmin()` (resolves the verified `sub`, then reads the caller's own `PROFILE` record in DynamoDB and checks `role === 'admin'` — never trusts a JWT claim, since access tokens don't carry a custom role claim and the underlying Cognito attribute is user-mutable). |
| `verifyJwt.js` | RS256 signature verification of Cognito access tokens against Cognito's published JWKS (expiry, issuer, `token_use`, `client_id` all checked), built from Node's built-in `crypto`/`https` only — no JWT library, because the CDK Lambda asset excludes `node_modules`. |
| `razorpay.js` | Server-side Razorpay order creation + HMAC signature verification. Includes a `RAZORPAY_MOCK_ENABLED` flag (`MOCK_ENABLED` const) that, when `'true'`, returns a fake order and skips real signature checking — added so the full checkout journey could be exercised on the temporary AWS account before real Razorpay keys existed. **Currently `'true'` in the deployed stack** (see `witty-prints-stack.ts` `lambdaEnvironment`) — must flip back to `'false'` once real SSM-provisioned keys land, or the live site will silently accept unpaid "successful" checkouts. |
| `bulkUpload.js` | Admin CSV → DynamoDB import, presigned-URL batch generation. Auth-gated by `api.js`'s central admin check, not internally. |
| `imageUpload.js` | Presigned S3 upload URLs, delete-by-key (allowlisted to `products/`/`uploads/` prefixes). Also auth-gated centrally. |
| `orders.js` | SQS-triggered consumer (`handleOrderCreated`, `handleOrderCancelled`). Correctly wired to `orderProcessingQueue` in CDK, but **nothing in the live checkout path publishes to that queue** — `handleCheckout` writes orders directly to DynamoDB. This Lambda is provisioned and functional but currently unreachable in production traffic; see [DATABASE.md](DATABASE.md). |
| `db.js` / `query.js` | Low-level DynamoDB client wrapper and the `queryByPK`/`queryGSI1/2/3` helpers every handler builds on. No pagination (`Limit`/`LastEvaluatedKey`) — a known, deferred scaling issue at current catalog size. |
| `sitemap.js` | Dynamic `sitemap.xml` generation. |
| `domain/{addressRepository,addressService,customerService,accountStatusService}.js` | The one place with real Controller→Service→Repository layering, added for the address/customer-360 feature. Everything else in the live backend is direct handler → `query.js` calls — deliberate, not an oversight, and fine at current scale (see [PROJECT_STATUS.md](PROJECT_STATUS.md) §2 Backend). |

`backend/scripts/` holds operational tooling, not application code: the current catalog-ingestion pipeline (`backend/scripts/pipeline/`, see [PIPELINE.md](PIPELINE.md)), one-off admin bootstrap (`create-first-admin.js`), and historical/superseded scripts kept for reference (`seed-data.js`, `reseed-relationship-category.js`, the Aurora-targeted `migrate.js`/`migrate-images.js` — none of these are live consumers of anything, they predate or were superseded by the pipeline).

`backend/tests/live-smoke.test.js` — integration tests against the real deployed API (Node's built-in test runner, zero new dependencies), run via `npm test` and in CI. Deliberately integration-style rather than unit tests with mocked AWS calls: every real regression this project has hit (cart/GSI3 mismatch, untrusted checkout pricing, token JSON-encoding corruption, coupon type-string mismatch) was only ever caught by testing the real contract.

## 3. Infrastructure — one live CDK stack

`infrastructure/lib/witty-prints-stack.ts` is the only file in `infrastructure/lib/`, instantiated by `infrastructure/bin/app.ts`. What it provisions, as of this writing:

**S3 (3 buckets)**
- `wittyprints-images-{account}` — product images, public-read (`GetObject` only), CORS-scoped PUT/POST to the real frontend origin.
- Frontend site bucket — currently public static-website-hosting mode (HTTP-only, since `CLOUDFRONT_ENABLED = false`); the CDK code for the CloudFront-fronted, `BLOCK_ALL`-locked version is fully written and swaps in with one flag flip.
- `wittyprints-customer-uploads-{account}` — a separate, fully private bucket (`BLOCK_ALL`) for customer personalization photos (the "upload a photo" product field). Deliberately distinct from the public images bucket — access is exclusively via short-lived presigned URLs generated server-side (`api.js`'s `handleGetPhotoUploadUrl`/`handleGetPhotoViewUrl`), 180-day lifecycle expiration since photos are only needed to fulfill the order they were submitted for. Verified live: anonymous `GetObject` returns 403.

**CloudFront** — code-complete (`CLOUDFRONT_ENABLED` const, currently `false`), blocked on an AWS Support account-verification ticket, not a code gap. When enabled: fronts both the site bucket (default behavior) and the images bucket (`/products/*`, `/uploads/*`), SPA fallback via 403/404 → `index.html`, HTTP/2+3, TLS 1.2+, `PRICE_CLASS_200` (India + Asia edge locations).

**Cognito** — one User Pool (`wittyprints-users`, email sign-in, custom mutable `role` attribute) + one App Client (SRP + user-password auth flows) + an Identity Pool with an authenticated IAM role scoped to `dynamodb:Query/GetItem/PutItem/UpdateItem` on the main/cart tables and `s3:PutObject/GetObject` under `uploads/*`.

**DynamoDB (3 tables, all `PAY_PER_REQUEST`)**
- `wittyprints-main` — PK/SK + GSI1/GSI2/GSI3, holds products, categories, festivals, users, orders, addresses, wishlist, coupons. `RemovalPolicy.RETAIN` + point-in-time recovery **enabled** (fixed this sprint — see [DATABASE.md](DATABASE.md)).
- `wittyprints-carts` — own PK/SK + TTL, kept separate specifically so cart expiry doesn't need a GSI on the main table.
- `wittyprints-sessions` — PK only + TTL, provisioned and IAM-granted for future rate-limiting, currently unread/unwritten by any live handler.

**SQS (2 queues)** — `wittyprints-bulk-upload` and `wittyprints-order-processing`. The order-processing queue has a correctly-wired consumer (`orders.js`) but no live producer (see §2 above) — dead infrastructure today, not a wiring bug, a deliberate-scope gap tracked in [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) Milestone P3.

**API Gateway** — one `RestApi`, single `ANY /{proxy+}` proxy integration pointed at the `api.js` Lambda (avoids the 20KB Lambda resource-policy limit that per-route integrations would hit), stage throttling 100 rps / 200 burst, CORS preflight restricted to the real site origin.

**SSM Parameter Store** — holds only the *names* of the two Razorpay credential parameters (`/wittyprints/razorpay/key-id`, `/wittyprints/razorpay/key-secret`); values are provisioned out-of-band via `aws ssm put-parameter`, never by CDK, so migrating AWS accounts is a config change, not a code or CDK change. Not yet populated on the current temporary account (see `RAZORPAY_MOCK_ENABLED` above).

**IAM** — resource-scoped grants throughout (`grantReadWriteData`/`grantReadData`, scoped `ssm:GetParameter`, scoped `cognito-idp:Admin*` actions to the one user pool) — no wildcard `Resource: "*"` anywhere in the stack, a genuine strength carried over from the original audit.

## 4. Frontend architecture

React 19 + Vite + Tailwind 4, route-based lazy loading via `React.lazy()` in `App.jsx` (applied consistently, including every admin page — the admin bundle doesn't ship to storefront visitors). Three layouts (`MainLayout`, `AdminLayout`, `AuthLayout`). Feature modules under `src/modules/{home,productListing,productDetails,cart,checkout,account,auth,admin,shared,search}/`, each with `pages/`, `components/`, and a barrel `index.js`.

- **`frontend/src/services/api.js`** is now the only API client (the dead `.ts` axios duplicate was deleted). It handles token storage, and — added this sprint — a token-refresh interceptor: `apiRequest` catches a 401, attempts one silent refresh via the stored refresh token, retries the original request once, and de-duplicates concurrent refreshes into a single in-flight call.
- **State management** is still a single flat Zustand store (`modules/shared/store/navigationStore.js`) holding UI/auth/cart/wishlist/orders together, still with 27+ unselectorized `useNavigationStore()` call sites — this re-render performance issue from the original audit is unchanged and remains deferred to [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) Milestone P6.
- **Two same-named "shared" trees** (`src/shared/navigation/` vs `src/modules/shared/`) — cosmetic naming overlap, not broken, unchanged from the original audit.
- **Admin module** (`src/modules/admin/`): Dashboard, Products, Orders, Coupons, Users, Themes, Bulk Upload, Docs — all have real backend-backed CRUD as of this sprint (see [ADMIN_PANEL.md](ADMIN_PANEL.md) for the module-by-module detail; the original audit's "Coupons/Users partial, Themes placeholder" findings are resolved).
- **PWA (added 2026-09-25)** — the storefront is an installable, offline-capable app. `vite-plugin-pwa` in `injectManifest` mode builds the hand-written worker `frontend/src/sw.js` (chosen over a generated worker so web-push handlers can be added later without changing strategy). Registration/update logic is `src/pwa/registerPwa.js`; UI is `src/pwa/{InstallPrompt,OfflineBanner,NoInternetModal,UpdateApplier}.jsx`; connectivity state is `modules/shared/store/connectivityStore.js`.
  - **Caching:** only the app shell is precached (~634 KB — the multi-MB admin/docs diagram chunks are deliberately excluded). Everything else is cached at runtime as the user browses: `/assets/*` and same-origin images (CacheFirst), S3 product images (re-fetched in `cors` mode to avoid padded opaque responses), and the public catalog API (`/products|themes|categories`, NetworkFirst, 4 s timeout). **Never cached:** auth, cart, orders, wishlist, admin, payments.
  - **Cache rule that matters:** CloudFront answers a *missing* file with `index.html` and a 200 (SPA fallback), so file caches reject any `text/html` response (`rejectHtml` plugin in `sw.js`). Cache names are versioned (`wp-*-v2`); bumping `CACHE_VERSION` makes the worker delete every older `wp-*` cache on activation.
  - **Offline purchases:** blocked in the UI (cart/drawer checkout, Buy Now, login/OTP, place-order, and direct `/checkout` visits) with a "No internet connection" popup, so a stale cached price can never become an order. Cart edits made offline are queued (`witty_cart_sync_queue` in `navigationStore.js`) and replayed on reconnect — the server builds orders from its own copy of the cart, so it has to catch up.
  - **Updates:** a new worker downloads and *waits*. `UpdateApplier` activates it on the next page navigation (never on `/checkout`, `/order-success`, `/admin`) by posting `SKIP_WAITING` straight to `registration.waiting`; the `controlling` event reloads the page. Do not switch this back to workbox-window's `messageSkipWaiting()` or to tracking its `waiting` events — both proved unreliable in testing (see `registerPwa.js` comments). A 30-minute background `registration.update()` covers long-lived installed sessions; `vite:preloadError` reloads once if a lazy chunk 404s.
  - **Install prompt:** on the homepage a bar shows for 5 s each visit, then tucks into a round button on the right (above the WhatsApp button); other pages show only the button. Android/Chrome uses the real `beforeinstallprompt`; iOS shows Share → Add to Home Screen steps. Cancelling the native dialog hides it for 14 days.
- **Deploying the frontend:** `frontend/deploy.sh` (guards `.env`, builds, syncs to S3 with immutable caching, uploads `index.html`/`sw.js`/`manifest.webmanifest` as `no-cache` with explicit content types, invalidates those three paths, verifies content types live). Because the build bakes in `.env` (gitignored), the script aborts if `VITE_API_BASE_URL`/`VITE_SITE_URL` are wrong or the mock-payment flag is on.

## 5. Frontend ↔ backend contract

No more duplicate/divergent API clients (the dead `api.ts` axios client, with its own env var and localStorage-key scheme, was deleted). CORS is restricted to the real site origin on both API Gateway and every Lambda response (was wildcard `*` in the original audit — fixed as A.9). The mock-data fallback that used to silently substitute fake products on any API failure was removed; all product-fetching methods now let real failures propagate to a real error/retry UI. Business-logic-on-the-backend (needed for a future mobile client) is mostly honored now: checkout pricing is server-verified against the real product record (client-submitted prices are never trusted — see [SECURITY.md](SECURITY.md)), Festival Savings is computed server-side as the single source of truth. One remaining gap: no API versioning (`/v1/`) despite the original proposal requiring it for future mobile reuse — still open, tracked as tech debt, not urgent at current scale.

## 6. Design patterns present / absent

**Present:** route-based code splitting, single-table DynamoDB design with GSI-driven access patterns ([DATABASE.md](DATABASE.md)), resource-scoped IAM grants, a real Controller→Service→Repository layer for the address/customer domain, integration-style automated tests against the live API, CI (`.github/workflows/ci.yml`: frontend lint+build, backend syntax-check + smoke tests, infra `tsc --noEmit` + `cdk synth`).

**Absent:** no request-validation layer at API Gateway or in the Lambda router (hand-rolled, inconsistent per-handler validation), no consistent error-response shape or correlation IDs, no API versioning, no pagination on any DynamoDB list query (fine at 448 products, a real scaling risk beyond that — see [DATABASE.md](DATABASE.md)), no dead-letter queue on either SQS queue, no CloudWatch alarms.

## 7. Note on the original proposal's tech stack

The source proposal (`Witty_Prints_Ecommerce_Proposal_Requirements_Final.pdf`) specifies **PHP/Laravel + MySQL**, not AWS Lambda/DynamoDB — this project pivoted to the serverless AWS architecture described above before this audit trail begins. That pivot is a legitimate, cost-driven, intentional decision, not a defect. The proposal's entity list (gift cards, referrals, multi-language content, theme scheduling, wallet/loyalty) should be read as access-pattern requirements to map onto the DynamoDB single-table design, not literal relational tables — several of these entities (gift cards, referrals, multi-language) still have no corresponding implementation at all, by deliberate scope decision (see [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) Milestone P1), not oversight.

There is a second, more specific proposal document in this repo — `PROPOSAL.md` — a **later, superseding proposal** that pitched the exact serverless direction actually taken (Lambda/DynamoDB, not Laravel), but still committed to several things that were never built or were later simplified. Checked against the current live code for this rewrite:

- **Aurora Serverless v2 + RDS Proxy** — proposed as the primary datastore; the live stack is DynamoDB-only (this document's whole subject). Same pivot as above, just a second, more recent instance of it.
- **Razorpay confirmed via async webhook** (with a DynamoDB dedup table) — the live flow instead confirms payment synchronously through a client-called `/checkout/verify`; no webhook endpoint exists in `api.js`.
- **SES transactional email** (order confirmation, shipping updates, password reset) — **not built at all**. No SES integration anywhere in the live Lambda code. This is a real, open gap, not a deferral — flagged in [PRODUCTION_CHECKLIST.md](PRODUCTION_CHECKLIST.md)'s core-commerce-flows section.
- **OpenAPI 3.1 documentation at `/api/docs`** — not built. No spec exists anywhere in the repo.
- **CI/CD as GitHub → CodePipeline auto-deploy** — what actually exists (`.github/workflows/ci.yml`) runs lint/build/test/`cdk synth` on every PR, but does **not** auto-deploy to AWS; every deploy this sprint was a manual `cdk deploy`.
- **Express.js (via Lambda Web Adapter) + Zod + Prisma** — the live backend is plain Node.js with a hand-rolled router and no ORM (see §2 above); validation is ad hoc per-handler, not schema-driven.

A full side-by-side of every proposed feature vs. what's live — including wallet, gift cards, referrals, coupon stacking, and theme scheduling — was produced alongside this rewrite as part of the architecture diagram artifact (2026-08-05); ask for the link if it's not already in hand.
