import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ChevronRight } from 'lucide-react';
import productService from '../../services/product.service';

export default function MegaMenu({ isOpen, onClose }) {
  const [themes, setThemes] = useState([]);

  useEffect(() => {
    productService.getThemes()
      .then(setThemes)
      .catch((err) => console.error('Failed to load themes', err));
  }, []);

  if (!isOpen) return null;

  return (
    <div
      className="absolute top-full left-0 w-full bg-white border-b border-brand-100 shadow-xl z-50 transition-all duration-300 ease-out origin-top animate-fade-in"
      onMouseLeave={onClose}
    >
      <div className="max-w-7xl mx-auto grid grid-cols-4 gap-8 p-8">

        {/* Left Side: Editorial Banner */}
        <div className="col-span-1 bg-gradient-to-br from-brand-900 to-brand-950 rounded-2xl p-6 text-white flex flex-col justify-between relative overflow-hidden shadow-inner">
          <div className="absolute top-0 right-0 w-32 h-32 bg-brand-500/10 rounded-full blur-2xl"></div>
          <div className="absolute -bottom-8 -left-8 w-24 h-24 bg-accent-500/10 rounded-full blur-xl"></div>

          <div>
            <span className="text-[10px] tracking-widest uppercase font-bold text-accent-400">Campaign Spotlight</span>
            <h4 className="font-display font-bold text-xl mt-2 leading-tight">Celebrate Every Festival In Style</h4>
            <p className="text-xs text-brand-200 mt-2 font-sans">Get customized prints for your kids, cousins, and the whole family.</p>
          </div>

          <div className="mt-8">
            <Link
              to="/categories/festival"
              onClick={onClose}
              className="inline-flex items-center gap-1 bg-accent-500 hover:bg-accent-600 text-white font-medium text-xs px-4 py-2.5 rounded-xl shadow-lg shadow-accent-500/20 active:scale-95 transition-all duration-150"
            >
              <span>Explore All Festivals</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Right Side: Scrollable Grid of Festivals */}
        <div className="col-span-3">
          <div className="flex items-center justify-between pb-3 border-b border-brand-50 mb-4">
            <span className="text-xs font-bold text-brand-900 uppercase tracking-wider">Festival & Season Catalog</span>
            <span className="text-xs text-brand-500 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-accent-500" />
              <span>Real, admin-managed themes</span>
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 max-h-[360px] overflow-y-auto pr-2">
            {themes.map((theme) => (
              <Link
                key={theme.slug}
                to={`/categories/${theme.slug}`}
                onClick={onClose}
                className="group flex items-center gap-3 p-3 rounded-xl hover:bg-brand-50/50 border border-transparent hover:border-brand-100 transition-all duration-200"
              >
                <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0 shadow-sm shadow-black/5 bg-white border border-brand-100 flex items-center justify-center">
                  {theme.image ? (
                    <img src={theme.image} alt={theme.name} className="w-full h-full object-contain" loading="lazy" />
                  ) : (
                    <div className="w-full h-full bg-zinc-100"></div>
                  )}
                </div>

                <span className="font-display font-semibold text-sm text-brand-950 group-hover:text-brand-600 transition-colors">
                  {theme.name}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
