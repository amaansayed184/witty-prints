import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Package, ShoppingCart, Users, Upload,
  Settings, ChevronLeft, ChevronRight, Tag, BookOpen
} from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/admin' },
  { label: 'Products', icon: Package, path: '/admin/products' },
  { label: 'Orders', icon: ShoppingCart, path: '/admin/orders' },
  { label: 'Users', icon: Users, path: '/admin/users' },
  { label: 'Bulk Upload', icon: Upload, path: '/admin/upload' },
  { label: 'Coupons', icon: Tag, path: '/admin/coupons' },
  { label: 'Themes', icon: Settings, path: '/admin/themes' },
  { label: 'Documentation', icon: BookOpen, path: '/admin/docs' },
];

export default function AdminSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  return (
    <aside
      className={`sticky top-0 h-screen bg-brand-950 text-white flex flex-col transition-all duration-300 ${
        collapsed ? 'w-[72px]' : 'w-[260px]'
      }`}
    >
      {/* Logo — collapsed uses the square icon-only mark (fits the narrow
          rail); expanded uses the full wordmark, sized by height with
          width left to scale naturally since it's a wide, not square,
          image. */}
      <div className={`flex items-center justify-center h-16 border-b border-white/10 transition-all duration-300 ${collapsed ? 'px-2' : 'px-5'}`}>
        <Link to="/admin" className="flex items-center justify-center max-w-full">
          {collapsed ? (
            <img
              src="/Wittyhubs-print-and-studio.png"
              alt="Witty Prints"
              className="h-9 w-9 object-contain"
            />
          ) : (
            <img
              src="/logos/Witty-prints-logo-scaled-1-300x117.webp"
              alt="Witty Prints"
              className="w-auto h-12 object-contain"
            />
          )}
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = location.pathname === item.path ||
            (item.path !== '/admin' && location.pathname.startsWith(item.path));
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/20'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
              title={collapsed ? item.label : undefined}
            >
              <item.icon className="w-5 h-5 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Collapse Toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex items-center justify-center h-12 border-t border-white/10 text-white/40 hover:text-white hover:bg-white/5 transition-colors"
      >
        {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
      </button>
    </aside>
  );
}
