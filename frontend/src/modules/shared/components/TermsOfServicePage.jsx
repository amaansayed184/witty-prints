import StaticPageLayout, { PolicySection } from './StaticPageLayout';

export default function TermsOfServicePage() {
  return (
    <StaticPageLayout
      title="Terms of Service"
      description="Witty Prints terms of service — conditions governing the use of our website and purchase of our products."
      lastUpdated="January 2025"
    >
      <p className="text-brand-500 mb-6">
        These Terms of Service govern your use of the website operated by <strong>Witty Hubs Print &amp; Studio</strong> (&ldquo;Witty Prints,&rdquo; &ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;) and your purchase of products from our store. By accessing our site or making a purchase, you agree to be bound by these terms.
      </p>

      <PolicySection number={1} title="Overview &amp; General Conditions">
        <p>
          <strong>Scope:</strong> These terms apply to all users of the site, including browsers, vendors, customers, and content contributors.
        </p>
        <p>
          <strong>Operating Entity:</strong> The website is operated by Witty Hubs Print &amp; Studio, based in Hyderabad, Telangana, India.
        </p>
        <p>
          <strong>Modifications:</strong> We reserve the right to update or modify these terms at any time. Continued use of the site after changes are posted constitutes acceptance of the modified terms.
        </p>
      </PolicySection>

      <PolicySection number={2} title="Eligibility &amp; Prohibited Uses">
        <p>
          You must be of the age of majority in your jurisdiction to use this site. If you are using the site on behalf of a minor dependent, you represent that you have obtained appropriate consent.
        </p>
        <p className="font-semibold text-brand-700">Prohibited uses include:</p>
        <ul className="list-disc pl-5 space-y-1 text-brand-500">
          <li>Engaging in any illegal activity</li>
          <li>Violating intellectual property rights</li>
          <li>Harassment, fraud, or spamming</li>
          <li>Any activity that disrupts or interferes with the site&rsquo;s functionality</li>
        </ul>
        <p>A breach of any term results in immediate termination of services.</p>
      </PolicySection>

      <PolicySection number={3} title="Orders &amp; Billing">
        <p>
          We reserve the right to refuse or cancel orders at our discretion, including limiting quantities or sales to specific regions or individuals.
        </p>
        <p>
          You agree to provide accurate, current, and complete account and billing information. We reserve the right to cancel any order if information provided is inaccurate.
        </p>
      </PolicySection>

      <PolicySection number={4} title="Customized Products">
        <p>
          Many of our products are made-to-order and personalized. Since these items are created specially for you:
        </p>
        <ul className="list-disc pl-5 space-y-1 text-brand-500">
          <li>Please double-check all spellings, names, and customization details before placing your order.</li>
          <li>Customized products are non-returnable unless there is a manufacturing defect or error on our part.</li>
          <li>Minor design changes can be requested within 8 hours of placing the order.</li>
        </ul>
      </PolicySection>

      <PolicySection number={5} title="Intellectual Property">
        <p>
          All content on this site — including text, images, designs, logos, and product mockups — is the property of Witty Hubs Print &amp; Studio unless otherwise stated.
        </p>
        <p>
          By submitting feedback, comments, or suggestions to our site, you grant us unrestricted rights to edit, copy, publish, and distribute that content.
        </p>
      </PolicySection>

      <PolicySection number={6} title="Limitation of Liability">
        <p>
          Witty Hubs Print &amp; Studio and its affiliates disclaim liability for any damages arising from the use of our services or products, to the fullest extent permitted by applicable law. Our products and services are provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis.
        </p>
        <p>
          We do not guarantee that the service will be uninterrupted or error-free.
        </p>
      </PolicySection>

      <PolicySection number={7} title="Indemnification">
        <p>
          You agree to indemnify and hold harmless Witty Hubs Print &amp; Studio from any third-party claims arising from your violation of these Terms of Service.
        </p>
      </PolicySection>

      <PolicySection number={8} title="Governing Law">
        <p>
          These Terms of Service are governed by and construed in accordance with the laws of India. Any disputes arising from these terms shall be subject to the exclusive jurisdiction of the courts in Hyderabad, Telangana.
        </p>
      </PolicySection>

      <PolicySection number={9} title="Contact Information">
        <div className="bg-brand-50 rounded-xl p-4 space-y-1">
          <p><strong>Email:</strong> wittyhubs@gmail.com</p>
          <p><strong>Phone:</strong> +91 8340040018</p>
          <p><strong>Address:</strong> Witty Hubs Print &amp; Studio, 17, Noor Tower, 2-892/2, Milad Rd, beside Harmain Hotel, Phool Bagh, Rein Bazar, Hyderabad, Telangana 500023</p>
        </div>
      </PolicySection>
    </StaticPageLayout>
  );
}
