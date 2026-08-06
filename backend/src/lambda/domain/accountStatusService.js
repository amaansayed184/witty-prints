// Service layer — account activation/blocking. Actually revokes sign-in
// via Cognito (AdminDisableUser), not just a cosmetic status badge; the
// profile record's `status` field is a mirror for fast list rendering.
const { CognitoIdentityProviderClient, AdminEnableUserCommand, AdminDisableUserCommand } = require('@aws-sdk/client-cognito-identity-provider');
const { getItem, updateItem, MAIN_TABLE } = require('../query');

const cognito = new CognitoIdentityProviderClient({ region: process.env.AWS_REGION });
const USER_POOL_ID = process.env.USER_POOL_ID;

function badRequest(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

function notFound(message) {
  const err = new Error(message);
  err.statusCode = 404;
  return err;
}

async function setStatus(userId, status) {
  if (status !== 'active' && status !== 'blocked') {
    throw badRequest('Status must be "active" or "blocked".');
  }

  const profile = await getItem(MAIN_TABLE, { PK: `USER#${userId}`, SK: 'PROFILE' });
  if (!profile) throw notFound('User not found');

  // Cognito's admin-* Username parameter accepts a configured sign-in
  // alias (email, here) — same pattern already proven working elsewhere
  // in this codebase (handleAdminCreateUser, handleRegister's auto-confirm).
  const command = status === 'blocked'
    ? new AdminDisableUserCommand({ UserPoolId: USER_POOL_ID, Username: profile.email })
    : new AdminEnableUserCommand({ UserPoolId: USER_POOL_ID, Username: profile.email });
  await cognito.send(command);

  await updateItem(MAIN_TABLE, { PK: `USER#${userId}`, SK: 'PROFILE' }, {
    status, updatedAt: new Date().toISOString(),
  });
}

module.exports = { setStatus };
