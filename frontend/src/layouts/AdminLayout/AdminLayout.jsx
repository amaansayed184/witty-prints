import { useState, useEffect } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useNavigationStore } from '../../modules/shared/store/navigationStore';
import { useAdminOrdersStore } from '../../modules/admin/store/adminOrdersStore';
import AdminSidebar from '../../modules/admin/components/AdminSidebar';
import { Store, Bell, Search, LogOut, ChevronDown, Package } from 'lucide-react';

function timeAgo(iso) {
  if (!iso) return '';
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function AdminLayout() {
  const { user, logout } = useNavigationStore();
  const { unreadOrders, fetchUnreadOrders, markOrderViewed } = useAdminOrdersStore();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const navigate = useNavigate();

  // Auth is guaranteed by AdminGuard — no redirect needed here

  useEffect(() => {
    fetchUnreadOrders();
    // Light polling so the badge reflects new orders without a manual
    // refresh — cheap (one filtered list fetch) and bounded, not a
    // websocket/real-time push, which is more infrastructure than a launch
    // MVP needs for this.
    const interval = setInterval(fetchUnreadOrders, 60000);
    return () => clearInterval(interval);
  }, [fetchUnreadOrders]);

  function handleOpenNotification(order) {
    markOrderViewed(order);
    setShowNotifications(false);
    navigate('/admin/orders');
  }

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

              <div className="relative">
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="relative p-2 text-zinc-400 hover:text-brand-600 hover:bg-brand-50 rounded-xl transition-colors"
                >
                  <Bell className="w-5 h-5" />
                  {unreadOrders.length > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center text-[10px] font-bold text-white bg-red-500 rounded-full ring-2 ring-white">
                      {unreadOrders.length > 9 ? '9+' : unreadOrders.length}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setShowNotifications(false)} />
                    <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-lg border border-zinc-100 py-2 z-20">
                      <div className="px-4 py-2 border-b border-zinc-100 flex items-center justify-between">
                        <p className="text-sm font-semibold text-zinc-800">New Orders</p>
                        {unreadOrders.length > 0 && (
                          <span className="text-xs text-zinc-400">{unreadOrders.length} unread</span>
                        )}
                      </div>
                      <div className="max-h-80 overflow-y-auto">
                        {unreadOrders.length === 0 ? (
                          <p className="px-4 py-6 text-sm text-zinc-400 text-center">You're all caught up</p>
                        ) : (
                          unreadOrders.map((order) => (
                            <button
                              key={order.PK}
                              onClick={() => handleOpenNotification(order)}
                              className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-brand-50 transition-colors"
                            >
                              <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center shrink-0">
                                <Package className="w-4 h-4 text-green-600" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-zinc-800 truncate">
                                  {order.orderNumber || order.orderId} — ₹{(order.total || 0).toLocaleString()}
                                </p>
                                <p className="text-xs text-zinc-400 truncate">
                                  {order.customerName || 'Customer'} · {timeAgo(order.createdAt)}
                                </p>
                              </div>
                              <span className="w-2 h-2 mt-1.5 rounded-full bg-green-500 shrink-0" />
                            </button>
                          ))
                        )}
                      </div>
                      {unreadOrders.length > 0 && (
                        <div className="px-4 pt-2 border-t border-zinc-100">
                          <Link
                            to="/admin/orders"
                            onClick={() => setShowNotifications(false)}
                            className="block text-center text-xs font-medium text-brand-600 hover:text-brand-700 py-1.5"
                          >
                            View all orders
                          </Link>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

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
