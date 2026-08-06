import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/**
 * AccountFormInput
 * WooCommerce-style form input.
 * Label sits above the input, thin gray border, proper height.
 * Supports password visibility toggle.
 *
 * @param {string}  label       - Field label text
 * @param {string}  id          - Input id (also used for htmlFor)
 * @param {string}  type        - Input type (text, email, password)
 * @param {string}  value       - Controlled value
 * @param {function} onChange   - Change handler
 * @param {string}  placeholder - Placeholder text
 * @param {string}  helperText  - Small italic helper text below input
 * @param {boolean} required    - Show asterisk on label
 * @param {string}  className   - Extra wrapper classes
 */
export default function AccountFormInput({
  label,
  id,
  type = 'text',
  value,
  onChange,
  placeholder = '',
  helperText,
  required = false,
  className = '',
  ...rest
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className={`flex flex-col gap-1 w-full ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="text-sm text-gray-700 font-normal"
        >
          {label}
          {required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}

      <div className="relative flex items-center">
        <input
          id={id}
          type={resolvedType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full h-10 px-3 border border-gray-300 rounded-[4px] text-sm text-gray-800 bg-white outline-none focus:border-[#5b3d8e] focus:ring-1 focus:ring-[#5b3d8e] transition-all placeholder-gray-400"
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-3 text-gray-400 hover:text-gray-600 transition-colors"
            tabIndex={-1}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>

      {helperText && (
        <span className="text-xs text-gray-500 italic mt-0.5">{helperText}</span>
      )}
    </div>
  );
}
