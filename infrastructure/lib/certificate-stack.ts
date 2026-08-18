import * as cdk from 'aws-cdk-lib';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import { Construct } from 'constructs';

// CloudFront requires its certificate to live in us-east-1 regardless of
// which region the rest of the stack is deployed in — that's why this is a
// separate stack rather than living in witty-prints-stack.ts. DNS validation
// (not Route53-automated, since the domain's DNS is hosted at Hostinger, not
// Route53) means this stack's deploy will sit waiting until the validation
// CNAME record below is added to the real DNS zone and propagates.
export class CertificateStack extends cdk.Stack {
  public readonly certificate: acm.Certificate;

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    this.certificate = new acm.Certificate(this, 'SiteCertificate', {
      domainName: 'wittyprints.in',
      subjectAlternativeNames: ['*.wittyprints.in'],
      validation: acm.CertificateValidation.fromDns(),
    });

    new cdk.CfnOutput(this, 'CertificateArn', {
      value: this.certificate.certificateArn,
      description: 'ACM certificate ARN for wittyprints.in + *.wittyprints.in — pass into WittyPrintsStack',
    });
  }
}
