# Witty Prints - Handover

Written 16 October 2026 by Amaan Sayed at the end of the internship. **Start here.**
This page covers what is live, how to work on it, what changed recently, and what is
still open. The other docs go deeper; the map below says which are current.

## 1. What is live

| | |
|---|---|
| Site | https://festival.wittyprints.in (React 19 + Vite + Tailwind v4, installable PWA) |
| Admin panel | https://festival.wittyprints.in/admin (products, orders, users, bulk upload, coupons, **themes**) |
| API | https://1uzpvcdq17.execute-api.ap-south-1.amazonaws.com/v1 (API Gateway + Lambda, Node) |
| AWS | account `360168612248`, region `ap-south-1` (Mumbai), CDK stack `WittyPrintsStack` |
| Database | DynamoDB `wittyprints-main` (single table: products, variants, users, orders, coupons, themes ...), `wittyprints-carts`, `wittyprints-sessions` |
| Hosting | S3 bucket `wittyprintsstack-sitebucket397a1860-bjb73iyht8na` behind CloudFront `E14OZVCSZE526Z` |
| Images | S3 `wittyprints-images-360168612248` |
| Payments | Razorpay (check SECURITY.md go-live list before taking real money) |
| Live festival | `dussehra` (check: `GET /v1/site/festival`) |
| Code | GitHub `amaansayed184/witty-prints`, branch `main` - **to be transferred to the company** (see section 7) |

## 2. Documentation map

| Doc | What it is | Up to date? |
|---|---|---|
| **HANDOVER.md** (this) | start here, recent changes, open items | 16 Oct 2026 |
| [docs/FESTIVAL_THEMES.md](docs/FESTIVAL_THEMES.md) | festival theme system, preloader video, scroll animations, how to add a festival | 16 Oct 2026 |
| [SECURITY.md](SECURITY.md) | security audit + the 8 Oct 2026 review and its open list | 8 Oct 2026 |
| [CLAUDE.md](CLAUDE.md) | project rules (deploy only via `deploy.sh`, PWA caching rules, no silent shortcuts) | 26 Sep 2026, still valid |
| [ARCHITECTURE.md](ARCHITECTURE.md) | backend/infra/PWA architecture | 26 Sep 2026 - accurate, but predates the theme system (see section 5) |
| [PROJECT_STATUS.md](PROJECT_STATUS.md), [SPRINT_STATUS.md](SPRINT_STATUS.md), [PRODUCTION_CHECKLIST.md](PRODUCTION_CHECKLIST.md) | feature status, sprint log, go-live gate | 26 Sep 2026 - read section 5 for what came after |
| [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) | deferred work (wallet, gift cards, referrals ...) | 26 Sep 2026 |
| [README.md](README.md) | overview, setup, screenshots | 24 Aug 2026 |
| [DATABASE.md](DATABASE.md), [ADMIN_PANEL.md](ADMIN_PANEL.md), [PIPELINE.md](PIPELINE.md), ROADMAP.md, ROADMAP_MVP.md, PROPOSAL.md | schema, admin module, old import pipeline, original plans | August 2026 - background only |
| [docs/](docs/) | BRD, PRD, SRS, diagrams, API docs, regression test suite | August 2026 - background only |

## 3. Working on it

You need Node 20+, the AWS CLI with a profile for account `360168612248` (ask the company
for your own IAM user - never share keys), and Git Bash on Windows.

```bash
cd frontend && npm install && npm run dev      # storefront on http://localhost:5173
cd backend && npm install && npm test          # unit tests
```

- **Local dev can't call the live API (CORS):** it only allows the live site origin. To work on pages that need data, either test on the live site with `?festival=` previews, or temporarily mock the fetches. Don't loosen CORS.
- **`frontend/.env`:** it is not in git. It holds `VITE_API_BASE_URL` (the API URL above, with a trailing `/`), `VITE_SITE_URL=https://festival.wittyprints.in`, `VITE_WALLET_ENABLED` and `VITE_RAZORPAY_MOCK_ENABLED`. There are no secret keys in it.

### Deploying

- **Frontend:** run `cd frontend && ./deploy.sh`. **Never** run a bare `aws s3 sync`. The script checks `.env` points at the live API, builds, uploads with the right cache headers (entry files `no-cache`, everything else immutable), and invalidates CloudFront.
- **Backend / infrastructure:**
  1. `cd infrastructure`.
  2. Run `cdk diff` and read it.
  3. Run `AWS_PROFILE=<yours> npx cdk deploy WittyPrintsStack --require-approval never`.
- Run `npm run lint` (frontend) before deploying.

### Gotchas that cost time

- **"My change isn't showing":** the site is a PWA, so a browser that already had it open keeps running the old build until a later page change or reload.
  - Test in an incognito window.
  - Or clear the site data: DevTools, Application, Clear site data.
  - The live files are almost always correct. Check with `curl` before debugging.
- **Replacing an image:** give it a new file name (e.g. `banner-v2.webp`). The CDN caches images as immutable, so overwriting a file means people keep the old one.
- **CloudFront returns `index.html` with status 200 for a missing file**, so a 200 doesn't prove a file exists. Check the content type.
- **Festival savings tiers are in two places:** `computeFestivalSavings()` in `backend/src/lambda/api.js` (the real discount at checkout) and `frontend/src/modules/cart/festivalTiers.js` (the cart display). Today they are ₹100 off at ₹1,198, ₹200 at ₹1,797 and ₹300 at ₹2,396. Change both together.
- **Git Bash on Windows:**
  - Prefix `aws cloudfront create-invalidation --paths "/*"` with `MSYS_NO_PATHCONV=1`.
  - Set `PYTHONUTF8=1` when Python prints ₹ or Indian-language text.
- **Catalog API paging:** the API filters *after* paging, so `?categorySlug=x&limit=3` can return nothing. Ask for 24 or more.

## 4. Common tasks

| Task | How |
|---|---|
| Switch the live festival | `/admin/themes`, "Active Festival". Preview first with `?festival=<slug>`. |
| Add a festival theme | see [docs/FESTIVAL_THEMES.md](docs/FESTIVAL_THEMES.md) checklist |
| Replace the Dussehra hero banner | add the new file to `frontend/public/hero pics/` with a new name, then update `heroImage` in `frontend/src/festival/packs/dussehra/index.js` **and** the hero path in `frontend/index.html` (`PRELOADERS`) and `frontend/src/preloader/Preloader.jsx` |
| Replace a category banner (Bakra Eid, Ramadan Eid, Navratri ...) | new file in `frontend/public/shop by product/`, update `bannerImage` in `FESTIVAL_META` in `frontend/src/modules/productListing/ProductListingPage.jsx` |
| Change prices for a product group | Edit products in the admin panel. For a whole group, copy `backend/scripts/fix-relationship-onesie-pricing.js`, which backs up to `backend/scripts/backups/` first, then updates the parent (`basePrice`/`salePrice`) and every variant (`regularPrice`/`salePrice`). |
| Product sizes | The product page shows the list in `frontend/src/services/product.service.js` (`defaultSizes`: `0-3`, `3-6`, `6-9`, `9-12`, `12-18 Months`). Change it there. The DB also stores `sizes` per product, but the product-detail API does not return that field today, so editing it in the DB changes nothing on the site (see open items). |
| Contact number / map / address | `frontend/src/modules/home/components/ContactFAQ/ContactFAQ.jsx`, `frontend/src/shared/navigation/Footer.jsx`, policy pages in `frontend/src/modules/shared/components/` |
| Topbar announcement | `frontend/src/shared/navigation/TopBar.jsx` |
| Bulk product upload | admin "Upload" page (CSV; a sample CSV is downloadable there) |

## 5. What changed since the 26 Sep docs

Everything below is live and in git history.

| Date | Change |
|---|---|
| 25-26 Sep | Installable PWA (service worker, offline, install prompt on phones); `deploy.sh`; scroll restore on navigation |
| 26-29 Sep | **Festival theme system**: festival API + admin switch, theme engine, Diwali pack (lanterns, diyas, banner, preloader) |
| 4 Oct | Dussehra pack (garlands, pennants, temple art, cursor) |
| 7 Oct | Gliding festival cursor; scroll-in animation on every page; brand W app icons |
| 8 Oct | **Security fix**: two critical customer-to-admin holes closed (SECURITY.md); favicon set; robots.txt + noindex 404; product page transition |
| 9-10 Oct | Dussehra **video preloader** (HQ + light fallback, transparent WebM on Android); lint clean |
| 11 Oct | Cart: Festival Savings meter + "Before You Check Out..." suggestions; minus at quantity 1 removes the item |
| 11 Oct | Prices: Ramadan Eid sleep suits ₹1,000 / ₹825 sale; Relationship onesies ₹900 / ₹675 sale (backups in `backend/scripts/backups/`, not in git) |
| 11 Oct | Sizes fixed to 0-3 / 3-6 / 6-9 / 9-12 / 12-18 Months; contact number +91 8340040018; map pinned by coordinates |
| 11 Oct | Dussehra back to the site's normal colours at the client's request (decor kept) |
| 11-12 Oct | New banners: Dussehra hero, Bakra Eid category, Ramadan Eid / Eid al-Fitr category |

## 6. Open items

### Security (from the 8 Oct review - details in SECURITY.md)
- [ ] Delete the unused Cognito Identity Pool (`ap-south-1:c8776d96-...`); its role can read and write the whole main table. **High.**
- [ ] OTP: make the attempt counter atomic and use a secure random code; add email verification at registration; rate-limit `request-otp`. **High/Medium.**
- [ ] Owner to confirm the 3 admin accounts are known people.
- [ ] Owner to confirm order `ORD-178836781462` (COD, marked paid, no Razorpay id) was an admin action.
- [ ] Create an AWS billing budget with email alerts (there is none).
- [ ] Rotate or remove the AWS access keys used on the intern's laptop (profile `wittyhub-main`).
- [ ] Reset the password of the `admin@wittyprints.in` admin account (it was set and reset by the intern during the sprint), and remove the intern's own admin account.
- [ ] Medium/low items listed in SECURITY.md: email escaping, price-0 products, coupon race, checkout-verify state guard, WAF, security headers, `npm audit`.
- [ ] Before taking real payments: run the go-live checklist at the bottom of SECURITY.md (Razorpay mock flag off, live keys).

### Spam pages in Google (old WordPress site)

Spam URLs from the old WordPress site under `festival.wittyprints.in` showed up in Google results. The old WordPress login page on Hostinger was still reachable.
- [ ] **Hostinger:**
  1. Back up the old WordPress site, then delete it.
  2. In DNS, delete the `ftp` and `www` records for `festival`, but keep the `ALIAS @` record pointing at CloudFront.
  3. Change the password and turn on two-step verification.
- [ ] **Google Search Console:**
  1. Add the URL-prefix property `https://festival.wittyprints.in/` and verify it (HTML tag or DNS TXT).
  2. Remove unknown owners.
  3. Request a review if there is a "hacked content" notice.
  4. File prefix removals for `/shop/`, `/Blog`, `/blog/`, `/product-category/`, `/iqr/` and `/compare`. **Never file one for the root URL.**
  5. Request indexing of the homepage.
- [ ] Optional code changes: answer 410 Gone for those spam paths in CloudFront, and publish a clean `sitemap.xml`.

### Product / content
- [ ] Tag products with `festival: 'dussehra'` (and `'diwali'` for Diwali). Today none are tagged, so the hero link and badges show nothing.
- [ ] If product sizes should come from the database, add `sizes` to the product-detail response in `backend/src/lambda/api.js`; until then the frontend list is what customers see.
- [ ] Topbar still says "Pre book by 15th Oct for Diwali Delivery" (`TopBar.jsx`).
- [ ] Bakra Eid banner says "Witty Hubs Print & Studio"; the site brand is "Witty Prints". Check this is intended.
- [ ] Wallet, gift cards, referrals: deferred on purpose (ROADMAP_POST_LAUNCH.md).

## 7. Handing over accounts and material

- [ ] Transfer the GitHub repo `amaansayed184/witty-prints` to the company's GitHub account (Settings, Transfer). Or use the git bundle in the handover package, which has the full history and tags.
- [ ] Remove the intern's access: the AWS IAM user and keys, the admin panel account, and Hostinger.
- [ ] **Move account ownership to a company email.** Any of these registered to the intern's personal email must have its owner or contact email changed **before** the intern leaves:
  - the AWS root account
  - Hostinger (DNS)
  - Google Search Console
  - Razorpay
  - GitHub

  Personal email logins are never handed over. Share company account passwords in person or through a password manager, never in a document.
- [ ] Source material not in git (company copies):
  - `content/`: raw product images by festival, already uploaded to S3.
  - `D:\Witty Hubs Festival Videos` and `D:\preloader\`: original theme videos.
  - `backend/scripts/backups/`: price-change backups.

## 8. For the next intern

- Read this file, then [CLAUDE.md](CLAUDE.md) for the rules, then [docs/FESTIVAL_THEMES.md](docs/FESTIVAL_THEMES.md).
- There is one live path for everything:
  - backend: `backend/src/lambda/*.js`
  - infrastructure: `infrastructure/lib/witty-prints-stack.ts`
  - API client: `frontend/src/services/api.js`

  If something looks like a second version, check whether it is actually used before you change it.
- Test on a real phone. Most customers are on mobile, and the in-app preview hides problems.
- Keep the client's switches theirs: don't change the live festival, prices or images unless asked.
- After changing something, update the doc that describes it, and the table in section 5.
