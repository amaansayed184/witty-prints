const { getItem, MAIN_TABLE } = require('./query');
const { verifyCognitoAccessToken } = require('./verifyJwt');

/**
 * Resolves the verified Cognito userId (sub) from a request's Bearer access
 * token. Returns null if there is no token, or it fails verification — never
 * a client-supplied value. Shared by every handler that needs identity.
 */
async function getUserId(event) {
  const authHeader = event.headers?.authorization || event.headers?.Authorization || '';
  if (!authHeader.toLowerCase().startsWith('bearer ')) return null;

  const token = authHeader.slice(7).trim();
  const payload = await verifyCognitoAccessToken(token);
  return payload?.sub || null;
}

/**
 * Resolves the verified userId AND confirms an admin role, read from our own
 * DynamoDB profile record — never from a JWT claim. Cognito access tokens
 * (what the frontend sends) don't carry custom attributes at all, and even
 * the ID token's custom:role attribute is user-mutable, so the DB record is
 * the only value trusted for authorization here.
 *
 * Returns { userId } on success, or { error: <status>, message } on failure —
 * callers should check `.error` and respond with it directly.
 */
async function requireAdmin(event) {
  const userId = await getUserId(event);
  if (!userId) return { error: 401, message: 'Authentication required' };

  const profile = await getItem(MAIN_TABLE, { PK: `USER#${userId}`, SK: 'PROFILE' });
  if (!profile || profile.role !== 'admin') {
    return { error: 403, message: 'Admin access required' };
  }

  return { userId };
}

module.exports = { getUserId, requireAdmin };
