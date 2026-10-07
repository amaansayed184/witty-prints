import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // Custom worker (src/sw.js) so runtime caching rules and, later, web-push
      // handlers are ours. The page registers it itself (src/pwa/registerPwa.js)
      // so it can control exactly when an update is applied.
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'prompt',
      injectRegister: false,
      manifestFilename: 'manifest.webmanifest',
      manifest: {
        name: 'Witty Prints',
        short_name: 'Witty Prints',
        description: 'Custom-printed baby rompers, onesies, sleep suits and family t-shirts for every Indian festival.',
        lang: 'en-IN',
        start_url: '/?source=pwa',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#fffcfa',
        theme_color: '#653eab',
        categories: ['shopping'],
        icons: [
          { src: '/icons/icon-192-v2.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512-v2.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-maskable-512-v2.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      injectManifest: {
        // Precache only the app shell. Lazy route chunks are cached at runtime
        // (see src/sw.js) - the build also contains several MB of admin/docs
        // diagram chunks that must never be pushed onto every customer's phone.
        globPatterns: ['index.html', 'assets/index-*.{js,css}', 'icons/*.png'],
        maximumFileSizeToCacheInBytes: 1024 * 1024,
      },
    }),
  ],
})
