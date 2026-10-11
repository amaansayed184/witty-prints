import { create } from 'zustand';
import { cartAPI, wishlistAPI, guestSyncAPI } from '../../../services/api';
import { isNetworkError } from './connectivityStore';

// Defensive localStorage utility
const safeGetItem = (key, fallback = null) => {
  try {
    const value = localStorage.getItem(key);
    if (!value) return fallback;
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const safeSetItem = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Fail silently
  }
};

// For raw string values (tokens) that get read back with a plain
// localStorage.getItem() elsewhere (services/api.js's getAuthToken(),
// AdminGuard.jsx) — NOT JSON.parse'd on read. Using safeSetItem's
// JSON.stringify for these wraps the token in literal quote characters,
// producing an invalid `Authorization: Bearer "eyJ..."` header that fails
// signature verification on every request after login.
const safeSetRawItem = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Fail silently
  }
};

const safeRemoveItem = (key) => {
  try {
    localStorage.removeItem(key);
  } catch {
    // Fail silently
  }
};

const isUserLoggedIn = () => {
  try {
    return !!localStorage.getItem('witty_mock_user') || !!localStorage.getItem('witty_access_token');
  } catch {
    return false;
  }
};

// Cart edits a logged-in customer makes while offline (or while the API is
// unreachable) are kept here and replayed in order once the network is back.
// The server builds the order from ITS copy of the cart, so silently dropping
// an offline edit would mean the customer sees one cart and is charged for
// another. Cleared on login/logout so one account's edits can never replay
// into another's.
const CART_QUEUE_KEY = 'witty_cart_sync_queue';

async function runCartAction(action) {
  if (action.type === 'add') {
    await cartAPI.addItem(action.payload);
  } else if (action.type === 'update') {
    await cartAPI.updateItem(action.itemId, action.quantity);
  } else if (action.type === 'clear') {
    await cartAPI.clearCart();
  }
}

let flushingCartQueue = false;
export async function flushCartSyncQueue() {
  if (flushingCartQueue || !navigator.onLine) return;
  flushingCartQueue = true;
  try {
    for (;;) {
      const queue = safeGetItem(CART_QUEUE_KEY, []);
      if (queue.length === 0) break;
      try {
        await runCartAction(queue[0]);
      } catch (err) {
        // Still no connection: keep everything queued and try again later.
        // A server rejection (not a network failure) can't succeed on retry,
        // so that one action is dropped - same outcome as before this queue.
        if (isNetworkError(err) || !navigator.onLine) break;
      }
      // Re-read: new actions may have been queued while this one was in flight.
      safeSetItem(CART_QUEUE_KEY, safeGetItem(CART_QUEUE_KEY, []).slice(1));
    }
  } finally {
    flushingCartQueue = false;
  }
}

/**
 * Sync a cart edit to the backend. Falls back silently to localStorage; if the
 * failure was the network, the edit is queued for replay (see above).
 */
async function syncCartWithAPI(action) {
  const queue = safeGetItem(CART_QUEUE_KEY, []);
  if (queue.length > 0) {
    // Earlier edits are still waiting - this one must go after them, in order.
    safeSetItem(CART_QUEUE_KEY, [...queue, action]);
    flushCartSyncQueue();
    return;
  }
  try {
    await runCartAction(action);
  } catch (err) {
    if (isNetworkError(err) || !navigator.onLine) safeSetItem(CART_QUEUE_KEY, [action]);
    // else: the server rejected it - localStorage fallback is fine, as before
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => { if (isUserLoggedIn()) flushCartSyncQueue(); });
  if (isUserLoggedIn()) flushCartSyncQueue();
}

export const useNavigationStore = create((set, get) => ({
  // Drawer & Modal States
  isCartOpen: false,
  isSearchOpen: false,
  isMobileMenuOpen: false,
  isLoginDrawerOpen: false,

  setCartOpen: (open) => set({ isCartOpen: open }),
  setSearchOpen: (open) => set({ isSearchOpen: open }),
  setMobileMenuOpen: (open) => set({ isMobileMenuOpen: open }),
  setLoginDrawerOpen: (open) => set({ isLoginDrawerOpen: open }),

  // Authentication States (supports both mock and real Cognito)
  isLoggedIn: isUserLoggedIn(),
  user: safeGetItem('witty_mock_user', null),

  /**
   * Sends whatever's currently in the (just-logged-in) browser's cart and
   * wishlist state to the backend merge endpoint, then overwrites local
   * state with the authoritative merged result — the server, not this
   * client, decides how guest and existing-account quantities combine.
   * Fire-and-forget from loginUser()'s perspective: login itself doesn't
   * wait on this, same tolerant-of-failure posture as syncCartWithAPI.
   */
  mergeGuestDataOnLogin: async () => {
    const { cartItems, wishlist } = get();
    if (cartItems.length === 0 && wishlist.length === 0) return;

    try {
      await guestSyncAPI.mergeGuestData({
        cartItems: cartItems.map(({ productId, name, color, size, quantity, price, image, customName, customPhotoKey }) => ({
          productId, name, color, size, quantity, salePrice: price, image, customName, customPhotoKey,
        })),
        wishlistProductIds: wishlist,
      });

      const [cartRes, wishlistRes] = await Promise.all([cartAPI.getCart(), wishlistAPI.getWishlist()]);
      // The backend's cart shape only carries salePrice (see handleGetCart) —
      // every cart-display component (CartPage, OrderSummary, CheckoutPage's
      // subtotal) reads item.price, matching what addToCart's locally-built
      // items always have. Normalize here, once, rather than needing every
      // consumer to know about the backend's different field name.
      const mergedCartItems = (cartRes.items || []).map((item) => ({
        ...item,
        price: item.salePrice,
        originalPrice: item.salePrice,
      }));
      const mergedWishlist = (wishlistRes.items || []).map((w) => w.productId);

      safeSetItem('witty_cart_items', mergedCartItems);
      safeSetItem('witty_wishlist', mergedWishlist);
      set({ cartItems: mergedCartItems, wishlist: mergedWishlist });
    } catch {
      // Merge endpoint unreachable — the guest's local cart/wishlist just
      // stays as local state, same as if they'd never logged in yet.
    }
  },

  /**
   * Log in with a real user from the API.
   * Accepts token string (backward compat) OR full tokens object from Cognito.
   * If userData is provided, use it; otherwise build a mock profile from email.
   */
  loginUser: (email, tokenOrTokens, userData) => {
    // Edits queued under a previous session must never replay into this one.
    safeRemoveItem(CART_QUEUE_KEY);
    // Handle both: loginUser(email, tokenString) and loginUser(email, {accessToken, idToken, refreshToken}, userObj)
    if (typeof tokenOrTokens === 'string') {
      safeSetRawItem('witty_access_token', tokenOrTokens);
    } else if (tokenOrTokens && typeof tokenOrTokens === 'object' && !Array.isArray(tokenOrTokens)) {
      if (tokenOrTokens.accessToken) safeSetRawItem('witty_access_token', tokenOrTokens.accessToken);
      if (tokenOrTokens.idToken) safeSetRawItem('witty_id_token', tokenOrTokens.idToken);
      if (tokenOrTokens.refreshToken) safeSetRawItem('witty_refresh_token', tokenOrTokens.refreshToken);
    }

    let user;
    if (userData) {
      // Use real user data from API
      const displayName = userData.name || email.split('@')[0];
      user = {
        username: displayName,
        email: userData.email || email,
        name: displayName,
        displayName,
        userId: userData.userId,
        role: userData.role || 'Customer',
        // No points/referralCode here — those were previously fabricated
        // client-side (always 750, always a made-up code) regardless of any
        // real server data. The wallet module is currently feature-flagged
        // off (see src/config/features.js); when it's re-enabled, these
        // should come from the API response, never be invented here.
      };
    } else {
      // Fall back to mock profile (when API is unreachable)
      const username = email.split('@')[0];
      user = {
        username,
        email,
        name: username,
        displayName: username,
        role: 'Customer',
      };
    }

    safeSetItem('witty_mock_user', user);
    set({ isLoggedIn: true, user, isLoginDrawerOpen: false });
    get().mergeGuestDataOnLogin();
  },

  /**
   * Register a new user. Same signature as loginUser — accepts tokens + user data.
   */
  registerUser: (email, tokenOrTokens, userData) => {
    // Same logic as loginUser — delegates to the same internal handler
    get().loginUser(email, tokenOrTokens, userData);
  },

  /**
   * Merge partial fields into the current user object (e.g. after a
   * profile edit saves successfully) — keeps the header/account UI in
   * sync without a full re-login, and persists the merged result.
   */
  updateUser: (partial) => {
    const current = get().user;
    if (!current) return;
    const updated = { ...current, ...partial };
    safeSetItem('witty_mock_user', updated);
    set({ user: updated });
  },

  // Cart and wishlist deliberately survive logout — they're guest-owned
  // browser state now, not account state, so logging out just returns to
  // browsing as a guest with whatever's already in the cart. Orders are
  // genuinely account-specific and always cleared.
  logout: () => {
    safeRemoveItem(CART_QUEUE_KEY);
    safeRemoveItem('witty_mock_user');
    safeRemoveItem('witty_orders');
    safeRemoveItem('witty_access_token');
    safeRemoveItem('witty_id_token');
    safeRemoveItem('witty_refresh_token');
    safeRemoveItem('witty_is_admin');
    safeRemoveItem('witty_session_start');
    set({ isLoggedIn: false, user: null, orders: [] });
  },

  // Wishlist & Cart persist for guests too now (localStorage-only until
  // login, then synced/merged with the backend — see mergeGuestDataOnLogin).
  // Orders stay gated on login since they're never meaningful for a guest.
  wishlist: safeGetItem('witty_wishlist', []),
  cartItems: safeGetItem('witty_cart_items', []),
  orders: isUserLoggedIn() ? safeGetItem('witty_orders', []) : [],

  addOrder: (order) => {
    const current = get().orders;
    const updated = [order, ...current];
    safeSetItem('witty_orders', updated);
    set({ orders: updated });
  },

  // Cart Mutators — work for guests (localStorage only) and logged-in
  // users (localStorage + best-effort API sync) alike.
  addToCart: (product, size = '0-3 Months', color = 'White', qty = 1, customName = '', customPhotoKey = null) => {
    const { isLoggedIn, cartItems } = get();

    // A different printed name or uploaded photo makes this a different
    // line item, not a quantity bump of the same one — folded into the id
    // so it gets its own cart row instead of merging with an unrelated order.
    // Must match the backend's own item-key format exactly (buildCartItemId
    // in api.js) — this id is what removeItem/updateQty send back as
    // `itemId` for the backend to look up, so a mismatched format here
    // means those calls silently no-op against a key that doesn't exist.
    const personalizationSuffix = (customName || customPhotoKey)
      ? `-${encodeURIComponent(customName || '')}-${encodeURIComponent(customPhotoKey || '')}`
      : '';
    const itemId = `${product.id}-${color}-${size}${personalizationSuffix}`;
    const existingIndex = cartItems.findIndex(item => item.id === itemId);

    let newCartItems = [...cartItems];
    if (existingIndex > -1) {
      newCartItems[existingIndex] = {
        ...newCartItems[existingIndex],
        quantity: newCartItems[existingIndex].quantity + qty,
      };
    } else {
      newCartItems.push({
        id: itemId,
        productId: product.id,
        name: product.name || product.title,
        price: product.salePrice || product.price,
        originalPrice: product.price,
        quantity: qty,
        size,
        color,
        customName: customName || '',
        customPhotoKey: customPhotoKey || null,
        image: product.image || (product.colors && product.colors[color.toLowerCase()]
          ? product.colors[color.toLowerCase()].featuredImage
          : product.image),
      });
    }

    safeSetItem('witty_cart_items', newCartItems);
    set({ cartItems: newCartItems });

    // Async API sync (non-blocking) — guests stay localStorage-only until
    // they log in, at which point mergeGuestDataOnLogin folds this in.
    if (isLoggedIn) {
      syncCartWithAPI({
        type: 'add',
        payload: {
          productId: product.id,
          name: product.name || product.title,
          color,
          size,
          quantity: qty,
          salePrice: product.salePrice || product.price,
          image: product.image || '',
          customName: customName || '',
          customPhotoKey: customPhotoKey || null,
        },
      });
    }
  },

  removeItem: (id) => {
    const newCartItems = get().cartItems.filter(item => item.id !== id);
    safeSetItem('witty_cart_items', newCartItems);
    set({ cartItems: newCartItems });
    if (get().isLoggedIn) syncCartWithAPI({ type: 'update', itemId: id, quantity: 0 });
  },

  // Going below 1 removes the line (the minus button on a single item).
  updateQty: (id, quantity) => {
    if (quantity < 1) {
      get().removeItem(id);
      return;
    }
    const newCartItems = get().cartItems.map(item =>
      item.id === id ? { ...item, quantity } : item
    );
    safeSetItem('witty_cart_items', newCartItems);
    set({ cartItems: newCartItems });
    if (get().isLoggedIn) syncCartWithAPI({ type: 'update', itemId: id, quantity });
  },

  clearCart: () => {
    safeRemoveItem('witty_cart_items');
    set({ cartItems: [] });
    if (get().isLoggedIn) syncCartWithAPI({ type: 'clear' });
  },

  // Wishlist Mutators — same guest-first posture as the cart above.
  toggleWishlist: (productId) => {
    const { isLoggedIn, wishlist } = get();
    const adding = !wishlist.includes(productId);

    const newWishlist = adding
      ? [...wishlist, productId]
      : wishlist.filter(id => id !== productId);

    safeSetItem('witty_wishlist', newWishlist);
    set({ wishlist: newWishlist });

    if (isLoggedIn) {
      const syncCall = adding ? wishlistAPI.addItem(productId) : wishlistAPI.removeItem(productId);
      syncCall.catch(() => {
        // API unavailable — localStorage fallback is fine, same posture as syncCartWithAPI
      });
    }
  },

  removeFromWishlist: (productId) => {
    const newWishlist = get().wishlist.filter(id => id !== productId);
    safeSetItem('witty_wishlist', newWishlist);
    set({ wishlist: newWishlist });
    if (get().isLoggedIn) {
      wishlistAPI.removeItem(productId).catch(() => {});
    }
  },
}));
