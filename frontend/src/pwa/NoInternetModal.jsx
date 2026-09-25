import { useEffect } from 'react';
import { WifiOff } from 'lucide-react';
import { useConnectivityStore } from '../modules/shared/store/connectivityStore';

export default function NoInternetModal() {
  const open = useConnectivityStore((s) => s.noInternetOpen);
  const message = useConnectivityStore((s) => s.noInternetMessage);
  const hide = useConnectivityStore((s) => s.hideNoInternet);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') hide(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, hide]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4" onClick={hide}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="no-internet-title"
        className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 text-center font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto w-14 h-14 rounded-full bg-amber-100 flex items-center justify-center mb-4">
          <WifiOff className="w-7 h-7 text-amber-700" />
        </div>
        <h2 id="no-internet-title" className="text-lg font-bold text-zinc-900 mb-2">No internet connection</h2>
        <p className="text-sm text-zinc-600 mb-6">
          {message || 'Please connect to the internet to continue.'}
        </p>
        <button
          onClick={hide}
          className="w-full py-3 bg-[#5b3d8e] hover:bg-[#4a3075] text-white rounded-xl text-sm font-semibold transition-colors cursor-pointer"
        >
          OK
        </button>
      </div>
    </div>
  );
}
