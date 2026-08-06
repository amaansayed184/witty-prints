import React from 'react';

export default function Price({
  amount,
  originalAmount,
  currency = '₹',
  className = '',
  size = 'md', // sm, md, lg
}) {
  const formattedAmount = `${currency}${amount}`;
  const formattedOriginal = originalAmount ? `${currency}${originalAmount}` : null;

  // Calculate percentage discount
  const discountPercent = originalAmount && originalAmount > amount
    ? Math.round(((originalAmount - amount) / originalAmount) * 100)
    : 0;

  const sizes = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base sm:text-lg',
  };

  return (
    <div className={`flex items-baseline flex-wrap gap-1.5 font-display ${className}`}>
      
      {/* Current/Sale Price */}
      <span className={`font-bold text-brand-950 ${sizes[size]}`}>
        {formattedAmount}
      </span>

      {/* Original price (crossed out) */}
      {formattedOriginal && (
        <>
          <span className="text-[10px] sm:text-xs text-brand-400 line-through font-medium">
            {formattedOriginal}
          </span>
          {discountPercent > 0 && (
            <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-1 rounded uppercase tracking-wider font-sans ml-0.5">
              {discountPercent}% OFF
            </span>
          )}
        </>
      )}
    </div>
  );
}
