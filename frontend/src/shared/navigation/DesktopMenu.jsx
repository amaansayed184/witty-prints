import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import MegaMenu from './MegaMenu';
import { ChevronDown, Layers } from 'lucide-react';

export default function DesktopMenu() {
  const [isFestivalsOpen, setIsFestivalsOpen] = useState(false);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);

  // Category listings — slugs match the real catalog category slugs
  // ('onesie'/'romper'/'sleep-suit'/'tshirt', see product.service.js
  // normalizeCategorySlug). "Accessories & Gifts" was removed — no such
  // category exists in the catalog, so it never resolved to real products.
  const categories = [
    { name: "Onesies & Bodysuits", slug: "onesie" },
    { name: "Rompers & Playsuits", slug: "romper" },
    { name: "Sleep Suits", slug: "sleep-suit" },
    { name: "Festive T-Shirts", slug: "tshirt" }
  ];

  return (
    <nav className="hidden lg:flex items-center gap-8 h-full" aria-label="Desktop Primary Navigation">
      
      {/* 1. Festivals Mega Menu Trigger */}
      <div 
        className="h-full flex items-center"
        onMouseEnter={() => setIsFestivalsOpen(true)}
        onMouseLeave={() => setIsFestivalsOpen(false)}
      >
        <button 
          className={`flex items-center gap-1 font-display font-semibold text-[21.4px] transition-colors duration-200 outline-none h-full border-b-2 py-1 ${
            isFestivalsOpen 
              ? 'text-brand-600 border-brand-500' 
              : 'text-brand-900 border-transparent hover:text-brand-600'
          }`}
          aria-expanded={isFestivalsOpen}
          aria-haspopup="true"
        >
          <span>Festivals</span>
          <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isFestivalsOpen ? 'rotate-180' : ''}`} />
        </button>

        <MegaMenu isOpen={isFestivalsOpen} onClose={() => setIsFestivalsOpen(false)} />
      </div>

      {/* 2. Categories Custom Dropdown */}
      <div 
        className="relative h-full flex items-center"
        onMouseEnter={() => setIsCategoriesOpen(true)}
        onMouseLeave={() => setIsCategoriesOpen(false)}
      >
        <button 
          className={`flex items-center gap-1 font-display font-semibold text-[21.4px] transition-colors duration-200 outline-none h-full border-b-2 py-1 ${
            isCategoriesOpen
              ? 'text-brand-600 border-brand-500' 
              : 'text-brand-900 border-transparent hover:text-brand-600'
          }`}
          aria-expanded={isCategoriesOpen}
          aria-haspopup="true"
        >
          <span>Categories</span>
          <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isCategoriesOpen ? 'rotate-180' : ''}`} />
        </button>

        {isCategoriesOpen && (
          <div className="absolute top-full left-0 w-56 bg-white border border-brand-100 shadow-lg rounded-xl py-2 z-50 animate-fade-in">
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                to={`/categories/${cat.slug}`}
                onClick={() => setIsCategoriesOpen(false)}
                className="flex items-center gap-2 px-4 py-2.5 text-xs text-brand-800 hover:text-brand-600 hover:bg-brand-50/50 font-medium transition-colors"
              >
                <Layers className="w-3.5 h-3.5 text-brand-400" />
                <span>{cat.name}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </nav>
  );
}
