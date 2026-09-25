import { useConnectivityStore } from '../modules/shared/store/connectivityStore';

export default function OfflineBanner() {
  const online = useConnectivityStore((s) => s.online);
  if (online) return null;

  return (
    <div role="status" className="w-full bg-amber-100 text-amber-900 text-xs sm:text-sm text-center px-4 py-2 font-sans">
      You're offline — showing pages you've already viewed. Prices may be out of date, and you'll need internet to place an order.
    </div>
  );
}
