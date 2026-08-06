import StaticPageLayout, { PolicySection } from './StaticPageLayout';

export default function RefundPolicyPage() {
  return (
    <StaticPageLayout
      title="Refund &amp; Returns Policy"
      description="Witty Prints refund and returns policy — information on returns, exchanges, and cancellations for customized baby apparel."
      lastUpdated="January 2025"
    >
      <p className="text-brand-500 mb-6">
        Since every product at Witty Prints is customized and made-to-order just for you, we have a limited returns policy. Please read the following carefully before placing your order.
      </p>

      <PolicySection number={1} title="Customized Products Are Non-Returnable">
        <p>
          All personalized items — including onesies, rompers, sleep suits, and t-shirts with custom names, photos, or designs — are made specifically for you. For this reason, <strong>customized products cannot be returned or exchanged</strong> unless there is a manufacturing defect or error on our part.
        </p>
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mt-3">
          <p className="font-semibold text-amber-800 text-sm">
            💡 Please double-check all spellings, names, and design details before placing your order.
          </p>
        </div>
      </PolicySection>

      <PolicySection number={2} title="Damaged or Defective Items">
        <p>
          If you receive a product that is damaged, defective, or has a printing error, we&rsquo;re truly sorry. Please contact us within <strong>7 days of receiving your order</strong> and we&rsquo;ll arrange a free replacement as quickly as possible.
        </p>
        <p>To request a replacement:</p>
        <ul className="list-disc pl-5 space-y-1 text-brand-500">
          <li>Email us at <strong>wittyhubs@gmail.com</strong> with your order number</li>
          <li>Include clear photos of the damaged/defective item</li>
          <li>Our team will review and respond within 24&ndash;48 hours</li>
        </ul>
      </PolicySection>

      <PolicySection number={3} title="Order Cancellations &amp; Edits">
        <p>
          Since production begins quickly after an order is placed:
        </p>
        <ul className="list-disc pl-5 space-y-1 text-brand-500">
          <li><strong>Cancellations:</strong> We cannot accept cancellations once the order is placed, as production begins immediately.</li>
          <li><strong>Edits:</strong> If you&rsquo;d like to make a small change (correct a name, swap a photo, etc.), please WhatsApp or call us within <strong>8 hours of placing your order</strong>. Our team will assist before printing begins.</li>
        </ul>
      </PolicySection>

      <PolicySection number={4} title="Wrong Item Received">
        <p>
          If you received a different product than what you ordered, please contact us immediately. We will arrange for the correct item to be shipped at no extra cost to you.
        </p>
      </PolicySection>

      <PolicySection number={5} title="Refund Process">
        <p>
          Refunds (if applicable) will be processed within 5&ndash;7 business days after approval. Refunds will be issued to the original payment method used during checkout.
        </p>
        <p>
          Shipping charges are non-refundable unless the return is due to our error.
        </p>
      </PolicySection>

      <PolicySection number={6} title="Contact Us">
        <p>For any return-related queries, please reach out:</p>
        <div className="bg-brand-50 rounded-xl p-4 mt-2 space-y-1">
          <p><strong>Email:</strong> wittyhubs@gmail.com</p>
          <p><strong>Phone / WhatsApp:</strong> +91 8340040018</p>
        </div>
      </PolicySection>
    </StaticPageLayout>
  );
}
