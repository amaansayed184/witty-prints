# Admin Panel Review

**Originally audited 2026-07-25, when the admin panel had zero server-side protection and three modules (Coupons, Users, Themes) were partial or placeholder. Rewritten 2026-08-05** — every module now has real, working CRUD, and the panel's most important finding (no auth) is fixed. Covers `frontend/src/modules/admin/` (UI) plus the admin routes in `backend/src/lambda/api.js`/`bulkUpload.js`/`imageUpload.js`.

## Module-by-module status (verified against current code)

| Module | Status | Notes |
|---|---|---|
| Dashboard | Real, working | Stats cards (revenue/orders/products/AOV) from real `/admin/stats`, recent-orders table, quick actions that now correctly open the add/edit product modal (were dead routes in the original audit). Fabricated `+12%/+8%/+5%` growth badges removed — no real trend data exists yet, so nothing is shown rather than invented. |
| Products | Real, working | Full CRUD, per-colour multi-image gallery editing, **inline S3 image upload now wired into the modal** (was URL-paste-only in the original audit — reuses the presigned-upload infra already proven in Bulk Upload). |
| Orders | Real, working | Table, search/filter (server-side as of this sprint, was client-side-only), status badges (status-value mismatch bug fixed — code used `'paid'`, real orders use `'confirmed'`), detail view, status transitions, **CSV export**, **invoice/print** (both added this sprint — were missing in the original audit). |
| Coupons | **Real, full CRUD** (was partial) | List/create/edit/deactivate all work now — `PUT /admin/coupons/:code` and an edit modal were added. Also fixed a real checkout-side bug found later: coupon `type: 'percent'` (what the admin UI creates) didn't match the backend's `'percentage'` check, so every percent coupon silently applied ₹0 discount at actual checkout — see [SECURITY.md](SECURITY.md) "Found and fixed after the original audit." |
| Users | **Real, full CRUD** (was read-only) | Search/filter/table/detail modal (unchanged from original audit, which already found this better than self-reported), plus new: edit name/phone, promote/demote (blocked from demoting the last remaining admin), block/unblock (calls Cognito `AdminEnableUser`/`AdminDisableUser` — genuinely revokes sign-in, verified live), "Create Admin" (temporary password shown once). Detail view is now a single server-assembled customer-360 payload: profile + addresses + order history/aggregates + wishlist/coupon/wallet activity, not stitched together client-side. |
| Themes | **Real, full CRUD** (was a confirmed placeholder) | Was a hardcoded 3-item array with dead `onClick` handlers. Now: create/edit/activate/delete against a real `THEME` entity, with a single-active-theme invariant enforced server-side (activating one deactivates whichever else was active) — verified live. Not a full scheduling calendar (start/end-date auto-activation) — that's still deferred, see below. |
| Bulk Upload | Real, working, most mature admin feature | Unchanged from original audit — CSV preview, template download, column mapping, filename-based SKU/colour/angle auto-detection, presigned S3 upload, progress/results. |
| Docs | New (`DocsPage.jsx`) | Not present at the original audit date. |

## The admin panel is now actually protected

This was the most important finding in the original version of this document. Current state:

- **`AdminGuard.jsx`** still gates `/admin/*` client-side via `localStorage` flags — this remains UI routing convenience, not security, exactly as before. What changed is what backs it.
- **Every `/admin/*` backend route now requires a verified admin token.** `requireAdmin()` in `authz.js` — resolves the caller's verified Cognito identity, looks up their own `PROFILE` record in DynamoDB, checks `role === 'admin'`. Gated centrally in `api.js` before dispatch to any admin handler, including the ones delegated to `bulkUpload.js`/`imageUpload.js` (confirmed those two files contain zero internal `requireAdmin` calls — the gate lives entirely in `api.js`, applied before delegation). Verified live: a forged `x-user-id` header (the original exploit) on `/admin/products` → 401.
- **The client-side demo-login backdoor is deleted outright**, not disabled — `handleDemoLogin()`, its state, and its UI button no longer exist in `AdminLoginPage.jsx`.
- A 401 on any admin API call (expired/invalid token) now redirects cleanly to `/admin/login` instead of leaving a silently-broken screen.

## Remaining gaps (genuine, not oversights — see roadmap disposition below)

- **No role granularity.** Still a single boolean `role === 'admin'`, no tiers (e.g. "order fulfillment staff" vs "full admin"). Deferred to [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) Milestone P2.
- **No audit log.** No record of who changed a price, issued a coupon, or marked an order refunded. Same deferral.
- **No bulk actions** in Orders/Products tables beyond CSV bulk-upload (no multi-select "mark these 10 shipped").
- **Theme scheduling** (proposal-required start/end-date auto-activation/reversion) — the CRUD exists, the scheduling calendar doesn't.
- **Gift card and referral admin surfaces — still entirely missing**, 0% built, no page/route/handler anywhere. Both explicitly required in the original proposal and both remain a deliberate scope cut, not a bug — see [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) Milestone P1.

## Recommendations, updated priority (roadmap-facing, not urgent)

1. Role-based permission tiers beyond a boolean flag.
2. Audit trail on mutating admin actions (pricing, coupons, order status).
3. Theme scheduling (start/end date auto-activation).
4. Gift card and referral admin surfaces — the largest remaining gap, entirely unbuilt.
5. Bulk multi-select actions on Orders/Products.

Everything in this list is deliberately post-launch scope — see [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) Milestone P2 for effort estimates and sequencing.
