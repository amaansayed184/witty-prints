import React from 'react';

export default function Loader({
  size = 'md', // xs, sm, md, lg, xl
  variant = 'brand', // brand, accent, light, dark
  className = '',
  fullscreen = false,
}) {
  const sizes = {
    xs: 'w-3.5 h-3.5 border',
    sm: 'w-5 h-5 border-2',
    md: 'w-8 h-8 border-2',
    lg: 'w-12 h-12 border-3',
    xl: 'w-16 h-16 border-4',
  };

  const variants = {
    brand: 'border-brand-200 border-t-brand-600',
    accent: 'border-accent-100 border-t-accent-500',
    light: 'border-white/30 border-t-white',
    dark: 'border-brand-100 border-t-brand-900',
  };

  const spinner = (
    <div 
      className={`rounded-full animate-spin ${sizes[size]} ${variants[variant]} ${className}`}
      role="status"
      aria-label="Loading"
    >
      <span className="sr-only">Loading...</span>
    </div>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 bg-white/70 backdrop-blur-xs flex items-center justify-center z-50">
        {spinner}
      </div>
    );
  }

  return spinner;
}
