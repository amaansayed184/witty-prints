import StaticPageLayout, { PolicySection } from './StaticPageLayout';

export default function ShippingPolicyPage() {
  return (
    <StaticPageLayout
      title="Shipping Policy"
      description="Witty Prints shipping policy — order processing, delivery times, tracking, and shipping charges."
      lastUpdated="January 2025"
    >
      <p className="text-brand-500 mb-6">
        At Witty Prints, we strive to deliver your customized outfits as quickly as possible. Below is our shipping policy to help you understand our process.
      </p>

      <PolicySection number={1} title="Order Processing">
        <p>
          <strong>Processing Time:</strong> Orders are processed within 1&ndash;3 business days after placement. Since every product is made-to-order and personalized, please allow additional time during high-volume festive periods. We will notify you if any delays occur.
        </p>
      </PolicySection>

      <PolicySection number={2} title="Delivery Time">
        <p>
          Once dispatched, orders are typically delivered within <strong>2&ndash;8 working days</strong> depending on your location. Delivery may be affected by unforeseen events, traffic conditions, or natural calamities beyond our control.
        </p>
      </PolicySection>

      <PolicySection number={3} title="Order Tracking">
        <p>
          You will receive a tracking link via <strong>email or SMS</strong> as soon as your order is dispatched. If the tracking status does not update immediately, please allow up to 24 hours for the system to reflect the latest status.
        </p>
        <div className="bg-brand-50 rounded-xl p-4 mt-2">
          <p className="font-semibold text-brand-800 text-sm">
            📦 You can also log into your account on our website to check the live status of your order anytime.
          </p>
        </div>
      </PolicySection>

      <PolicySection number={4} title="Shipping Charges">
        <ul className="list-disc pl-5 space-y-1 text-brand-500">
          <li><strong>Standard Orders:</strong> Free shipping on all prepaid orders above ₹999.</li>
          <li><strong>Cash on Delivery (COD):</strong> Shipping charges may apply for COD orders.</li>
          <li><strong>Address Changes:</strong> Requesting a change of delivery address after placing an order may incur additional shipping charges.</li>
          <li><strong>Bulk Orders:</strong> Courier costs for bulk purchases are calculated based on the higher of actual weight or volumetric weight.</li>
        </ul>
      </PolicySection>

      <PolicySection number={5} title="International Shipping">
        <p>
          Yes, we deliver worldwide! 🌍 Shipping charges and delivery timelines vary based on your country. Our team will connect with you after checkout to confirm shipping costs. Please note that import duties or local taxes may apply depending on your country&rsquo;s regulations, and these are the customer&rsquo;s responsibility.
        </p>
      </PolicySection>

      <PolicySection number={6} title="Undeliverable Orders">
        <p>
          Orders may be deemed undeliverable due to incomplete or incorrect addresses, or if the recipient refuses delivery. In such cases, our team will work with you to resolve the issue and arrange redelivery if possible.
        </p>
      </PolicySection>

      <PolicySection number={7} title="Customs &amp; Taxes">
        <p>
          Customers are responsible for any local taxes, customs duties, or octroi charges that may apply to their shipment.
        </p>
      </PolicySection>

      <PolicySection number={8} title="Contact Us">
        <p>For shipping-related queries, please reach out:</p>
        <div className="bg-brand-50 rounded-xl p-4 mt-2 space-y-1">
          <p><strong>Email:</strong> wittyhubs@gmail.com</p>
          <p><strong>Phone:</strong> +91 8340040018</p>
          <p><strong>Hours:</strong> Monday&ndash;Saturday, 11:00 AM to 11:00 PM</p>
        </div>
      </PolicySection>
    </StaticPageLayout>
  );
}
