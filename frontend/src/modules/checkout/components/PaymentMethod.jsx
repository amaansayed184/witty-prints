import React from 'react';

/**
 * PaymentMethod
 * Real Razorpay vs Cash on Delivery selector — WooCommerce-style radio
 * options, one description panel per choice. Shipping (₹50 for COD, free
 * for online) is computed from this selection one level up in
 * CheckoutPage.jsx, not here — this component only reports which option
 * is selected.
 */
export default function PaymentMethod({ value, onChange }) {
  return (
    <div className="w-full flex flex-col gap-3">
      {/* Razorpay option */}
      <div>
        <div className="flex items-center gap-2.5 pb-2.5">
          <input
            type="radio"
            id="pay-razorpay"
            name="payment-method"
            checked={value === 'Razorpay'}
            onChange={() => onChange('Razorpay')}
            className="w-4 h-4 accent-[#5b3d8e] cursor-pointer"
          />
          <label
            htmlFor="pay-razorpay"
            className="text-[17px] font-semibold text-[#333] select-none flex items-center gap-2.5 flex-wrap cursor-pointer"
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
        {value === 'Razorpay' && (
          <div className="relative bg-[#fafafa] border border-[#eee] p-4 text-[16px] text-[#555] leading-relaxed rounded-[3px]">
            Pay securely by Credit or Debit card or Internet Banking through Razorpay. Free shipping on every online payment.
          </div>
        )}
      </div>

      {/* Cash on Delivery option */}
      <div>
        <div className="flex items-center gap-2.5 pb-2.5">
          <input
            type="radio"
            id="pay-cod"
            name="payment-method"
            checked={value === 'COD'}
            onChange={() => onChange('COD')}
            className="w-4 h-4 accent-[#5b3d8e] cursor-pointer"
          />
          <label
            htmlFor="pay-cod"
            className="text-[17px] font-semibold text-[#333] select-none cursor-pointer"
          >
            Cash on Delivery
          </label>
        </div>
        {value === 'COD' && (
          <div className="relative bg-[#fafafa] border border-[#eee] p-4 text-[16px] text-[#555] leading-relaxed rounded-[3px]">
            Pay in cash when your order is delivered. A ₹50 shipping/handling charge applies to Cash on Delivery orders.
          </div>
        )}
      </div>
    </div>
  );
}
