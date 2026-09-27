// Read-only check of "should the Diwali preloader run this load?" - mirrors
// festival/resolve.js's precedence (preview > live cache) but never writes,
// so it can run before FestivalProvider mounts without any ordering/circular
// dependency between the two. Session-once is enforced by the SAME key the
// component sets once it actually shows (see Preloader.jsx).
export const SHOWN_KEY = 'wp_preloader_shown_v1';
const CACHE_KEY = 'wp_festival_v1';
const PREVIEW_KEY = 'wp_festival_preview';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export function shouldShowPreloader() {
  try {
    if (sessionStorage.getItem(SHOWN_KEY)) return false;

    const q = new URLSearchParams(window.location.search).get('festival');
    if (q === 'off' || q === 'exit') return false;
    if (q === 'diwali') return true;

    const preview = sessionStorage.getItem(PREVIEW_KEY);
    if (preview === 'off') return false;
    if (preview === 'diwali') return true;

    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (cached && cached.festival === 'diwali' && Date.now() - cached.at < CACHE_TTL_MS) return true;
  } catch { /* private mode / blocked storage - fall through to false */ }
  return false;
}
