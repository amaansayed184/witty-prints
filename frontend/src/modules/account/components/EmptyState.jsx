import React from 'react';
import { Link } from 'react-router-dom';

/**
 * EmptyState
 * Reusable empty state component for Orders, Downloads, Wishlist pages.
 * Shows an optional icon, heading, message, and CTA button.
 *
 * @param {string}  message   - Main message text
 * @param {string}  buttonLabel - CTA button text
 * @param {string}  buttonTo    - React Router link for the CTA
 * @param {string}  className   - Extra wrapper classes
 */
export default function EmptyState({ message, buttonLabel, buttonTo, className = '', centered = false }) {
  return (
    <div className={`flex flex-col ${centered ? 'items-center text-center justify-center' : 'items-start'} gap-4 ${className}`}>
      <p className="text-sm text-gray-600">{message}</p>
      {buttonLabel && buttonTo && (
        <Link
          to={buttonTo}
          className="inline-flex items-center justify-center px-6 py-2.5 bg-[#5b3d8e] hover:bg-[#4a3075] text-white text-sm font-medium rounded-[4px] transition-colors duration-200"
        >
          {buttonLabel}
        </Link>
      )}
    </div>
  );
}
