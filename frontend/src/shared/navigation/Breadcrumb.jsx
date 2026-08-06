import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

export default function Breadcrumb() {
  const location = useLocation();
  const pathnames = location.pathname.split('/').filter((x) => x);

  // Don't show breadcrumbs on homepage
  if (pathnames.length === 0) return null;

  return (
    <nav 
      aria-label="Breadcrumb Navigation"
      className="max-w-7xl mx-auto px-4 py-4 text-md sm:text-lg font-medium text-brand-500 font-sans"
    >
      <ol className="flex items-center gap-1.5 flex-wrap">
        
        {/* Home Item */}
        <li className="flex items-center">
          <Link 
            to="/" 
            className="flex items-center gap-1 hover:text-brand-700 transition-colors"
          >
            <Home className="w-5 h-5" />
            <span className="sr-only">Home</span>
          </Link>
        </li>

        {/* Dynamic Route Items */}
        {pathnames.map((value, index) => {
          const to = `/${pathnames.slice(0, index + 1).join('/')}`;
          const isLast = index === pathnames.length - 1;
          const formattedLabel = value
            .replace(/-/g, ' ')
            .replace(/\b\w/g, (char) => char.toUpperCase());

          return (
            <li key={to} className="flex items-center gap-1.5">
              <ChevronRight className="w-4 h-4 text-brand-400 shrink-0" />
              {isLast ? (
                <span className="text-brand-900 font-semibold" aria-current="page">
                  {formattedLabel}
                </span>
              ) : (
                <Link 
                  to={to} 
                  className="hover:text-brand-700 transition-colors"
                >
                  {formattedLabel}
                </Link>
              )}
            </li>
          );
        })}

      </ol>
    </nav>
  );
}
