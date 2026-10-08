import { Link } from 'react-router-dom';
import { Home, ArrowLeft, Search, ShoppingBag } from 'lucide-react';
import SEO from './SEO';
import Container from './Container';

export default function NotFoundPage() {
  return (
    <div className="min-h-[80vh] bg-white flex items-center justify-center">
      <SEO title="Page Not Found" description="The page you're looking for doesn't exist or has been moved." noindex />

      <Container clean className="py-12 sm:py-20">
        <div className="max-w-lg mx-auto text-center">
          {/* Decorative 404 */}
          <div className="relative mb-8">
            <div className="text-[120px] sm:text-[160px] font-display font-bold text-brand-100 leading-none select-none">
              404
            </div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="bg-white rounded-2xl p-4 shadow-xl shadow-brand-900/5 border border-brand-100">
                <div className="w-20 h-20 rounded-2xl bg-brand-50 flex items-center justify-center">
                  <Search className="w-10 h-10 text-brand-400" />
                </div>
              </div>
            </div>
          </div>

          <h1 className="font-display font-bold text-3xl sm:text-4xl text-brand-950 mb-3">
            Page not found
          </h1>
          <p className="text-brand-500 text-sm sm:text-base leading-relaxed mb-8 max-w-sm mx-auto">
            The page you&rsquo;re looking for might have been moved, renamed, or doesn&rsquo;t exist. Let&rsquo;s get you back on track.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => window.history.back()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white border border-brand-200 text-brand-700 hover:bg-brand-50 font-semibold text-sm rounded-xl transition-all active:scale-[0.98]"
            >
              <ArrowLeft className="w-4 h-4" />
              Go back
            </button>
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm rounded-xl transition-all shadow-md shadow-brand-500/10 active:scale-[0.98]"
            >
              <Home className="w-4 h-4" />
              Homepage
            </Link>
            <Link
              to="/categories"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-accent-500 hover:bg-accent-600 text-white font-semibold text-sm rounded-xl transition-all shadow-md shadow-accent-500/10 active:scale-[0.98]"
            >
              <ShoppingBag className="w-4 h-4" />
              Shop Now
            </Link>
          </div>

          {/* Quick Links */}
          <div className="mt-12 pt-8 border-t border-brand-100">
            <p className="text-sm text-brand-400 mb-4">Popular pages you might be looking for:</p>
            <div className="flex flex-wrap justify-center gap-2">
              {[
                { label: 'Onesies', href: '/categories/onesie' },
                { label: 'Rompers', href: '/categories/romper' },
                { label: 'Sleep Suits', href: '/categories/sleep-suit' },
                { label: 'T-Shirts', href: '/categories/t-shirt' },
                { label: 'My Account', href: '/my-account' },
                { label: 'Cart', href: '/cart' },
              ].map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  className="px-3 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-600 hover:text-brand-700 text-xs font-medium rounded-lg transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
