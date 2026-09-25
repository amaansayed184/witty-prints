import { Workbox } from 'workbox-window';

// Service-worker registration with a deliberately manual update flow.
//
// A new version downloads in the background and waits. It's only activated
// (applyPendingUpdate) when the app calls it at a safe moment - a normal page
// navigation, never mid-checkout or mid-payment - so the page can't be
// swapped out from under someone typing an address or paying.
let registered = false;

export function registerPwa() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || import.meta.env.DEV) return;

  const wb = new Workbox('/sw.js');
  registered = true;

  // `isUpdate` is false on a first-ever install - reloading then would just
  // flash the page for no reason; only reload when a NEW version takes over.
  wb.addEventListener('controlling', (event) => {
    if (event.isUpdate || event.isExternal) window.location.reload();
  });

  wb.register().then((registration) => {
    if (!registration) return;
    // Long-lived sessions (installed app left open) still pick up new releases.
    setInterval(() => registration.update().catch(() => {}), 30 * 60 * 1000);
  }).catch((err) => console.warn('Service worker registration failed:', err));
}

/**
 * Activates the waiting version, if there is one; the page reloads itself
 * once it takes over. Reads the registration's waiting worker directly
 * instead of tracking workbox-window's waiting events, which fire differently
 * depending on how long after registration the update is found.
 */
export function applyPendingUpdate() {
  if (!registered) return;
  navigator.serviceWorker.getRegistration().then((reg) => {
    // A waiting worker only exists for an update - a first install activates
    // straight away - so this never reloads someone on their first visit.
    // Posted directly rather than via workbox-window's messageSkipWaiting(),
    // which in testing left the worker waiting indefinitely.
    if (reg && reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
  }).catch(() => {});
}
