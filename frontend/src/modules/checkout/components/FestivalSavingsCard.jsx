import React from 'react';

/**
 * FestivalSavingsCard
 * Replicates the original checkout page's Festival Savings card:
 * - Emoji lists with specific spacing.
 * - Simple bordered container, padding, dynamic subtext calculation.
 */
export default function FestivalSavingsCard({ subtotal = 0 }) {
  let nextTierMessage;

  if (subtotal >= 2396) {
    nextTierMessage = '🎉 Maximum savings of ₹300 unlocked!';
  } else if (subtotal >= 1797) {
    const diff = (2396 - subtotal).toFixed(0);
    nextTierMessage = `Add Festival items worth ₹${diff} more to unlock the next discount.`;
  } else if (subtotal >= 1198) {
    const diff = (1797 - subtotal).toFixed(0);
    nextTierMessage = `Add Festival items worth ₹${diff} more to unlock the next discount.`;
  } else {
    const diff = (1198 - subtotal).toFixed(0);
    nextTierMessage = `Add Festival items worth ₹${diff} more to unlock the next discount.`;
  }

  return (
    <div className="border border-[#e5e5e5] bg-white p-4">
      <div className="text-[19px] font-bold text-[#333] mb-2.5 flex items-center gap-1.5">
        <span>🎉</span>
        <span>Festival Savings</span>
      </div>
      
      <ul className="space-y-1.5">
        <li className="text-[16px] text-[#555] font-semibold flex items-center gap-2">
          <span>🛍️</span>
          <span>Shop for ₹1198 &amp; Get ₹100 OFF</span>
        </li>
        <li className="text-[16px] text-[#555] font-semibold flex items-center gap-2">
          <span>🛍️</span>
          <span>Shop for ₹1797 &amp; Get ₹200 OFF</span>
        </li>
        <li className="text-[16px] text-[#555] font-semibold flex items-center gap-2">
          <span>🛍️</span>
          <span>Shop for ₹2396 &amp; Get ₹300 OFF</span>
        </li>
      </ul>

      {nextTierMessage && (
        <div className="mt-3 pt-3 border-t border-[#eee] text-[16px] font-medium text-[#c084fc] flex items-center gap-1.5">
          <span>💡</span>
          <span>{nextTierMessage}</span>
        </div>
      )}
    </div>
  );
}
