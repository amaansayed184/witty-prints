import { create } from 'zustand';
import { cartAPI } from '../../../services/api';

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

/**
 * Try to sync cart with backend API if available.
 * Falls back silently to localStorage if API is unreachable.
 */
async function syncCartWithAPI(action) {
  try {
    if (action.type === 'add') {
      await cartAPI.addItem(action.payload);
    } else if (action.type === 'update') {
      await cartAPI.updateItem(action.itemId, action.quantity);
    } else if (action.type === 'clear') {
      await cartAPI.clearCart();
    }
  } catch {
    // API unavailable — localStorage fallback is fine
  }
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
  pendingAction: null,

  setPendingAction: (action) => set({ pendingAction: action }),

  executePendingAction: () => {
    const { pendingAction, isLoggedIn, addToCart, toggleWishlist } = get();
    if (!isLoggedIn || !pendingAction) return;

    if (pendingAction.type === 'CART') {
      const { product, size, color, qty, customName, customPhotoKey } = pendingAction.payload;
      addToCart(product, size, color, qty, customName, customPhotoKey);
    } else if (pendingAction.type === 'WISHLIST') {
      toggleWishlist(pendingAction.payload);
    }

    set({ pendingAction: null });
  },

  /**
   * Log in with a real user from the API.
   * Accepts token string (backward compat) OR full tokens object from Cognito.
   * If userData is provided, use it; otherwise build a mock profile from email.
   */
  loginUser: (email, tokenOrTokens, userData) => {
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
    get().executePendingAction();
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

  logout: () => {
    safeRemoveItem('witty_mock_user');
    safeRemoveItem('witty_cart_items');
    safeRemoveItem('witty_wishlist');
    safeRemoveItem('witty_orders');
    safeRemoveItem('witty_access_token');
    safeRemoveItem('witty_id_token');
    safeRemoveItem('witty_refresh_token');
    safeRemoveItem('witty_is_admin');
    safeRemoveItem('witty_session_start');
    set({ isLoggedIn: false, user: null, cartItems: [], wishlist: [], orders: [] });
  },

  // Wishlist, Cart & Orders with localStorage persistence + API fallback
  wishlist: isUserLoggedIn() ? safeGetItem('witty_wishlist', []) : [],
  cartItems: isUserLoggedIn() ? safeGetItem('witty_cart_items', []) : [],
  orders: isUserLoggedIn() ? safeGetItem('witty_orders', []) : [],

  addOrder: (order) => {
    const current = get().orders;
    const updated = [order, ...current];
    safeSetItem('witty_orders', updated);
    set({ orders: updated });
  },

  // Cart Mutators with API sync
  addToCart: (product, size = '0-3 Months', color = 'White', qty = 1, customName = '', customPhotoKey = null) => {
    const { isLoggedIn, cartItems } = get();
    if (!isLoggedIn) {
      set({
        pendingAction: { type: 'CART', payload: { product, size, color, qty, customName, customPhotoKey } },
        isLoginDrawerOpen: true,
      });
      return;
    }

    // A different printed name or uploaded photo makes this a different
    // line item, not a quantity bump of the same one — folded into the id
    // so it gets its own cart row instead of merging with an unrelated order.
    const personalizationSuffix = (customName || customPhotoKey)
      ? `-${encodeURIComponent(customName || '')}-${encodeURIComponent(customPhotoKey || '')}`
      : '';
    const itemId = `var-${product.id}-${size.replace(/\s+/g, '')}-${color}${personalizationSuffix}`;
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

    // Async API sync (non-blocking)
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
  },

  removeItem: (id) => {
    const newCartItems = get().cartItems.filter(item => item.id !== id);
    safeSetItem('witty_cart_items', newCartItems);
    set({ cartItems: newCartItems });
    syncCartWithAPI({ type: 'update', itemId: id, quantity: 0 });
  },

  updateQty: (id, quantity) => {
    const newCartItems = get().cartItems.map(item =>
      item.id === id ? { ...item, quantity: Math.max(1, quantity) } : item
    );
    safeSetItem('witty_cart_items', newCartItems);
    set({ cartItems: newCartItems });
    syncCartWithAPI({ type: 'update', itemId: id, quantity });
  },

  clearCart: () => {
    safeRemoveItem('witty_cart_items');
    set({ cartItems: [] });
    syncCartWithAPI({ type: 'clear' });
  },

  // Wishlist Mutators
  toggleWishlist: (productId) => {
    const { isLoggedIn, wishlist } = get();
    if (!isLoggedIn) {
      set({
        pendingAction: { type: 'WISHLIST', payload: productId },
        isLoginDrawerOpen: true,
      });
      return;
    }

    let newWishlist = [...wishlist];
    if (wishlist.includes(productId)) {
      newWishlist = newWishlist.filter(id => id !== productId);
    } else {
      newWishlist.push(productId);
    }

    safeSetItem('witty_wishlist', newWishlist);
    set({ wishlist: newWishlist });
  },

  removeFromWishlist: (productId) => {
    const newWishlist = get().wishlist.filter(id => id !== productId);
    safeSetItem('witty_wishlist', newWishlist);
    set({ wishlist: newWishlist });
  },
}));
