// Festival theme packs. Each pack is its own lazy chunk, so visitors on the
// Default look never download any festival code. To add a festival: create
// packs/<slug>/index.js (default export = the pack) and list it here - the
// slug must match the festival's THEME slug, since that is what the admin
// "active festival" setting stores.
//
// A festival that also has a full-screen preloader needs three more touches:
// its slug in PRELOADER_FESTIVALS (preloader/shouldShow.js), its component in
// preloader/Preloader.jsx, and an opening background in index.html's
// instant-paint placeholder (BACKGROUNDS) - see Diwali and Dussehra.
const PACKS = {
  diwali: () => import('./packs/diwali'),
  dussehra: () => import('./packs/dussehra'),
};

// Read by the admin "Active festival" screen, so it can show which festivals
// actually have decoration built and which would just show the Default look.
export const KNOWN_FESTIVAL_SLUGS = Object.keys(PACKS);

export function isKnownFestival(slug) {
  return typeof slug === 'string' && Object.prototype.hasOwnProperty.call(PACKS, slug);
}

export async function loadPack(slug) {
  if (!isKnownFestival(slug)) return null;
  const mod = await PACKS[slug]();
  return mod.default;
}
