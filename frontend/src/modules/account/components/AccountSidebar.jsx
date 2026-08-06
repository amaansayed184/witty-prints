import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { accountNavItems } from '../mock/accountData';

/**
 * AccountSidebar
 * WooCommerce-style account navigation sidebar.
 *
 * Desktop: always visible, ~270px wide.
 * Mobile: collapses into an accordion-style toggle.
 *
 * Active item → light gray background + bold + rounded corners.
 */
export default function AccountSidebar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navContent = (
    <nav>
      <ul className="flex flex-col">
        {accountNavItems.map((item) => (
          <li key={item.path}>
            <NavLink
              to={item.path}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block px-4 py-2.5 text-sm rounded-[4px] transition-colors duration-150 ${
                  isActive
                    ? 'bg-gray-100 font-bold text-gray-900'
                    : 'font-normal text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                }`
              }
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );

  return (
    <>
      {/* ── Desktop Sidebar (hidden on mobile) ── */}
      <aside className="hidden md:block w-[270px] shrink-0 pr-8 border-r border-gray-200">
        <h2 className="text-xs font-bold text-gray-800 uppercase tracking-widest mb-3 px-4">
          MY ACCOUNT
        </h2>
        <hr className="border-gray-200 mb-3" />
        {navContent}
      </aside>

      {/* ── Mobile Sidebar (accordion toggle) ── */}
      <div className="md:hidden border border-gray-200 rounded-[4px] mb-6">
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="flex items-center justify-between w-full px-4 py-3 text-sm font-bold text-gray-800 uppercase tracking-widest"
          aria-expanded={mobileOpen}
        >
          <span>MY ACCOUNT</span>
          {mobileOpen ? (
            <ChevronUp className="w-4 h-4 text-gray-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-gray-500" />
          )}
        </button>
        {mobileOpen && (
          <div className="border-t border-gray-200 py-2 px-2">
            {navContent}
          </div>
        )}
      </div>
    </>
  );
}
