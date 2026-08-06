import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNavigationStore } from '../shared/store/navigationStore';
import AccountPageBanner from './components/AccountPageBanner';
import AccountLayout from './components/AccountLayout';

/**
 * AccountPage
 * Top-level route wrapper for all /my-account/* pages.
 * Includes Auth Guard: redirects guests to home and opens Login Drawer.
 */
export default function AccountPage() {
  const { isLoggedIn, setLoginDrawerOpen } = useNavigationStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/', { replace: true });
      setLoginDrawerOpen(true);
    }
  }, [isLoggedIn, navigate, setLoginDrawerOpen]);

  if (!isLoggedIn) return null;

  return (
    <div className="min-h-[60vh] bg-white">
      {/* Full-width purple banner */}
      <AccountPageBanner />

      {/* Sidebar + page content */}
      <AccountLayout />
    </div>
  );
}
