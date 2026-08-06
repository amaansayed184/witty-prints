import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useNavigationStore } from '../../shared/store/navigationStore';

const SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

/**
 * AdminGuard — renders BEFORE AdminLayout to prevent it from mounting
 * when the user isn't authenticated. This avoids the flash-of-spinner issue.
 * Also checks session expiry and auto-logs out stale sessions.
 */
export default function AdminGuard({ children }) {
  const location = useLocation();
  const { isLoggedIn, user, logout } = useNavigationStore();

  // Check localStorage directly for auth state (faster than waiting for store)
  const hasToken = !!localStorage.getItem('witty_access_token');
  const hasMockUser = !!localStorage.getItem('witty_mock_user');
  const isAdmin = localStorage.getItem('witty_is_admin') === 'true';
  const isAuthenticated = (hasToken || hasMockUser) && isAdmin;

  // Check session expiry. Date.now() is impure (calling it directly in the
  // render body could disagree with itself across React's double-render
  // checks under Strict Mode/concurrent features) — useState's lazy
  // initializer is the sanctioned way to capture a one-time impure value,
  // since (unlike useMemo) React guarantees it runs exactly once per mount.
  const [now] = useState(() => Date.now());
  const sessionStart = localStorage.getItem('witty_session_start');
  const isExpired = sessionStart && (now - parseInt(sessionStart) > SESSION_DURATION_MS);

  if (isExpired) {
    // Session expired — logout and redirect
    logout();
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  if (!isAuthenticated) {
    // Not logged in or not admin — redirect to login immediately
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  // Also check store state (it may be stale if refreshed)
  if (!isLoggedIn || user?.role !== 'admin') {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return children;
}
