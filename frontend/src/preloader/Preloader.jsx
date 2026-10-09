import { Component, lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { preloaderDecision, hasPreloader, forcePreloader, SHOWN_KEY } from './shouldShow';
import apiRequest from '../services/api';
import ImagePreloader from './ImagePreloader';

// The picture preloader is tiny and is the first thing a visitor sees, so it ships
// in the main bundle (a lazy chunk would add a network round trip before the first
// frame). Diwali's older canvas one is its own chunk and is off.
const DiwaliPreloader = lazy(() => import('./DiwaliPreloader'));

// Festivals that use the picture preloader, and its pictures. `readyImages` are
// the homepage banner(s) sitting under the overlay: the preloader waits for them
// so lifting it never uncovers a half-painted page. The files live in
// public/festivals/<slug>/preloader/ (the backdrops are size-optimised WebP).
const IMAGE_PRELOADERS = {
  dussehra: {
    bgDesktop: '/festivals/dussehra/preloader/bg-desktop.webp',
    bgMobile: '/festivals/dussehra/preloader/bg-mobile.webp',
    logo: '/festivals/dussehra/preloader/logo.webp',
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

  const picture = festival ? IMAGE_PRELOADERS[festival] : null;
  if (picture) {
    return (
      <PreloaderBoundary onFail={done}>
        <Suspense fallback={null}>
          <ImagePreloader config={picture} onDone={done} />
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
