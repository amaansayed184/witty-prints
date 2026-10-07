import { Component, lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { preloaderDecision, hasPreloader, previewVariant, SHOWN_KEY } from './shouldShow';
import DiwaliPreloader from './DiwaliPreloader';
import apiRequest from '../services/api';

// Dussehra's scene is its own chunk: only a visitor who is actually about to
// see it pays for it. (Diwali's is small and ships in the main bundle so its
// first frame never waits on a network round trip.)
const DussehraPreloader = lazy(() => import('./DussehraPreloader'));
// The calm brand-first alternative (`?preloader=a`) is its own chunk too.
const BrandPreloader = lazy(() => import('./BrandPreloader'));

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
// directly, but only wait this long: it's the exact visitor "show
// immediately" matters most for, so a slow/failed check must give up
// quickly rather than popping the whole overlay in long after the real
// page has already settled.
const LIVE_CHECK_TIMEOUT_MS = 700;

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
  const [variant] = useState(previewVariant);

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
        try { if (sessionStorage.getItem(SHOWN_KEY) && !variant) return; } catch { /* ignore */ }
        setFestival(live);
      })
      .catch(() => { /* stay hidden - same as any other "couldn't tell" case */ });
    return () => { cancelled = true; };
  }, [decision.call, variant]);

  // index.html's inline script only ever shows #wp-preboot when it made the
  // same "festival with a preloader, not yet played" call this component just
  // made from React state - but on the (overwhelmingly more common) Default
  // path it's still sitting in the DOM hidden. Clear it whenever nothing is
  // going to preload so no visitor carries a dead node for the page's life.
  useEffect(() => {
    if (!festival) document.getElementById('wp-preboot')?.remove();
  }, [festival]);

  const done = useCallback(() => setFestival(null), []);

  if (festival && variant === 'a') {
    return (
      <PreloaderBoundary onFail={done}>
        <Suspense fallback={null}>
          <BrandPreloader festival={festival} onDone={done} />
        </Suspense>
      </PreloaderBoundary>
    );
  }
  if (festival === 'diwali') return <DiwaliPreloader onDone={done} />;
  if (festival === 'dussehra') {
    return (
      <PreloaderBoundary onFail={done}>
        <Suspense fallback={null}>
          <DussehraPreloader onDone={done} />
        </Suspense>
      </PreloaderBoundary>
    );
  }
  return null;
}
