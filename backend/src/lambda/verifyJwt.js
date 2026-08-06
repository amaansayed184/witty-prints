const https = require('https');
const crypto = require('crypto');

// Cached across warm Lambda invocations to avoid re-fetching Cognito's JWKS on every request.
let jwksCache = null;
let jwksCacheTime = 0;
const JWKS_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

function fetchJwks(region, userPoolId) {
  return new Promise((resolve, reject) => {
    const url = `https://cognito-idp.${region}.amazonaws.com/${userPoolId}/.well-known/jwks.json`;
    https
      .get(url, (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          if (res.statusCode !== 200) {
            reject(new Error(`Failed to fetch Cognito JWKS: HTTP ${res.statusCode}`));
            return;
          }
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(e);
          }
        });
      })
      .on('error', reject);
  });
}

async function getJwks(region, userPoolId) {
  const now = Date.now();
  if (jwksCache && now - jwksCacheTime < JWKS_CACHE_TTL_MS) {
    return jwksCache;
  }
  const jwks = await fetchJwks(region, userPoolId);
  jwksCache = jwks;
  jwksCacheTime = now;
  return jwks;
}

function base64UrlDecode(input) {
  return Buffer.from(input.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
}

/**
 * Verifies a Cognito ACCESS token: RS256 signature against Cognito's published JWKS,
 * expiry, issuer, token_use, and client_id. Returns the decoded payload if every check
 * passes, or null otherwise. There is no fallback path — a null return must always mean
 * "treat this request as unauthenticated."
 */
async function verifyCognitoAccessToken(token) {
  const region = process.env.AWS_REGION;
  const userPoolId = process.env.USER_POOL_ID;
  const clientId = process.env.USER_POOL_CLIENT_ID;
  if (!token || !region || !userPoolId || !clientId) return null;

  const parts = token.split('.');
  if (parts.length !== 3) return null;

  let header, payload;
  try {
    header = JSON.parse(base64UrlDecode(parts[0]).toString('utf8'));
    payload = JSON.parse(base64UrlDecode(parts[1]).toString('utf8'));
  } catch {
    return null;
  }

  if (header.alg !== 'RS256') return null;

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
  if (typeof payload.iat === 'number' && payload.iat > nowSec + 60) return null;

  const expectedIssuer = `https://cognito-idp.${region}.amazonaws.com/${userPoolId}`;
  if (payload.iss !== expectedIssuer) return null;
  if (payload.token_use !== 'access') return null;
  if (payload.client_id !== clientId) return null;

  let jwks;
  try {
    jwks = await getJwks(region, userPoolId);
  } catch (e) {
    console.error('Failed to fetch Cognito JWKS:', e.message);
    return null;
  }

  const jwk = (jwks.keys || []).find((k) => k.kid === header.kid);
  if (!jwk) return null;

  let publicKey;
  try {
    publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  } catch {
    return null;
  }

  const signingInput = Buffer.from(`${parts[0]}.${parts[1]}`);
  const signature = base64UrlDecode(parts[2]);

  let isValid = false;
  try {
    isValid = crypto.verify('RSA-SHA256', signingInput, publicKey, signature);
  } catch {
    return null;
  }
  if (!isValid) return null;

  return payload;
}

module.exports = { verifyCognitoAccessToken };
