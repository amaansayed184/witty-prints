# Production Checklist

> **Handover note (16 Oct 2026):** this document was last updated before the festival theme system, video preloader, cart redesign and October security fixes. Read [HANDOVER.md](HANDOVER.md) section 5 for what changed since.

This is the go/no-go gate for launch — the definition of "done" for [ROADMAP_MVP.md](ROADMAP_MVP.md). Run through it as task D.4, and again on Day 10 before the final decision. Every item should be checked against the real deployed environment, not local dev.

**Updated 2026-08-07** against evidence in [SPRINT_STATUS.md](SPRINT_STATUS.md), [PROJECT_STATUS.md](PROJECT_STATUS.md), and [SECURITY.md](SECURITY.md) — items are checked only where a specific live verification is on record (cited inline), not just because related code shipped. Genuinely unverified or blocked items stay unchecked. **Note on trust**: a same-day commit on 2026-08-07 claimed CloudFront was "verified live" when it wasn't (the actual `cdk deploy` was never run) — always re-verify against live AWS state directly, not against what a commit message or this doc claims, before treating an item as done.

Don't add scope while running this list — if something fails, fix the specific failure or log it to [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) if it's not launch-blocking. Don't let "while I'm in here" turn into new feature work three days before launch.

## Infrastructure

- [x] All Lambda functions deploy successfully with no CDK errors or rollbacks — deployed successfully across ~8+ `cdk deploy` runs this sprint (`SPRINT_STATUS.md`), most recently for the demo-payment/E2E work on 2026-07-29
- [ ] CloudFront serves the frontend correctly over HTTPS — **not live**, blocked on an AWS Support account-verification ticket (`CLOUDFRONT_ENABLED = false`); site currently serves over plain HTTP via S3 static-website hosting. Re-confirmed blocked via a real `cdk deploy` attempt on 2026-08-07 (a same-day commit had wrongly claimed this was fixed and "verified live" — it wasn't; the deploy failed with the same account-verification error as the original 2026-07-25 attempt, CloudFormation rolled back cleanly). A real circular-dependency bug in the CloudFront CDK code *was* found and fixed that day (CORS via `AwsCustomResource`) and is ready to go once the account is actually verified
- [ ] CloudFront serves product images correctly over HTTPS — same CloudFront blocker; images do serve over HTTPS today via S3's direct REST endpoint (not website-hosting mode, so not HTTP-only), but not through CloudFront specifically
- [x] DynamoDB queries return correct data for products, categories, festivals, orders, and users — confirmed via the 2026-07-29 full E2E browser click-through (register→browse→cart→checkout→order→admin view) plus a direct DynamoDB record cross-check
- [x] DynamoDB PITR is enabled and `mainTable`'s removal policy is `RETAIN` — confirmed via `aws dynamodb describe-continuous-backups` (`PointInTimeRecoveryStatus: ENABLED`) and `get-template` (`DeletionPolicy: Retain`) against the actual deployed stack, not just CDK source (A.10)
- [x] API Gateway CORS is restricted to the real frontend origin (not `*`) — verified live: a real GET response returns the actual site origin, and a forged `Origin: https://evil-attacker-site.example.com` header is not reflected back (A.9)

## Security (Category A — see [SECURITY.md](SECURITY.md))

- [x] Authentication works: a real Cognito login issues a verified token, checked server-side per request — implemented as in-Lambda JWT signature verification (`verifyJwt.js`) rather than an API Gateway authorizer; functionally equivalent, verified live with a real Cognito login (A.1)
- [x] An unauthenticated request to a protected route (cart, orders, account) is rejected — verified via raw `curl` against the live API: 401
- [x] An unauthenticated or non-admin request to any `/admin/*` route is rejected — verified via `curl`, including the adversarial case: a forged `x-user-id: <admin's real userId>` header → 401 (the original critical vulnerability, re-confirmed closed as recently as the 2026-07-29 regression pass)
- [x] The `admin-create-user` action cannot be invoked without an authenticated admin caller — `requireAdmin()` gate confirmed (A.3)
- [x] Checkout cannot be marked "paid" without a valid Razorpay signature — the verification code itself has no unconditional-pass path (A.4). `RAZORPAY_MOCK_ENABLED` confirmed `'false'` on the live Lambda as of 2026-08-07 — a real payment was HMAC-verified server-side against a real Razorpay signature, not the demo bypass
- [x] `RAZORPAY_KEY_SECRET`/`RAZORPAY_KEY_ID` are loaded from SSM, **and a real (test-mode) payment round-trip succeeds end to end** — done 2026-08-07: real test keys provisioned into SSM as `SecureString`, `RAZORPAY_MOCK_ENABLED` flipped to `false` and confirmed live on the deployed Lambda, then a full real payment was completed through the actual Razorpay widget (domestic Mastercard test card + bank OTP) and cross-checked directly in DynamoDB — order `WPW4KTS5`, `paymentStatus: paid`, real `paymentId`/`razorpaySignature` recorded. Also fixed a stale-frontend-build bug found along the way: the deployed site was still shipping `VITE_RAZORPAY_MOCK_ENABLED=true` (showing a false "no charge is made" notice) and a dead API Gateway URL in `.env` — rebuilt and redeployed with corrected values
- [x] The `AdminLoginPage.jsx` demo-login backdoor is confirmed removed — deleted outright from source (`handleDemoLogin()`, its state, and the UI button no longer exist), not just disabled (A.6)
- [x] S3 image deletion rejects a key outside the expected prefix — verified with 7 test cases including a real admin token attempting a prefix-confusion key (`productsXYZ/evil.jpg`) (A.5)
- [x] Wallet module is fully behind its feature flag — verified live in both states: off means fully off (rejected redemption, zero points credited, `wallet: null`), on works correctly end-to-end (A.7)

## Core commerce flows

- [x] Product listing, filtering, and category/festival navigation work against live data — verified via the 2026-07-29 E2E click-through
- [x] Product detail page: colour/size selection, customization fields, add-to-cart all work — same E2E pass
- [x] Cart persists correctly across a page reload and across login/logout — a real pre-existing bug here (cart items queried against the wrong table's GSI3, always returning empty) was found and fixed this sprint; re-verified live afterward (§3 Problem 5a)
- [x] Checkout completes with a real Razorpay test-mode payment — done 2026-08-07: full real payment via the actual Razorpay widget (domestic Mastercard test card, bank-OTP step), confirmed `paid` in live DynamoDB with real `paymentId`/`razorpaySignature` (order `WPW4KTS5`)
- [x] Order is created and visible in the customer's order history immediately after checkout — verified live via the E2E pass, cross-checked directly against the DynamoDB order record
- [ ] Order confirmation email/notification fires — built and deployed 2026-08-08 (`backend/src/lambda/email.js`, triggered from `handleVerifyPayment` after payment is confirmed; fire-and-log, never blocks or fails the checkout response). Verified live end-to-end at the code/IAM level: `@aws-sdk/client-sesv2` resolves correctly in the Lambda runtime, and a real send attempt reaches SES with the correct FROM-identity authorization (an initial IAM scoping bug — granted on the domain ARN, but SES checks the specific FromEmailAddress's own identity ARN — was found via a live CloudWatch error and fixed). **Not yet actually delivering real email** — blocked on two external SES account requirements, both normal for a brand-new SES setup: (1) domain DKIM verification for `wittyprints.in`, pending on 3 CNAME records the user still needs to add to DNS; (2) the account is in SES **sandbox mode** (`ProductionAccessEnabled: false`), which restricts sending to only verified recipient addresses until AWS grants production access. Neither needs a code change — once DNS verifies and production access is granted, this starts working with zero further changes
- [x] Admin login works with a real Cognito admin account (not the removed demo path) — verified live, including surviving a page reload (a separate token-corruption bug found and fixed along the way, §3 Problem 1a)
- [x] Admin can view and update order status, and the change is reflected in the customer's order history — verified live (regression check, re-run after every deploy this sprint)
- [x] Admin product CRUD (add/edit/delete) works against the live environment — verified live
- [x] Admin Bulk Upload UI — checked live 2026-08-08, found and fixed a real, serious bug: `downloadTemplate()`'s hand-built CSV rows didn't match the header count (parent row had 49 fields for 48 headers, each variation row had 54) — a direct re-parse via the app's own `parseCSV`/`handleCSVImport` logic against the generated template produced a badly corrupted product (`sku: "0"`, `festival: ""`, `colors: ["Colours"]` — the column label, not the values — `images: []`, **`colorVariants: {}` completely empty**). Rewrote row-building as one array slot per real column with proper CSV quoting instead of hand-joined comma strings; re-verified the same parse pipeline now produces fully correct output (real SKU, festival, category, 7 populated color variants each with correct price/images), and confirmed the real `/admin/bulk-upload/validate` endpoint accepts it live (1/1 valid, 0 errors). Did not run the real `import` action against production — `BAKRAEID-ONESIE-2000` is a real live SKU and the template's `DN-XX` image paths are placeholders, so importing would have corrupted a real catalog entry. **Category-casing mismatch — found and fixed 2026-08-08.** Parsed `category` came out as `"Onesie"` (capitalized) against the backend's exact-match filter (`api.js:320`, `i.category === effectiveCategory`) and the admin/customer dropdowns' lowercase-hyphenated taxonomy (`onesie`/`romper`/`sleep-suit`/`tshirt`) — meaning a bulk-uploaded product would silently never show up under category filtering or customer category browsing, while still working everywhere else. Fixed by reusing the existing canonical normalizer (`product.service.js`'s `normalizeCategorySlug`, now exported) in `BulkUploadPage.jsx`'s product-building step, with a space→hyphen pass first since the CSV's free text uses spaces (`"Sleep Suit"`). Verified in isolation against all four real category names (`Onesie`→`onesie`, `Sleep Suit`→`sleep-suit`, `T-Shirt`→`tshirt`, `Romper`→`romper`, all land on the exact canonical set) rather than running a real import, since this UI has no dry-run step and would have written directly to the live 448-product catalog
- [x] Product import (P.1–P.3) produces correct prices, colours, sizes, and image URLs for whatever catalog is live at launch — validation report shows 0 issues across all checked dimensions (SKU/slug/festival/category/pricing/thumbnail/gallery/colour/size), plus a 40-URL live spot-check

## Data integrity

- [x] Product import validation (P.1) has been run and any anomalies resolved — 0 issues in the formal validation report, validator itself confirmed correct via a 10-case negative test against deliberately broken mock data
- [x] No product record contains a `festival.wittyprints.in` (old WordPress) image URL — confirmed on a 50-product sample (not exhaustive, but the entire catalog went through the same pipeline, so a sample is representative of a systemic pass/fail, not per-record variance)
- [x] Spot-checked orders show correct totals, correct line items, and correct customization data — a real, previously-live pricing-trust bug (client-submitted prices were used unverified) was found and fixed this sprint; the fix was proven live by submitting a real request with a falsified price and confirming the server computed the true price instead (§3 Problem 1e)

## Client-facing quality

- [x] No console errors on the homepage, a product listing page, a product detail page, cart, checkout, and the admin dashboard — checked live 2026-08-08, all clean. Found and fixed a real bug along the way: `MobileMenu.jsx`'s close-animation branch called `gsap.to()` on refs that are always `null` (the component returns `null` when closed, so there was never a DOM node to animate — dead code firing on every single page load, not just when the menu was used). Removed the dead calls; verified clean afterward
- [ ] Mobile responsive — **still not visually/interactively verified.** True viewport resizing was attempted with both available browser-automation tools and is blocked by this environment (confirmed via `window.outerWidth === 0` — this browser session has no real resizable window, so a device-emulation resize can't take effect; one tool's resize call silently no-ops, the other requires a per-action approval this session doesn't have). As a partial substitute, did a code-level check instead: `Navbar` correctly toggles `MobileMenuButton` (`lg:hidden`) vs `DesktopMenu` (`hidden lg:flex`), and 25+ components across product listing/checkout/account/admin use responsive `grid-cols`/`sm:`/`md:`/`lg:` Tailwind breakpoints rather than a fixed desktop-only layout. That's reasonable evidence the app *was built* responsively, but it is not a substitute for seeing it actually render on a phone-sized viewport — do that before final sign-off
- [x] No broken routes — the 2026-07-29 E2E click-through exercised primary navigation, product browsing, cart, checkout, order confirmation, My Orders, and the admin panel in sequence with no dead ends encountered; SPA deep-linking (S3 error-document fallback) separately confirmed working for all 5 static/legal pages
- [x] All static/legal pages load (404, Privacy, Terms, Refund, Shipping, Track Order) — confirmed via SPA deep-linking check above
- [x] Images load correctly across product listings, product detail galleries, and cart/checkout thumbnails — implied by the E2E pass and the 40-URL live image spot-check; no broken-image reports from either

## Performance (baseline, not a full audit)

- [ ] Homepage and product listing pages load in a reasonable time on a throttled/simulated 4G connection — not tested
- [ ] No obvious runaway re-render or freeze when interacting with cart/wishlist on a page with many product cards — known architectural issue (unselectorized Zustand store, 27+ call sites), not blocking, not re-tested this pass — see [PROJECT_STATUS.md](PROJECT_STATUS.md) and [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) Milestone P6
- [x] Cursor-based pagination on product listing/search — done 2026-08-08, pulled forward from `ROADMAP_POST_LAUNCH.md`/`PROJECT_STATUS.md`'s deferred list at explicit request. Real DynamoDB `Limit`+`ExclusiveStartKey` cursor pagination (`fetchProductPage` in `api.js`) replaces a full-catalog fetch on every `GET /products`/`GET /search` call. Two real bugs found and fixed during live verification, both now confirmed clean: (1) a narrow category+festival filter positioned early in DynamoDB's raw table order can report `hasMore:true` past its actual last page (DynamoDB's own `LastEvaluatedKey` reflects "table not exhausted," not "more filtered matches exist") — fixed client-side by transparently walking forward through empty pages until real data or true exhaustion; (2) that walk-forward, if it lands on true exhaustion, was briefly rendering a blank "0 results" page before snapping back — fixed by never showing an empty page, snapping back to the last real page instead. Verified end-to-end live: curl-walked a full 28-product festival+category set with zero duplicate/skipped items across pages, then a real browser click-through (Next through all 4 pages, Previous back, confirmed the dead page-5 case no longer occurs), console clean throughout. Price-sorted views and admin Products/Orders/Users lists intentionally still do a full fetch — see [PROJECT_STATUS.md](PROJECT_STATUS.md) for the scoping rationale.

## Catalog migration & application completion (M1–M11)

Extends the checklist above — covers the full catalog rebuild (real content/ ingestion pipeline replacing the broken 504-product seed), the admin/order-template bug fixes, and the homepage/admin-dashboard work done after the original MVP sprint. Each item notes how it was verified this pass.

**Admin product edit (M1)**
- [x] Editing an existing product's price/title no longer wipes its color images on save — verified via hand-built test cases against the real `handleUpdateProduct`/`handleAdminRoute` GET-with-variants fix
- [x] Admin product list shows a real thumbnail, not initials-only
- [x] Admin-edited product name reaches the customer-facing storefront (name/title sync fix)
- [x] Admin can attach multiple images per color (was capped at 1, silently discarding a real gallery)

**Order template & personalization (M2)**
- [x] Order confirmation, account order history, admin order detail, and Track Order all render from the same real order shape (addresses as objects, Festival Savings line present in all four, not just one)
- [x] Baby-name personalization flows from product page → cart → order → all 4 display surfaces + printed invoice
- [x] Customer photo upload: private S3 bucket confirmed (`BlockPublicAcls`/`BlockPublicPolicy`/etc. all `true`, anonymous GET returns 403), presigned URLs only, ownership enforced at 3 layers (upload-key generation, add-to-cart, checkout) — verified live plus 15 hand-built test cases

**Catalog rebuild (M3–M5, M10)**
- [x] Old broken catalog (504 products, no images) fully replaced — backed up to local JSON before deletion, user/order/wallet data confirmed untouched (60 users / 6 orders / 4 addresses / 1 coupon, identical before and after)
- [x] New content-ingestion pipeline (`backend/scripts/pipeline/`) built and dry-run tested against both the clean case (Relationship) and the deliberately messy case (Ramadan — missing SKUs, ambiguous "main" image naming, a stray `.rar` file) before any live write
- [x] All 4 festivals live: 448 products, 9,968 images uploaded with 0 failures (after retry — one transient DNS blip mid-run, resumed cleanly from the upload cache)
- [x] Per-festival image ordering matches the two original WordPress bulk-upload scripts (main-first for Bakra Eid/Ramadan, S1-first for Relationship/Mother's Day)
- [x] Ramadan Onesie pricing corrected (regularPrice=900/salePrice=675) at both product and variant level, kept in the pipeline (not a one-off patch) so a future re-run stays correct
- [x] Full validation report: 448/448 products, 0 issues, across SKU/slug/festival/category/pricing/thumbnail/gallery/variation-images-by-color/size-chart/color-allowlist/canonical-sizes/no-missing-products/40-URL live spot-check — validator itself confirmed correct via a 10-case negative test against deliberately broken mock data, not just "it passed"
- [ ] `video` field left `null` for every product — explicitly deferred to after the main-account deployment per your instruction, schema is ready (field present, never required populated)

**Product organization & search (M6)**
- [x] `/categories/romper` (or any category on its own) shows all matching products across every festival, grouped into festival-titled sections — was previously capped at 20 results, all from one festival, due to a missing `limit` param (found and fixed)
- [x] Header search returns real results — was calling a route that 404'd every time (`/products/search` vs. the real `/search`), silently swallowed to an empty result

**Homepage (M7)**
- [x] Shop by Theme / Shop by Category render real, admin-manageable data (4 seeded themes matching the real festivals, 4 categories with real image + product counts) instead of a hardcoded mock array
- [x] Best Sellers is a randomized sample (Fisher–Yates over a 100-product pool, memoized so it doesn't reshuffle on unrelated re-renders), not "N newest" presented as popularity
- [x] Recently Viewed shows real browsing history (localStorage + server-side sync for logged-in users), not a relabeled generic query — renders nothing for a first-time visitor rather than showing fake products

**User schema & admin dashboard (M8–M9)**
- [x] Recently-viewed and recently-purchased products surfaced in admin's customer-360 view, both backend-assembled (no client-side joining)
- [x] Phone-verified field added honestly — always shows "Not verified" since no real SMS/OTP flow exists yet, explicitly not faked to look like the real, live Email Verified check next to it
- [x] Admin Users/Orders/Products search and filter moved server-side (was fetching everything unfiltered and filtering in the browser)

**Regression checks (re-run after every deploy this pass)**
- [x] Forged `x-user-id` header still rejected on `/admin/products` (the original critical vuln, confirmed still closed after every one of this session's ~8 deploys)
- [x] Unauthenticated requests to every new endpoint (`/account/recently-viewed`, `/account/photo-upload-url`, `/account/photo-view`, `/admin/photo-view`) correctly 401
- [x] Public catalog browsing (`GET /products`, bare and filtered) unaffected throughout
- [x] SPA deep-linking confirmed working (S3 error-document fallback serves `index.html` for any client-side route, including all 5 static/legal pages)
- [x] Live site confirmed serving the latest build (bundle hash matches the local `dist/` output, not a stale cache)
- [x] Frontend deploys go through `frontend/deploy.sh` (guards `.env`, two-tier cache-control, invalidates `index.html`/`sw.js`/`manifest.webmanifest`, verifies content types live) — 2026-09-26
- [x] PWA live: `sw.js` served as `application/javascript` (not the SPA fallback), manifest valid, no installability errors, home page loads offline — verified in real Chrome 2026-09-25
- [ ] PWA update flow observed across two real production deploys (verified locally only)
- [ ] Share image added (`og-image` is referenced by `index.html` and the SEO component; the file does not exist)

**Post-M11 additions (found and fixed 2026-07-29, not in the original M1–M11 plan)**
- [x] Coupons actually apply a discount at real checkout — two independent bugs (frontend never sent the code; backend's `'percentage'` vs. admin-created `'percent'` type-string mismatch silently zeroed every discount) found and fixed together; proven live with a real coupon computing a genuine nonzero discount
- [x] Customer self-service order cancellation — didn't exist at all before this pass (only a dead SQS-consumer handler nothing published to); added `POST /orders/:id/cancel`, verified live on both unpaid (clean cancel) and paid (`refundStatus: pending_manual_refund` flag set) branches
- [x] Full E2E browser click-through (register → browse → cart → checkout via demo payment → order confirmation → My Orders → admin verification) — performed live against the deployed site, not local mocks, using the `RAZORPAY_MOCK_ENABLED` demo path since no real Razorpay credentials exist yet
- [x] Token-refresh flow — Cognito's ~60-minute access-token expiry no longer silently logs users out; verified live with a real refresh-token exchange

**Known open items**
- [ ] CloudFront still blocked on AWS account verification (`CLOUDFRONT_ENABLED = false`) — re-confirmed via a real deploy attempt 2026-08-07 (see Infrastructure section above). Needs an actual AWS Support ticket, not a code change or a retry
- [x] Razorpay SSM parameters — provisioned 2026-08-07 with real test-mode keys, `RAZORPAY_MOCK_ENABLED` flipped to `'false'` and confirmed live
- [x] A real (non-mock) Razorpay test-mode payment round-trip — done 2026-08-07, see Core commerce flows above
- [ ] Mobile-device/responsive-breakpoint testing and console-error checking — not performed this pass, recommended before final sign-off

## Sign-off

- [ ] Every unchecked item above is either resolved or explicitly accepted as a known post-launch item (recorded in [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md))
- [ ] [SPRINT_STATUS.md](SPRINT_STATUS.md) reflects 100% of Category A + P.1–P.4 + D.1–D.4 complete — as of 2026-08-05, Category A/P.1–P.4/D.1–D.2/D.4(partial) are done; D.3 (domain/DNS cutover) and the real-Razorpay/CloudFront items remain blocked on external, account-specific dependencies, not engineering work
- [ ] Go/no-go decision made and recorded
