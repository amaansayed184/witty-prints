import React from 'react';
import { Link } from 'react-router-dom';
import { useNavigationStore } from '../../shared/store/navigationStore';

/**
 * OrderSummary
 * Replicates the WooCommerce order summary table shown in the reference:
 * - Table headers: PRODUCT, SUBTOTAL in uppercase.
 * - Product row has:
 *   - "×" delete button to remove the item from the checkout immediately.
 *   - Small product thumbnail with a thin border.
 *   - Product title and variations/printed name meta.
 *   - Quantity box showing: "- [qty] +" selectors.
 *   - Line item subtotal.
 * - Flat borders (#e5e5e5), bold text, exact WooCommerce styling.
 */
export default function OrderSummary({ cartItems, subtotal, festivalSavings, couponCode, couponDiscount = 0, shippingFee = 0, total }) {
  const { removeItem, updateQty } = useNavigationStore();

  return (
    <div className="w-full">
      {/* Title */}
      <h2 className="text-[22px] font-bold text-[#333] text-center mb-6 uppercase tracking-wider">
        Your Order
      </h2>

      {/* Table */}
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-[#e5e5e5]">
            <th className="text-left text-[16px] font-bold text-[#444] uppercase tracking-wider pb-3.5 pl-1">
              Product
            </th>
            <th className="text-right text-[16px] font-bold text-[#444] uppercase tracking-wider pb-3.5 pr-1">
              Subtotal
            </th>
          </tr>
        </thead>
        <tbody>
          {cartItems.map((item) => (
            <tr key={item.id} className="border-b border-[#e5e5e5] align-top">
              {/* Product Info */}
              <td className="py-4 pl-1 pr-3">
                <div className="flex gap-2.5 items-start">
                  {/* Remove Button */}
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="text-[#999] hover:text-[#333] text-[25px] font-normal leading-none pt-3.5"
                    aria-label="Remove item"
                  >
                    &times;
                  </button>

                  {/* Image */}
                  <div className="w-[70px] h-[70px] sm:w-[80px] sm:h-[80px] border border-[#e5e5e5] shrink-0 bg-gray-50 overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Title & Options */}
                  <div className="flex-1 min-w-0">
                    <Link
                      to={`/products/${item.productId}`}
                      className="text-[18px] text-[#333] font-semibold hover:text-[#5b3d8e] transition-colors leading-snug line-clamp-2"
                    >
                      {item.name}
                    </Link>
                    
                    {item.size && (
                      <p className="text-[16px] text-[#555] mt-1">
                        <span className="font-semibold text-gray-700">Sizes:</span> {item.size}
                      </p>
                    )}
                    {item.color && (
                      <p className="text-[16px] text-[#555]">
                        <span className="font-semibold text-gray-700">Color:</span> {item.color}
                      </p>
                    )}
                    {item.customName && (
                      <p className="text-[16px] text-[#555] leading-snug">
                        <span className="font-semibold text-gray-700">Enter the name to be printed:</span> {item.customName}
                      </p>
                    )}
                    {item.customPhotoKey && (
                      <p className="text-[16px] text-green-700 leading-snug font-semibold">
                        ✓ Custom photo attached
                      </p>
                    )}

                    {/* Quantity Selector Selector Box */}
                    <div className="flex items-center mt-2 border border-[#ddd] w-fit h-6 bg-white select-none">
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, item.quantity - 1)}
                        className="px-2 h-full text-center hover:bg-gray-50 text-[16px] text-[#666] border-r border-[#ddd]"
                      >
                        &minus;
                      </button>
                      <span className="px-2.5 text-[16px] text-[#333] font-medium">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, item.quantity + 1)}
                        className="px-2 h-full text-center hover:bg-gray-50 text-[16px] text-[#666] border-l border-[#ddd]"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              </td>

              {/* Price */}
              <td className="py-4 pr-1 text-right text-[18px] text-[#333] font-semibold whitespace-nowrap">
                ₹{((item.salePrice ?? item.price) * item.quantity).toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Subtotal & Total Rows */}
      <div className="mt-4 space-y-3.5">
        <div className="flex justify-between items-center text-[18px] text-[#333] border-b border-[#e5e5e5] pb-3 px-1">
          <span>Subtotal</span>
          <span className="font-bold text-[#5b3d8e]">₹{subtotal.toFixed(2)}</span>
        </div>

        {festivalSavings > 0 && (
          <div className="flex justify-between items-center text-[18px] text-[#333] border-b border-[#e5e5e5] pb-3 px-1">
            <span>Festival Savings</span>
            <span className="font-bold text-green-600">−₹{festivalSavings.toFixed(2)}</span>
          </div>
        )}

        {couponDiscount > 0 && (
          <div className="flex justify-between items-center text-[18px] text-[#333] border-b border-[#e5e5e5] pb-3 px-1">
            <span>Coupon {couponCode ? `(${couponCode})` : ''}</span>
            <span className="font-bold text-green-600">−₹{couponDiscount.toFixed(2)}</span>
          </div>
        )}

        <div className="flex justify-between items-center text-[18px] text-[#333] border-b border-[#e5e5e5] pb-3 px-1">
          <span>Shipping</span>
          {shippingFee > 0 ? (
            <span className="font-bold text-[#5b3d8e]">₹{shippingFee.toFixed(2)}</span>
          ) : (
            <span className="font-bold text-green-600">Free</span>
          )}
        </div>

        <div className="flex justify-between items-center text-[18px] text-[#333] pb-1 px-1">
          <span className="font-bold">Total</span>
          <span className="text-[20px] font-bold text-[#5b3d8e]">
            ₹{total.toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  );
}
