import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNavigationStore } from '../../shared/store/navigationStore';

/**
 * LogoutPage
 * Clears the mock auth state and redirects to home.
 * No UI needed — this is just a route action.
 */
export default function LogoutPage() {
  const logout = useNavigationStore((s) => s.logout);
  const navigate = useNavigate();

  useEffect(() => {
    logout();
    navigate('/', { replace: true });
  }, [logout, navigate]);

  return (
    <div className="text-sm text-gray-500 py-4">Logging out…</div>
  );
}
