import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { X, Share, PlusSquare, Download, MoreVertical, CheckCircle2 } from 'lucide-react';

// v2: the original prompt also stored a dismissal when the close button was
// tapped. Closing now only tucks the bar into the round button, so those old
// values must not keep hiding it - hence a new key.
const DISMISS_KEY = 'wp_install_declined_at';
const DISMISS_DAYS = 14;
// On the homepage the full bar shows for this long, then tucks into the circle.
const BAR_SHOW_MS = 5000;

function isStandalone() {
  return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

// Phones and tablets only: the primary pointer is a finger. A laptop with a
// touchscreen still has a mouse/trackpad as primary, so it is excluded.
function isTouchDevice() {
  return window.matchMedia?.('(pointer: coarse)').matches === true;
}

function isIos() {
  const ua = window.navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) || (ua.includes('Mac') && 'ontouchend' in document);
}

function recentlyDismissed() {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY));
    return at && Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

/**
 * "Get the app" prompt - homepage only, phones and tablets only. The full bar
 * appears when the homepage opens and, after 5 seconds, tucks away into a
 * round download button on the right (above the WhatsApp button); tapping the
 * button brings the full bar back.
 *
 * Android/Chrome/Edge: our own bar triggers the real one-tap install.
 * iPhone/iPad: Apple doesn't allow that from a website, so the bar shows the
 * Share -> Add to Home Screen steps instead. Declining the browser's install
 * dialog hides the prompt for 14 days.
 */
export default function InstallPrompt() {
  const { pathname } = useLocation();
  const deferred = useRef(null);
  const [canInstall, setCanInstall] = useState(false);
  const [hidden, setHidden] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [showIosSteps, setShowIosSteps] = useState(false);
  // What the bar says after the install button is tapped: 'installed' once the
  // browser accepted, 'manual' if it refused to open its own dialog.
  const [result, setResult] = useState(null);
  const ios = typeof window !== 'undefined' && isIos();
  const isHome = pathname === '/';

  useEffect(() => {
    if (isStandalone() || recentlyDismissed() || !isTouchDevice()) return undefined;
    setHidden(false);

    // The event usually fires before this component mounts; index.html's
    // inline script has already caught it.
    if (window.__wpInstallEvent) {
      deferred.current = window.__wpInstallEvent;
      setCanInstall(true);
    }

    const onPrompt = (e) => {
      e.preventDefault();
      window.__wpInstallEvent = e;
      deferred.current = e;
      setCanInstall(true);
    };
    const onInstalled = () => { window.__wpInstallEvent = null; setHidden(true); setCanInstall(false); };

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  // Every time the homepage opens: full bar for a few seconds, then the circle.
  useEffect(() => {
    setShowIosSteps(false);
    if (!isHome) { setExpanded(false); return undefined; }  // no bar off the homepage
    setExpanded(true);
    const t = setTimeout(() => setExpanded(false), BAR_SHOW_MS);
    return () => clearTimeout(t);
  }, [isHome, pathname]);

  const openBar = () => setExpanded(true);
  const closeBar = () => { setExpanded(false); setShowIosSteps(false); setResult(null); };

  const declineFor14Days = () => {
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch { /* private mode */ }
    setHidden(true);
    setExpanded(false);
  };

  const install = async () => {
    if (ios) { setShowIosSteps(true); return; }
    const evt = deferred.current;
    if (!evt) { setResult('manual'); return; }
    // The browser only lets an install event be used once, and can refuse it
    // (e.g. it was already used, or the page lost focus): don't fail silently.
    let outcome;
    try {
      await evt.prompt();
      ({ outcome } = await evt.userChoice);
    } catch {
      deferred.current = null;
      window.__wpInstallEvent = null;
      setCanInstall(false);
      setResult('manual');
      return;
    }
    deferred.current = null;
    window.__wpInstallEvent = null;
    setCanInstall(false);
    if (outcome === 'dismissed') { declineFor14Days(); return; }
    // Chrome installs in the background; say so, then get out of the way.
    setResult('installed');
    setTimeout(() => { setHidden(true); setExpanded(false); }, 9000);
  };

  const eligible = ios || canInstall || result !== null;
  if (hidden || !eligible) return null;
  if (!isHome) return null;

  // Sits above the homepage WhatsApp button (bottom-9, 56px / 64px from sm up)
  // with room to spare: 8.5rem puts the bar and the round button 44px / 36px
  // clear of it, so neither can touch it, even with the button's hover scale.
  const bottom = 'bottom-[8.5rem]';
  const right = 'right-9';

  const slide = 'transition-all duration-300 ease-out';

  return (
    <>
      {/* Full bar */}
      <div
        inert={!expanded}
        aria-hidden={!expanded}
        className={`fixed ${bottom} left-3 right-3 sm:left-auto sm:right-9 sm:max-w-sm z-[60] bg-white border border-zinc-200 rounded-2xl shadow-xl p-4 font-sans ${slide} ${
          expanded ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-[120%] pointer-events-none'
        }`}
      >
        <button onClick={closeBar} aria-label="Close" className="absolute top-2 right-2 p-1 text-zinc-400 hover:text-zinc-600 cursor-pointer">
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 pr-5">
          <img src="/icons/icon-192-v2.png" alt="" className="w-12 h-12 rounded-xl shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-zinc-900">Get the Witty Prints app</p>
            <p className="text-xs text-zinc-500">Faster shopping, saves pages for offline, one tap from your home screen.</p>
          </div>
        </div>

        {result === 'installed' ? (
          <p className="mt-3 flex items-start gap-2 text-xs text-zinc-700">
            <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
            <span>Installing - the <b>Witty Prints</b> app will appear in your app drawer / home screen in a few seconds.</span>
          </p>
        ) : result === 'manual' ? (
          <ol className="mt-3 text-xs text-zinc-700 space-y-1.5">
            <li className="flex items-center gap-2"><MoreVertical className="w-4 h-4 text-[#5b3d8e] shrink-0" /> Tap the <b>&#8942; menu</b> in Chrome</li>
            <li className="flex items-center gap-2"><PlusSquare className="w-4 h-4 text-[#5b3d8e] shrink-0" /> Choose <b>Install app</b> (or <b>Add to Home screen</b>)</li>
          </ol>
        ) : showIosSteps ? (
          <ol className="mt-3 text-xs text-zinc-700 space-y-1.5">
            <li className="flex items-center gap-2"><Share className="w-4 h-4 text-[#5b3d8e] shrink-0" /> Tap the <b>Share</b> button in Safari</li>
            <li className="flex items-center gap-2"><PlusSquare className="w-4 h-4 text-[#5b3d8e] shrink-0" /> Choose <b>Add to Home Screen</b></li>
          </ol>
        ) : (
          <button
            onClick={install}
            className="mt-3 w-full py-2.5 bg-[#5b3d8e] hover:bg-[#4a3075] text-white rounded-xl text-sm font-semibold transition-colors cursor-pointer"
          >
            {ios ? 'How to install' : 'Install app'}
          </button>
        )}
      </div>

      {/* Round button the bar tucks into */}
      <button
        inert={expanded}
        onClick={openBar}
        aria-label="Get the Witty Prints app"
        className={`fixed ${bottom} ${right} z-[60] w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#5b3d8e] text-white shadow-lg shadow-black/20 flex items-center justify-center cursor-pointer hover:scale-110 active:scale-95 ${slide} ${
          expanded ? 'opacity-0 scale-50 pointer-events-none' : 'opacity-100 scale-100'
        }`}
      >
        <Download className="w-6 h-6 sm:w-7 sm:h-7" />
      </button>
    </>
  );
}
