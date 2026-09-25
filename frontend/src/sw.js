/* eslint-disable no-restricted-globals */
// Witty Prints service worker (vite-plugin-pwa, injectManifest strategy - a
// hand-written worker rather than a generated one so web-push handlers can
// be added later without switching build strategy).
//
// Rules of thumb baked in here:
//  - Only PUBLIC catalog data is cached (products/themes/categories). Auth,
//    cart, orders, wishlist, payments and admin traffic always go straight to
//    the network - never cached, never served stale, never shared across users.
//  - Purchases are blocked offline in the UI (see connectivity guards), so a
//    stale cached price can never turn into a real order.
//  - Updates are applied only when the page asks (SKIP_WAITING message), so a
//    new version never swaps in underneath someone mid-checkout.
import { clientsClaim } from 'workbox-core';
import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL } from 'workbox-precaching';
import { registerRoute, NavigationRoute } from 'workbox-routing';
import { CacheFirst, NetworkFirst, StaleWhileRevalidate } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';

const DAY = 24 * 60 * 60;

// App shell: index.html + entry JS/CSS + icons (injected at build time).
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
clientsClaim();

// SPA navigation: any page URL resolves to the cached shell, React Router
// renders the route. Real files (anything with an extension) are excluded.
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html'), {
  denylist: [/\/[^/?]+\.[^/]+$/],
}));

// Hashed build assets (lazy route chunks, css) - immutable, so cache-first is
// safe; this is what makes a page you've already opened work offline.
registerRoute(
  ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/assets/'),
  new CacheFirst({
    cacheName: 'wp-assets-v1',
    plugins: [
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 30 * DAY, purgeOnQuotaError: true }),
    ],
  }),
);

// Same-origin static images (hero banners, logos, thumbnails).
registerRoute(
  ({ request, sameOrigin }) => sameOrigin && request.destination === 'image',
  new CacheFirst({
    cacheName: 'wp-site-images-v1',
    plugins: [
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({ maxEntries: 250, maxAgeSeconds: 30 * DAY, purgeOnQuotaError: true }),
    ],
  }),
);

// Product / theme images live on the S3 images bucket. <img> requests to it
// are no-cors (opaque) by default - opaque responses are padded to several MB
// each in the cache quota. The bucket allows CORS GET from any origin, so the
// worker re-requests them in cors mode to get a small, real, cacheable response.
registerRoute(
  ({ request, url }) => request.destination === 'image' && /^wittyprints-images-[^.]+\.s3\.[^.]+\.amazonaws\.com$/.test(url.hostname),
  new CacheFirst({
    cacheName: 'wp-product-images-v1',
    fetchOptions: { mode: 'cors', credentials: 'omit' },
    plugins: [
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({ maxEntries: 400, maxAgeSeconds: 30 * DAY, purgeOnQuotaError: true }),
    ],
  }),
);

// Public catalog API only. The path list is an allowlist on purpose: anything
// not named here (auth, cart, orders, wishlist, admin, uploads...) is never
// cached. `\/+` because the client joins the base URL with a leading slash and
// requests come through as `/v1//products`.
registerRoute(
  ({ request, url }) => request.method === 'GET'
    && /\.execute-api\.[^.]+\.amazonaws\.com$/.test(url.hostname)
    && /\/v1\/+(products|themes|categories)(\/|$|\?)/.test(url.pathname + url.search),
  new NetworkFirst({
    cacheName: 'wp-api-catalog-v1',
    networkTimeoutSeconds: 4,
    plugins: [
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 7 * DAY, purgeOnQuotaError: true }),
    ],
  }),
);

// Google Fonts (stylesheet + font files).
registerRoute(
  ({ url }) => url.origin === 'https://fonts.googleapis.com',
  new StaleWhileRevalidate({ cacheName: 'wp-fonts-css-v1' }),
);
registerRoute(
  ({ url }) => url.origin === 'https://fonts.gstatic.com',
  new CacheFirst({
    cacheName: 'wp-fonts-files-v1',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 40, maxAgeSeconds: 365 * DAY }),
    ],
  }),
);

// The page tells us when it's a safe moment to switch to the new version.
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
