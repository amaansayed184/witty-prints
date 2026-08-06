import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Logo from '../../shared/navigation/Logo';

export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-brand-50/50 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white border border-brand-100 shadow-xl rounded-3xl p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-4">
          <Logo />
          <p className="text-xs text-brand-500 font-sans">Celebrate your special events with custom matching prints</p>
        </div>
        
        <div className="border-t border-brand-50 pt-6">
          <Outlet />
        </div>

        <div className="text-center pt-2">
          <Link to="/" className="text-xs text-brand-500 hover:text-brand-700 inline-flex items-center gap-1.5 transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Homepage</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
