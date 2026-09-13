const { CognitoIdentityProviderClient, SignUpCommand, InitiateAuthCommand, GetUserCommand, AdminGetUserCommand, AdminConfirmSignUpCommand, AdminCreateUserCommand, AdminSetUserPasswordCommand, ChangePasswordCommand } = require('@aws-sdk/client-cognito-identity-provider');
const crypto = require('crypto');
const { getItem, putItem, updateItem, deleteItem, MAIN_TABLE } = require('./query');
const { requireAdmin, getUserId } = require('./authz');
const { sendOtpEmail } = require('./email');

const cognito = new CognitoIdentityProviderClient({ region: process.env.AWS_REGION });
const USER_POOL_ID = process.env.USER_POOL_ID;
const CLIENT_ID = process.env.USER_POOL_CLIENT_ID;

const { resolveOrigin } = require('./cors');

let headers = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': process.env.SITE_URL,
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  'Access-Control-Allow-Methods': 'POST,OPTIONS',
};

const respond = (statusCode, body) => ({
  statusCode,
  headers,
  body: JSON.stringify(body),
});

exports.handler = async (event) => {
  headers = { ...headers, 'Access-Control-Allow-Origin': resolveOrigin(event) };
  if (event.httpMethod === 'OPTIONS') return respond(200, {});

  const body = JSON.parse(event.body || '{}');
  const { action } = body;

  try {
    switch (action) {
      case 'register': return await handleRegister(body);
      case 'login': return await handleLogin(body);
      case 'request-otp': return await handleRequestOtp(body);
      case 'verify-otp': return await handleVerifyOtp(body);
      case 'refresh': return await handleRefresh(body);
      case 'forgot-password': return await handleForgotPassword(body);
      case 'confirm-register': return await handleConfirmRegister(body);
      case 'change-password': return await handleChangePassword(event, body);
      case 'admin-create-user': {
        // Only an already-authenticated admin may create another admin/staff
        // account — this used to be reachable by anyone, with an
        // attacker-controlled role field. See SECURITY.md finding #3.
        const admin = await requireAdmin(event);
        if (admin.error) return respond(admin.error, { error: admin.message });
        return await handleAdminCreateUser(body);
      }
      default:
        return respond(400, { error: 'Invalid action' });
    }
  } catch (err) {
    console.error('Auth Error:', err);
    const message = err.message || 'Authentication failed';
    return respond(400, { error: message });
  }
};

async function handleRegister({ email, password, name, phone }) {
  // Register with Cognito
  const command = new SignUpCommand({
    ClientId: CLIENT_ID,
    Username: email,
    Password: password,
    UserAttributes: [
      { Name: 'email', Value: email },
      { Name: 'name', Value: name },
      ...(phone ? [{ Name: 'phone_number', Value: phone }] : []),
    ],
  });

  const result = await cognito.send(command);

  // Auto-confirm the user so they don't need email verification
  try {
    const confirmCommand = new AdminConfirmSignUpCommand({
      UserPoolId: USER_POOL_ID,
      Username: email,
    });
    await cognito.send(confirmCommand);
  } catch (confirmErr) {
    console.warn('Auto-confirm warning (may already be confirmed):', confirmErr.message);
  }

  // Create user profile in DynamoDB
  if (result.UserSub) {
    await putItem(MAIN_TABLE, {
      PK: `USER#${result.UserSub}`,
      SK: 'PROFILE',
      entityType: 'USER',
      GSI1PK: 'TYPE#USER',
      GSI1SK: `USER#${result.UserSub}`,
      userId: result.UserSub,
      email,
      name,
      phone: phone || null,
      role: 'user',
      createdAt: new Date().toISOString(),
    });
  }

  // Auto-login: initiate auth to get tokens
  try {
    const authCommand = new InitiateAuthCommand({
      AuthFlow: 'USER_PASSWORD_AUTH',
      ClientId: CLIENT_ID,
      AuthParameters: {
        USERNAME: email,
        PASSWORD: password,
      },
    });
    const authResult = await cognito.send(authCommand);

    // Fetch user profile
    let profile = null;
    try {
      const userCommand = new GetUserCommand({
        AccessToken: authResult.AuthenticationResult.AccessToken,
      });
      const userResult = await cognito.send(userCommand);
      const userId = userResult.Username;
      profile = await getItem(MAIN_TABLE, { PK: `USER#${userId}`, SK: 'PROFILE' });
    } catch (e) {
      console.warn('Could not fetch profile after register:', e.message);
    }

    return respond(201, {
      message: 'Registration successful',
      userId: result.UserSub,
      autoConfirmed: true,
      tokens: {
        accessToken: authResult.AuthenticationResult.AccessToken,
        idToken: authResult.AuthenticationResult.IdToken,
        refreshToken: authResult.AuthenticationResult.RefreshToken,
        expiresIn: authResult.AuthenticationResult.ExpiresIn,
      },
      user: profile ? {
        userId: profile.userId,
        email: profile.email,
        name: profile.name,
        role: profile.role,
      } : {
        userId: result.UserSub,
        email,
        name,
        role: 'user',
      },
    });
  } catch (authErr) {
    // Auth failed after registration — still return success with userId
    console.warn('Auto-login failed after register:', authErr.message);
    return respond(201, {
      message: 'Registration successful',
      userId: result.UserSub,
      autoConfirmed: true,
      autoLoginFailed: true,
    });
  }
}

async function handleLogin({ email, password }) {
  try {
    // First attempt: try to authenticate normally
    const command = new InitiateAuthCommand({
      AuthFlow: 'USER_PASSWORD_AUTH',
      ClientId: CLIENT_ID,
      AuthParameters: {
        USERNAME: email,
        PASSWORD: password,
      },
    });

    const result = await cognito.send(command);

    // Get user profile from DynamoDB
    let profile = null;
    try {
      const userCommand = new GetUserCommand({
        AccessToken: result.AuthenticationResult.AccessToken,
      });
      const userResult = await cognito.send(userCommand);
      const userId = userResult.Username;
      profile = await getItem(MAIN_TABLE, { PK: `USER#${userId}`, SK: 'PROFILE' });

      // Awaited (not fire-and-forget) — Lambda gives no guarantee a
      // background promise completes after the handler returns its
      // response. A failed write here still shouldn't fail the login
      // itself, so it's wrapped in its own try/catch.
      try {
        await updateItem(MAIN_TABLE, { PK: `USER#${userId}`, SK: 'PROFILE' }, {
          lastLoginAt: new Date().toISOString(),
        });
      } catch (writeErr) {
        console.warn('Could not record lastLoginAt:', writeErr.message);
      }
    } catch (e) {
      console.warn('Could not fetch profile:', e.message);
    }

    return respond(200, {
      message: 'Login successful',
      tokens: {
        accessToken: result.AuthenticationResult.AccessToken,
        idToken: result.AuthenticationResult.IdToken,
        refreshToken: result.AuthenticationResult.RefreshToken,
        expiresIn: result.AuthenticationResult.ExpiresIn,
      },
      user: profile ? {
        userId: profile.userId,
        email: profile.email,
        name: profile.name,
        role: profile.role,
      } : null,
    });
  } catch (err) {
    // If user is not confirmed, auto-confirm and retry login
    if (err.name === 'UserNotConfirmedException' || err.message?.includes('User is not confirmed')) {
      console.warn('User not confirmed — auto-confirming:', email);
      try {
        const confirmCommand = new AdminConfirmSignUpCommand({
          UserPoolId: USER_POOL_ID,
          Username: email,
        });
        await cognito.send(confirmCommand);
        
        // Retry login after confirmation
        return await handleLogin({ email, password });
      } catch (confirmErr) {
        console.error('Auto-confirm failed:', confirmErr.message);
        throw confirmErr;
      }
    }
    
    // Re-throw all other errors
    throw err;
  }
}

// ═══════════════════════════════════════════════════════════════
// EMAIL OTP LOGIN — alongside password login, not a replacement.
// Cognito has no native "email + OTP, no password" first factor enabled on
// this pool, and adding one means either a custom-auth Lambda challenge
// (three new Lambda triggers wired into the User Pool) or this simpler,
// equally secure pattern: verify the code ourselves against DynamoDB, then
// mint real Cognito tokens the exact same way handleAdminCreateUser already
// does for admin-created accounts — AdminSetUserPassword with a random
// internal password only this Lambda ever sees, immediately followed by a
// normal InitiateAuthCommand with that password. Zero new Cognito/CDK
// infrastructure: every API call here (AdminCreateUser, AdminSetUserPassword,
// USER_PASSWORD_AUTH) is already enabled and already used elsewhere in this
// file.
// ═══════════════════════════════════════════════════════════════

const OTP_TTL_MINUTES = 5;
const OTP_MAX_ATTEMPTS = 5;
const OTP_REQUEST_COOLDOWN_SECONDS = 60;

function hashOtpCode(code) {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
}

async function handleRequestOtp({ email }) {
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return respond(400, { error: 'Please enter a valid email address.' });
  }
  const normalizedEmail = email.trim().toLowerCase();

  // Same response either way an account already exists or not — account
  // creation happens transparently at verify time, not here, so this
  // can't be used to enumerate registered emails.
  const existing = await getItem(MAIN_TABLE, { PK: `OTP#${normalizedEmail}`, SK: 'META' });
  if (existing?.lastRequestedAt) {
    const secondsSince = (Date.now() - new Date(existing.lastRequestedAt).getTime()) / 1000;
    if (secondsSince < OTP_REQUEST_COOLDOWN_SECONDS) {
      return respond(429, { error: `Please wait ${Math.ceil(OTP_REQUEST_COOLDOWN_SECONDS - secondsSince)}s before requesting another code.` });
    }
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const now = Date.now();

  await putItem(MAIN_TABLE, {
    PK: `OTP#${normalizedEmail}`, SK: 'META', entityType: 'OTP',
    email: normalizedEmail,
    codeHash: hashOtpCode(code),
    expiresAt: new Date(now + OTP_TTL_MINUTES * 60 * 1000).toISOString(),
    attempts: 0,
    lastRequestedAt: new Date(now).toISOString(),
    // DynamoDB TTL auto-cleanup — a bit past expiresAt so the expiry check
    // above always gets to run and return the friendly error first.
    ttl: Math.floor(now / 1000) + 15 * 60,
  });

  // Not fire-and-forget — a failed send here means the customer is about
  // to wait for a code that will never arrive, so they need to know now.
  // Caught and rethrown with a clean message: the raw SES/SDK error (e.g.
  // an AccessDeniedException while sandboxed) includes the AWS account ID
  // and internal IAM role ARN, which the top-level handler in this file
  // otherwise forwards verbatim as the response body — fine for a genuine
  // validation message, not fine for leaking infra details to the client.
  try {
    await sendOtpEmail(normalizedEmail, code);
  } catch (err) {
    console.error('OTP email send failed:', err);
    throw new Error("Couldn't send the verification code. Please try again in a moment.");
  }

  return respond(200, { message: 'Verification code sent.' });
}

async function handleVerifyOtp({ email, code }) {
  if (!email || !code) return respond(400, { error: 'Email and code are required.' });
  const normalizedEmail = email.trim().toLowerCase();

  const record = await getItem(MAIN_TABLE, { PK: `OTP#${normalizedEmail}`, SK: 'META' });
  if (!record) return respond(400, { error: 'No verification code found for this email. Please request a new one.' });

  if (new Date(record.expiresAt).getTime() < Date.now()) {
    await deleteItem(MAIN_TABLE, { PK: `OTP#${normalizedEmail}`, SK: 'META' });
    return respond(400, { error: 'This code has expired. Please request a new one.' });
  }

  if ((record.attempts || 0) >= OTP_MAX_ATTEMPTS) {
    await deleteItem(MAIN_TABLE, { PK: `OTP#${normalizedEmail}`, SK: 'META' });
    return respond(429, { error: 'Too many incorrect attempts. Please request a new code.' });
  }

  if (hashOtpCode(code) !== record.codeHash) {
    await updateItem(MAIN_TABLE, { PK: `OTP#${normalizedEmail}`, SK: 'META' }, { attempts: (record.attempts || 0) + 1 });
    return respond(400, { error: 'Incorrect code. Please try again.' });
  }

  // Correct — consume it immediately so it can never be replayed.
  await deleteItem(MAIN_TABLE, { PK: `OTP#${normalizedEmail}`, SK: 'META' });

  // The whole Cognito provisioning/token-mint sequence is wrapped in one
  // try/catch, same reasoning as sendOtpEmail's above: an uncaught
  // AWS SDK error here (e.g. an unexpected AccessDenied/throttling
  // exception) would otherwise reach the client verbatim via this file's
  // top-level handler, leaking the AWS account ID and IAM role ARN.
  let authResult, userId;
  try {
    let isNewUser = false;
    try {
      await cognito.send(new AdminGetUserCommand({ UserPoolId: USER_POOL_ID, Username: normalizedEmail }));
    } catch (err) {
      if (err.name !== 'UserNotFoundException') throw err;
      isNewUser = true;
    }

    // Random, internal-only — never returned to the client, never reused
    // across logins (rotated fresh every single OTP verification).
    const internalPassword = `Wp${crypto.randomBytes(16).toString('hex')}!A1`;

    if (isNewUser) {
      await cognito.send(new AdminCreateUserCommand({
        UserPoolId: USER_POOL_ID,
        Username: normalizedEmail,
        UserAttributes: [
          { Name: 'email', Value: normalizedEmail },
          { Name: 'email_verified', Value: 'true' },
        ],
        MessageAction: 'SUPPRESS',
        TemporaryPassword: internalPassword,
      }));
    }

    await cognito.send(new AdminSetUserPasswordCommand({
      UserPoolId: USER_POOL_ID,
      Username: normalizedEmail,
      Password: internalPassword,
      Permanent: true,
    }));

    authResult = await cognito.send(new InitiateAuthCommand({
      AuthFlow: 'USER_PASSWORD_AUTH',
      ClientId: CLIENT_ID,
      AuthParameters: { USERNAME: normalizedEmail, PASSWORD: internalPassword },
    }));

    const userResult = await cognito.send(new GetUserCommand({
      AccessToken: authResult.AuthenticationResult.AccessToken,
    }));
    userId = userResult.Username;
  } catch (err) {
    console.error('OTP verify - Cognito provisioning failed:', err);
    throw new Error('Something went wrong signing you in. Please try again.');
  }

  let profile = await getItem(MAIN_TABLE, { PK: `USER#${userId}`, SK: 'PROFILE' });
  if (!profile) {
    const name = normalizedEmail.split('@')[0];
    profile = {
      PK: `USER#${userId}`, SK: 'PROFILE', entityType: 'USER',
      GSI1PK: 'TYPE#USER', GSI1SK: `USER#${userId}`,
      userId, email: normalizedEmail, name, phone: null, role: 'user',
      createdAt: new Date().toISOString(),
    };
    await putItem(MAIN_TABLE, profile);
  } else {
    try {
      await updateItem(MAIN_TABLE, { PK: `USER#${userId}`, SK: 'PROFILE' }, { lastLoginAt: new Date().toISOString() });
    } catch (writeErr) {
      console.warn('Could not record lastLoginAt:', writeErr.message);
    }
  }

  return respond(200, {
    message: 'Login successful',
    tokens: {
      accessToken: authResult.AuthenticationResult.AccessToken,
      idToken: authResult.AuthenticationResult.IdToken,
      refreshToken: authResult.AuthenticationResult.RefreshToken,
      expiresIn: authResult.AuthenticationResult.ExpiresIn,
    },
    user: {
      userId: profile.userId,
      email: profile.email,
      name: profile.name,
      role: profile.role,
    },
  });
}

async function handleChangePassword(event, { currentPassword, newPassword }) {
  const authHeader = event.headers?.authorization || event.headers?.Authorization || '';
  if (!authHeader.toLowerCase().startsWith('bearer ')) {
    return respond(401, { error: 'Authentication required' });
  }
  const accessToken = authHeader.slice(7).trim();

  // Verify the token is a real, unexpired Cognito token before using it —
  // same discipline as every other authenticated handler, even though
  // ChangePasswordCommand would itself reject a bad token.
  const userId = await getUserId(event);
  if (!userId) return respond(401, { error: 'Authentication required' });

  if (!currentPassword || !newPassword) {
    return respond(400, { error: 'Current and new password are required.' });
  }

  const command = new ChangePasswordCommand({
    AccessToken: accessToken,
    PreviousPassword: currentPassword,
    ProposedPassword: newPassword,
  });
  await cognito.send(command);

  return respond(200, { message: 'Password changed successfully' });
}

async function handleRefresh({ refreshToken }) {
  const command = new InitiateAuthCommand({
    AuthFlow: 'REFRESH_TOKEN_AUTH',
    ClientId: CLIENT_ID,
    AuthParameters: {
      REFRESH_TOKEN: refreshToken,
    },
  });

  const result = await cognito.send(command);

  return respond(200, {
    tokens: {
      accessToken: result.AuthenticationResult.AccessToken,
      idToken: result.AuthenticationResult.IdToken,
      expiresIn: result.AuthenticationResult.ExpiresIn,
    },
  });
}

async function handleConfirmRegister({ email, code }) {
  const { ConfirmSignUpCommand } = require('@aws-sdk/client-cognito-identity-provider');
  const command = new ConfirmSignUpCommand({
    ClientId: CLIENT_ID,
    Username: email,
    ConfirmationCode: code,
  });

  await cognito.send(command);
  return respond(200, { message: 'Account verified successfully' });
}

async function handleForgotPassword({ email }) {
  const { ForgotPasswordCommand } = require('@aws-sdk/client-cognito-identity-provider');
  const command = new ForgotPasswordCommand({
    ClientId: CLIENT_ID,
    Username: email,
  });

  await cognito.send(command);
  return respond(200, { message: 'Password reset code sent to your email' });
}

async function handleAdminCreateUser({ email, name, role = 'user' }) {
  if (!['user', 'admin'].includes(role)) {
    return respond(400, { error: 'role must be "user" or "admin"' });
  }

  const tempPassword = `Wp${Math.random().toString(36).slice(-8)}!`;

  const command = new AdminCreateUserCommand({
    UserPoolId: USER_POOL_ID,
    Username: email,
    UserAttributes: [
      { Name: 'email', Value: email },
      { Name: 'name', Value: name },
      { Name: 'email_verified', Value: 'true' },
    ],
    TemporaryPassword: tempPassword,
  });

  const result = await cognito.send(command);

  // Set permanent password
  const setPasswordCommand = new AdminSetUserPasswordCommand({
    UserPoolId: USER_POOL_ID,
    Username: email,
    Password: tempPassword,
    Permanent: true,
  });
  await cognito.send(setPasswordCommand);

  // Create profile
  const userId = result.User.Username;
  await putItem(MAIN_TABLE, {
    PK: `USER#${userId}`,
    SK: 'PROFILE',
    entityType: 'USER',
    GSI1PK: 'TYPE#USER',
    GSI1SK: `USER#${userId}`,
    userId,
    email,
    name,
    role,
    createdAt: new Date().toISOString(),
  });

  return respond(201, {
    message: 'User created successfully',
    userId,
    temporaryPassword: tempPassword,
  });
}
