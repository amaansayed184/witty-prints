import { isKnownFestival } from './registry';

// Browser-side bookkeeping for the festival theme. All storage access is
// wrapped: private mode / blocked storage must never break the page.
const CACHE_KEY = 'wp_festival_v1';
const PREVIEW_KEY = 'wp_festival_preview';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export function readCached() {
  try {
    const { festival, at } = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null') || {};
    if (isKnownFestival(festival) && Date.now() - at < CACHE_TTL_MS) return festival;
  } catch { /* unreadable cache = no cache */ }
  return null;
}

export function writeCached(festival) {
  try {
    if (festival) localStorage.setItem(CACHE_KEY, JSON.stringify({ festival, at: Date.now() }));
    else localStorage.removeItem(CACHE_KEY);
  } catch { /* storage unavailable */ }
}

/**
 * Preview override for checking a theme before it goes live:
 *   ?festival=diwali  wear that pack (kept for this browser tab)
 *   ?festival=off     force the Default look
 *   ?festival=exit    leave preview mode
 * Returns 'off', a festival slug, or null (no preview).
 */
export function readPreview() {
  try {
    const param = new URLSearchParams(window.location.search).get('festival');
    if (param === 'exit') sessionStorage.removeItem(PREVIEW_KEY);
    else if (param === 'off' || isKnownFestival(param)) sessionStorage.setItem(PREVIEW_KEY, param);
    const stored = sessionStorage.getItem(PREVIEW_KEY);
    return stored === 'off' || isKnownFestival(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function clearPreview() {
  try {
    sessionStorage.removeItem(PREVIEW_KEY);
    const url = new URL(window.location.href);
    if (url.searchParams.has('festival')) {
      url.searchParams.delete('festival');
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    }
  } catch { /* nothing to clear */ }
}
