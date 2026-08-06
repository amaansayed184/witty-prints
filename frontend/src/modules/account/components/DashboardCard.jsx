import React from 'react';
import { Link } from 'react-router-dom';

/**
 * DashboardCard
 * A single clickable icon card used in the 3×2 dashboard grid.
 * Matches the WooCommerce style: border, centered icon, label text, hover shadow.
 *
 * @param {React.ReactNode} icon   - Lucide icon element
 * @param {string}          label  - Card label text
 * @param {string}          to     - React Router link target
 * @param {function}        onClick - Optional click handler (for logout)
 */
export default function DashboardCard({ icon, label, to, onClick }) {
  const content = (
    <div className="flex flex-col items-center justify-center gap-3 py-10 px-6 border border-gray-200 rounded-[4px] cursor-pointer hover:shadow-[0_2px_12px_rgba(0,0,0,0.08)] hover:border-gray-300 transition-all duration-200 group">
      <span className="text-gray-400 group-hover:text-[#5b3d8e] transition-colors duration-200">
        {icon}
      </span>
      <span className="text-sm text-gray-700 group-hover:text-[#5b3d8e] transition-colors duration-200">
        {label}
      </span>
    </div>
  );

  if (onClick) {
    return (
      <button onClick={onClick} className="w-full text-left">
        {content}
      </button>
    );
  }

  return <Link to={to}>{content}</Link>;
}
