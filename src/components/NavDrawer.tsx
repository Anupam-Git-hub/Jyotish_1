import { useEffect } from 'react';
import { CalendarClock, Compass, ScrollText, X } from 'lucide-react';
import type { Language } from '../shared/i18n.ts';
import { PATRIKA_TEXT } from '../shared/patrikaI18n.ts';
import { localizeDigits } from '../shared/astronomy.ts';
import { PWAInstallButton } from './PWAInstallButton.tsx';

export type AppView = 'workbench' | 'patrika' | 'dasha';

interface NavDrawerProps {
  open: boolean;
  onClose: () => void;
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  lang: Language;
  useOdiaDigits: boolean;
  savedProfilesCount: number;
}

export function NavDrawer({
  open,
  onClose,
  activeView,
  onSelectView,
  lang,
  useOdiaDigits,
  savedProfilesCount,
}: NavDrawerProps) {
  const pt = PATRIKA_TEXT[lang];
  const d = (val: string | number) => localizeDigits(val, useOdiaDigits);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const handleChoose = (view: AppView) => {
    onSelectView(view);
    onClose();
  };

  return (
    <div
      className={`no-print fixed inset-0 z-50 transition-opacity duration-200 ${
        open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
      aria-hidden={!open}
    >
      {/* Scrim Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={onClose}
      />

      {/* Slide-over Navigation Drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={pt.menuTitle}
        className={`relative h-full w-[min(320px,86vw)] bg-white border-r border-slate-200 shadow-lg flex flex-col transition-transform duration-200 ease-out ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between gap-4">
          <span className="text-base font-semibold text-slate-900 font-display-odia">
            {pt.menuTitle}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={pt.menuCloseLabel}
            className="w-10 h-10 rounded-md flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-2 overflow-y-auto">
          <button
            type="button"
            onClick={() => handleChoose('workbench')}
            className={`w-full text-left p-3.5 rounded-md border transition-colors cursor-pointer flex items-start gap-3 ${
              activeView === 'workbench'
                ? 'bg-orange-50/80 border-[#C2410C]/40 text-slate-900'
                : 'bg-white border-transparent text-slate-700 hover:bg-slate-50 hover:border-slate-200'
            }`}
          >
            <Compass
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                activeView === 'workbench' ? 'text-[#C2410C]' : 'text-slate-500'
              }`}
            />
            <span className="block min-w-0">
              <span className="block text-sm font-semibold font-display-odia">
                {pt.menuWorkbenchTitle}
              </span>
              <span className="block text-xs text-slate-500 mt-0.5">
                {pt.menuWorkbenchSub}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleChoose('patrika')}
            className={`w-full text-left p-3.5 rounded-md border transition-colors cursor-pointer flex items-start gap-3 ${
              activeView === 'patrika'
                ? 'bg-[#FBF9F5] border-[#9A3412]/40 text-slate-900'
                : 'bg-white border-transparent text-slate-700 hover:bg-slate-50 hover:border-slate-200'
            }`}
          >
            <ScrollText
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                activeView === 'patrika' ? 'text-[#9A3412]' : 'text-slate-500'
              }`}
            />
            <span className="block min-w-0">
              <span className="block text-sm font-semibold font-display-odia">
                {pt.menuPatrikaTitle}
              </span>
              <span className="block text-xs text-slate-500 mt-0.5">
                {pt.menuPatrikaSub}
              </span>
              {savedProfilesCount > 0 && (
                <span className="block text-xs text-[#9A3412] mt-1 font-medium">
                  {pt.menuSavedCount}: {d(savedProfilesCount)}
                </span>
              )}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleChoose('dasha')}
            className={`w-full text-left p-3.5 rounded-md border transition-colors cursor-pointer flex items-start gap-3 ${
              activeView === 'dasha'
                ? 'bg-orange-50/70 border-[#B45309]/40 text-slate-900'
                : 'bg-white border-transparent text-slate-700 hover:bg-slate-50 hover:border-slate-200'
            }`}
          >
            <CalendarClock
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                activeView === 'dasha' ? 'text-[#B45309]' : 'text-slate-500'
              }`}
            />
            <span className="block min-w-0">
              <span className="block text-sm font-semibold font-display-odia">
                {pt.menuDashaTitle}
              </span>
              <span className="block text-xs text-slate-500 mt-0.5">
                {pt.menuDashaSub}
              </span>
            </span>
          </button>
        </nav>

        <div className="p-3 border-t border-slate-100 space-y-2.5">
          <PWAInstallButton lang={lang} variant="drawer" />
          <div className="px-1 text-xs text-slate-500">
            ଜ୍ୟୋତିଷ ଗଣନା · Swiss Ephemeris v2.10.03
          </div>
        </div>
      </aside>
    </div>
  );
}
