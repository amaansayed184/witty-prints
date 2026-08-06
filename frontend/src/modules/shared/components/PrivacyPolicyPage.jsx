import StaticPageLayout, { PolicySection } from './StaticPageLayout';

export default function PrivacyPolicyPage() {
  return (
    <StaticPageLayout
      title="Privacy Policy"
      description="Witty Prints privacy policy — how we collect, use, and protect your personal information."
      lastUpdated="January 2025"
    >
      <p className="text-brand-500 mb-6">
        This Privacy Policy describes how Witty Hubs Print &amp; Studio (&ldquo;Witty Prints,&rdquo; &ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;) collects, uses, and discloses your information when you visit or make a purchase from our website.
      </p>

      <PolicySection number={1} title="Information We Collect">
        <p>
          When you visit our site or place an order, we collect certain information from you:
        </p>
        <ul className="list-disc pl-5 space-y-1 text-brand-500">
          <li><strong>Personal Data:</strong> Information you provide during the buying process, including your name, billing/shipping address, phone number, and email address.</li>
          <li><strong>Automatic Data:</strong> When you browse our site, we automatically receive your computer&rsquo;s IP address to gain insights about your browser and operating system.</li>
          <li><strong>Marketing Preferences:</strong> With your permission, we may send emails about our store, new products, and other updates.</li>
        </ul>
      </PolicySection>

      <PolicySection number={2} title="Consent">
        <p>
          <strong>Implicit Consent:</strong> By providing personal information to complete a transaction (placing an order, arranging delivery, processing a return), you imply consent for the collection and use of that information for those specific purposes.
        </p>
        <p>
          <strong>Secondary Usage:</strong> For purposes like marketing, we will either seek your direct (&ldquo;expressed&rdquo;) consent or offer you the opportunity to opt out.
        </p>
        <p>
          <strong>Withdrawal:</strong> You may withdraw your consent for us to contact you or for continued collection, use, or disclosure of your information at any time by contacting us at:
        </p>
        <div className="bg-brand-50 rounded-xl p-4 mt-2 space-y-1">
          <p className="font-semibold text-brand-800">Email: wittyhubs@gmail.com</p>
          <p className="font-semibold text-brand-800">Phone: +91 8340040018</p>
        </div>
      </PolicySection>

      <PolicySection number={3} title="Disclosure &amp; Third-Party Services">
        <p>
          We may disclose your personal information if required by law or if you violate our Terms of Service.
        </p>
        <p>
          We use third-party services such as payment gateways (Razorpay) to process transactions. These providers have their own privacy policies, and we recommend reviewing them. Once you leave our website to visit a third-party site, you are no longer governed by this Privacy Policy.
        </p>
      </PolicySection>

      <PolicySection number={4} title="Payment Security">
        <p>
          Payments are processed securely through <strong>Razorpay</strong>. Neither Witty Prints nor Razorpay stores your card data on their servers. All transaction data is encrypted according to PCI-DSS (Payment Card Industry Data Security Standard) requirements.
        </p>
      </PolicySection>

      <PolicySection number={5} title="Security &amp; Cookies">
        <p>
          We employ standard industry precautions to protect your personal information from loss, misuse, unauthorized access, disclosure, or alteration.
        </p>
        <p>
          We use cookies to maintain your session while browsing. These cookies are not used to identify you on other websites. You can choose to disable cookies in your browser settings, though this may affect your browsing experience.
        </p>
      </PolicySection>

      <PolicySection number={6} title="Changes to This Policy">
        <p>
          Witty Prints reserves the right to modify this privacy policy at any time. Changes will take effect immediately upon posting on this page. We encourage you to review this policy periodically.
        </p>
      </PolicySection>

      <PolicySection number={7} title="Contact Us">
        <p>
          For requests to access, correct, amend, or delete your personal information, please contact our Privacy Compliance Officer:
        </p>
        <div className="bg-brand-50 rounded-xl p-4 mt-2 space-y-1">
          <p><strong>Email:</strong> wittyhubs@gmail.com</p>
          <p><strong>Phone:</strong> +91 8340040018</p>
          <p><strong>Address:</strong> Witty Hubs Print &amp; Studio, 17, Noor Tower, 2-892/2, Milad Rd, beside Harmain Hotel, Phool Bagh, Rein Bazar, Hyderabad, Telangana 500023</p>
        </div>
      </PolicySection>
    </StaticPageLayout>
  );
}
