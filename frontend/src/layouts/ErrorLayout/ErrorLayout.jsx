import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Home, ArrowLeft } from 'lucide-react';

export default function ErrorLayout() {
  const location = useLocation();
  const isNotFound = location.pathname !== '/admin';

  return (
    <div className="min-h-screen bg-[#fafaf7] flex flex-col justify-center items-center p-6 text-center select-none">
      <div className="max-w-md w-full bg-white border border-brand-100 p-10 rounded-3xl shadow-xl shadow-brand-900/5 flex flex-col items-center relative overflow-hidden">
        {/* Decorative background */}
        <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -right-20 w-60 h-60 bg-brand-50 rounded-full blur-3xl opacity-40"></div>
          <div className="absolute -bottom-20 -left-20 w-60 h-60 bg-accent-50 rounded-full blur-3xl opacity-40"></div>
        </div>

        <div className="relative z-10 flex flex-col items-center">
          <div className="w-20 h-20 rounded-2xl bg-brand-50 flex items-center justify-center mb-6">
            <span className="font-display font-bold text-4xl text-brand-400">{isNotFound ? '404' : '!'}</span>
          </div>
          
          <h1 className="font-display font-bold text-2xl text-brand-950 leading-tight mb-2">
            {isNotFound ? 'Page not found' : 'Something went wrong'}
          </h1>
          <p className="text-sm text-zinc-400 font-sans leading-relaxed mb-8 max-w-xs">
            {isNotFound 
              ? 'The page you are looking for might have been moved or does not exist.'
              : 'We encountered an unexpected error. Please try reloading the page.'
            }
          </p>
          
          <div className="flex flex-col sm:flex-row gap-3 w-full">
            <button 
              onClick={() => window.history.back()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 bg-white border border-brand-200 text-brand-700 hover:bg-brand-50 font-medium text-sm py-3 rounded-xl transition-all active:scale-[0.98]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Go back</span>
            </button>
            <Link 
              to="/" 
              className="flex-1 inline-flex items-center justify-center gap-1.5 bg-brand-600 hover:bg-brand-700 text-white font-medium text-sm py-3 rounded-xl transition-all shadow-md shadow-brand-500/10 active:scale-[0.98]"
            >
              <Home className="w-4 h-4" />
              <span>Home</span>
            </Link>
          </div>
          
          <Outlet />
        </div>
      </div>
    </div>
  );
}
