#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { WittyPrintsStack } from '../lib/witty-prints-stack';

const app = new cdk.App();

new WittyPrintsStack(app, 'WittyPrintsStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION || 'ap-south-1',
  },
  description: 'Witty Prints - Serverless E-Commerce Infrastructure (DynamoDB)',
});
