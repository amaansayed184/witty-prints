import React, { forwardRef } from 'react';

const Input = forwardRef(({
  label,
  type = 'text',
  error,
  helperText,
  disabled = false,
  leftIcon = null,
  rightIcon = null,
  className = '',
  id,
  ...props
}, ref) => {
  const inputId = id || `input-${Math.random().toString(36).substr(2, 9)}`;

  return (
    <div className={`flex flex-col gap-1.5 w-full font-sans ${className}`}>
      {/* Label */}
      {label && (
        <label 
          htmlFor={inputId} 
          className="text-[11px] font-bold text-brand-850 uppercase tracking-wide select-none"
        >
          {label}
        </label>
      )}

      {/* Input container */}
      <div className="relative flex items-center">
        {/* Left Icon */}
        {leftIcon && (
          <span className="absolute left-3.5 text-brand-400 select-none pointer-events-none shrink-0">
            {leftIcon}
          </span>
        )}

        <input
          ref={ref}
          id={inputId}
          type={type}
          disabled={disabled}
          className={`w-full px-4 py-3 bg-brand-50/50 border rounded-xl text-xs text-brand-900 placeholder-brand-400 outline-none transition-all focus:bg-white disabled:opacity-50 disabled:cursor-not-allowed ${
            leftIcon ? 'pl-10' : ''
          } ${
            rightIcon ? 'pr-10' : ''
          } ${
            error 
              ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500' 
              : 'border-brand-200 focus:border-brand-500 focus:ring-1 focus:ring-brand-500'
          }`}
          {...props}
        />

        {/* Right Icon */}
        {rightIcon && (
          <span className="absolute right-3.5 text-brand-400 select-none pointer-events-none shrink-0">
            {rightIcon}
          </span>
        )}
      </div>

      {/* Error / Helper text */}
      {error ? (
        <span className="text-[10px] font-semibold text-red-500 block px-0.5">
          {error}
        </span>
      ) : helperText ? (
        <span className="text-[10px] text-brand-400 block px-0.5">
          {helperText}
        </span>
      ) : null}
    </div>
  );
});

Input.displayName = 'Input';

export default Input;
