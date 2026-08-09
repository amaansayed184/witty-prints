import { create } from 'zustand';
import { adminAPI } from '../../../services/api';

const orderKey = (o) => o.orderId || o.PK?.replace('ORDER#', '');

/**
 * Shared "unread orders" state for the admin panel's notification bell
 * (AdminLayout.jsx) and the Orders table (OrdersPage.jsx). Each fetches the
 * order list independently — this only tracks who's unread and exposes one
 * shared way to mark an order viewed, so opening an order from either place
 * keeps the other in sync without prop-drilling between them.
 */
export const useAdminOrdersStore = create((set, get) => ({
  unreadOrders: [],
  loaded: false,

  fetchUnreadOrders: async () => {
    try {
      const res = await adminAPI.listOrders({});
      // Strictly `=== false`, not falsy — orders created before this field
      // existed have viewedByAdmin `undefined`/null, and shouldn't
      // retroactively count as "new". Matches OrdersPage.jsx's row-highlight
      // check exactly, so the bell count and the highlighted rows agree.
      const unread = (res.orders || []).filter((o) => o.viewedByAdmin === false);
      set({ unreadOrders: unread, loaded: true });
    } catch {
      set({ loaded: true });
    }
  },

  // Optimistic — removes from the unread list immediately, fires the API
  // call in the background. A failed call just means the next
  // fetchUnreadOrders() re-adds it; not worth blocking the UI on.
  markOrderViewed: (order) => {
    const key = orderKey(order);
    if (!key) return;
    set({ unreadOrders: get().unreadOrders.filter((o) => orderKey(o) !== key) });
    adminAPI.markOrderViewed(key).catch(() => {});
  },
}));
