import React from 'react';

export default function Badge({
  children,
  variant = 'brand', // brand, accent, success, warning, danger, neutral
  className = '',
}) {
  const variants = {
    brand: 'bg-brand-50 text-brand-700 border border-brand-100',
    accent: 'bg-accent-50 text-accent-700 border border-accent-100',
    success: 'bg-emerald-50 text-emerald-700 border border-emerald-100',
    warning: 'bg-amber-50 text-amber-700 border border-amber-100',
    danger: 'bg-red-50 text-red-700 border border-red-100',
    neutral: 'bg-brand-100/50 text-brand-600 border border-brand-200/45',
  };

  return (
    <span 
      className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider select-none ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
