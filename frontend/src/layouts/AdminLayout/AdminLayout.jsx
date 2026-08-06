import { useState } from 'react';
import { Outlet, Link } from 'react-router-dom';
import { useNavigationStore } from '../../modules/shared/store/navigationStore';
import AdminSidebar from '../../modules/admin/components/AdminSidebar';
import { Store, Bell, Search, LogOut, ChevronDown } from 'lucide-react';

export default function AdminLayout() {
  const { user, logout } = useNavigationStore();
  const [showUserMenu, setShowUserMenu] = useState(false);

  // Auth is guaranteed by AdminGuard — no redirect needed here

  return (
    <div className="flex min-h-screen bg-zinc-50">
      <AdminSidebar />

      <div className="flex-1 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-zinc-200/60 backdrop-blur-xl bg-white/90">
          <div className="flex items-center justify-between h-16 px-6 lg:px-8">
            {/* Left: Search */}
            <div className="flex-1 max-w-md">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Search orders, products..."
                  className="w-full pl-10 pr-4 py-2 bg-zinc-100 border-0 rounded-xl text-sm text-zinc-600 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:bg-white transition-all"
                />
              </div>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-3">
              <Link
                to="/"
                className="flex items-center gap-2 px-3 py-2 text-sm text-zinc-500 hover:text-brand-600 hover:bg-brand-50 rounded-xl transition-colors"
              >
                <Store className="w-4 h-4" />
                <span className="hidden sm:inline">View Store</span>
              </Link>

              <button className="relative p-2 text-zinc-400 hover:text-brand-600 hover:bg-brand-50 rounded-xl transition-colors">
                <Bell className="w-5 h-5" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white" />
              </button>

              {/* User Menu */}
              <div className="relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-zinc-100 transition-colors"
                >
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-white text-xs font-bold">
                    {user?.name?.charAt(0)?.toUpperCase() || 'A'}
                  </div>
                  <div className="hidden sm:block text-left">
                    <p className="text-sm font-medium text-zinc-800 leading-tight">{user?.name || 'Admin'}</p>
                    <p className="text-xs text-zinc-400">Administrator</p>
                  </div>
                  <ChevronDown className="w-4 h-4 text-zinc-400" />
                </button>

                {showUserMenu && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setShowUserMenu(false)} />
                    <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-lg border border-zinc-100 py-2 z-20">
                      <div className="px-4 py-2 border-b border-zinc-100">
                        <p className="text-sm font-medium text-zinc-800">{user?.email}</p>
                        <p className="text-xs text-zinc-400">Admin Panel</p>
                      </div>
                      <Link
                        to="/"
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-600 hover:bg-zinc-50 hover:text-brand-600 transition-colors"
                      >
                        <Store className="w-4 h-4" />
                        View Storefront
                      </Link>
                      <button
                        onClick={() => { logout(); setShowUserMenu(false); }}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 w-full text-left transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          <div className="p-6 lg:p-8 max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
