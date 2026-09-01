import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search, Heart, ShoppingBag } from 'lucide-react';
import { useNavigationStore } from '../../modules/shared/store/navigationStore';
import UserMenu from './UserMenu';

export default function NavbarActions() {
  const { setSearchOpen, wishlist, cartItems } = useNavigationStore();
  const navigate = useNavigate();

  const totalCartQty = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const wishlistCount = wishlist.length;

  const handleWishlistClick = (e) => {
    e.preventDefault();
    // Wishlist works for guests too now (local, unsynced until login) -
    // see navigationStore.js and AccountPage.jsx's matching route exemption.
    navigate('/my-account/wishlist');
  };

  return (
    <div className="flex items-center gap-1 sm:gap-2">
      
      {/* 1. Universal Search Trigger */}
      <button
        onClick={() => setSearchOpen(true)}
        className="flex items-center justify-center w-11 h-11 lg:w-10 lg:h-10 rounded-xl hover:bg-brand-50 border border-transparent hover:border-brand-100 transition-all duration-200 outline-none text-brand-900 active:scale-95"
        aria-label="Open search drawer"
      >
        <Search className="w-5 h-5" />
      </button>

      {/* 2. Wishlist Trigger Page Button */}
      <button
        onClick={handleWishlistClick}
        className="relative flex items-center justify-center w-11 h-11 lg:w-10 lg:h-10 rounded-xl hover:bg-brand-50 border border-transparent hover:border-brand-100 transition-all duration-200 outline-none text-brand-900 active:scale-95 cursor-pointer"
        aria-label={`Wishlist - contains ${wishlistCount} items`}
      >
        <Heart className="w-5 h-5" />
        {wishlistCount > 0 && (
          <span className="absolute top-2 right-2 lg:top-1.5 lg:right-1.5 w-4 h-4 bg-accent-500 text-white rounded-full flex items-center justify-center text-[9px] font-bold select-none shadow-sm shadow-accent-500/20">
            {wishlistCount}
          </span>
        )}
      </button>

      {/* 3. Shopping Cart Page Link */}
      <Link
        to="/cart"
        className="relative flex items-center justify-center w-11 h-11 lg:w-10 lg:h-10 rounded-xl hover:bg-brand-50 border border-transparent hover:border-brand-100 transition-all duration-200 outline-none text-brand-900 active:scale-95"
        aria-label={`Shopping cart - contains ${totalCartQty} items`}
      >
        <ShoppingBag className="w-5 h-5" />
        {totalCartQty > 0 && (
          <span className="absolute top-2 right-2 lg:top-1.5 lg:right-1.5 w-4 h-4 bg-brand-600 text-white rounded-full flex items-center justify-center text-[9px] font-bold select-none shadow-sm shadow-brand-500/20">
            {totalCartQty}
          </span>
        )}
      </Link>

      {/* 4. User Profile Dropdown Menu */}
      <UserMenu />

    </div>
  );
}
