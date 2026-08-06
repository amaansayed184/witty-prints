import React from 'react';
import Loader from './Loader'; // We'll make Loader next

export default function Button({
  children,
  type = 'button',
  variant = 'primary', // primary, secondary, outline, text, danger
  size = 'md', // sm, md, lg
  loading = false,
  disabled = false,
  leftIcon = null,
  rightIcon = null,
  className = '',
  onClick,
  ...props
}) {
  // Styles configuration
  const baseStyle = 'inline-flex items-center justify-center font-display font-semibold transition-all duration-200 focus:outline-none rounded-xl disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] select-none';
  
  const variants = {
    primary: 'bg-brand-600 hover:bg-brand-700 text-white shadow-md shadow-brand-500/10 focus-visible:ring-2 focus-visible:ring-brand-500',
    secondary: 'bg-accent-500 hover:bg-accent-600 text-white shadow-md shadow-accent-500/10 focus-visible:ring-2 focus-visible:ring-accent-500',
    outline: 'bg-white border border-brand-200 text-brand-850 hover:bg-brand-50/50 hover:border-brand-300 focus-visible:ring-2 focus-visible:ring-brand-500',
    text: 'bg-transparent text-brand-700 hover:text-brand-900 hover:bg-brand-50/40',
    danger: 'bg-red-600 hover:bg-red-700 text-white focus-visible:ring-2 focus-visible:ring-red-500',
  };

  const sizes = {
    sm: 'px-3.5 py-1.5 text-xs',
    md: 'px-5 py-2.5 text-xs',
    lg: 'px-7 py-3.5 text-sm',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`${baseStyle} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading ? (
        <span className="flex items-center gap-1.5">
          <Loader size="xs" variant={variant === 'outline' || variant === 'text' ? 'dark' : 'light'} />
          <span>Processing...</span>
        </span>
      ) : (
        <span className="flex items-center justify-center gap-1.5">
          {leftIcon && <span className="shrink-0">{leftIcon}</span>}
          <span>{children}</span>
          {rightIcon && <span className="shrink-0">{rightIcon}</span>}
        </span>
      )}
    </button>
  );
}
