import { createContext, useContext } from 'react';

// festival: the live festival slug (null = Default look).
// pack: the loaded theme pack, or null until its chunk arrives / on Default.
export const FestivalContext = createContext({ festival: null, pack: null, isPreview: false });

export const useFestival = () => useContext(FestivalContext);

/** The pack's badge text for a product (e.g. "DIWALI SPECIAL"), or null. */
export function useFestivalBadge(product) {
  const { festival, pack } = useContext(FestivalContext);
  return pack?.badgeFor ? pack.badgeFor(product, festival) : null;
}
