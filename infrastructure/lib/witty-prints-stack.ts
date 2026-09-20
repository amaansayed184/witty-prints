import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as lambdaEventSources from 'aws-cdk-lib/aws-lambda-event-sources';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import * as cr from 'aws-cdk-lib/custom-resources';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import * as ses from 'aws-cdk-lib/aws-ses';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as cloudwatchActions from 'aws-cdk-lib/aws-cloudwatch-actions';
import { Construct } from 'constructs';
import * as path from 'path';

export interface WittyPrintsStackProps extends cdk.StackProps {
  // Issued in us-east-1 by CertificateStack (bin/app.ts) — CloudFront requires
  // this regardless of which region this stack itself runs in. Optional so
  // the stack still deploys standalone (e.g. before the cert exists yet).
  certificate?: acm.ICertificate;
}

export class WittyPrintsStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: WittyPrintsStackProps) {
    super(scope, id, props);

    // ═══════════════════════════════════════════════════════════════
    // 1. S3 BUCKETS
    // ═══════════════════════════════════════════════════════════════

    // Product images bucket (public read for direct S3 URLs). CORS is set
    // below (search "BucketCorsSetter") once the real frontend origin is
    // known — GET stays open to any origin (these are public product
    // images, meant to be embeddable anywhere), but PUT/POST (the upload
    // path) needs to be restricted to the actual frontend origin, not '*'.
    const imagesBucket = new s3.Bucket(this, 'ProductImages', {
      bucketName: `wittyprints-images-${this.account}`,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ACLS,
      publicReadAccess: true,
      encryption: s3.BucketEncryption.S3_MANAGED,
      lifecycleRules: [
        {
          transitions: [
            {
              storageClass: s3.StorageClass.INFREQUENT_ACCESS,
              transitionAfter: cdk.Duration.days(90),
            },
          ],
        },
      ],
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // Customer-uploaded personalization photos (the "upload a photo" field
    // on a product page). Deliberately a SEPARATE, fully private bucket from
    // imagesBucket above — these are photos of customers' own children, not
    // product catalog images, and imagesBucket is public-read by design.
    // Access is exclusively via short-lived presigned URLs generated
    // server-side (see api.js handleGetPhotoUploadUrl/handleGetPhotoViewUrl)
    // — no public read, no website hosting, no CDN origin.
    const customerUploadsBucket = new s3.Bucket(this, 'CustomerUploads', {
      bucketName: `wittyprints-customer-uploads-${this.account}`,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      // CORS (PUT only, scoped to the real frontend origin) is set further
      // down alongside ProductImages's, once siteUrlValue is known — same
      // ordering constraint as that bucket, see the BucketCorsSetter comment.
      lifecycleRules: [
        // Personalization photos are only needed to fulfill the order they
        // were submitted for — no reason to retain them indefinitely.
        { expiration: cdk.Duration.days(180) },
      ],
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // ═══════════════════════════════════════════════════════════════
    // 1B. CLOUDFRONT — TEMPORARILY DISABLED, see note below
    // ═══════════════════════════════════════════════════════════════
    // `cdk deploy` failed creating the Distribution both on 2026-07-25 and
    // again on 2026-08-07 (the second attempt was made believing a fixed
    // circular-dependency bug was the only remaining blocker — it wasn't):
    // "Your account must be verified before you can add new CloudFront
    // resources. To verify your account, please contact AWS Support."
    // CloudFormation rolled back cleanly both times — nothing else was
    // affected. This is a real AWS-account-verification gate, not a retry-
    // able error and not a code issue. It needs an AWS Support ticket.
    //
    // Flip this back to true once the account is verified and redeploy —
    // everything below (site bucket lockdown, origins, behaviors, SPA
    // fallback, cache policies, and the AwsCustomResource CORS workaround
    // for the images-bucket circular dependency) is already fully written
    // and was verified via `cdk synth` and a real changeset diff before
    // both attempts; nothing else needs to change.
    const CLOUDFRONT_ENABLED = true;

    // Frontend static site bucket. When CloudFront is enabled it's served
    // exclusively through the distribution below (BLOCK_ALL, no direct
    // access) — S3 website-hosting mode is HTTP-only by AWS design, which
    // is the whole reason this bucket needs a CDN in front of it. Until
    // CloudFront is unblocked, it falls back to the pre-A.8 configuration
    // (public website hosting) so the site keeps serving, over HTTP, in
    // the meantime.
    const siteBucket = new s3.Bucket(this, 'SiteBucket', CLOUDFRONT_ENABLED ? {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    } : {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ACLS,
      publicReadAccess: true,
      encryption: s3.BucketEncryption.S3_MANAGED,
      websiteIndexDocument: 'index.html',
      websiteErrorDocument: 'index.html',
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    let distribution: cloudfront.Distribution | undefined;

    if (CLOUDFRONT_ENABLED) {
      // Fronts both the site bucket (default behavior) and the images bucket
      // (/products/*, /uploads/* — the two prefixes this app actually
      // generates uploads under, see imageUpload.js and A.5's delete
      // allowlist). Launches on CloudFront's default *.cloudfront.net HTTPS
      // domain — a custom domain is a separate, non-blocking follow-up (D.3)
      // once DNS access is available; nothing here depends on it.
      //
      // The images bucket deliberately keeps its existing public-read access
      // alongside this — locking it to CloudFront-only would require
      // rewriting every already-seeded product's stored image URL, which is
      // out of scope for this fix. New uploads should use IMAGES_CDN (now the
      // CloudFront domain) going forward; old direct-S3 URLs keep working
      // unchanged since the bucket is still public. Fully migrating to
      // CloudFront-only access is a reasonable post-launch hardening item.
      const siteOrigin = new origins.S3Origin(siteBucket);
      const imagesOrigin = new origins.S3Origin(imagesBucket);

      distribution = new cloudfront.Distribution(this, 'Distribution', {
        defaultBehavior: {
          origin: siteOrigin,
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
        },
        additionalBehaviors: {
          '/products/*': {
            origin: imagesOrigin,
            viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
            cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
            allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
          },
          '/uploads/*': {
            origin: imagesOrigin,
            viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
            cachePolicy: new cloudfront.CachePolicy(this, 'UploadsCachePolicy', {
              defaultTtl: cdk.Duration.hours(1),
              maxTtl: cdk.Duration.hours(24),
              minTtl: cdk.Duration.seconds(0),
            }),
            allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
          },
        },
        defaultRootObject: 'index.html',
        errorResponses: [
          // SPA fallback — a plain (non-website-hosting) S3 origin returns 403
          // for a missing key, and any client-side route (e.g. /my-account)
          // isn't a real object in the bucket, so both need to resolve to
          // index.html for React Router to take over.
          { httpStatus: 403, responsePagePath: '/index.html', responseHttpStatus: 200, ttl: cdk.Duration.minutes(5) },
          { httpStatus: 404, responsePagePath: '/index.html', responseHttpStatus: 200, ttl: cdk.Duration.minutes(5) },
        ],
        // Custom-domain aliases only when a certificate is actually attached —
        // adding domainNames without one would break the distribution
        // (CloudFront requires a matching cert for any alternate domain name).
        ...(props?.certificate ? {
          domainNames: ['wittyprints.in', '*.wittyprints.in'],
          certificate: props.certificate,
        } : {}),
        httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
        minimumProtocolVersion: cloudfront.SecurityPolicyProtocol.TLS_V1_2_2021,
        priceClass: cloudfront.PriceClass.PRICE_CLASS_200, // edge locations in India + Asia
      });
    }

    // IMAGES_CDN is always a bare domain (no protocol) — imageUpload.js
    // prepends "https://" itself. Using the bucket's own domain here is
    // genuinely fine even with CloudFront disabled: S3's REST endpoint
    // supports HTTPS natively (unlike the *website-hosting* endpoint used
    // for the site bucket, which is HTTP-only — that's the part CloudFront
    // actually fixes).
    const imagesCdnDomain = CLOUDFRONT_ENABLED && distribution
      ? distribution.distributionDomainName
      : imagesBucket.bucketDomainName;
    const siteUrlValue = CLOUDFRONT_ENABLED && distribution
      ? `https://${distribution.distributionDomainName}`
      : siteBucket.bucketWebsiteUrl;

    // Every hostname a real browser request might arrive from. SITE_URL stays
    // the single "primary" value (used anywhere the code needs one canonical
    // URL, e.g. sitemap/email links); ALLOWED_ORIGINS is the full CORS
    // allow-list (see cors.js) — includes the test subdomain and the eventual
    // production apex/www ahead of time so DNS cutover later needs no
    // redeploy, only once a certificate covering them actually exists.
    const allowedOrigins = [
      siteUrlValue,
      ...(props?.certificate ? [
        'https://testfestival.wittyprints.in',
        'https://wittyprints.in',
        'https://www.wittyprints.in',
        // The real cutover target — festival.wittyprints.in is the domain
        // actually being switched from the old WordPress host to this
        // platform (wittyprints.in itself is a separate, unrelated site —
        // see ARCHITECTURE.md/DeploymentArchitecture.md §2a).
        'https://festival.wittyprints.in',
        'https://www.festival.wittyprints.in',
      ] : []),
    ].join(',');

    // Now that the real frontend origin is known, set the images bucket's
    // CORS rules for real (deferred from its construction above, since it
    // needs siteUrlValue — which, when CloudFront is enabled, needs the
    // Distribution, which needs this very bucket as an origin first).
    // GET stays world-open (public product images); PUT/POST (uploads)
    // are scoped to the actual frontend origin instead of '*'.
    //
    // Set via a Custom Resource (an imperative putBucketCors call made
    // after both resources exist) rather than a static bucket property.
    // A static property here creates a genuine circular CloudFormation
    // dependency when CloudFront is on: this CORS rule needs the
    // Distribution's domain name, but the Distribution needs these buckets
    // as origins — declaring it as a plain resource property forces both
    // "Distribution first" and "bucket first" simultaneously, which
    // CloudFormation can't resolve (confirmed via a real `cdk deploy`
    // circular-dependency error, not a hypothetical). Doing it as a
    // post-creation imperative call breaks the cycle: the custom resource
    // depends on the Distribution, but the Distribution never has to
    // depend back on it.
    const imagesBucketCorsSetter = new cr.AwsCustomResource(this, 'BucketCorsSetter', {
      onCreate: {
        service: 'S3',
        action: 'putBucketCors',
        parameters: {
          Bucket: imagesBucket.bucketName,
          CORSConfiguration: {
            CORSRules: [
              { AllowedMethods: ['GET'], AllowedOrigins: ['*'], AllowedHeaders: ['*'] },
              { AllowedMethods: ['PUT', 'POST'], AllowedOrigins: allowedOrigins.split(','), AllowedHeaders: ['*'] },
            ],
          },
        },
        physicalResourceId: cr.PhysicalResourceId.of(`${imagesBucket.bucketName}-cors`),
      },
      onUpdate: {
        service: 'S3',
        action: 'putBucketCors',
        parameters: {
          Bucket: imagesBucket.bucketName,
          CORSConfiguration: {
            CORSRules: [
              { AllowedMethods: ['GET'], AllowedOrigins: ['*'], AllowedHeaders: ['*'] },
              { AllowedMethods: ['PUT', 'POST'], AllowedOrigins: allowedOrigins.split(','), AllowedHeaders: ['*'] },
            ],
          },
        },
        physicalResourceId: cr.PhysicalResourceId.of(`${imagesBucket.bucketName}-cors`),
      },
      policy: cr.AwsCustomResourcePolicy.fromStatements([
        new iam.PolicyStatement({ actions: ['s3:PutBucketCORS'], resources: [imagesBucket.bucketArn] }),
      ]),
    });

    // Customer uploads bucket: PUT only (uploads), scoped to the real
    // frontend origin — no GET rule at all, since reads only ever happen
    // server-side (presigned GET generated by the API, not a browser CORS
    // request against the bucket directly). Same circular-dependency reason
    // as ProductImages above for using a Custom Resource here too.
    const customerUploadsCorsSetter = new cr.AwsCustomResource(this, 'CustomerUploadsCorsSetter', {
      onCreate: {
        service: 'S3',
        action: 'putBucketCors',
        parameters: {
          Bucket: customerUploadsBucket.bucketName,
          CORSConfiguration: {
            CORSRules: [
              { AllowedMethods: ['PUT'], AllowedOrigins: allowedOrigins.split(','), AllowedHeaders: ['*'] },
            ],
          },
        },
        physicalResourceId: cr.PhysicalResourceId.of(`${customerUploadsBucket.bucketName}-cors`),
      },
      onUpdate: {
        service: 'S3',
        action: 'putBucketCors',
        parameters: {
          Bucket: customerUploadsBucket.bucketName,
          CORSConfiguration: {
            CORSRules: [
              { AllowedMethods: ['PUT'], AllowedOrigins: allowedOrigins.split(','), AllowedHeaders: ['*'] },
            ],
          },
        },
        physicalResourceId: cr.PhysicalResourceId.of(`${customerUploadsBucket.bucketName}-cors`),
      },
      policy: cr.AwsCustomResourcePolicy.fromStatements([
        new iam.PolicyStatement({ actions: ['s3:PutBucketCORS'], resources: [customerUploadsBucket.bucketArn] }),
      ]),
    });

    if (distribution) {
      imagesBucketCorsSetter.node.addDependency(distribution);
      customerUploadsCorsSetter.node.addDependency(distribution);
    }

    // ═══════════════════════════════════════════════════════════════
    // 2. COGNITO (Authentication)
    // ═══════════════════════════════════════════════════════════════

    const userPool = new cognito.UserPool(this, 'UserPool', {
      userPoolName: 'wittyprints-users',
      selfSignUpEnabled: true,
      signInAliases: {
        email: true,
        phone: false,
      },
      standardAttributes: {
        fullname: { required: true, mutable: true },
        email: { required: true, mutable: true },
        phoneNumber: { required: false, mutable: true },
      },
      customAttributes: {
        role: new cognito.StringAttribute({ mutable: true }), // 'admin' | 'user'
      },
      passwordPolicy: {
        minLength: 8,
        requireLowercase: true,
        requireUppercase: true,
        requireDigits: true,
      },
      accountRecovery: cognito.AccountRecovery.EMAIL_AND_PHONE_WITHOUT_MFA,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // Admin user pool client
    const userPoolClient = new cognito.UserPoolClient(this, 'UserPoolClient', {
      userPool,
      authFlows: {
        userPassword: true,
        userSrp: true,
      },
      oAuth: {
        flows: { authorizationCodeGrant: true },
        scopes: [cognito.OAuthScope.OPENID, cognito.OAuthScope.PROFILE],
      },
    });

    // Identity Pool for authenticated/guest access
    const identityPool = new cognito.CfnIdentityPool(this, 'IdentityPool', {
      allowUnauthenticatedIdentities: false,
      cognitoIdentityProviders: [
        {
          clientId: userPoolClient.userPoolClientId,
          providerName: userPool.userPoolProviderName,
        },
      ],
    });

    // Authenticated role (can access DynamoDB, S3)
    const authenticatedRole = new iam.Role(this, 'AuthenticatedRole', {
      assumedBy: new iam.FederatedPrincipal(
        'cognito-identity.amazonaws.com',
        {
          StringEquals: {
            'cognito-identity.amazonaws.com:aud': identityPool.ref,
          },
          'ForAnyValue:StringLike': {
            'cognito-identity.amazonaws.com:amr': 'authenticated',
          },
        },
        'sts:AssumeRoleWithWebIdentity'
      ),
    });

    new cognito.CfnIdentityPoolRoleAttachment(this, 'IdentityPoolRoleAttachment', {
      identityPoolId: identityPool.ref,
      roles: {
        authenticated: authenticatedRole.roleArn,
      },
    });

    // ═══════════════════════════════════════════════════════════════
    // 3. DYNAMODB TABLES (Single-Table + Supporting)
    // ═══════════════════════════════════════════════════════════════

    // Main single-table design for products, users, orders
    const mainTable = new dynamodb.Table(this, 'MainTable', {
      tableName: 'wittyprints-main',
      partitionKey: { name: 'PK', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'SK', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      // This table holds orders, users, and payment-linked records — it
      // must survive a stack replacement/deletion and be recoverable from
      // an accidental write, not just re-creatable from nothing.
      removalPolicy: cdk.RemovalPolicy.RETAIN,
      pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true },
    });

    // GSI-1: Query by category/festival/type
    mainTable.addGlobalSecondaryIndex({
      indexName: 'GSI1',
      partitionKey: { name: 'GSI1PK', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'GSI1SK', type: dynamodb.AttributeType.STRING },
    });

    // GSI-2: Query by slug, status, etc.
    mainTable.addGlobalSecondaryIndex({
      indexName: 'GSI2',
      partitionKey: { name: 'GSI2PK', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'GSI2SK', type: dynamodb.AttributeType.STRING },
    });

    // GSI-3: Query orders by user
    mainTable.addGlobalSecondaryIndex({
      indexName: 'GSI3',
      partitionKey: { name: 'GSI3PK', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'GSI3SK', type: dynamodb.AttributeType.STRING },
    });

    // Cart table (separate for TTL support)
    const cartTable = new dynamodb.Table(this, 'CartTable', {
      tableName: 'wittyprints-carts',
      partitionKey: { name: 'PK', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'SK', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: 'ttl',
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Sessions/rate-limit table
    const sessionsTable = new dynamodb.Table(this, 'SessionsTable', {
      tableName: 'wittyprints-sessions',
      partitionKey: { name: 'PK', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: 'ttl',
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // ═══════════════════════════════════════════════════════════════
    // 4. SQS QUEUES (Background processing)
    // ═══════════════════════════════════════════════════════════════

    const bulkUploadQueue = new sqs.Queue(this, 'BulkUploadQueue', {
      queueName: 'wittyprints-bulk-upload',
      visibilityTimeout: cdk.Duration.seconds(300),
      retentionPeriod: cdk.Duration.days(1),
    });

    const orderProcessingQueue = new sqs.Queue(this, 'OrderProcessingQueue', {
      queueName: 'wittyprints-order-processing',
      visibilityTimeout: cdk.Duration.seconds(60),
      retentionPeriod: cdk.Duration.days(3),
    });

    // ═══════════════════════════════════════════════════════════════
    // 5. LAMBDA FUNCTIONS
    // ═══════════════════════════════════════════════════════════════

    // SSM parameter *names* holding the Razorpay credentials — never the
    // values themselves. CloudFormation/CDK cannot safely create a
    // SecureString parameter (the value would end up in the template), so
    // these two parameters are provisioned out-of-band, once per AWS
    // account, e.g.:
    //   aws ssm put-parameter --name /wittyprints/razorpay/key-id     --type SecureString --value <key_id>
    //   aws ssm put-parameter --name /wittyprints/razorpay/key-secret --type SecureString --value <key_secret>
    // This is the only thing that should differ between the temporary and
    // production AWS accounts — same parameter names, different values,
    // zero code or CDK change required to migrate.
    const RAZORPAY_KEY_ID_PARAM = '/wittyprints/razorpay/key-id';
    const RAZORPAY_KEY_SECRET_PARAM = '/wittyprints/razorpay/key-secret';

    // ═══════════════════════════════════════════════════════════════
    // SES bounce/complaint monitoring
    // ═══════════════════════════════════════════════════════════════
    // Every send (order confirmation + login OTP, see email.js) goes through
    // this configuration set so bounces/complaints are actually measured
    // instead of only being auto-suppressed silently. Reputation metrics
    // (Reputation.BounceRate / ComplaintRate) are published for the set,
    // bounce/complaint/reject events land in CloudWatch, and an alarm on
    // each notifies the alerts topic. Subscribe an address to the topic
    // after deploy (deliberately not hardcoded here):
    //   aws sns subscribe --topic-arn <SesAlertsTopicArn> --protocol email --notification-endpoint <address>
    const sesConfigSet = new ses.ConfigurationSet(this, 'TransactionalConfigSet', {
      configurationSetName: 'wittyprints-transactional',
      reputationMetrics: true,
      sendingEnabled: true,
      suppressionReasons: ses.SuppressionReasons.BOUNCES_AND_COMPLAINTS,
    });

    const SES_METRIC_DIMENSION = { name: 'source', defaultValue: 'transactional' };
    sesConfigSet.addEventDestination('CloudWatchEvents', {
      destination: ses.EventDestination.cloudWatchDimensions([
        { name: SES_METRIC_DIMENSION.name, defaultValue: SES_METRIC_DIMENSION.defaultValue, source: ses.CloudWatchDimensionSource.MESSAGE_TAG },
      ]),
      events: [ses.EmailSendingEvent.BOUNCE, ses.EmailSendingEvent.COMPLAINT, ses.EmailSendingEvent.REJECT],
    });

    const sesAlertsTopic = new sns.Topic(this, 'SesAlertsTopic', {
      topicName: 'wittyprints-ses-alerts',
      displayName: 'Witty Prints SES bounce/complaint alerts',
    });

    for (const eventMetric of ['Bounce', 'Complaint', 'Reject']) {
      new cloudwatch.Alarm(this, `Ses${eventMetric}Alarm`, {
        alarmName: `wittyprints-ses-${eventMetric.toLowerCase()}`,
        alarmDescription: `At least one SES ${eventMetric.toLowerCase()} event on the transactional configuration set in the last hour.`,
        metric: new cloudwatch.Metric({
          namespace: 'AWS/SES',
          metricName: eventMetric,
          dimensionsMap: { [SES_METRIC_DIMENSION.name]: SES_METRIC_DIMENSION.defaultValue },
          statistic: 'Sum',
          period: cdk.Duration.hours(1),
        }),
        threshold: 1,
        evaluationPeriods: 1,
        comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
        treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      }).addAlarmAction(new cloudwatchActions.SnsAction(sesAlertsTopic));
    }

    // Shared Lambda environment
    const lambdaEnvironment: Record<string, string> = {
      MAIN_TABLE: mainTable.tableName,
      CART_TABLE: cartTable.tableName,
      SESSIONS_TABLE: sessionsTable.tableName,
      IMAGES_BUCKET: imagesBucket.bucketName,
      IMAGES_CDN: imagesCdnDomain,
      CUSTOMER_UPLOADS_BUCKET: customerUploadsBucket.bucketName,
      USER_POOL_ID: userPool.userPoolId,
      USER_POOL_CLIENT_ID: userPoolClient.userPoolClientId,
      SITE_URL: siteUrlValue,
      ALLOWED_ORIGINS: allowedOrigins,
      RAZORPAY_KEY_ID_PARAM,
      RAZORPAY_KEY_SECRET_PARAM,
      // Wallet/loyalty-points module kill switch — off for the MVP launch.
      // Must match the frontend's VITE_WALLET_ENABLED build-time flag.
      WALLET_ENABLED: 'false',
      // Demo-only payment bypass, added 2026-07-29 — used while no real
      // Razorpay credentials existed on this account. Real test-mode keys
      // were provisioned into SSM on 2026-08-07 (see the put-parameter
      // commands above), so this is back off. Must never be 'true' in a
      // deployment that takes real payments.
      RAZORPAY_MOCK_ENABLED: 'false',
      // Order-confirmation sender — must be on a verified SES domain/address,
      // see the EmailIdentity below. Sending silently no-ops (logs and
      // returns) if this is unset, so a fresh account without SES set up
      // yet doesn't break checkout.
      ORDER_EMAIL_FROM: 'orders@wittyprints.in',
      SES_CONFIGURATION_SET: sesConfigSet.configurationSetName,
      NODE_ENV: 'production',
    };

    // Helper to create Lambda with consistent env + runtime
    const createLambda = (id: string, props: {
      functionName: string;
      handler: string;
      memorySize?: number;
      timeout?: cdk.Duration;
    }): lambda.Function => {
      return new lambda.Function(this, id, {
        runtime: lambda.Runtime.NODEJS_24_X,
        code: lambda.Code.fromAsset(path.join(__dirname, '../../backend/src/lambda'), {
          exclude: ['*.ts', 'node_modules'],
        }),
        handler: props.handler,
        functionName: props.functionName,
        timeout: props.timeout ?? cdk.Duration.seconds(30),
        memorySize: props.memorySize ?? 256,
        environment: lambdaEnvironment,
      });
    };

    // API Handler
    const apiHandler = createLambda('ApiHandler', {
      functionName: 'wittyprints-api',
      handler: 'api.handler',
      memorySize: 512,
      timeout: cdk.Duration.seconds(30),
    });

    // SQS-Triggered Order Handler (separate Lambda since it's event-driven, not API)
    const orderHandler = createLambda('OrderHandler', {
      functionName: 'wittyprints-orders',
      handler: 'orders.handler',
      timeout: cdk.Duration.seconds(30),
    });

    // Connect SQS to order processing Lambda
    orderHandler.addEventSource(
      new lambdaEventSources.SqsEventSource(orderProcessingQueue, { batchSize: 10 })
    );

    // ═══════════════════════════════════════════════════════════════
    // 6. IAM PERMISSIONS
    // ═══════════════════════════════════════════════════════════════

    // Grant DynamoDB access
    mainTable.grantReadWriteData(apiHandler);
    mainTable.grantReadData(orderHandler);
    cartTable.grantReadWriteData(apiHandler);
    sessionsTable.grantReadWriteData(apiHandler);

    // Grant read-only access to the Razorpay SSM parameters — scoped to
    // exactly that path prefix, not a wildcard resource.
    apiHandler.addToRolePolicy(new iam.PolicyStatement({
      actions: ['ssm:GetParameter'],
      resources: [`arn:aws:ssm:${this.region}:${this.account}:parameter/wittyprints/razorpay/*`],
    }));

    // Order-confirmation emails — the `wittyprints.in` identity itself is
    // provisioned out-of-band (SES domain verification needs a human to add
    // DNS records; `cdk deploy` re-running `create-email-identity` would
    // just conflict with what already exists), same pattern as the Razorpay
    // SSM parameters above. SES authorizes SendEmail against the specific
    // FromEmailAddress's own identity ARN, not just the parent verified
    // domain — granting only the domain ARN 403'd a real send attempt
    // (confirmed live via CloudWatch logs), so both are scoped here.
    apiHandler.addToRolePolicy(new iam.PolicyStatement({
      actions: ['ses:SendEmail'],
      resources: [
        `arn:aws:ses:${this.region}:${this.account}:identity/wittyprints.in`,
        `arn:aws:ses:${this.region}:${this.account}:identity/orders@wittyprints.in`,
        // Sending with a ConfigurationSetName is authorized against the
        // configuration-set ARN too, not just the identity.
        `arn:aws:ses:${this.region}:${this.account}:configuration-set/${sesConfigSet.configurationSetName}`,
      ],
    }));

    // Grant the Admin* Cognito actions api.js/auth.js actually call:
    // AdminConfirmSignUp (register auto-confirm) and AdminCreateUser/
    // AdminSetUserPassword (admin-create-user) were already being called
    // with no grant at all anywhere in this stack — a pre-existing gap
    // that likely made those calls silently fail (both are wrapped in
    // try/catch that only logs a warning). AdminGetUser/AdminEnableUser/
    // AdminDisableUser are the new calls backing email-verification
    // display and account block/unblock. Scoped to this one user pool,
    // not a wildcard resource.
    userPool.grant(apiHandler,
      'cognito-idp:AdminConfirmSignUp',
      'cognito-idp:AdminCreateUser',
      'cognito-idp:AdminSetUserPassword',
      'cognito-idp:AdminGetUser',
      'cognito-idp:AdminEnableUser',
      'cognito-idp:AdminDisableUser',
    );

    // Grant S3 access
    imagesBucket.grantReadWrite(apiHandler);
    customerUploadsBucket.grantReadWrite(apiHandler);

    // Grant SQS access
    bulkUploadQueue.grantSendMessages(apiHandler);
    orderProcessingQueue.grantSendMessages(apiHandler);
    orderProcessingQueue.grantConsumeMessages(orderHandler);

    // Authenticated role permissions
    authenticatedRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ['dynamodb:Query', 'dynamodb:GetItem', 'dynamodb:PutItem', 'dynamodb:UpdateItem'],
        resources: [mainTable.tableArn, cartTable.tableArn],
      })
    );
    authenticatedRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ['s3:PutObject', 's3:GetObject'],
        resources: [`${imagesBucket.bucketArn}/uploads/*`],
      })
    );

    // ═══════════════════════════════════════════════════════════════
    // 7. API GATEWAY
    // ═══════════════════════════════════════════════════════════════

    const api = new apigateway.RestApi(this, 'WittyPrintsApi', {
      restApiName: 'Witty Prints API',
      description: 'Serverless API for Witty Prints e-commerce',
      deployOptions: {
        stageName: 'v1',
        throttlingRateLimit: 100,
        throttlingBurstLimit: 200,
      },
      defaultCorsPreflightOptions: {
        // Preflight (OPTIONS) responses only, handled entirely by API
        // Gateway's own MOCK integration — this never reaches the Lambda, so
        // it needs the full multi-origin list too, not just the primary
        // siteUrlValue, or a real GET/POST from any non-primary allowed
        // origin (see cors.js) fails at the preflight stage before the
        // Lambda's own per-request origin handling ever gets a chance to run.
        allowOrigins: allowedOrigins.split(','),
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: [
          'Content-Type',
          'Authorization',
          'X-Api-Key',
          'X-Amz-Date',
          'X-Amz-Security-Token',
        ],
      },
    });

    // Main API integration
    const apiIntegration = new apigateway.LambdaIntegration(apiHandler, {
      proxy: true,
    });

    // All routes use the same Lambda integration to avoid exceeding
    // the Lambda resource-based policy size limit (20KB).
    // The api.js Lambda handles routing internally for all endpoints.

    // ── API Routes ──
    // Use a proxy resource to catch ALL paths and let api.js handle routing.
    // This creates only ONE Lambda permission instead of 30+, avoiding the
    // 20KB Lambda resource-based policy size limit.
    api.root.addMethod('ANY', apiIntegration);              // /
    api.root.addResource('{proxy+}').addMethod('ANY', apiIntegration); // /{any-path}

    // ═══════════════════════════════════════════════════════════════
    // 8. OUTPUTS
    // ═══════════════════════════════════════════════════════════════

    new cdk.CfnOutput(this, 'SesAlertsTopicArn', {
      value: sesAlertsTopic.topicArn,
      description: 'SNS topic for SES bounce/complaint/reject alarms - subscribe an email address to it',
    });

    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
      description: 'API Gateway URL',
    });

    new cdk.CfnOutput(this, 'SiteUrl', {
      value: siteUrlValue,
      description: CLOUDFRONT_ENABLED
        ? 'Frontend Site URL (CloudFront, HTTPS)'
        : 'Frontend Site URL (S3 static hosting, HTTP — CloudFront pending AWS account verification, see the note above CLOUDFRONT_ENABLED)',
    });

    new cdk.CfnOutput(this, 'ImagesCdnUrl', {
      value: `https://${imagesCdnDomain}`,
      description: CLOUDFRONT_ENABLED
        ? 'Images URL (CloudFront, HTTPS) — old direct-S3 URLs also still resolve since the images bucket keeps public read access'
        : 'Images URL (direct S3 REST endpoint, HTTPS — this one was never HTTP-only; CloudFront pending AWS account verification)',
    });

    if (CLOUDFRONT_ENABLED && distribution) {
      new cdk.CfnOutput(this, 'DistributionId', {
        value: distribution.distributionId,
        description: 'CloudFront Distribution ID (needed for cache invalidation on deploy, and for D.3 domain cutover)',
      });

      new cdk.CfnOutput(this, 'DistributionDomainName', {
        value: distribution.distributionDomainName,
        description: 'CloudFront default *.cloudfront.net domain',
      });
    }

    new cdk.CfnOutput(this, 'ImagesBucketName', {
      value: imagesBucket.bucketName,
      description: 'S3 Bucket for Product Images',
    });

    new cdk.CfnOutput(this, 'UserPoolId', {
      value: userPool.userPoolId,
      description: 'Cognito User Pool ID',
    });

    new cdk.CfnOutput(this, 'UserPoolClientId', {
      value: userPoolClient.userPoolClientId,
      description: 'Cognito User Pool Client ID',
    });

    new cdk.CfnOutput(this, 'MainTableName', {
      value: mainTable.tableName,
      description: 'Main DynamoDB Table',
    });

    new cdk.CfnOutput(this, 'CartTableName', {
      value: cartTable.tableName,
      description: 'Cart DynamoDB Table',
    });
  }
}
