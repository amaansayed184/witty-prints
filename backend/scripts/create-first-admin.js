#!/usr/bin/env node
/**
 * create-first-admin.js
 *
 * Bootstraps the very first admin account, outside the public API.
 *
 * Why this exists: as of the A.3 security fix, the `admin-create-user` API
 * action requires an already-authenticated admin caller (see SECURITY.md
 * finding #3 and auth.js). That's correct, but it means there's no way to
 * create the *first* admin through the API — someone has to exist already.
 * This script does the same two steps `handleAdminCreateUser` does
 * (Cognito AdminCreateUser + a DynamoDB profile row with role: 'admin'),
 * run locally with your own AWS credentials, never over the network.
 *
 * Usage:
 *   aws configure                     # or --profile <name> below
 *   USER_POOL_ID=ap-south-1_xxxxxxxxx node scripts/create-first-admin.js \
 *     --email admin@wittyprints.in --name "Admin"
 *
 * Options:
 *   --email <email>       required
 *   --name <name>         required
 *   --password <pass>     optional — auto-generated and printed if omitted
 *   --user-pool-id <id>   optional — overrides USER_POOL_ID env var
 *   --region <region>     optional — defaults to AWS_REGION env var or ap-south-1
 */

const {
  CognitoIdentityProviderClient,
  AdminCreateUserCommand,
  AdminSetUserPasswordCommand,
  AdminGetUserCommand,
} = require('@aws-sdk/client-cognito-identity-provider');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, PutCommand } = require('@aws-sdk/lib-dynamodb');

function arg(name, fallback = null) {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 ? process.argv[i + 1] : fallback;
}

const REGION = arg('region', process.env.AWS_REGION || 'ap-south-1');
const USER_POOL_ID = arg('user-pool-id', process.env.USER_POOL_ID);
const EMAIL = arg('email');
const NAME = arg('name');
const PASSWORD = arg('password') || `Wp${Math.random().toString(36).slice(-8)}!A1`;
const TABLE = process.env.MAIN_TABLE || 'wittyprints-main';

async function main() {
  if (!USER_POOL_ID) {
    console.error('Missing USER_POOL_ID. Pass --user-pool-id <id> or set the USER_POOL_ID env var.');
    console.error('Find it in the CDK stack outputs (UserPoolId) or the Cognito console.');
    process.exit(1);
  }
  if (!EMAIL || !NAME) {
    console.error('Usage: node scripts/create-first-admin.js --email <email> --name <name> [--password <pass>]');
    process.exit(1);
  }

  const cognito = new CognitoIdentityProviderClient({ region: REGION });
  const client = new DynamoDBClient({ region: REGION });
  const doc = DynamoDBDocumentClient.from(client);

  console.log(`Creating admin user ${EMAIL} in user pool ${USER_POOL_ID} (${REGION})...`);

  let userId;
  try {
    const result = await cognito.send(new AdminCreateUserCommand({
      UserPoolId: USER_POOL_ID,
      Username: EMAIL,
      UserAttributes: [
        { Name: 'email', Value: EMAIL },
        { Name: 'name', Value: NAME },
        { Name: 'email_verified', Value: 'true' },
      ],
      TemporaryPassword: PASSWORD,
      MessageAction: 'SUPPRESS',
    }));
    userId = result.User.Username;
  } catch (err) {
    if (err.name === 'UsernameExistsException') {
      console.log('Cognito user already exists — fetching their sub to (re)write the admin profile.');
      const existing = await cognito.send(new AdminGetUserCommand({ UserPoolId: USER_POOL_ID, Username: EMAIL }));
      userId = existing.Username;
    } else {
      throw err;
    }
  }

  await cognito.send(new AdminSetUserPasswordCommand({
    UserPoolId: USER_POOL_ID,
    Username: EMAIL,
    Password: PASSWORD,
    Permanent: true,
  }));

  await doc.send(new PutCommand({
    TableName: TABLE,
    Item: {
      PK: `USER#${userId}`,
      SK: 'PROFILE',
      entityType: 'USER',
      GSI1PK: 'TYPE#USER',
      GSI1SK: `USER#${userId}`,
      userId,
      email: EMAIL,
      name: NAME,
      role: 'admin',
      createdAt: new Date().toISOString(),
    },
  }));

  console.log('\nDone.');
  console.log(`  userId:   ${userId}`);
  console.log(`  email:    ${EMAIL}`);
  console.log(`  password: ${PASSWORD}`);
  console.log('\nLog in at /admin/login with these credentials, then use the admin-create-user');
  console.log('API action (now that you have a real admin token) for any further admin accounts.');
}

main().catch((err) => {
  console.error('Failed:', err.message);
  process.exit(1);
});
