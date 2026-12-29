import { useEffect } from 'react';
import {
  Activity,
  BarChart3,
  CalendarClock,
  Compass,
  FileText,
  Grid2X2,
  HeartHandshake,
  ScrollText,
  SunMedium,
  X,
} from 'lucide-react';
import type { Language } from '../shared/i18n.ts';
import { PATRIKA_TEXT } from '../shared/patrikaI18n.ts';
import { localizeDigits } from '../shared/astronomy.ts';
import { PWAInstallButton } from './PWAInstallButton.tsx';

export type AppView =
  | 'workbench'
  | 'vargas'
  | 'strengths'
  | 'panchanga'
  | 'transits'
  | 'matching'
  | 'patrika'
  | 'jataka'
  | 'dasha';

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
  const or = lang === 'or';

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

  const navItems: ReadonlyArray<{
    id: AppView;
    title: string;
    sub: string;
    icon: typeof Compass;
    badge?: string;
  }> = [
    {
      id: 'patrika',
      title: pt.menuPatrikaTitle,
      sub: pt.menuPatrikaSub,
      icon: ScrollText,
      badge: savedProfilesCount > 0 ? `${pt.menuSavedCount}: ${d(savedProfilesCount)}` : undefined,
    },
    {
      id: 'jataka',
      title: or ? 'ଜାତକ' : 'Jataka',
      sub: or ? 'ସମ୍ପୂର୍ଣ୍ଣ ଏଡିଟେବୁଲ୍ ଜାତକ ଫର୍ମ ଓ ଗୋଚର-ଦଶା' : 'Editable Jataka form, Gochara & Dasha sheet',
      icon: FileText,
    },
    {
      id: 'workbench',
      title: pt.menuWorkbenchTitle,
      sub: pt.menuWorkbenchSub,
      icon: Compass,
    },
    {
      id: 'vargas',
      title: or ? 'ବର୍ଗ ଚକ୍ର ଓ ଭାବ ଚଳିତ' : 'Vargas & Bhava Chalit',
      sub: or ? 'D-1..D-60, ଅସ୍ତଙ୍ଗତ, ବର୍ଗୋତ୍ତମ, ଦୃଷ୍ଟି' : 'D-1 to D-60, conditions & aspects',
      icon: Grid2X2,
    },
    {
      id: 'strengths',
      title: or ? 'ଷଡ଼ବଳ ଓ ଅଷ୍ଟକବର୍ଗ' : 'Shadbala & Ashtakavarga',
      sub: or ? '୩୩୭ ବିନ୍ଦୁ, ବିଂଶୋପକ ଓ ଜୈମିନୀ' : '337 bindus, Vimshopaka & Jaimini',
      icon: BarChart3,
    },
    {
      id: 'panchanga',
      title: or ? 'ପଞ୍ଚାଙ୍ଗ, ମୁହୂର୍ତ୍ତ ଓ ଘାତ' : 'Panchanga & Muhurta',
      sub: or ? 'ତିଥି ଶେଷ, ଇଷ୍ଟକାଳ, ଅବକହଡ଼ା, ଘାତ' : 'End-times, Ishtakala & Ghataka',
      icon: SunMedium,
    },
    {
      id: 'transits',
      title: or ? 'ଗୋଚର, ସାଢ଼େସାତୀ ଓ ଦଶା' : 'Transits & Extra Dashas',
      sub: or ? 'ବେଧ, କକ୍ଷ୍ୟା, ଯୋଗିନୀ, ଅଷ୍ଟୋତ୍ତରୀ, ଚର' : 'Vedha, Sade Sati, Yogini & Chara',
      icon: Activity,
    },
    {
      id: 'matching',
      title: or ? 'ବିବାହ ମେଳକ (କୁଣ୍ଡଳୀ)' : 'Kundali Matching',
      sub: or ? '୩୬ ଗୁଣ, ଦଶକୂଟ ଓ ମାଙ୍ଗଳିକ ତୁଳନା' : '36 Guna, Dashakoota & Mangalika',
      icon: HeartHandshake,
    },
    {
      id: 'dasha',
      title: pt.menuDashaTitle,
      sub: pt.menuDashaSub,
      icon: CalendarClock,
    },
  ];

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

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleChoose(item.id)}
                className={`w-full text-left p-3 rounded-md border transition-colors cursor-pointer flex items-start gap-3 ${
                  active
                    ? 'bg-orange-50/80 border-[#C2410C]/40 text-slate-900'
                    : 'bg-white border-transparent text-slate-700 hover:bg-slate-50 hover:border-slate-200'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    active ? 'text-[#C2410C]' : 'text-slate-500'
                  }`}
                />
                <span className="block min-w-0">
                  <span className="block text-sm font-semibold font-display-odia">
                    {item.title}
                  </span>
                  <span className="block text-[11px] text-slate-500 mt-0.5">
                    {item.sub}
                  </span>
                  {item.badge && (
                    <span className="block text-[11px] text-[#9A3412] mt-1 font-medium">
                      {item.badge}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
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
