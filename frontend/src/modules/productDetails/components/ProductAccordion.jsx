import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export default function ProductAccordion({ product }) {
  const [activeSection, setActiveSection] = useState('description');

  const toggleSection = (sectionId) => {
    setActiveSection(activeSection === sectionId ? '' : sectionId);
  };

  const sections = [
    {
      id: 'description',
      title: 'Product Description',
      content: (
        <div className="text-zinc-650 text-md sm:text-md leading-relaxed space-y-3 font-sans">
          <p>{product.description}</p>
          <p>
            Make special celebrations unforgettable with this personalized design. Made with hypoallergenic premium fibers, this item ensures your baby stays comfortable and active throughout the day.
          </p>
        </div>
      ),
    },
    {
      id: 'why_choose',
      title: 'Why Choose This?',
      content: (
        <div className="text-zinc-650 text-md sm:text-md leading-relaxed space-y-3 font-sans">
          <ul className="flex flex-col gap-2">
            {product.features.map((feat) => (
              <li key={feat.title} className="flex gap-2 items-start text-md sm:text-md">
                <span className="text-[#5e4da1] font-semibold mt-0.5">✓</span>
                <span>
                  <strong className="text-zinc-800">{feat.title}:</strong> {feat.desc}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ),
    },
    {
      id: 'wash_care',
      title: 'Wash Care Instructions',
      content: (
        <div className="text-zinc-650 text-md sm:text-md leading-relaxed space-y-2 font-sans">
          <p className="font-semibold text-zinc-800">For maximum longevity of custom prints:</p>
          <ul className="list-disc pl-5 space-y-1 text-md">
            <li>Machine wash warm or cold, inside out.</li>
            <li>Use mild detergent only; do not bleach.</li>
            <li>Tumble dry low or line dry in shade.</li>
            <li>Do not dry clean. Do not iron directly on the printed area.</li>
          </ul>
        </div>
      ),
    },
    {
      id: 'delivery',
      title: 'Delivery & Shipping',
      content: (
        <div className="text-zinc-650 text-md sm:text-md leading-relaxed space-y-2 font-sans">
          <p>🚚 <strong>Timeline:</strong> {product.deliveryInfo.dispatchTime}</p>
          <p>💳 <strong>Shipping Cost:</strong> {product.deliveryInfo.shippingCost}</p>
          <p>📦 <strong>Carriers:</strong> Express shipping via {product.deliveryInfo.shippingMethods}. Tracked transit link sent on shipment.</p>
        </div>
      ),
    },
    {
      id: 'faqs',
      title: 'Frequently Asked Questions (FAQs)',
      content: (
        <div className="text-zinc-650 text-md sm:text-md leading-relaxed space-y-3 font-sans">
          <div className="space-y-1">
            <h5 className="font-semibold text-zinc-800 text-md">Q: Is the baby name customization print permanent?</h5>
            <p className="text-md">A: Yes, we use premium stretch-ink printing that is fused into the cotton fibers, ensuring it will not crack, fade, or peel when washed.</p>
          </div>
          <div className="space-y-1">
            <h5 className="font-semibold text-zinc-800 text-md">Q: What if I upload a blurry photo?</h5>
            <p className="text-md">A: Our design team manually reviews all photos before production. If we find any resolution issues, we will contact you directly via email/WhatsApp to request a replacement.</p>
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="w-full flex flex-col border border-zinc-200 rounded-2xl overflow-hidden bg-white mt-10 divide-y divide-zinc-200">
      {sections.map((section) => {
        const isOpen = activeSection === section.id;
        return (
          <div key={section.id} className="w-full">
            {/* Header Trigger */}
            <button
              onClick={() => toggleSection(section.id)}
              className="w-full px-5 py-3 flex items-center justify-between font-semibold text-xs sm:text-sm text-zinc-800 uppercase tracking-wider text-left bg-zinc-50/50 hover:bg-zinc-50 transition-colors cursor-pointer select-none"
              aria-expanded={isOpen}
            >
              <span>{section.title}</span>
              <ChevronDown
                className={`w-4 h-4 text-zinc-500 transition-transform duration-250 ${
                  isOpen ? 'rotate-180 text-[#5e4da1]' : ''
                }`}
              />
            </button>

            {/* Collapsible Content */}
            <div
              className={`transition-all duration-300 ease-in-out overflow-hidden ${
                isOpen ? 'max-h-[500px] border-t border-zinc-100 p-5 bg-white' : 'max-h-0'
              }`}
            >
              {section.content}
            </div>
          </div>
        );
      })}
    </div>
  );
}
