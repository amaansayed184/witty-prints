import React, { useState } from 'react';
import { Phone, Mail, MapPin, ChevronDown, ChevronUp } from 'lucide-react';
import { Container } from '../../../shared/components';

const faqItems = [
  "Can I personalize outfits with my baby's name or photo?",
  "How fast will I get my order?",
  "Do you ship internationally?",
  "What sizes are available?",
  "What if I get a wrong or damaged product?",
  "Can I cancel or change my order?",
  "How can I track my order?",
  "Do you take bulk orders?",
  "What payment methods are available?",
  "Are the clothes safe for babies?"
];

function FAQItem({ question, index }) {
  const [open, setOpen] = useState(false);

  const answers = {
    0: "Yes! Every romper-onesie, Sleepsuit or T-shirt can be personalized with your child’s name, cute phrases, or even a photo. Just type the name or upload the picture on the product page before checkout. Since customized items are made specially for you, please double-check spellings customized products are non-returnable.",
    1: "Orders are typically delivered within 5–7 business days after processing.",
    2: "Yes, we deliver worldwide 🌍. Shipping charges and delivery timelines vary based on your country. Our team will connect with you after checkout to confirm shipping costs. Please note: import duties or taxes may apply depending on local regulations.",
    3: "WOur kids’ outfits range from new-born (0–3 months) to 15 years old, and we also offer adult sizes so families can twin together. Each product page has a detailed size chart. If you’re unsure, contact us with your child’s measurements we’ll guide you.",
    4: "We’re really sorry if this happens. Please contact us within 7 days of receiving your order, and we’ll arrange a replacement as quickly as possible",
    5: "Since every product is customized just for you, we cannot accept cancellations once the order is placed.\nHowever, if you’d like to make small changes (like correcting a name or photo), you can request an edit within 8 hours of placing your order. Please WhatsApp or call us right away so our team can assist before the printing begins.",
    6: "As soon as your order is shipped, you’ll receive an email/WhatsApp with your tracking number and link. You can also log in to your account on our website to check the live status anytime.",
    7: "Yes! We love being part of birthdays, baby showers, family functions, and festive celebrations. 🎉 for bulk/customized orders, reach out with your requirements and we’ll share a personalized quote.",
    8: "We accept all major UPI, credit/debit cards, net banking, and COD on select orders.",
    9: "Absolutely 💖. All our rompers, onesies, and T-shirts are made with 100% soft cotton, baby-safe inks, and skin-friendly prints. They’re breathable, washable, and perfect for sensitive baby skin."
  };

  return (
    <div className="border-b border-zinc-200 last:border-b-0">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between py-4 text-left cursor-pointer group"
        aria-expanded={open}
      >
        <span className="font-sans text-[14px] sm:text-[15px] text-zinc-700 font-medium leading-snug pr-4">
          {index + 1}. {question}
        </span>
        <span className="shrink-0 text-zinc-400 group-hover:text-zinc-600 transition-colors">
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>
      {open && (
        <div className="pb-4 -mt-1">
          <p className="font-sans text-[13.5px] text-zinc-500 leading-relaxed">
            {answers[index] || "Please contact us for more information on this topic."}
          </p>
        </div>
      )}
    </div>
  );
}

export default function ContactFAQ() {
  return (
    <section className="bg-white pb-16" aria-label="Get in Touch and FAQ">
      <Container clean>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 max-w-7xl mx-auto px-4 sm:px-6">

          {/* Left: Get in Touch */}
          <div className="py-8 lg:py-10 pr-0 lg:pr-16">
            <h2 className="font-sans font-bold text-[28px] sm:text-[32px] text-zinc-900 mb-6">
              Get in Touch
            </h2>

            {/* Phone */}
            <div className="flex items-start gap-3 mb-4">
              <Phone className="w-4 h-4 text-zinc-500 mt-0.5 shrink-0" />
              <a href="tel:+917995441515" className="font-sans text-[14px] text-zinc-700 hover:text-zinc-900 transition-colors">
                +91 799 544 1515
              </a>
            </div>

            {/* Email */}
            <div className="flex items-start gap-3 mb-4">
              <Mail className="w-4 h-4 text-zinc-500 mt-0.5 shrink-0" />
              <a href="mailto:wittyhubs@gmail.com" className="font-sans text-[14px] text-zinc-700 hover:text-zinc-900 transition-colors">
                wittyhubs@gmail.com
              </a>
            </div>

            {/* Address */}
            <div className="flex items-start gap-3 mb-6">
              <MapPin className="w-4 h-4 text-zinc-500 mt-0.5 shrink-0" />
              <address className="font-sans text-[14px] text-zinc-700 not-italic leading-relaxed">
                17, Noor Tower, 2-892/2, Milad Rd, beside Harmain Hotel, Phool Bagh, Rein Bazar,
                Rein Bazaar, Hyderabad, Telangana 500023
              </address>
            </div>

            {/* Embedded Google Map */}
            <div className="w-full rounded-[10px] overflow-hidden border border-zinc-200">
              <iframe
                title="Witty Hubs Location"
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3807.0245498395434!2d78.46669007507485!3d17.372427083568744!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bcb9798a7b2d4f5%3A0x6d94c8c5ec3e9c83!2sWitty%20Hubs%20Print%20%26%20Studio!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin"
                width="100%"
                height="205"
                style={{ border: 0 }}
                allowFullScreen=""
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="select-none"
              />
            </div>
          </div>

          {/* Right: FAQ Accordion */}
          <div className="py-8 lg:py-10 lg:pl-8 border-t lg:border-t-0 lg:border-l border-zinc-200">
            <div className="divide-y divide-zinc-200">
              {faqItems.map((question, index) => (
                <FAQItem key={index} question={question} index={index} />
              ))}
            </div>
          </div>

        </div>
      </Container>
    </section>
  );
}
