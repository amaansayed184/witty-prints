import { useCallback, useEffect, useMemo, useState } from 'react';
import apiRequest from '../services/api';
import { FestivalContext } from './festivalContext';
import { isKnownFestival, loadPack } from './registry';
import { clearPreview, readCached, readPreview, writeCached } from './resolve';

// Tints the mobile browser chrome (address bar) to match the festival; passing
// nothing restores whatever index.html shipped with.
function setThemeColor(color) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  if (meta.dataset.defaultColor === undefined) meta.dataset.defaultColor = meta.getAttribute('content') || '';
  meta.setAttribute('content', color || meta.dataset.defaultColor);
}

/**
 * Works out which festival theme to wear and loads its pack.
 *
 * Order of precedence: ?festival= preview > the live setting from the API >
 * the last value seen (so a returning visitor's first paint is already right).
 * Anything that goes wrong - API down, unknown slug, chunk fails to load -
 * leaves the Default look, which is what the site looked like before this.
 */
export default function FestivalProvider({ children }) {
  const [preview, setPreview] = useState(readPreview);
  const [live, setLive] = useState(readCached);
  const [pack, setPack] = useState(null);

  useEffect(() => {
    let cancelled = false;
    apiRequest('/site/festival')
      .then((res) => {
        const festival = isKnownFestival(res?.festival) ? res.festival : null;
        if (cancelled) return;
        setLive(festival);
        writeCached(festival);
      })
      .catch(() => { /* keep the cached / Default look */ });
    return () => { cancelled = true; };
  }, []);

  const festival = preview === 'off' ? null : (preview || live);

  useEffect(() => {
    if (!festival) {
      setPack(null);
      document.documentElement.removeAttribute('data-festival');
      setThemeColor(null);
      return undefined;
    }
    let cancelled = false;
    loadPack(festival)
      .then((loaded) => {
        if (cancelled || !loaded) return;
        setPack(loaded);
        // Set only once the pack is loaded, so theme CSS never applies
        // without its decoration.
        document.documentElement.setAttribute('data-festival', festival);
        setThemeColor(loaded.themeColor);
      })
      .catch(() => { if (!cancelled) setPack(null); });
    return () => { cancelled = true; };
  }, [festival]);

  const exitPreview = useCallback(() => {
    clearPreview();
    setPreview(null);
  }, []);

  const value = useMemo(() => ({ festival, pack, isPreview: preview !== null }), [festival, pack, preview]);
  const Defs = pack?.Defs;

  return (
    <FestivalContext.Provider value={value}>
      {Defs && <Defs />}
      {children}
      {preview !== null && (
        <div className="fixed bottom-3 left-3 z-[70] flex items-center gap-2 rounded-full bg-zinc-900/90 py-1.5 pl-3 pr-1.5 text-xs font-semibold text-white shadow-lg font-sans">
          <span>Previewing: {preview === 'off' ? 'Default look' : (pack?.name || preview)}</span>
          <button
            type="button"
            onClick={exitPreview}
            className="rounded-full bg-white/15 px-2.5 py-1 hover:bg-white/25 cursor-pointer"
          >
            Exit
          </button>
        </div>
      )}
    </FestivalContext.Provider>
  );
}
