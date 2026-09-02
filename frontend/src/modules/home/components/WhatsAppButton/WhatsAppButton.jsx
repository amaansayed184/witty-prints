import React from 'react';

/**
 * WhatsAppButton
 * Floating WhatsApp chat link, bottom-right of the homepage. Lower z-index
 * than Toast (z-50, also anchored bottom-5 right-5) so a transient toast
 * briefly covering it during add-to-cart etc. isn't a real conflict.
 */
export default function WhatsAppButton() {
  return (
    <a
      href="https://wa.link/r7xlmu"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-9 right-9 z-40 w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#25D366] shadow-lg shadow-black/20 flex items-center justify-center transition-transform duration-200 hover:scale-110 active:scale-95"
    >
      <img
        src="/logos/whatsapp.png"
        alt=""
        className="w-8 h-8 sm:w-9 sm:h-9"
      />
    </a>
  );
}
