import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import './index.css'
import App from './App.jsx'
import ErrorBoundary from './modules/shared/components/ErrorBoundary'
import { registerPwa } from './pwa/registerPwa'
import { initConnectivity } from './modules/shared/store/connectivityStore'
import FestivalProvider from './festival/FestivalProvider'
import Preloader from './preloader/Preloader'

initConnectivity()
registerPwa()

// A lazy route chunk that 404s means this tab is running an older build than
// what's deployed (its chunk files were replaced). One reload picks up the
// current build. Guarded so it can't loop, and skipped when offline - a
// chunk failing to load then is just the network, not a stale build.
window.addEventListener('vite:preloadError', () => {
  if (!navigator.onLine) return
  try {
    if (sessionStorage.getItem('wp_preload_reload')) return
    sessionStorage.setItem('wp_preload_reload', '1')
  } catch { /* storage blocked - fall through and reload once */ }
  window.location.reload()
})

// While the theme-video preloader is still downloading its video (index.html starts
// that), hold the app back for a moment (7s at most): the video then has the whole
// connection and starts sooner, and the site loads behind it while it plays. Without
// this, the app's dozens of image requests starve the video on a phone connection.
const holdForVideo = window.__wpVideoReady
  ? Promise.race([window.__wpVideoReady, new Promise((resolve) => setTimeout(resolve, 7000))])
  : Promise.resolve()

holdForVideo.then(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <HelmetProvider>
        <ErrorBoundary>
          <Preloader />
          <FestivalProvider>
            <App />
          </FestivalProvider>
        </ErrorBoundary>
      </HelmetProvider>
    </StrictMode>,
  )
})
