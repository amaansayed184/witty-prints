/**
 * accountData.js
 * Mock data for the My Account section.
 * Replace with real API responses when backend is ready.
 */

export const mockUser = {
  id: 'usr_001',
  firstName: 'Ayaan',
  lastName: 'Sharma',
  displayName: 'ayaansharma',
  email: 'ayaan@wittyprints.in',
  hasTemporaryPassword: true,
};

export const mockDownloads = []; // Empty — no downloads yet

/** Navigation items for account sidebar */
export const accountNavItems = [
  { label: 'Dashboard',       path: '/my-account',                end: true  },
  { label: 'Orders',          path: '/my-account/orders',         end: false },
  { label: 'Downloads',       path: '/my-account/downloads',      end: false },
  { label: 'Addresses',       path: '/my-account/addresses',      end: false },
  { label: 'Account details', path: '/my-account/account-details',end: false },
  { label: 'Wishlist',        path: '/my-account/wishlist',        end: false },
  { label: 'Logout',          path: '/my-account/logout',          end: false },
];
