import React from 'react';
import { AlertCircle } from 'lucide-react';

/**
 * NoticeBanner
 * Amber/gold WooCommerce-style notice bar.
 * Matches the reference: gold background, circle info icon, dark text.
 *
 * @param {string}  message   - Main notice text
 * @param {React.ReactNode} children - Optional inline link/element after message
 * @param {string}  className - Extra classes
 */
export default function NoticeBanner({ message, children, className = '' }) {
  return (
    <div
      className={`flex items-start gap-3 bg-[#c9a227] text-white px-5 py-4 rounded-[4px] mb-6 ${className}`}
      role="alert"
    >
      <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-white" />
      <p className="text-sm leading-snug">
        {message}
        {children}
      </p>
    </div>
  );
}
