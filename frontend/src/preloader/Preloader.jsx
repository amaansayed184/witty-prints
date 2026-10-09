import { Component, lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { preloaderDecision, hasPreloader, forcePreloader, preloaderVariant, SHOWN_KEY } from './shouldShow';
import apiRequest from '../services/api';
import VideoPreloader from './VideoPreloader';
import './handoff.css';

// The default (video) preloader is tiny and is the first thing a visitor sees, so it
// ships in the main bundle (a lazy chunk would add a network round trip before it can
// take over). The other designs and Diwali's older canvas one are their own chunks,
// only fetched when used.
const LogoPreloader = lazy(() => import('./LogoPreloader'));
const ImagePreloader = lazy(() => import('./ImagePreloader'));
const DiwaliPreloader = lazy(() => import('./DiwaliPreloader'));

// Festivals with a full-screen preloader, and its media. Three designs are kept side
// by side while one is chosen: `video` (the theme video), `logo` (no bar, shine across
// the letters) and `bar` (loading bar + %). `defaultVariant` is what visitors get;
// `?preloader=video|logo|bar` previews any. `readyImages` are the homepage banner(s) under the overlay: the
// preloader waits for them so lifting it never uncovers a half-painted page.
// Files live in public/festivals/<slug>/preloader/ (backdrops are optimised WebP).
// index.html has a matching table (PRELOADERS) - keep them in step.
const FOLDER = '/festivals/dussehra/preloader';
const PICTURE_PRELOADERS = {
  dussehra: {
    defaultVariant: 'video',
    variants: {
      video: { Component: VideoPreloader, config: {} },   // its media is built by index.html (see PRELOADERS there)
      logo: { Component: LogoPreloader, config: { bgDesktop: `${FOLDER}/logo-bg-desktop.webp`, bgMobile: `${FOLDER}/logo-bg-mobile.webp`, logo: `${FOLDER}/logo.webp` } },
      bar: { Component: ImagePreloader, config: { bgDesktop: `${FOLDER}/bg-desktop.webp`, bgMobile: `${FOLDER}/bg-mobile.webp`, logo: `${FOLDER}/logo.webp` } },
    },
    readyImages: ['/hero pics/Dussehra-1882x836.webp'],
  },
};

// A purely decorative overlay must never be able to take the site down: if its
// chunk fails to load (offline, stale deploy) or it throws while drawing, drop
// it and let the page through instead of bubbling to the app's ErrorBoundary.
class PreloaderBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

// A genuinely first-time visitor has no cached festival yet, so the
// synchronous check can't tell "show" from "skip" - ask the live endpoint
// directly. index.html has already painted the dark placeholder for exactly this
// visitor (so they never see a blank page that suddenly turns dark); this only
// bounds how long that placeholder may wait for the answer before giving up.
const LIVE_CHECK_TIMEOUT_MS = 1500;

/**
 * Picks and mounts the active festival's full-screen preloader.
 *
 * Renders nothing at all (not even a DOM node) unless a festival that has a
 * preloader is the cached live festival (or being previewed) and it hasn't
 * already played this session - Default and every other festival are
 * completely unaffected.
 */
export default function Preloader() {
  const [decision] = useState(preloaderDecision);
  const [festival, setFestival] = useState(decision.call === 'show' ? decision.festival : null);
  const [forced] = useState(forcePreloader);
  // True while a first-time visitor's live-festival answer is still pending.
  const [checking, setChecking] = useState(decision.call === 'unknown');

  // First-time visitor: "unknown" until the live endpoint answers. If it names
  // a festival with a preloader in time, activate a little later than a
  // returning visitor's (who gets it from paint zero) - still well before the
  // homepage's own, heavier data-loading would have shown real content.
  useEffect(() => {
    if (decision.call !== 'unknown') return undefined;
    let cancelled = false;
    Promise.race([
      apiRequest('/site/festival').then((r) => (hasPreloader(r?.festival) ? r.festival : null)),
      new Promise((resolve) => setTimeout(() => resolve(null), LIVE_CHECK_TIMEOUT_MS)),
    ])
      .then((live) => {
        if (cancelled || !live) return;
        try { if (sessionStorage.getItem(SHOWN_KEY) && !forced) return; } catch { /* ignore */ }
        setFestival(live);
      })
      .catch(() => { /* stay hidden - same as any other "couldn't tell" case */ })
      .finally(() => { if (!cancelled) setChecking(false); });
    return () => { cancelled = true; };
  }, [decision.call, forced]);

  // index.html shows the dark #wp-preboot placeholder (and holds the page's
  // scroll-in animations) whenever a preloader is - or, for a first-time visitor,
  // might be - about to play. Once it is clear that none will, take it away
  // and let the page go. While the answer is pending, leave it up.
  useEffect(() => {
    if (festival || checking) return;
    document.getElementById('wp-preboot')?.remove();
    document.documentElement.classList.remove('wp-preloading');
    window.dispatchEvent(new Event('wp:preloader-release'));
  }, [festival, checking]);

  const done = useCallback(() => setFestival(null), []);

  const entry = festival ? PICTURE_PRELOADERS[festival] : null;
  if (entry) {
    const { Component, config } = entry.variants[preloaderVariant()] || entry.variants[entry.defaultVariant];
    return (
      <PreloaderBoundary onFail={done}>
        <Suspense fallback={null}>
          <Component config={{ ...config, readyImages: entry.readyImages }} onDone={done} />
        </Suspense>
      </PreloaderBoundary>
    );
  }
  if (festival === 'diwali') {
    return (
      <PreloaderBoundary onFail={done}>
        <Suspense fallback={null}>
          <DiwaliPreloader onDone={done} />
        </Suspense>
      </PreloaderBoundary>
    );
  }
  return null;
}
