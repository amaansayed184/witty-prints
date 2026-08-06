import React from 'react';
import { Link } from 'react-router-dom';

/**
 * AccountPageBanner
 * The full-width deep-purple page header shown on all My Account pages.
 * Replicates the WooCommerce page banner from festival.wittyprints.in.
 *
 * Layout:
 *   [Purple background]
 *     My account          ← h1, large white bold
 *     Home / My account   ← breadcrumb, smaller white text
 */
export default function AccountPageBanner() {
  return (
    <div className="w-full bg-[#5b3d8e] py-8 px-4">
      <div className="max-w-7xl mx-auto px-4">
        <h1 className="text-[32px] font-bold text-white leading-tight mb-2">
          My account
        </h1>
        <nav className="flex items-center gap-2 text-sm text-white/80">
          <Link
            to="/"
            className="hover:text-white transition-colors"
          >
            Home
          </Link>
          <span className="text-white/60">/</span>
          <span className="text-white font-medium">My account</span>
        </nav>
      </div>
    </div>
  );
}
