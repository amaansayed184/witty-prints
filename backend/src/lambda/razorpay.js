const https = require('https');
const crypto = require('crypto');
const { SSMClient, GetParameterCommand } = require('@aws-sdk/client-ssm');

const ssm = new SSMClient({ region: process.env.AWS_REGION });

// Demo-only bypass for the real Razorpay API, added 2026-07-29 so the full
// checkout journey can be exercised end-to-end on the demo account before
// real Razorpay credentials exist (tied to the main-account migration —
// see PROJECT_STATUS.md §3 Problem 3). Off by default, same pattern as
// WALLET_ENABLED. Must be turned back off once real keys are provisioned —
// this must never be true in a real deployment taking real payments.
const MOCK_ENABLED = process.env.RAZORPAY_MOCK_ENABLED === 'true';
const MOCK_ORDER_PREFIX = 'mock_order_';

// Cached across warm invocations. Short TTL (vs. the 1hr JWKS cache) so a
// rotated key takes effect without waiting for a cold start.
let cache = { keyId: null, keySecret: null, fetchedAt: 0 };
const CACHE_TTL_MS = 5 * 60 * 1000;

/**
 * Fetches the Razorpay key ID/secret from SSM Parameter Store. The
 * parameter *names* are configured as plain Lambda env vars
 * (RAZORPAY_KEY_ID_PARAM / RAZORPAY_KEY_SECRET_PARAM); the actual secret
 * values live only in SSM, created out-of-band (never by CDK/CloudFormation,
 * which can't hold a SecureString value safely). This is the only place the
 * temporary vs. production AWS account should ever differ — same parameter
 * names, different values, zero code change.
 */
async function getCredentials() {
  const now = Date.now();
  if (cache.keySecret && now - cache.fetchedAt < CACHE_TTL_MS) {
    return { keyId: cache.keyId, keySecret: cache.keySecret };
  }

  const idParam = process.env.RAZORPAY_KEY_ID_PARAM;
  const secretParam = process.env.RAZORPAY_KEY_SECRET_PARAM;
  if (!idParam || !secretParam) {
    throw new Error('Razorpay is not configured: RAZORPAY_KEY_ID_PARAM / RAZORPAY_KEY_SECRET_PARAM env vars missing');
  }

  const [idResult, secretResult] = await Promise.all([
    ssm.send(new GetParameterCommand({ Name: idParam, WithDecryption: true })),
    ssm.send(new GetParameterCommand({ Name: secretParam, WithDecryption: true })),
  ]);

  cache = {
    keyId: idResult.Parameter.Value,
    keySecret: secretResult.Parameter.Value,
    fetchedAt: now,
  };
  return { keyId: cache.keyId, keySecret: cache.keySecret };
}

function postJson(hostname, path, body, authHeader) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    const req = https.request(
      {
        hostname,
        path,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
          Authorization: authHeader,
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          let parsed;
          try {
            parsed = JSON.parse(data || '{}');
          } catch {
            reject(new Error(`Razorpay returned a non-JSON response (HTTP ${res.statusCode}): ${data}`));
            return;
          }
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(parsed);
          } else {
            reject(new Error(`Razorpay API error (HTTP ${res.statusCode}): ${parsed.error?.description || data}`));
          }
        });
      }
    );
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

/**
 * Creates a real Razorpay Order server-side (requires key_id + key_secret,
 * never exposed to the client). `amount` is in paise (integer, e.g. ₹499.00
 * = 49900). Returns the Razorpay-generated order id — the frontend's
 * checkout widget must be opened against this exact id, and verification
 * later cross-checks it against what we stored, so an attacker can't
 * substitute a signature from a *different*, attacker-owned Razorpay order.
 */
async function createOrder({ amount, currency = 'INR', receipt }) {
  if (MOCK_ENABLED) {
    return {
      razorpayOrderId: `${MOCK_ORDER_PREFIX}${receipt}_${crypto.randomBytes(4).toString('hex')}`,
      keyId: 'mock_key_demo',
      mock: true,
    };
  }
  const { keyId, keySecret } = await getCredentials();
  const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;
  const order = await postJson('api.razorpay.com', '/v1/orders', { amount, currency, receipt }, authHeader);
  return { razorpayOrderId: order.id, keyId };
}

/**
 * Verifies a Razorpay payment signature locally via HMAC-SHA256, per
 * Razorpay's documented formula: HMAC(razorpay_order_id + "|" +
 * razorpay_payment_id, key_secret) === razorpay_signature.
 *
 * There is no fallback path. If the secret can't be fetched, this throws —
 * it must never be treated as "verification passed."
 */
async function verifySignature(razorpayOrderId, paymentId, signature) {
  // Only ever trusts a mock order id if mock mode is currently on — a real
  // order id could never start with this prefix, and if mock mode gets
  // turned off after an order was created under it, that order should not
  // suddenly start verifying for real (there's no real signature for it).
  if (MOCK_ENABLED && razorpayOrderId?.startsWith(MOCK_ORDER_PREFIX)) {
    return true;
  }
  const { keySecret } = await getCredentials();
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpayOrderId}|${paymentId}`)
    .digest('hex');
  return expected === signature;
}

module.exports = { createOrder, verifySignature };
