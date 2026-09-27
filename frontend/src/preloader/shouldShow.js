// Read-only check of "should the Diwali preloader run this load?" - mirrors
// festival/resolve.js's precedence (preview > live cache) but never writes,
// so it can run before FestivalProvider mounts without any ordering/circular
// dependency between the two. Session-once is enforced by the SAME key the
// component sets once it actually shows (see Preloader.jsx).
export const SHOWN_KEY = 'wp_preloader_shown_v1';
const CACHE_KEY = 'wp_festival_v1';
const PREVIEW_KEY = 'wp_festival_preview';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * 'show'    - definite yes, from a preview override or a fresh cached value.
 * 'skip'    - definite no: already played this session, or an explicit
 *             preview/cache says the live festival isn't Diwali.
 * 'unknown' - no cache exists yet (a genuinely first-time visitor, or one
 *             whose cache has aged out) - Preloader.jsx follows this up with
 *             one quick, short-timeout live check, since this is exactly the
 *             visitor "show immediately" matters most for and a stale/absent
 *             cache shouldn't just silently mean "never show".
 */
export function shouldShowPreloader() {
  try {
    if (sessionStorage.getItem(SHOWN_KEY)) return 'skip';

    const q = new URLSearchParams(window.location.search).get('festival');
    if (q === 'off' || q === 'exit') return 'skip';
    if (q === 'diwali') return 'show';

    const preview = sessionStorage.getItem(PREVIEW_KEY);
    if (preview === 'off') return 'skip';
    if (preview === 'diwali') return 'show';

    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return 'unknown';
    const cached = JSON.parse(raw);
    if (!cached || Date.now() - cached.at >= CACHE_TTL_MS) return 'unknown';
    return cached.festival === 'diwali' ? 'show' : 'skip';
  } catch {
    // Private mode / blocked storage: no way to tell, and no way to safely
    // retry the live check either (it might throw the same way) - skip.
    return 'skip';
  }
}
