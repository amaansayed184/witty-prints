import React from 'react';

/**
 * PaymentMethod
 * Exact replica of WooCommerce radio option for Razorpay:
 * - Simple layout, radio button, payment label.
 * - Divider pipe "|" and Razorpay branding.
 * - Light description panel with off-white background and light borders.
 */
export default function PaymentMethod() {
  return (
    <div className="w-full">
      {/* Radio line */}
      <div className="flex items-center gap-2.5 pb-2.5">
        
        
        <label
          htmlFor="pay-razorpay"
          className="text-[17px] font-semibold text-[#333]  select-none flex items-center gap-2.5 flex-wrap"
        >
          <span>Credit Card/Debit Card/NetBanking</span>
          <span className="text-[#ccc]">|</span>
          <div className="flex items-center gap-1.5">
            <img
              src="https://cdn.razorpay.com/static/assets/logo/rzp_payment_icon.svg"
              alt="Pay by Razorpay"
              className="h-11 w-auto"
            />
          </div>
        </label>
      </div>

      {/* Description box */}
      <div className="relative bg-[#fafafa] border border-[#eee] p-4 text-[16px] text-[#555] leading-relaxed rounded-[3px]">
        Pay securely by Credit or Debit card or Internet Banking through Razorpay.
      </div>
    </div>
  );
}
