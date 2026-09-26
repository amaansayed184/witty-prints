// Festival theme packs. Each pack is its own lazy chunk, so visitors on the
// Default look never download any festival code. To add a festival: create
// packs/<slug>/index.js (default export = the pack) and list it here - the
// slug must match the festival's THEME slug, since that is what the admin
// "active festival" setting stores.
const PACKS = {
  diwali: () => import('./packs/diwali'),
};

export function isKnownFestival(slug) {
  return typeof slug === 'string' && Object.prototype.hasOwnProperty.call(PACKS, slug);
}

export async function loadPack(slug) {
  if (!isKnownFestival(slug)) return null;
  const mod = await PACKS[slug]();
  return mod.default;
}
