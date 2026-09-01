import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useNavigationStore } from '../shared/store/navigationStore';
import AccountPageBanner from './components/AccountPageBanner';
import AccountLayout from './components/AccountLayout';

/**
 * AccountPage
 * Top-level route wrapper for all /my-account/* pages.
 * Includes Auth Guard: redirects guests to home and opens Login Drawer -
 * except for /my-account/wishlist, which works for guests too (a local,
 * unsynced wishlist until they log in - see navigationStore.js).
 */
export default function AccountPage() {
  const { isLoggedIn, setLoginDrawerOpen } = useNavigationStore();
  const navigate = useNavigate();
  const location = useLocation();
  const isGuestExemptRoute = location.pathname.endsWith('/wishlist');

  useEffect(() => {
    if (!isLoggedIn && !isGuestExemptRoute) {
      navigate('/', { replace: true });
      setLoginDrawerOpen(true);
    }
  }, [isLoggedIn, isGuestExemptRoute, navigate, setLoginDrawerOpen]);

  if (!isLoggedIn && !isGuestExemptRoute) return null;

  return (
    <div className="min-h-[60vh] bg-white">
      {/* Full-width purple banner */}
      <AccountPageBanner />

      {/* Sidebar + page content */}
      <AccountLayout />
    </div>
  );
}
