// Festival Savings tiers for the cart. These MUST match computeFestivalSavings() in
// backend/src/lambda/api.js (the server recomputes the discount at checkout; this is
// only for showing it in the cart).
export const FESTIVAL_TIERS = [
  { min: 1198, off: 100 },
  { min: 1797, off: 200 },
  { min: 2396, off: 300 },
];

/** { saving, next, remaining, progress } for a cart subtotal. progress is 0..1 along the 3 milestones. */
export function festivalProgress(subtotal) {
  let saving = 0;
  FESTIVAL_TIERS.forEach((t) => { if (subtotal >= t.min) saving = t.off; });
  const next = FESTIVAL_TIERS.find((t) => subtotal < t.min) || null;

  // Each milestone owns a third of the track; progress fills within the current third.
  const stops = [0, ...FESTIVAL_TIERS.map((t) => t.min)];
  let progress = 1;
  for (let i = 1; i < stops.length; i += 1) {
    if (subtotal < stops[i]) {
      progress = (i - 1 + (subtotal - stops[i - 1]) / (stops[i] - stops[i - 1])) / FESTIVAL_TIERS.length;
      break;
    }
  }
  return {
    saving,
    next,
    remaining: next ? Math.max(0, Math.ceil(next.min - subtotal)) : 0,
    progress: Math.max(0, Math.min(1, progress)),
  };
}
