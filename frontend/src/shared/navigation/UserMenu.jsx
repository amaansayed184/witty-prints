import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useNavigationStore } from '../../modules/shared/store/navigationStore';
import { User, LogOut, Receipt, Wallet, UserCog } from 'lucide-react';
import { WALLET_ENABLED } from '../../config/features';

export default function UserMenu() {
  const { isLoggedIn, user, logout, setLoginDrawerOpen } = useNavigationStore();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);

  // Close dropdown on outside clicks (only matters when logged in)
  useEffect(() => {
    function handleOutsideClick(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // ── Not logged in: clicking icon opens the Login Drawer ───────────────
  if (!isLoggedIn) {
    return (
      <button
        onClick={() => setLoginDrawerOpen(true)}
        className="flex items-center justify-center w-11 h-11 lg:w-10 lg:h-10 rounded-xl hover:bg-brand-50 border border-transparent hover:border-brand-100 transition-all duration-200 outline-none text-brand-900 active:scale-95"
        aria-label="Sign in"
      >
        <User className="w-5 h-5" />
      </button>
    );
  }

  // ── Logged in: account dropdown ────────────────────────────────────────
  return (
    <div className="relative" ref={menuRef}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-center w-11 h-11 lg:w-10 lg:h-10 rounded-xl hover:bg-brand-50 border border-transparent hover:border-brand-100 transition-all duration-200 outline-none text-brand-900 active:scale-95"
        aria-label="My Account"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <User className="w-5 h-5" />
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 bg-white border border-brand-100 shadow-xl rounded-2xl py-3 z-50 animate-fade-in origin-top-right">

          {/* Profile Card Header */}
          <div className="px-4 pb-3 mb-2 border-b border-brand-50">
            <Link
              to="/my-account"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 hover:opacity-80 transition-opacity"
            >
              <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center font-display font-bold text-brand-700">
                {user?.name?.charAt(0)}
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-brand-950 hover:underline">{user?.name}</span>
                <span className="text-[10px] text-brand-400 font-medium">{user?.email}</span>
              </div>
            </Link>

            {/* Wallet balance */}
            {WALLET_ENABLED && (
              <div className="mt-3 bg-brand-50/50 border border-brand-100/50 rounded-xl p-2 flex justify-between items-center">
                <div className="flex items-center gap-1">
                  <Wallet className="w-3.5 h-3.5 text-accent-500" />
                  <span className="text-[10px] font-bold text-brand-800 uppercase tracking-wider">Wallet Points</span>
                </div>
                <span className="text-xs font-bold text-brand-700">{user?.points} pts</span>
              </div>
            )}
          </div>

          {/* Menu Links */}
          <div className="px-2">
            <Link
              to="/my-account"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-xs text-brand-800 hover:text-brand-600 hover:bg-brand-50/50 font-medium rounded-lg transition-colors"
            >
              <UserCog className="w-4 h-4 text-brand-400" />
              <span>My Profile</span>
            </Link>
            <Link
              to="/my-account/orders"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-xs text-brand-800 hover:text-brand-600 hover:bg-brand-50/50 font-medium rounded-lg transition-colors"
            >
              <Receipt className="w-4 h-4 text-brand-400" />
              <span>Order History</span>
            </Link>
          </div>

          {/* Logout */}
          <div className="border-t border-brand-50 mt-2 pt-2 px-2">
            <button
              onClick={() => { logout(); setIsOpen(false); }}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50/50 font-medium rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

