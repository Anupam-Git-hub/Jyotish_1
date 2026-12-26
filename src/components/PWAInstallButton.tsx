import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import type { Language } from '../shared/i18n.ts';

interface PWAInstallButtonProps {
  lang: Language;
  variant?: 'drawer' | 'compact';
}

export function PWAInstallButton({
  lang,
  variant = 'drawer',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Suppress entirely once running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const labelInstall = lang === 'or' ? 'ଆପ୍ ଇନ୍‌ଷ୍ଟଲ୍ କରନ୍ତୁ' : 'Install App';
  const subInstall =
    lang === 'or'
      ? 'ଅଫଲାଇନ ବ୍ୟବହାର ପାଇଁ ହୋମ୍ ସ୍କ୍ରିନ୍‌ରେ ଯୋଡ଼ନ୍ତୁ'
      : 'Add to home screen for offline use';
  const labelIOS = lang === 'or' ? 'iPhone/iPad ରେ ଇନ୍‌ଷ୍ଟଲ୍' : 'Install on iOS';

  if (isInstallable) {
    if (variant === 'compact') {
      return (
        <button
          type="button"
          onClick={install}
          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#9A3412] hover:bg-[#7C2D12] rounded-md inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{labelInstall}</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={install}
        className="w-full p-3 rounded-md bg-[#9A3412] hover:bg-[#7C2D12] text-white text-left transition-colors cursor-pointer flex items-center gap-3"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span className="min-w-0 block">
          <span className="block text-sm font-semibold font-display-odia leading-tight">
            {labelInstall}
          </span>
          <span className="block text-[11px] text-orange-100 mt-0.5 leading-snug">
            {subInstall}
          </span>
        </span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'compact'
              ? 'px-3 py-1.5 text-xs font-medium text-[#9A3412] bg-orange-50 border border-[#C2410C]/30 hover:bg-orange-100 rounded-md inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors'
              : 'w-full p-3 rounded-md bg-orange-50 hover:bg-orange-100 border border-[#C2410C]/30 text-[#7C2D12] text-left transition-colors cursor-pointer flex items-center gap-3'
          }
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span className="text-xs font-semibold font-display-odia">
            {labelIOS}
          </span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4">
            <div className="w-full max-w-sm rounded-md bg-white border border-slate-200 p-5 shadow-lg space-y-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-semibold text-slate-900 font-display-odia">
                  {lang === 'or'
                    ? 'iPhone / iPad ରେ ଜ୍ୟୋତିଷ ଗଣନା ଇନ୍‌ଷ୍ଟଲ୍ କରନ୍ତୁ'
                    : 'Install ଜ୍ୟୋତିଷ ଗଣନା on iPhone / iPad'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close"
                  className="p-1 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'or' ? (
                  <>
                    ୧. Safari ଟୁଲବାରରେ <strong>Share</strong> ବଟନ୍ ଟ୍ୟାପ୍ କରନ୍ତୁ।
                    <br />
                    ୨. ତଳକୁ ସ୍କ୍ରୋଲ୍ କରି <strong>Add to Home Screen</strong> ଚୟନ କରନ୍ତୁ।
                  </>
                ) : (
                  <>
                    1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                    <br />
                    2. Scroll down and tap <strong>Add to Home Screen</strong>.
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-md bg-slate-900 hover:bg-slate-800 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {lang === 'or' ? 'ବନ୍ଦ କରନ୍ତୁ' : 'Close'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
