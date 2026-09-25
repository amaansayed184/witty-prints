import React, { lazy, Suspense, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigationType } from 'react-router-dom';
import MainLayout from './layouts/MainLayout/MainLayout';
import AdminLayout from './layouts/AdminLayout/AdminLayout';
import AuthLayout from './layouts/AuthLayout/AuthLayout';

import AdminGuard from './modules/admin/components/AdminGuard';
import { HelpCircle, Receipt, Award, Gift, Loader2 } from 'lucide-react';
import { useNavigationStore } from './modules/shared/store/navigationStore';
import { WALLET_ENABLED } from './config/features';
import UpdateApplier from './pwa/UpdateApplier';
import NoInternetModal from './pwa/NoInternetModal';

// ── Static Pages ──
const PrivacyPolicyPage = lazy(() => import('./modules/shared/components/PrivacyPolicyPage'));
const TermsOfServicePage = lazy(() => import('./modules/shared/components/TermsOfServicePage'));
const RefundPolicyPage = lazy(() => import('./modules/shared/components/RefundPolicyPage'));
const ShippingPolicyPage = lazy(() => import('./modules/shared/components/ShippingPolicyPage'));
const TrackOrderPage = lazy(() => import('./modules/shared/components/TrackOrderPage'));
const NotFoundPage = lazy(() => import('./modules/shared/components/NotFoundPage'));

// ── Shared Loading Spinner Fallback for Lazy-loaded Pages ──────────────────
function PageLoader() {
  return (
    <div className="min-h-[60vh] w-full flex items-center justify-center bg-white py-12">
      <Loader2 className="w-8 h-8 text-[#5b3d8e] animate-spin" />
    </div>
  );
}

// ── Route-Based Lazy Loading ───────────────────────────────────────────────
const HomePage = lazy(() => import('./modules/home').then(m => ({ default: m.HomePage })));
const ProductListingPage = lazy(() => import('./modules/productListing').then(m => ({ default: m.ProductListingPage })));
const ProductDetailsPage = lazy(() => import('./modules/productDetails').then(m => ({ default: m.ProductDetailsPage })));
const CartPage = lazy(() => import('./modules/cart').then(m => ({ default: m.CartPage })));
const CheckoutPage = lazy(() => import('./modules/checkout').then(m => ({ default: m.CheckoutPage })));
const OrderSuccessPage = lazy(() => import('./modules/checkout').then(m => ({ default: m.OrderSuccessPage })));
const RegisterPage = lazy(() => import('./modules/auth').then(m => ({ default: m.RegisterPage })));

// Admin Pages
const AdminLoginPage = lazy(() => import('./modules/admin').then(m => ({ default: m.AdminLoginPage })));
const AdminDashboard = lazy(() => import('./modules/admin').then(m => ({ default: m.AdminDashboard })));
const AdminProductsPage = lazy(() => import('./modules/admin').then(m => ({ default: m.ProductsPage })));
const AdminOrdersPage = lazy(() => import('./modules/admin').then(m => ({ default: m.OrdersPage })));
const AdminUsersPage = lazy(() => import('./modules/admin').then(m => ({ default: m.UsersPage })));
const AdminBulkUploadPage = lazy(() => import('./modules/admin').then(m => ({ default: m.BulkUploadPage })));
const AdminCouponsPage = lazy(() => import('./modules/admin').then(m => ({ default: m.CouponsPage })));
const AdminThemesPage = lazy(() => import('./modules/admin').then(m => ({ default: m.ThemesPage })));
const AdminDocsPage = lazy(() => import('./modules/admin').then(m => ({ default: m.DocsPage })));

// Account Child Pages
const AccountPage = lazy(() => import('./modules/account').then(m => ({ default: m.AccountPage })));
const DashboardPage = lazy(() => import('./modules/account').then(m => ({ default: m.DashboardPage })));
const OrdersPage = lazy(() => import('./modules/account').then(m => ({ default: m.OrdersPage })));
const DownloadsPage = lazy(() => import('./modules/account').then(m => ({ default: m.DownloadsPage })));
const AddressesPage = lazy(() => import('./modules/account').then(m => ({ default: m.AddressesPage })));
const AddressFormPage = lazy(() => import('./modules/account').then(m => ({ default: m.AddressFormPage })));
const AccountDetailsPage = lazy(() => import('./modules/account').then(m => ({ default: m.AccountDetailsPage })));
const WishlistPage = lazy(() => import('./modules/account').then(m => ({ default: m.WishlistPage })));
const LogoutPage = lazy(() => import('./modules/account').then(m => ({ default: m.LogoutPage })));

function UserDashboardPlaceholder() {
  const { user, isLoggedIn } = useNavigationStore();
  
  if (!isLoggedIn) {
    return (
      <div className="py-16 text-center space-y-4 max-w-sm mx-auto">
        <HelpCircle className="w-12 h-12 text-brand-400 mx-auto" />
        <h2 className="font-display font-bold text-xl text-brand-950">Access Restricted</h2>
        <p className="text-xs text-brand-500">You must be logged in to access this page. Please use the profile menu trigger at the top right to mock log in.</p>
      </div>
    );
  }

  return (
    <div className="py-8 space-y-6">
      <div className="bg-white border border-brand-100 rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center font-display font-bold text-lg">
            {user?.name.charAt(0)}
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl text-brand-950">{user?.name}</h1>
            <p className="text-xs text-brand-400 font-sans mt-0.5">{user?.email} • Account Dashboard</p>
          </div>
        </div>

        <div className="flex gap-4">
          {user?.referralCode && (
            <div className="bg-brand-50 border border-brand-100 rounded-2xl px-4 py-2.5 text-center">
              <span className="text-[10px] font-bold text-brand-500 block uppercase tracking-wider">Referral Code</span>
              <span className="text-xs font-bold text-brand-800 mt-1 block">{user.referralCode}</span>
            </div>
          )}
          {WALLET_ENABLED && (
            <div className="bg-accent-50 border border-accent-100 rounded-2xl px-4 py-2.5 text-center">
              <span className="text-[10px] font-bold text-accent-600 block uppercase tracking-wider">Wallet Balance</span>
              <span className="text-xs font-bold text-accent-700 mt-1 block">{user?.points} pts</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
        <div className="bg-white border border-brand-100 rounded-2xl p-5 space-y-2">
          <Receipt className="w-5 h-5 text-brand-500" />
          <h3 className="font-display font-semibold text-sm text-brand-950">Active Orders</h3>
          <p className="text-xs text-brand-400 font-sans">Track shipments, download invoices, and edit custom text configs.</p>
        </div>
        {WALLET_ENABLED && (
          <div className="bg-white border border-brand-100 rounded-2xl p-5 space-y-2">
            <Award className="w-5 h-5 text-accent-500" />
            <h3 className="font-display font-semibold text-sm text-brand-950">Loyalty Rewards</h3>
            <p className="text-xs text-brand-400 font-sans">Redeem points for store credits at checkout to decrease prices.</p>
          </div>
        )}
        <div className="bg-white border border-brand-100 rounded-2xl p-5 space-y-2">
          <Gift className="w-5 h-5 text-purple-500" />
          <h3 className="font-display font-semibold text-sm text-brand-950">Gift Cards</h3>
          <p className="text-xs text-brand-400 font-sans">Generate gift certificates or check coupon balances.</p>
        </div>
      </div>
    </div>
  );
}

// React Router doesn't reset scroll position on navigation the way a
// classic multi-page site does - without this, a new page opens at
// whatever scroll offset the previous page was left at.
// Warms the main public route chunks once the browser is idle, so the service
// worker has them cached and those pages still open offline after a first
// visit. The chunks are small; admin/docs chunks are deliberately not here.
function usePrefetchPublicRoutes() {
  useEffect(() => {
    const run = () => {
      if (!navigator.onLine) return;
      [
        () => import('./modules/home'),
        () => import('./modules/productListing'),
        () => import('./modules/productDetails'),
        () => import('./modules/cart'),
        () => import('./modules/checkout'),
      ].forEach((load) => load().catch(() => {}));
    };
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(run, { timeout: 8000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(run, 4000);
    return () => clearTimeout(t);
  }, []);
}

// Scroll positions by history entry, so Back returns to the spot you left.
const savedScroll = new Map();
const RESTORE_TIMEOUT_MS = 3000;
// Page height must hold still this long before a restore is considered done.
const RESTORE_SETTLE_MS = 500;
const jumpTo = (top) => window.scrollTo({ top, left: 0, behavior: 'instant' });

/**
 * Owns scroll position across navigation (the browser's own restoration is
 * switched off - it runs before a lazy/data-driven page has its full height,
 * so it clamps to the wrong place, and the app's smooth-scroll CSS turned
 * every jump into a visible glide).
 *  - opening a new page  -> instantly at the top
 *  - Back / Forward      -> instantly back to where you were, waiting for
 *                           the page to grow tall enough first
 * Query-string-only changes (sort/filter) leave the scroll position alone.
 */
function ScrollManager() {
  const { key, pathname } = useLocation();
  const navType = useNavigationType();
  const keyRef = useRef(key);
  const lastPath = useRef(null);
  // False while a page transition is being settled, so the scroll events the
  // transition itself causes never overwrite a saved position.
  const settled = useRef(true);

  useEffect(() => { keyRef.current = key; }, [key]);

  useEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => { window.history.scrollRestoration = previous; };
  }, []);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf || !settled.current) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (settled.current) savedScroll.set(keyRef.current, window.scrollY);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);

  useEffect(() => {
    const samePath = lastPath.current === pathname;
    lastPath.current = pathname;
    if (samePath && navType !== 'POP') return undefined;

    settled.current = false;
    const target = navType === 'POP' ? savedScroll.get(key) : undefined;
    if (!target) {
      jumpTo(0);
      settled.current = true;
      return undefined;
    }

    // While sections and images load in, the browser's scroll anchoring
    // would drag the view along with whatever is on screen (on a half-loaded
    // page that is the footer, so you end up at the bottom). Turn it off and
    // pin the position until the page height stops changing.
    const root = document.documentElement;
    root.style.overflowAnchor = 'none';
    let raf = 0;
    const start = performance.now();
    let lastHeight = -1;
    let stableSince = start;
    const finish = () => {
      cancelAnimationFrame(raf);
      root.style.overflowAnchor = '';
      window.removeEventListener('touchstart', finish);
      window.removeEventListener('wheel', finish);
      window.removeEventListener('keydown', finish);
      settled.current = true;
    };
    const step = () => {
      const now = performance.now();
      const height = root.scrollHeight;
      const maxY = Math.max(height - window.innerHeight, 0);
      const timedOut = now - start > RESTORE_TIMEOUT_MS;
      if (maxY < target && !timedOut) { raf = requestAnimationFrame(step); return; }
      if (height !== lastHeight) { lastHeight = height; stableSince = now; }
      const desired = Math.min(target, maxY);
      if (Math.abs(window.scrollY - desired) > 1) jumpTo(desired);
      if (timedOut || now - stableSince > RESTORE_SETTLE_MS) { finish(); return; }
      raf = requestAnimationFrame(step);
    };
    // The person taking over the scroll wins over the restore.
    window.addEventListener('touchstart', finish, { passive: true });
    window.addEventListener('wheel', finish, { passive: true });
    window.addEventListener('keydown', finish);
    step();
    return finish;
  }, [key, pathname, navType]);

  return null;
}

export default function App() {
  usePrefetchPublicRoutes();
  return (
    <BrowserRouter>
      <ScrollManager />
      <UpdateApplier />
      <NoInternetModal />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Core layouts under public wrapper */}
          <Route path="/" element={<MainLayout />}>
            <Route index element={<HomePage />} />

            {/* Categories & Theme Product Listing Pages */}
            <Route path="categories" element={<ProductListingPage />} />
            <Route path="categories/:categorySlug" element={<ProductListingPage />} />
            <Route path="categories/:categorySlug/:subcategorySlug" element={<ProductListingPage />} />
            <Route path="theme" element={<ProductListingPage />} />
            <Route path="theme/:slug" element={<ProductListingPage />} />

            {/* Product Details Page */}
            <Route path="product/:productSlug" element={<ProductDetailsPage />} />
            <Route path="products/:productSlug" element={<ProductDetailsPage />} />

            <Route path="cart" element={<CartPage />} />
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="order-success" element={<OrderSuccessPage />} />

            {/* ── My Account Section ── */}
            <Route path="my-account" element={<AccountPage />}>
              <Route index element={<DashboardPage />} />
              <Route path="orders" element={<OrdersPage />} />
              <Route path="downloads" element={<DownloadsPage />} />
              <Route path="addresses" element={<AddressesPage />} />
              <Route path="addresses/:type" element={<AddressFormPage />} />
              <Route path="account-details" element={<AccountDetailsPage />} />
              <Route path="wishlist" element={<WishlistPage />} />
              <Route path="logout" element={<LogoutPage />} />
            </Route>

            {/* ── Static Policy Pages ── */}
            <Route path="privacy-policy" element={<PrivacyPolicyPage />} />
            <Route path="terms-of-service" element={<TermsOfServicePage />} />
            <Route path="refund-policy" element={<RefundPolicyPage />} />
            <Route path="shipping-policy" element={<ShippingPolicyPage />} />
            <Route path="track-order" element={<TrackOrderPage />} />

            {/* ── Auth Pages ── */}
            <Route path="auth/register" element={<RegisterPage />} />
          </Route>

          {/* Legacy auth routes */}
          <Route path="/auth" element={<AuthLayout />}>
            <Route path="login" element={<UserDashboardPlaceholder />} />
          </Route>

          {/* Admin Login — standalone page, no AdminLayout wrapper */}
          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* Admin Dashboard Pages — wrapped in AdminGuard for instant redirect */}
          <Route path="/admin" element={<AdminGuard><AdminLayout /></AdminGuard>}>
            <Route index element={<AdminDashboard />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="products/new" element={<AdminProductsPage />} />
            <Route path="products/:id/edit" element={<AdminProductsPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="upload" element={<AdminBulkUploadPage />} />
            <Route path="coupons" element={<AdminCouponsPage />} />
            <Route path="themes" element={<AdminThemesPage />} />
            <Route path="docs" element={<AdminDocsPage />} />
          </Route>

          {/* Page Not Found Route */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
