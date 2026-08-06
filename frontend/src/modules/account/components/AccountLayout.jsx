import React from 'react';
import { Outlet } from 'react-router-dom';
import AccountSidebar from './AccountSidebar';

/**
 * AccountLayout
 * Two-column layout used on all My Account pages.
 *
 * Desktop:
 *   [Sidebar 270px] | [Main content flex-1]
 *
 * Mobile:
 *   [Accordion sidebar toggle]
 *   [Main content full width]
 */
export default function AccountLayout() {
  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row gap-0 md:gap-8 items-start">
        {/* Left: Sidebar navigation */}
        <AccountSidebar />

        {/* Right: Page content via Outlet */}
        <main className="flex-1 min-w-0 w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
