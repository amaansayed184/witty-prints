import React from 'react';
import { Menu, X } from 'lucide-react';
import { useNavigationStore } from '../../modules/shared/store/navigationStore';

export default function MobileMenuButton() {
  const { isMobileMenuOpen, setMobileMenuOpen } = useNavigationStore();

  return (
    <button
      onClick={() => setMobileMenuOpen(!isMobileMenuOpen)}
      className="lg:hidden flex items-center justify-center w-11 h-11 lg:w-10 lg:h-10 rounded-xl hover:bg-brand-50 border border-transparent hover:border-brand-100 transition-all duration-200 outline-none text-brand-900 active:scale-95"
      aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
      aria-expanded={isMobileMenuOpen}
    >
      {isMobileMenuOpen ? (
        <X className="w-5 h-5 animate-spin-once" />
      ) : (
        <Menu className="w-5 h-5" />
      )}
    </button>
  );
}
