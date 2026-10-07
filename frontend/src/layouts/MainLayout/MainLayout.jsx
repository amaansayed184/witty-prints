import React, { useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import OfflineBanner from '../../pwa/OfflineBanner';
import InstallPrompt from '../../pwa/InstallPrompt';
import useScrollTriggers from '../../modules/shared/hooks/useScrollTriggers';
import SmoothCursor from '../../festival/SmoothCursor';
import { TopBar, Navbar, Footer, Breadcrumb, SearchDrawer, CartDrawer, MobileMenu, LoginDrawer } from '../../shared/navigation';

// Routes that render full-bleed (edge-to-edge) page content
const LISTING_PATTERNS = [/^\/categories/, /^\/theme/];
const ACCOUNT_PATTERNS = [/^\/my-account/, /^\/auth/, /^\/cart/, /^\/checkout/, /^\/order-success/];

function isListing(pathname) {
  return LISTING_PATTERNS.some((re) => re.test(pathname));
}
function isAccount(pathname) {
  return ACCOUNT_PATTERNS.some((re) => re.test(pathname));
}

// Money / sign-in flows stay still: no scroll-in animation there.
const NO_SCROLL_ANIM = [/^\/checkout/, /^\/order-success/, /^\/auth/];

export default function MainLayout() {
  const location = useLocation();
  const isHome = location.pathname === '/';
  const isListingPg = isListing(location.pathname);
  const isAccountPg = isAccount(location.pathname);
  const layoutRef = useRef(null);

  // Headings, cards and columns slide up and fade in as they scroll into view, site-wide.
  useScrollTriggers(layoutRef, { enabled: !NO_SCROLL_ANIM.some((re) => re.test(location.pathname)) });

  return (
    <div ref={layoutRef} className="min-h-screen flex flex-col bg-white">
      {/* Skip to content — accessibility */}
      <a href="#main-content" className="skip-link">Skip to content</a>

      {/* 1. Global Announcement Top Bar */}
      <TopBar />
      <OfflineBanner />

      {/* 2. Scroll-sensitive Navigation Header */}
      <Navbar />

      {/* 3. Main Content Container */}
      {isHome ? (
        <main id="main-content" className="flex-1 w-full flex flex-col">
          <Outlet />
        </main>
      ) : isAccountPg ? (
        /* My Account pages — full-width, no breadcrumb (AccountPageBanner handles header) */
        <main id="main-content" className="flex-1 w-full flex flex-col overflow-x-hidden">
          <Outlet />
        </main>
      ) : isListingPg ? (
        /* Product Listing pages — full-width, breadcrumb shown inside a contained row */
        <main id="main-content" className="flex-1 w-full flex flex-col overflow-x-hidden">
          {/* Breadcrumb in a contained row */}
          <div className="w-full max-w-7xl mx-auto">
            <Breadcrumb />
          </div>
          {/* Full-width page content */}
          <Outlet />
        </main>
      ) : (
        <main id="main-content" className="flex-1 w-full flex flex-col">
          {/* Dynamic Navigation Breadcrumbs */}
          <div className="max-w-7xl mx-auto w-full">
            <Breadcrumb />
          </div>

          {/* Dynamic Nested Routes — pages handle their own max-width/padding */}
          <div className="flex-1">
            <Outlet />
          </div>
        </main>
      )}

      {/* 4. Footer */}
      <Footer />

      {/* 5. Drawers / Modals (Triggered globally via Zustand state) */}
      <SearchDrawer />
      <CartDrawer />
      <LoginDrawer />
      <InstallPrompt />
      <SmoothCursor />
      <MobileMenu />
    </div>
  );
}
