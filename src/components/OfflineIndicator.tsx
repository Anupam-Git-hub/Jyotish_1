import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import type { Language } from '../shared/i18n.ts';

interface OfflineIndicatorProps {
  lang: Language;
}

export function OfflineIndicator({ lang }: OfflineIndicatorProps) {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="no-print fixed bottom-4 left-4 right-4 sm:right-auto z-50 flex items-center gap-2 rounded-md border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-950 shadow-sm"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0 text-amber-700" />
      <span>
        {lang === 'or'
          ? 'ଅଫଲାଇନ ମୋଡ୍ — Swiss Ephemeris, ପତ୍ରିକା ଓ ଦଶା ସମ୍ପୂର୍ଣ୍ଣ ଉପଲବ୍ଧ।'
          : 'Offline mode — Swiss Ephemeris, Patrika & Dasha work offline.'}
      </span>
    </div>
  );
}
