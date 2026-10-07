import React, { useState, useEffect } from 'react';
import Logo from '../Logo';
import DesktopMenu from '../DesktopMenu';
import NavbarActions from '../NavbarActions';
import MobileMenuButton from '../MobileMenuButton';
import FestivalDecor from '../../../festival/FestivalDecor';

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      // No backdrop-blur and no transition-all: a blurred sticky layer is
      // re-rasterised on every scroll frame (costly on phones) and 95% white
      // hides nothing the blur was softening.
      className={`sticky top-0 left-0 w-full z-40 transition-[background-color,box-shadow,border-color] duration-300 h-[64px] lg:h-[80px] ${isScrolled
          ? "bg-white/95 shadow-sm border-b border-gray-100"
          : "bg-white border-b border-transparent"
        }`}
    >
      <div className="w-full px-4 sm:px-6 md:px-10 lg:px-16 h-full flex items-center justify-between">

        {/* Left Section: Mobile Menu Trigger + Logo */}
        <div className="flex items-center gap-3">
          <MobileMenuButton />
          <Logo />
        </div>

        {/* Middle Section: Desktop Navigation Links */}
        <DesktopMenu />

        {/* Right Section: Universal Actions (Search, Wishlist, Cart, Profile) */}
        <NavbarActions />

      </div>
      <FestivalDecor slot="header" scrolled={isScrolled} />
    </header>
  );
}
