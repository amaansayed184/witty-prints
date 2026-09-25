import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { X, Share, PlusSquare } from 'lucide-react';

const DISMISS_KEY = 'wp_install_dismissed_at';
const DISMISS_DAYS = 14;
const PAGES_BEFORE_PROMPT = 2;
// Never nag on pages where the person is mid-task.
const HIDDEN_PATHS = [/^\/admin/, /^\/checkout/, /^\/order-success/, /^\/auth/];

function isStandalone() {
  return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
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
 * "Get the app" banner. Android/Chrome/Edge: our own banner triggers the real
 * one-tap install. iPhone/iPad: Apple doesn't allow that from a website, so
 * the banner shows the Share -> Add to Home Screen steps instead. Appears
 * only after a couple of page views, and stays away for 14 days once closed.
 */
export default function InstallPrompt() {
  const { pathname } = useLocation();
  const deferred = useRef(null);
  const [canInstall, setCanInstall] = useState(false);
  const [pageViews, setPageViews] = useState(0);
  const [dismissed, setDismissed] = useState(true);
  const [showIosSteps, setShowIosSteps] = useState(false);
  const ios = typeof window !== 'undefined' && isIos();

  useEffect(() => {
    if (isStandalone() || recentlyDismissed()) return undefined;
    setDismissed(false);

    const onPrompt = (e) => {
      e.preventDefault();
      deferred.current = e;
      setCanInstall(true);
    };
    const onInstalled = () => { setDismissed(true); setCanInstall(false); };

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => { setPageViews((n) => n + 1); }, [pathname]);

  const dismiss = () => {
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch { /* private mode */ }
    setDismissed(true);
    setShowIosSteps(false);
  };

  const install = async () => {
    if (ios) { setShowIosSteps(true); return; }
    const evt = deferred.current;
    if (!evt) return;
    evt.prompt();
    const { outcome } = await evt.userChoice;
    deferred.current = null;
    setCanInstall(false);
    if (outcome === 'dismissed') dismiss(); else setDismissed(true);
  };

  const eligible = ios || canInstall;
  if (dismissed || !eligible || pageViews < PAGES_BEFORE_PROMPT) return null;
  if (HIDDEN_PATHS.some((re) => re.test(pathname))) return null;

  // Product pages have their own fixed bottom bar - sit above it.
  const bottom = pathname.startsWith('/products/') ? 'bottom-28' : 'bottom-4';

  return (
    <div className={`fixed left-3 right-3 sm:left-auto sm:right-4 sm:max-w-sm ${bottom} z-[60] bg-white border border-zinc-200 rounded-2xl shadow-xl p-4 font-sans`}>
      <button onClick={dismiss} aria-label="Close" className="absolute top-2 right-2 p-1 text-zinc-400 hover:text-zinc-600 cursor-pointer">
        <X className="w-4 h-4" />
      </button>

      <div className="flex items-center gap-3 pr-5">
        <img src="/icons/icon-192.png" alt="" className="w-12 h-12 rounded-xl shrink-0" />
        <div className="min-w-0">
          <p className="text-sm font-bold text-zinc-900">Get the Witty Prints app</p>
          <p className="text-xs text-zinc-500">Faster shopping, saves pages for offline, one tap from your home screen.</p>
        </div>
      </div>

      {showIosSteps ? (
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
  );
}
