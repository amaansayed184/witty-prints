import { create } from 'zustand';

const isOnline = () => (typeof navigator === 'undefined' ? true : navigator.onLine);

export const useConnectivityStore = create((set) => ({
  online: isOnline(),
  noInternetOpen: false,
  noInternetMessage: '',
  // Coming back online also closes the popup - nothing left to warn about.
  setOnline: (online) => set((s) => ({ online, noInternetOpen: online ? false : s.noInternetOpen })),
  showNoInternet: (message) => set({ noInternetOpen: true, noInternetMessage: message || '' }),
  hideNoInternet: () => set({ noInternetOpen: false }),
}));

/**
 * Call before any action that needs the network to be worth attempting
 * (purchase, checkout, login). Returns true if it's fine to proceed; if
 * offline, opens the "no internet" popup and returns false.
 */
export function guardOnline(message = 'No internet connection. Please connect to the internet to continue.') {
  if (isOnline()) return true;
  const { setOnline, showNoInternet } = useConnectivityStore.getState();
  setOnline(false); // keep the banner in step even if an 'offline' event was missed
  showNoInternet(message);
  return false;
}

/** True when a thrown fetch error is a network failure rather than a server error. */
export function isNetworkError(error) {
  return !!error && (error.isNetworkError === true || (error instanceof TypeError && !isOnline()));
}

let initialised = false;
/** Wires the browser's online/offline events into the store. Call once at startup. */
export function initConnectivity() {
  if (initialised || typeof window === 'undefined') return;
  initialised = true;
  const { setOnline } = useConnectivityStore.getState();
  window.addEventListener('online', () => setOnline(true));
  window.addEventListener('offline', () => setOnline(false));
  setOnline(isOnline());
  // Events can be missed (e.g. the page loads mid-transition), so also
  // re-check when the tab regains focus and every few seconds.
  const resync = () => { if (useConnectivityStore.getState().online !== isOnline()) setOnline(isOnline()); };
  window.addEventListener('focus', resync);
  document.addEventListener('visibilitychange', resync);
  setInterval(resync, 3000);
}
