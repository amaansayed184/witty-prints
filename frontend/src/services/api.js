const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

/**
 * Get auth token from localStorage (set after login)
 */
function getAuthToken() {
  try {
    return localStorage.getItem('witty_access_token');
  } catch {
    return null;
  }
}

function getRefreshToken() {
  try {
    return localStorage.getItem('witty_refresh_token');
  } catch {
    return null;
  }
}

// Raw strings, not JSON.stringify — read back with a plain getItem()
// elsewhere (getAuthToken() above, AdminGuard.jsx). See navigationStore.js's
// safeSetRawItem for the earlier bug this exact mismatch caused.
function storeTokens({ accessToken, idToken }) {
  try {
    if (accessToken) localStorage.setItem('witty_access_token', accessToken);
    if (idToken) localStorage.setItem('witty_id_token', idToken);
  } catch {
    // Fail silently — same posture as the rest of this file's localStorage use
  }
}

function clearAuthState() {
  localStorage.removeItem('witty_access_token');
  localStorage.removeItem('witty_id_token');
  localStorage.removeItem('witty_refresh_token');
  localStorage.removeItem('witty_is_admin');
  localStorage.removeItem('witty_session_start');
  localStorage.removeItem('witty_mock_user');
}

// Cognito access tokens expire in ~60 minutes. Rather than let every
// in-flight request hard-fail and force a re-login, a single 401 triggers
// one refresh attempt (using the longer-lived refresh token) and the
// original request is silently retried — the user never notices their
// token expired mid-session. Concurrent 401s (e.g. a page firing several
// API calls at once right as the token expires) share one in-flight
// refresh instead of each independently hitting /auth.
let refreshPromise = null;
function refreshAccessToken() {
  if (!refreshPromise) {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return Promise.resolve(null);

    refreshPromise = (async () => {
      try {
        const response = await fetch(`${BASE_URL}/auth`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'refresh', refreshToken }),
        });
        if (!response.ok) return null;
        const payload = await response.json();
        if (!payload?.tokens?.accessToken) return null;
        storeTokens(payload.tokens);
        return payload.tokens.accessToken;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

/**
 * Base fetch API client handler.
 * Manages URL prefixes, JSON header parsing, request IDs, and generic error formatting.
 */
async function apiRequest(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;

  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const config = {
    ...options,
    headers
  };

  try {
    const response = await fetch(url, config);

    // Parse response JSON envelope
    let payload = null;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      payload = await response.json();
    } else {
      payload = { message: await response.text() };
    }

    if (!response.ok) {
      // Backend returns {error: '...'} or {message: '...'} — check both
      const errorMessage = (payload && (payload.message || (typeof payload.error === 'string' ? payload.error : null))) || `HTTP error! Status: ${response.status}`;
      const error = new Error(errorMessage);
      error.status = response.status;
      error.requestId = payload ? payload.requestId : null;
      error.code = payload && payload.error ? (typeof payload.error === 'object' ? payload.error.code : null) : null;

      // A 401 on an authenticated call, not already a retry, not the auth
      // endpoint itself (login/register/refresh legitimately 401 on bad
      // credentials — that's not an expired-token situation) — try one
      // silent refresh-and-retry before giving up.
      if (response.status === 401 && !options._isRetry && endpoint !== '/auth' && token) {
        const newToken = await refreshAccessToken();
        if (newToken) {
          return apiRequest(endpoint, { ...options, _isRetry: true });
        }
      }

      // Refresh wasn't possible or didn't help — this really is an expired
      // session. An admin call previously failed silently — each admin
      // page just logged the error to the console and kept rendering, with
      // no indication the admin needed to log back in. Scoped to /admin
      // endpoints so a normal 401 on a public/customer call (e.g. an
      // unauthenticated GET /account for a logged-out visitor) doesn't
      // force a redirect — the calling page's own error/empty state
      // handles that case.
      if (
        response.status === 401 &&
        endpoint.startsWith('/admin') &&
        typeof window !== 'undefined' &&
        !window.location.pathname.startsWith('/admin/login')
      ) {
        clearAuthState();
        window.location.href = '/admin/login';
      } else if (response.status === 401 && token) {
        // A previously-authenticated customer's session genuinely expired —
        // clear the stale tokens so the app stops sending them, without
        // forcing a redirect (many customer pages work fine logged-out).
        clearAuthState();
      }

      throw error;
    }

    return payload;
  } catch (error) {
    // fetch() rejects with a TypeError when the request never got an answer
    // (offline, dropped connection, DNS) - as opposed to the server replying
    // with an error status. Flag it so callers can show a proper offline
    // message instead of the browser's raw "Failed to fetch".
    if (error instanceof TypeError) {
      error.isNetworkError = true;
      error.message = "Couldn't reach the server. Please check your internet connection and try again.";
    }
    if (!options.silent) {
      console.error(`[API Request Error] Failed on endpoint: ${endpoint}.`, error);
    }
    throw error;
  }
}

/**
 * Auth API — register, login, refresh tokens via Cognito
 */
export const authAPI = {
  register: (data) => apiRequest('/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'register', ...data }),
    silent: true,
  }),

  login: (email, password) => apiRequest('/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'login', email, password }),
    silent: true,
  }),

  requestOtp: (email) => apiRequest('/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'request-otp', email }),
    silent: true,
  }),

  verifyOtp: (email, code) => apiRequest('/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'verify-otp', email, code }),
    silent: true,
  }),

  confirmRegister: (email, code) => apiRequest('/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'confirm-register', email, code }),
  }),

  forgotPassword: (email) => apiRequest('/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'forgot-password', email }),
  }),

  refreshToken: (refreshToken) => apiRequest('/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'refresh', refreshToken }),
  }),

  changePassword: (currentPassword, newPassword) => apiRequest('/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'change-password', currentPassword, newPassword }),
  }),
};

/**
 * Cart API — persisted in DynamoDB
 */
export const cartAPI = {
  getCart: () => apiRequest('/cart'),
  addItem: (item) => apiRequest('/cart', {
    method: 'POST',
    body: JSON.stringify(item),
  }),
  updateItem: (itemId, quantity) => apiRequest('/cart', {
    method: 'PUT',
    body: JSON.stringify({ itemId, quantity }),
  }),
  clearCart: () => apiRequest('/cart', { method: 'DELETE' }),
};

export const reviewsAPI = {
  getReviews: (productId) => apiRequest(`/products/${encodeURIComponent(productId)}/reviews`),
  addReview: (productId, { rating, reviewText, reviewerName }) => apiRequest(`/products/${encodeURIComponent(productId)}/reviews`, {
    method: 'POST',
    body: JSON.stringify({ rating, reviewText, reviewerName }),
  }),
};

export const wishlistAPI = {
  getWishlist: () => apiRequest('/wishlist'),
  addItem: (productId) => apiRequest('/wishlist', {
    method: 'POST',
    body: JSON.stringify({ productId }),
  }),
  removeItem: (productId) => apiRequest(`/wishlist/${encodeURIComponent(productId)}`, {
    method: 'DELETE',
  }),
};

/**
 * Called once right after login/register — folds whatever the browser had
 * in its logged-out cart/wishlist (built from localStorage) into the
 * account's real server-side cart/wishlist.
 */
export const guestSyncAPI = {
  mergeGuestData: (data) => apiRequest('/merge-guest-data', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
};

/**
 * Checkout API — Razorpay integration
 */
export const checkoutAPI = {
  createOrder: (data) => apiRequest('/checkout', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  verifyPayment: (data) => apiRequest('/checkout/verify', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
};

/**
 * Coupons API — customer-facing preview only. The actual discount is
 * always re-evaluated server-side at checkout; this just gives the
 * customer feedback before they submit an order.
 */
export const couponsAPI = {
  validate: (code, subtotal) => apiRequest('/coupons/validate', {
    method: 'POST',
    body: JSON.stringify({ code, subtotal }),
    silent: true,
  }),
};

/**
 * Orders API — the customer's own order history
 */
export const ordersAPI = {
  list: () => apiRequest('/orders'),
  get: (orderId) => apiRequest(`/orders/${orderId}`),
  cancel: (orderId) => apiRequest(`/orders/${orderId}/cancel`, { method: 'POST' }),
};

/**
 * Account API — user profile, addresses
 */
export const accountAPI = {
  getProfile: () => apiRequest('/account'),
  updateProfile: (data) => apiRequest('/account', {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  getAddresses: () => apiRequest('/account/addresses'),
  addAddress: (data) => apiRequest('/account/addresses', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  updateAddress: (addressId, data) => apiRequest(`/account/addresses/${addressId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  deleteAddress: (addressId) => apiRequest(`/account/addresses/${addressId}`, {
    method: 'DELETE',
  }),
  setUseBillingAsShipping: (useBillingAsShipping) => apiRequest('/account/addresses/preference', {
    method: 'PUT',
    body: JSON.stringify({ useBillingAsShipping }),
  }),
  // Personalization photo upload (private bucket — see CUSTOMER_UPLOADS_BUCKET).
  getPhotoUploadUrl: (file) => apiRequest('/account/photo-upload-url', {
    method: 'POST',
    body: JSON.stringify({ name: file.name, type: file.type, size: file.size }),
  }),
  getPhotoViewUrl: (key) => apiRequest(`/account/photo-view?key=${encodeURIComponent(key)}`),
  // Server-side recently-viewed sync for logged-in users — complements the
  // client-side localStorage tracking (works for anonymous visitors too,
  // instant, no network round-trip) rather than replacing it.
  recordRecentlyViewed: (product) => apiRequest('/account/recently-viewed', {
    method: 'POST',
    body: JSON.stringify(product),
  }),
  getRecentlyViewed: () => apiRequest('/account/recently-viewed'),
};

/**
 * Admin API — dashboard, products, orders, coupons, bulk upload
 */
export const adminAPI = {
  // Dashboard
  getDashboard: () => apiRequest('/admin/stats'),

  // Enterprise documentation — admin-only, enforced server-side by
  // requireAdmin() ahead of these routes, not just this UI's own routing.
  listDocs: () => apiRequest('/admin/docs'),
  getDoc: (id) => apiRequest(`/admin/docs/${id}`),

  // Products
  // Server-side search/filter (M9) — search matches name/title/sku,
  // category and festival are exact matches against the real slugs, and
  // combine (AND) when both are set — e.g. festival=bakrid&category=onesie
  // returns only Bakra Eid onesies.
  listProducts: ({ search, category, festival } = {}) => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category) params.set('category', category);
    if (festival) params.set('festival', festival);
    const qs = params.toString();
    return apiRequest(`/admin/products${qs ? `?${qs}` : ''}`);
  },
  getProduct: (productId) => apiRequest(`/admin/products/${productId}`),
  createProduct: (data) => apiRequest('/admin/products', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  updateProduct: (productId, data) => apiRequest(`/admin/products/${productId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  deleteProduct: (productId) => apiRequest(`/admin/products/${productId}`, {
    method: 'DELETE',
  }),

  // Orders
  listOrders: ({ search, status } = {}) => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (status) params.set('status', status);
    const qs = params.toString();
    return apiRequest(`/admin/orders${qs ? `?${qs}` : ''}`);
  },
  updateOrderStatus: (orderId, status) => apiRequest(`/admin/orders/${orderId}`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  }),
  markOrderViewed: (orderId) => apiRequest(`/admin/orders/${orderId}`, {
    method: 'PUT',
    body: JSON.stringify({ viewedByAdmin: true, viewedAt: new Date().toISOString() }),
  }),
  markOrderPaid: (orderId) => apiRequest(`/admin/orders/${orderId}`, {
    method: 'PUT',
    body: JSON.stringify({ paymentStatus: 'paid' }),
  }),

  // Users
  listUsers: ({ search, role, status } = {}) => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (role) params.set('role', role);
    if (status) params.set('status', status);
    const qs = params.toString();
    return apiRequest(`/admin/users${qs ? `?${qs}` : ''}`);
  },
  getUser: (userId) => apiRequest(`/admin/users/${userId}`),
  updateUserRole: (userId, role) => apiRequest(`/admin/users/${userId}/role`, {
    method: 'PUT',
    body: JSON.stringify({ role }),
  }),
  updateUserStatus: (userId, status) => apiRequest(`/admin/users/${userId}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  }),
  updateUserProfile: (userId, data) => apiRequest(`/admin/users/${userId}/profile`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  createAdmin: (data) => apiRequest('/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'admin-create-user', role: 'admin', ...data }),
  }),

  // Bulk Upload
  bulkUpload: (products) => apiRequest('/admin/bulk-upload', {
    method: 'POST',
    body: JSON.stringify({ action: 'import', products }),
  }),
  validateCSV: (products) => apiRequest('/admin/bulk-upload/validate', {
    method: 'POST',
    body: JSON.stringify({ action: 'validate', products }),
  }),

  // Coupons
  createCoupon: (data) => apiRequest('/admin/coupons', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  listCoupons: () => apiRequest('/admin/coupons'),
  updateCoupon: (code, data) => apiRequest(`/admin/coupons/${code}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),

  // Themes
  listThemes: () => apiRequest('/admin/themes'),
  createTheme: (data) => apiRequest('/admin/themes', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  updateTheme: (id, data) => apiRequest(`/admin/themes/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  deleteTheme: (id) => apiRequest(`/admin/themes/${id}`, {
    method: 'DELETE',
  }),

  // Site-wide festival theme (which festival the storefront wears, and when)
  getSiteFestival: () => apiRequest('/admin/site/festival'),
  setSiteFestival: (data) => apiRequest('/admin/site/festival', {
    method: 'PUT',
    body: JSON.stringify(data),
  }),

  // Stats
  getStats: () => apiRequest('/admin/stats'),

  // View a customer's uploaded personalization photo (any customer's — this
  // is the admin path, gated by requireAdmin server-side, not the userId
  // ownership check the customer-facing /account/photo-view uses).
  getPhotoViewUrl: (key) => apiRequest(`/admin/photo-view?key=${encodeURIComponent(key)}`),
};

/**
 * Upload API — presigned URLs for S3 direct upload
 */
export const uploadAPI = {
  batchPresignedUrls: (files) => apiRequest('/admin/images', {
    method: 'POST',
    body: JSON.stringify({ files }),
  }),

  uploadFile: async (presignedUrl, file) => {
    const response = await fetch(presignedUrl, {
      method: 'PUT',
      body: file,
      headers: { 'Content-Type': file.type },
    });
    if (!response.ok) {
      throw new Error(`Upload failed: ${response.status}`);
    }
    return response;
  },

  linkImages: (sku, color, images) => apiRequest('/admin/images/link', {
    method: 'POST',
    body: JSON.stringify({ sku, color, images }),
  }),

  listProductImages: (sku) => apiRequest(`/admin/images?sku=${encodeURIComponent(sku)}`),

  deleteImage: (key) => apiRequest(`/admin/images?key=${encodeURIComponent(key)}`, {
    method: 'DELETE',
  }),
};

/**
 * Track Order API — public order lookup by order number + email
 */
export const trackOrderAPI = {
  lookup: (orderId, email) => apiRequest('/track-order', {
    method: 'POST',
    body: JSON.stringify({ orderId, email }),
    silent: true,
  }),
};

export default apiRequest;
export { BASE_URL };
