import { useEffect } from 'react';
import { RotateCcw, Settings, X } from 'lucide-react';
import type { NodeDisplayMode } from '../shared/astronomy.ts';
import { UI_TEXT, type Language } from '../shared/i18n.ts';

export type EphemerisWindow = 'jpl' | 'swiss' | 'compare';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  useOdiaDigits: boolean;
  onChangeOdiaDigits: (val: boolean) => void;
  nodeMode: NodeDisplayMode;
  onChangeNodeMode: (mode: NodeDisplayMode) => void;
  showHouseNumbers: boolean;
  onToggleHouseNumbers: () => void;
  activeWindow: EphemerisWindow;
  onChangeWindow: (win: EphemerisWindow) => void;
  onResetDefaults: () => void;
}

export function SettingsModal({
  open,
  onClose,
  lang,
  onChangeLang,
  useOdiaDigits,
  onChangeOdiaDigits,
  nodeMode,
  onChangeNodeMode,
  showHouseNumbers,
  onToggleHouseNumbers,
  activeWindow,
  onChangeWindow,
  onResetDefaults,
}: SettingsModalProps) {
  const t = UI_TEXT[lang];
  const or = lang === 'or';

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/45 backdrop-blur-[1px]"
        onClick={onClose}
      />

      {/* Settings Card */}
      <div className="relative w-full max-w-md bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Settings className="w-5 h-5 text-[#C2410C]" />
            <h2
              id="settings-modal-title"
              className="text-base font-bold text-slate-900 font-display-odia"
            >
              {or ? 'ସେଟିଂସ୍' : 'Settings'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={or ? 'ବନ୍ଦ କରନ୍ତୁ' : 'Close'}
            className="w-8 h-8 rounded-md flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          {/* 1. Language (Odia default) */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900 font-display-odia">
                {t.langToggleLabel}
              </p>
              <p className="text-xs text-slate-500">
                {or ? 'ଡିଫଲ୍ଟ ଭାଷା: ଓଡ଼ିଆ' : 'Default language: Odia'}
              </p>
            </div>
            <div className="inline-flex p-0.5 bg-slate-200/80 rounded-md shrink-0">
              <button
                type="button"
                onClick={() => onChangeLang('or')}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  lang === 'or'
                    ? 'bg-white text-[#9A3412] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ଓଡ଼ିଆ
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  lang === 'en'
                    ? 'bg-white text-[#9A3412] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                English
              </button>
            </div>
          </div>

          {/* 2. Numerals */}
          <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
            <div>
              <p className="text-sm font-semibold text-slate-900 font-display-odia">
                {t.digitToggleLabel}
              </p>
              <p className="text-xs text-slate-500">
                {or ? 'ଇଂରାଜୀ କିମ୍ବା ଓଡ଼ିଆ ଅଙ୍କ' : 'Arabic or Odia numerals'}
              </p>
            </div>
            <div className="inline-flex p-0.5 bg-slate-200/80 rounded-md shrink-0">
              <button
                type="button"
                onClick={() => onChangeOdiaDigits(false)}
                className={`px-3 py-1.5 text-xs font-semibold font-data rounded transition-colors cursor-pointer ${
                  !useOdiaDigits
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                123
              </button>
              <button
                type="button"
                onClick={() => onChangeOdiaDigits(true)}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  useOdiaDigits
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ୧୨୩
              </button>
            </div>
          </div>

          {/* 3. House Numbers */}
          <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
            <div>
              <p className="text-sm font-semibold text-slate-900 font-display-odia">
                {t.houseToggle}
              </p>
              <p className="text-xs text-slate-500">
                {or ? 'ଲଗ୍ନ ଚକ୍ର ଭିତରେ ଭାବ ସଂଖ୍ୟା ଦେଖାନ୍ତୁ' : 'Show house numbers inside charts'}
              </p>
            </div>
            <div className="inline-flex p-0.5 bg-slate-200/80 rounded-md shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (!showHouseNumbers) onToggleHouseNumbers();
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  showHouseNumbers
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {or ? 'ଅଛି' : 'On'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (showHouseNumbers) onToggleHouseNumbers();
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  !showHouseNumbers
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {or ? 'ନାହିଁ' : 'Off'}
              </button>
            </div>
          </div>

          {/* 4. Rahu / Ketu Node Mode */}
          <div className="space-y-2 border-t border-slate-100 pt-4">
            <div>
              <p className="text-sm font-semibold text-slate-900 font-display-odia">
                {t.nodeViewLabel}
              </p>
              <p className="text-xs text-slate-500">
                {or
                  ? 'ଲଗ୍ନ ଚକ୍ର ପାଇଁ (ଜନ୍ମ ପତ୍ରିକାରେ କେବଳ ମଧ୍ୟମ ରାହୁ/କେତୁ)'
                  : 'For main Lagna chart (Janma Patrika always uses Medium Rahu/Ketu)'}
              </p>
            </div>
            <div className="inline-flex w-full p-0.5 bg-slate-200/80 rounded-md">
              {(['both', 'mean', 'true'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChangeNodeMode(mode)}
                  className={`flex-1 px-2.5 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    nodeMode === mode
                      ? 'bg-white text-[#1E3A8A] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {mode === 'both'
                    ? t.nodeBoth
                    : mode === 'mean'
                      ? t.nodeMean
                      : t.nodeTrue}
                </button>
              ))}
            </div>
          </div>

          {/* 5. Ephemeris Engine Window */}
          <div className="space-y-2 border-t border-slate-100 pt-4">
            <div>
              <p className="text-sm font-semibold text-slate-900 font-display-odia">
                {t.windowLabel}
              </p>
              <p className="text-xs text-slate-500">
                {or ? 'ଗ୍ରହ ଗଣନା ଇଞ୍ଜିନ ଚୟନ' : 'Select ephemeris engine for Lagna Chart'}
              </p>
            </div>
            <div className="inline-flex w-full p-0.5 bg-slate-200/80 rounded-md">
              {([
                { id: 'swiss', label: t.windowSwiss },
                { id: 'jpl', label: t.windowJpl },
                { id: 'compare', label: t.windowCompare },
              ] as const).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeWindow(item.id)}
                  className={`flex-1 px-2.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap cursor-pointer ${
                    activeWindow === item.id
                      ? 'bg-white text-[#C2410C] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onResetDefaults}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{or ? 'ଡିଫଲ୍ଟ କରନ୍ତୁ' : 'Reset defaults'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-[#C2410C] hover:bg-[#9A3412] rounded-md cursor-pointer"
          >
            {or ? 'ଠିକ୍ ଅଛି' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
}
