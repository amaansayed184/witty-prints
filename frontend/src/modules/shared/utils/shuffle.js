/**
 * Fisher-Yates shuffle — unbiased, doesn't favor early/late items in the
 * source array the way a naive sort-by-random-key can. Used for "curated/
 * randomized" product selections (e.g. Best Sellers) where no real
 * sales-data-driven ranking exists yet.
 */
export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
