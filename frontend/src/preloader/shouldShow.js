// Read-only check of "should a festival preloader run this load, and which?" -
// mirrors festival/resolve.js's precedence (preview > live cache) but never
// writes, so it can run before FestivalProvider mounts without any
// ordering/circular dependency between the two. Session-once is enforced by
// the SAME key the component sets once it actually shows (see Preloader.jsx).
//
// index.html carries a hand-kept copy of this logic (the instant-paint
// placeholder) - keep PRELOADER_FESTIVALS and the precedence in sync with it.
export const SHOWN_KEY = 'wp_preloader_shown_v1';
const CACHE_KEY = 'wp_festival_v1';
const PREVIEW_KEY = 'wp_festival_preview';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

// Festivals that have a full-screen preloader built. Everything else (and
// Default) never shows one.
// SWITCHED OFF for now (user's call, 2026-10-): the Diwali and Dussehra preloaders
// are built and kept, just not shown. To bring them back, restore
// ['diwali', 'dussehra'] here AND the BACKGROUNDS entries in index.html.
export const PRELOADER_FESTIVALS = [];
export const hasPreloader = (slug) => PRELOADER_FESTIVALS.includes(slug);

// `?preloader=a` previews the calm "brand and glow" preloader instead of the
// festival's illustrated scene. It's a preview link: it also ignores the
// once-per-session rule so the same link can be opened again and again.
// (index.html carries a hand-kept copy of this check.)
export function previewVariant() {
  try {
    return new URLSearchParams(window.location.search).get('preloader') === 'a' ? 'a' : null;
  } catch {
    return null;
  }
}

/**
 * call 'show'    - definite yes, from a preview override or a fresh cached value
 *                  (`festival` says which preloader).
 *      'skip'    - definite no: already played this session, or an explicit
 *                  preview/cache says the live festival has no preloader.
 *      'unknown' - no cache exists yet (a genuinely first-time visitor, or one
 *                  whose cache has aged out) - Preloader.jsx follows this up
 *                  with one quick, short-timeout live check, since this is
 *                  exactly the visitor "show immediately" matters most for and
 *                  a stale/absent cache shouldn't just silently mean "never".
 */
export function preloaderDecision() {
  // No festival has a preloader right now: skip, without the live-festival lookup.
  if (PRELOADER_FESTIVALS.length === 0) return { call: 'skip', festival: null };
  try {
    if (sessionStorage.getItem(SHOWN_KEY) && !previewVariant()) return { call: 'skip', festival: null };

    const q = new URLSearchParams(window.location.search).get('festival');
    if (q === 'off' || q === 'exit') return { call: 'skip', festival: null };
    if (hasPreloader(q)) return { call: 'show', festival: q };

    const preview = sessionStorage.getItem(PREVIEW_KEY);
    if (preview === 'off') return { call: 'skip', festival: null };
    if (hasPreloader(preview)) return { call: 'show', festival: preview };

    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return { call: 'unknown', festival: null };
    const cached = JSON.parse(raw);
    if (!cached || Date.now() - cached.at >= CACHE_TTL_MS) return { call: 'unknown', festival: null };
    return hasPreloader(cached.festival)
      ? { call: 'show', festival: cached.festival }
      : { call: 'skip', festival: null };
  } catch {
    // Private mode / blocked storage: no way to tell, and no way to safely
    // retry the live check either (it might throw the same way) - skip.
    return { call: 'skip', festival: null };
  }
}
