import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useNavigationStore } from '../../modules/shared/store/navigationStore';
import { X, ChevronDown, Sparkles, Layers, LogIn, LogOut, Receipt, UserCog } from 'lucide-react';
import gsap from 'gsap';
import Logo from './Logo';
import { WALLET_ENABLED } from '../../config/features';

export default function MobileMenu() {
  const { isMobileMenuOpen, setMobileMenuOpen, isLoggedIn, user, setLoginDrawerOpen, logout } = useNavigationStore();
  const [showFestivals, setShowFestivals] = useState(false);
  const [showCategories, setShowCategories] = useState(false);

  const sidebarRef = useRef(null);
  const backdropRef = useRef(null);
  const listRef = useRef(null);

  // GSAP animation for mobile drawer opening/closing
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
      gsap.to(backdropRef.current, { opacity: 1, duration: 0.25, ease: 'power2.out' });
      gsap.to(sidebarRef.current, { x: 0, duration: 0.35, ease: 'power3.out' });
    } else {
      document.body.style.overflow = 'unset';
      gsap.to(sidebarRef.current, { x: '-100%', duration: 0.3, ease: 'power3.in' });
      gsap.to(backdropRef.current, { opacity: 0, duration: 0.25, ease: 'power2.in' });
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isMobileMenuOpen]);

  // Click outside backdrop to close
  const handleClose = () => setMobileMenuOpen(false);

  // Mock list of upcoming festivals
  const festivals = [
    "Diwali", "Ganesh Chaturthi", "Christmas", "Ramadan", 
    "Raksha Bandhan", "Janmashtami", "Eid", "Navratri"
  ];

  // Mock categories
  const categories = [
    { name: "Onesies & Bodysuits", slug: "onesies" },
    { name: "Rompers & Playsuits", slug: "rompers" },
    { name: "Sleep Suits", slug: "sleep-suits" },
    { name: "Festive T-Shirts", slug: "t-shirts" }
  ];

  if (!isMobileMenuOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Mobile Navigation Menu">
      {/* Backdrop */}
      <div 
        ref={backdropRef}
        onClick={handleClose}
        className="fixed inset-0 bg-brand-950/40 backdrop-blur-xs opacity-0"
      ></div>

      {/* Drawer */}
      <div 
        ref={sidebarRef}
        className="relative w-full max-w-[280px] bg-white h-full shadow-2xl flex flex-col -translate-x-full z-10"
      >
        {/* Header */}
        <div className="p-4 border-b border-brand-50 flex items-center justify-between">
          <Logo />
          <button 
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-brand-50 hover:bg-brand-100 flex items-center justify-center text-brand-800 transition-colors"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* User Card Area */}
        <div className="p-4 bg-brand-50/30 border-b border-brand-50">
          {!isLoggedIn ? (
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-brand-800">Shop customized premium festival apparel.</span>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setLoginDrawerOpen(true);
                }}
                className="w-full inline-flex items-center justify-center gap-1 bg-brand-600 hover:bg-brand-700 text-white font-medium text-xs py-2.5 rounded-xl transition-all"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 justify-between">
              <Link
                to="/my-account"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 hover:opacity-80 transition-opacity"
              >
                <div className="w-9 h-9 rounded-full bg-brand-100 flex items-center justify-center font-display font-bold text-brand-700">
                  {user?.name.charAt(0)}
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-brand-900 leading-none hover:underline">{user?.name}</span>
                  {WALLET_ENABLED && (
                    <span className="text-[10px] text-brand-400 font-medium mt-1">Points: {user?.points} pts</span>
                  )}
                </div>
              </Link>
              <button 
                onClick={() => logout()}
                className="text-[10px] text-red-500 font-bold border border-red-200 bg-red-50/50 hover:bg-red-50 px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
              >
                <LogOut className="w-3 h-3" />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>

        {/* Links Navigation Body */}
        <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-4 font-display">
          
          {/* 1. Festivals Collapsible List */}
          <div>
            <button 
              onClick={() => setShowFestivals(!showFestivals)}
              className="w-full flex items-center justify-between py-2 text-sm font-semibold text-brand-900"
            >
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent-500" />
                <span>Festivals</span>
              </div>
              <ChevronDown className={`w-4 h-4 transition-transform ${showFestivals ? 'rotate-180' : ''}`} />
            </button>
            
            {showFestivals && (
              <div className="pl-6 pt-2 grid grid-cols-2 gap-2 border-l border-brand-100 ml-2">
                {festivals.map(fest => (
                  <Link 
                    key={fest}
                    to={`/categories/${fest.toLowerCase().replace(/\s+/g, '-')}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-1.5 text-xs text-brand-700 hover:text-brand-600 font-medium"
                  >
                    {fest}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* 2. Categories Collapsible List */}
          <div>
            <button 
              onClick={() => setShowCategories(!showCategories)}
              className="w-full flex items-center justify-between py-2 text-sm font-semibold text-brand-900"
            >
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-brand-500" />
                <span>Categories</span>
              </div>
              <ChevronDown className={`w-4 h-4 transition-transform ${showCategories ? 'rotate-180' : ''}`} />
            </button>

            {showCategories && (
              <div className="pl-6 pt-2 flex flex-col gap-2 border-l border-brand-100 ml-2">
                {categories.map(cat => (
                  <Link 
                    key={cat.slug}
                    to={`/categories/${cat.slug}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-1 text-xs text-brand-700 hover:text-brand-600 font-medium"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            )}
          </div>



          {/* 4. Logged-In User Actions */}
          {isLoggedIn && (
            <div className="border-t border-brand-50 pt-4 mt-2 space-y-1.5">
              <span className="text-[10px] font-bold text-brand-400 uppercase tracking-widest block mb-2 px-1">My Dashboard</span>
              
              <Link 
                to="/my-account" 
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 p-2 rounded-lg hover:bg-brand-50 text-xs font-semibold text-brand-800"
              >
                <UserCog className="w-4 h-4 text-brand-400" />
                <span>Account Profile</span>
              </Link>
              <Link 
                to="/my-account/orders" 
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 p-2 rounded-lg hover:bg-brand-50 text-xs font-semibold text-brand-800"
              >
                <Receipt className="w-4 h-4 text-brand-400" />
                <span>My Orders</span>
              </Link>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
