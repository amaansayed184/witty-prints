const { CognitoIdentityProviderClient, SignUpCommand, InitiateAuthCommand, GetUserCommand, AdminConfirmSignUpCommand, AdminCreateUserCommand, AdminSetUserPasswordCommand, ChangePasswordCommand } = require('@aws-sdk/client-cognito-identity-provider');
const { getItem, putItem, updateItem, MAIN_TABLE } = require('./query');
const { requireAdmin, getUserId } = require('./authz');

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
