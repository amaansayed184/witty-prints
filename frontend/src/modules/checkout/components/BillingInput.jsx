import React from 'react';

/**
 * BillingInput
 * Replicates the WooCommerce checkout input field styling:
 * - Label: 14px, normal weight, dark (#333) with red asterisk for required fields.
 * - Input: h-10 (40px), border-[#ddd], rounded-none, outline-none, focus border-[#5b3d8e].
 * - Textarea: same styling, resizable, min-h-[120px].
 */
export default function BillingInput({
  id,
  label,
  type = 'text',
  required = false,
  value,
  onChange,
  placeholder = '',
  as = 'input',
  rows = 5,
  error = '',
}) {
  const baseClass = `
    w-full bg-white text-[#333] text-[14px] font-normal outline-none transition-colors 
    border rounded-none px-3
    ${error ? 'border-red-500 focus:border-red-600' : 'border-[#ddd] focus:border-[#5b3d8e]'}
  `.trim().replace(/\s+/g, ' ');

  return (
    <div className="flex flex-col gap-1 w-full">
      {label && (
        <label htmlFor={id} className="text-[14px] font-normal text-[#333] select-none">
          {label}
          {required && <span className="text-[#cc0000] ml-0.5">*</span>}
        </label>
      )}

      {as === 'textarea' ? (
        <textarea
          id={id}
          name={id}
          rows={rows}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={`${baseClass} py-2 resize-y min-h-[120px]`}
        />
      ) : (
        <input
          id={id}
          name={id}
          type={type}
          required={required}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={`${baseClass} h-10`}
        />
      )}

      {error && (
        <span className="text-[12px] text-red-500 mt-0.5 leading-tight font-medium">
          {error}
        </span>
      )}
    </div>
  );
}
