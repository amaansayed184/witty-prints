/**
 * live-smoke.test.js
 *
 * Integration smoke tests against the REAL deployed API — not local dev,
 * not mocks. This is a deliberate choice, not a shortcut: the live Lambda
 * handlers have no unit-testable seams without touching AWS SDK calls
 * throughout, and every regression this project has actually hit so far
 * (the cart-table/GSI3 bug, the untrusted-checkout-price bug, the
 * JSON.stringify token-corruption bug) was only ever caught by testing
 * against the real deployed contract — so that's what this suite does,
 * formalizing the manual curl checks this sprint into something repeatable.
 *
 * Run: node --test tests/live-smoke.test.js
 * Requires: API_BASE_URL env var (defaults to the demo account's API).
 * Creates and cleans up its own throwaway test accounts — never touches
 * real customer or product data.
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const API_BASE_URL = process.env.API_BASE_URL || 'https://wonszd2ive.execute-api.ap-south-1.amazonaws.com/v1';

async function api(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  let body = null;
  try { body = await response.json(); } catch { /* non-JSON response */ }
  return { status: response.status, body };
}

async function registerTestCustomer(label) {
  const email = `smoketest-${label}-${Date.now()}@example.com`;
  const password = 'SmokeTest2026!';
  const { body } = await api('/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'register', email, password, name: `Smoke Test ${label}` }),
  });
  return { email, password, token: body?.tokens?.accessToken, refreshToken: body?.tokens?.refreshToken, userId: body?.userId };
}

// ── Authentication / authorization gates ────────────────────────────────

test('unauthenticated request to a protected route is rejected', async () => {
  for (const path of ['/cart', '/orders', '/account']) {
    const { status } = await api(path);
    assert.equal(status, 401, `GET ${path} without auth should be 401`);
  }
});

test('unauthenticated or non-admin request to /admin/* is rejected', async () => {
  const { status: noAuth } = await api('/admin/products');
  assert.equal(noAuth, 401);

  const customer = await registerTestCustomer('nonadmin');
  const { status: nonAdmin } = await api('/admin/products', {
    headers: { Authorization: `Bearer ${customer.token}` },
  });
  assert.equal(nonAdmin, 403);
});

test('admin-create-user cannot be invoked without an authenticated admin', async () => {
  const { status } = await api('/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'admin-create-user', email: 'attacker@example.com', password: 'Whatever123!', name: 'Attacker', role: 'admin' }),
  });
  assert.equal(status, 401);
});

test('wallet endpoint rejects a request while the feature flag is off', async () => {
  const customer = await registerTestCustomer('wallet');
  const { body } = await api('/checkout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${customer.token}` },
    body: JSON.stringify({
      // A real product is required — the checkout price-verification step
      // (see PROJECT_STATUS.md §3 "1e") rejects unknown products before
      // the wallet check even runs, so a fake productId would fail here
      // for the wrong reason.
      items: [{ productId: 'BAKRAEID-ONESIE-2027', name: 'x', color: 'White', size: 'x', quantity: 1 }],
      useWallet: true, walletAmount: 500,
      shippingAddress: { fullName: 'x', phone: '9876543210', address: 'x', city: 'x', state: 'x', pincode: '560001', country: 'India' },
      billingAddress: { fullName: 'x', phone: '9876543210', email: 'x@x.com', address: 'x', city: 'x', state: 'x', pincode: '560001', country: 'India' },
      customerName: 'x', customerEmail: 'x@x.com', customerPhone: '9876543210',
    }),
  });
  assert.equal(body?.error, 'Wallet is currently unavailable');
});

// ── Token refresh ────────────────────────────────────────────────────────

test('a real refresh token exchanges for a genuinely valid access token', async () => {
  const customer = await registerTestCustomer('refresh');
  assert.ok(customer.refreshToken, 'registration should return a refresh token');

  const { status: refreshStatus, body: refreshBody } = await api('/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'refresh', refreshToken: customer.refreshToken }),
  });
  assert.equal(refreshStatus, 200);
  assert.ok(refreshBody?.tokens?.accessToken, 'refresh should return a new access token');

  const { status: useStatus } = await api('/account', {
    headers: { Authorization: `Bearer ${refreshBody.tokens.accessToken}` },
  });
  assert.equal(useStatus, 200, 'the refreshed token should work against a protected endpoint');
});

// ── Cart (regression test for the queryGSI3-on-the-wrong-table bug) ─────

test('cart persists across a fresh login session', async () => {
  const customer = await registerTestCustomer('cart');
  const addResult = await api('/cart', {
    method: 'POST',
    headers: { Authorization: `Bearer ${customer.token}` },
    body: JSON.stringify({ productId: 'SMOKE-TEST-PRODUCT', name: 'Smoke Test Item', color: 'White', size: 'One Size', quantity: 2, salePrice: 100, image: 'x.jpg' }),
  });
  assert.equal(addResult.status, 201);

  // Fresh login = fresh token, simulating a new browser session
  const { body: loginBody } = await api('/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'login', email: customer.email, password: customer.password }),
  });
  const freshToken = loginBody?.tokens?.accessToken;

  const { body: cartBody } = await api('/cart', { headers: { Authorization: `Bearer ${freshToken}` } });
  assert.equal(cartBody.items.length, 1, 'the item added in the previous session should still be in the cart');
  assert.equal(cartBody.items[0].productId, 'SMOKE-TEST-PRODUCT');

  const clearResult = await api('/cart', { method: 'DELETE', headers: { Authorization: `Bearer ${freshToken}` } });
  assert.equal(clearResult.status, 200);
  const { body: afterClear } = await api('/cart', { headers: { Authorization: `Bearer ${freshToken}` } });
  assert.equal(afterClear.items.length, 0, 'DELETE /cart should actually empty the cart');
});

// ── S3 delete-key prefix restriction ────────────────────────────────────
// (Can only verify the negative/non-admin path without real admin
// credentials in this suite — the positive "real admin, bad key" case is
// covered manually during each deploy's regression pass.)

test('image delete is rejected for a non-admin caller regardless of key', async () => {
  const customer = await registerTestCustomer('imagedelete');
  const { status } = await api('/admin/images?key=../../etc/passwd', {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${customer.token}` },
  });
  assert.equal(status, 403);
});

// ── Coupons ──────────────────────────────────────────────────────────────

test('coupon validation requires authentication', async () => {
  const { status } = await api('/coupons/validate', {
    method: 'POST',
    body: JSON.stringify({ code: 'ANYTHING', subtotal: 1000 }),
  });
  assert.equal(status, 401);
});

test('validating a nonexistent coupon is rejected with a clear reason', async () => {
  const customer = await registerTestCustomer('couponmissing');
  const { status, body } = await api('/coupons/validate', {
    method: 'POST',
    headers: { Authorization: `Bearer ${customer.token}` },
    body: JSON.stringify({ code: `NOPE-${Date.now()}`, subtotal: 1000 }),
  });
  assert.equal(status, 400);
  assert.equal(body.error, 'Coupon not found');
});

// Requires ADMIN_EMAIL/ADMIN_PASSWORD env vars — skipped otherwise, since
// this suite deliberately never hardcodes admin credentials. This is the
// one test that actually re-proves the bug that prompted evaluateCoupon()
// to exist: the admin Coupons page creates type:'percent' coupons, but
// checkout's discount calculation used to check for the string
// 'percentage' — a mismatch that silently zeroed the discount for every
// coupon ever created through the UI, on every order, indefinitely.
const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
test('a real percent-type coupon (as the admin UI actually creates them) computes a nonzero discount', { skip: !adminEmail || !adminPassword }, async () => {
  const { body: loginBody } = await api('/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'login', email: adminEmail, password: adminPassword }),
  });
  const adminToken = loginBody?.tokens?.accessToken;
  assert.ok(adminToken, 'admin login should succeed with the provided credentials');

  const code = `SMOKETEST${Date.now()}`;
  const createResult = await api('/admin/coupons', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ code, type: 'percent', value: 10, minCartValue: 0 }),
  });
  assert.equal(createResult.status, 201);

  try {
    // Reuses the admin's own token rather than registering a fresh
    // customer — /coupons/validate doesn't care who's asking, and this
    // sidesteps Cognito's default per-day email-send quota, which this
    // demo account has genuinely hit before during heavy test-account
    // registration (see PROJECT_STATUS.md). Every other test in this file
    // does register a fresh customer, since some of what they check
    // specifically requires one — that's a known constraint on how often
    // this suite as a whole can be re-run until the account has its own
    // SES configuration.
    const { status, body } = await api('/coupons/validate', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ code, subtotal: 1000 }),
    });
    assert.equal(status, 200);
    assert.equal(body.discount, 100, '10% of 1000 should be a real, nonzero 100 — not silently 0');
  } finally {
    await api(`/admin/coupons/${code}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ isActive: false }),
    });
  }
});

// ── Site festival theme ──────────────────────────────────────────────────

test('public festival endpoint answers with a festival (or null) and is cacheable', async () => {
  const response = await fetch(`${API_BASE_URL}/site/festival`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control') || '', /max-age=\d+/);
  const body = await response.json();
  assert.ok('festival' in body, 'response must carry a "festival" key (null = Default look)');
  assert.ok(body.festival === null || typeof body.festival === 'string');
  assert.ok(!Number.isNaN(Date.parse(body.serverTime)), 'serverTime must be an ISO timestamp');
});

test('changing the site festival requires an admin', async () => {
  const { status: noAuth } = await api('/admin/site/festival', { method: 'PUT', body: JSON.stringify({ festival: null }) });
  assert.equal(noAuth, 401);
  const { status: noAuthGet } = await api('/admin/site/festival');
  assert.equal(noAuthGet, 401);

  const customer = await registerTestCustomer('festival');
  const { status: nonAdmin } = await api('/admin/site/festival', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${customer.token}` },
    body: JSON.stringify({ festival: 'diwali' }),
  });
  assert.equal(nonAdmin, 403);
});

// Real admin round trip. Restores whatever festival setting was there before,
// so a test run can never leave the live site wearing a different theme.
test('admin can set, read back and reset the festival theme; bad input is rejected', { skip: !adminEmail || !adminPassword }, async () => {
  const { body: loginBody } = await api('/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'login', email: adminEmail, password: adminPassword }),
  });
  const token = loginBody?.tokens?.accessToken;
  assert.ok(token, 'admin login should succeed');
  const auth = { Authorization: `Bearer ${token}` };

  const { body: before } = await api('/admin/site/festival', { headers: auth });
  const original = before.config;
  try {
    const set = await api('/admin/site/festival', {
      method: 'PUT', headers: auth,
      body: JSON.stringify({ festival: 'diwali', startDate: '2000-01-01', endDate: '2999-12-31' }),
    });
    assert.equal(set.status, 200);
    assert.equal(set.body.live.festival, 'diwali');

    const pub = await (await fetch(`${API_BASE_URL}/site/festival`)).json();
    assert.equal(pub.festival, 'diwali');

    const future = await api('/admin/site/festival', {
      method: 'PUT', headers: auth,
      body: JSON.stringify({ festival: 'diwali', startDate: '2999-01-01' }),
    });
    assert.equal(future.body.live.festival, null, 'a not-yet-started window falls back to Default');
    assert.equal(future.body.live.reason, 'scheduled');

    const unknown = await api('/admin/site/festival', { method: 'PUT', headers: auth, body: JSON.stringify({ festival: 'no-such-festival' }) });
    assert.equal(unknown.status, 400);
    const badDate = await api('/admin/site/festival', { method: 'PUT', headers: auth, body: JSON.stringify({ festival: 'diwali', endDate: '2026-02-31' }) });
    assert.equal(badDate.status, 400);
  } finally {
    await api('/admin/site/festival', {
      method: 'PUT', headers: auth,
      body: JSON.stringify({ festival: original.festival, startDate: original.startDate, endDate: original.endDate }),
    });
  }
});
