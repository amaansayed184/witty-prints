import React from 'react';
import { Plus, Minus } from 'lucide-react';

export default function QuantitySelector({
  value = 1,
  onChange,
  min = 1,
  max,
  disabled = false,
  className = '',
}) {
  const handleDecrease = () => {
    if (value > min && onChange) {
      onChange(value - 1);
    }
  };

  const handleIncrease = () => {
    if ((max === undefined || value < max) && onChange) {
      onChange(value + 1);
    }
  };

  return (
    <div 
      className={`inline-flex items-center border border-brand-200 bg-white rounded-xl overflow-hidden shadow-xs shrink-0 select-none ${
        disabled ? 'opacity-50 cursor-not-allowed' : ''
      } ${className}`}
    >
      <button
        type="button"
        disabled={disabled || value <= min}
        onClick={handleDecrease}
        className="p-2 text-brand-600 hover:bg-brand-50 hover:text-brand-900 active:scale-90 transition-all disabled:opacity-30 disabled:hover:bg-transparent"
        aria-label="Decrease quantity"
      >
        <Minus className="w-3.5 h-3.5" />
      </button>
      
      <span className="px-3 text-xs font-semibold text-brand-850 min-w-8 text-center">
        {value}
      </span>
      
      <button
        type="button"
        disabled={disabled || (max !== undefined && value >= max)}
        onClick={handleIncrease}
        className="p-2 text-brand-600 hover:bg-brand-50 hover:text-brand-900 active:scale-90 transition-all disabled:opacity-30 disabled:hover:bg-transparent"
        aria-label="Increase quantity"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
