#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { WittyPrintsStack } from '../lib/witty-prints-stack';
import { CertificateStack } from '../lib/certificate-stack';

const app = new cdk.App();

const account = process.env.CDK_DEFAULT_ACCOUNT;

// Must be us-east-1 — a hard CloudFront requirement, independent of where
// the rest of the stack runs (ap-south-1).
const certStack = new CertificateStack(app, 'WittyPrintsCertStack', {
  env: { account, region: 'us-east-1' },
  crossRegionReferences: true,
  description: 'ACM certificate for wittyprints.in (us-east-1, required by CloudFront)',
});

new WittyPrintsStack(app, 'WittyPrintsStack', {
  env: {
    account,
    region: process.env.CDK_DEFAULT_REGION || 'ap-south-1',
  },
  crossRegionReferences: true,
  certificate: certStack.certificate,
  description: 'Witty Prints - Serverless E-Commerce Infrastructure (DynamoDB)',
});
