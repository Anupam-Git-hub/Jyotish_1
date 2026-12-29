import React from 'react';
import { X } from 'lucide-react';
import { localizeDigits } from '../shared/astronomy.ts';
import { RASHIS, type Language } from '../shared/i18n.ts';
import { PATRIKA_LABELS_OR } from '../shared/patrikaLabels.or.ts';
import { PATRIKA_LABELS_EN } from '../shared/patrikaLabels.en.ts';
import {
  MANUAL_PLANET_LABELS,
  MANUAL_PLANET_ORDER,
  type ManualPlanetId,
  type PersonProfile,
} from '../shared/profiles.ts';
import { ManualLagnaChart } from './ManualLagnaChart.tsx';
import { RashiChakraDiagram } from './RashiChakraDiagram.tsx';

interface JanmaPatrikaSheetProps {
  profile: PersonProfile;
  lang: Language;
  useOdiaDigits: boolean;
  showHouseNumbers: boolean;
  colorMode?: 'color' | 'bw';
  compactMode?: boolean;
  overflowMode?: boolean;
  chartEditable?: boolean;
  activeBoxIndex: number | null;
  editingCenter: boolean;
  onSelectBox: (rashiIndex: number | null) => void;
  onSelectCenter: (open: boolean) => void;
  onTogglePlanetInBox: (rashiIndex: number, planetId: ManualPlanetId) => void;
  onSetLagnaRashi: (rashiIndex: number | null) => void;
  onChangeBoxCustomText: (rashiIndex: number, text: string) => void;
  onClearBox: (rashiIndex: number) => void;
  onChangeCenterText: (text: string) => void;
  sheetRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * High-contrast traditional geometric corner ornament (crisp on both color & B&W printers).
 */
function CornerOrnament({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      aria-hidden="true"
      className={`w-6 h-6 pointer-events-none select-none ${className}`}
    >
      <path
        d="M3 3 L31 3 L31 6.5 L6.5 6.5 L6.5 31 L3 31 Z"
        fill="#B91C1C"
        opacity="0.95"
        className="patrika-svg-fill"
      />
      <path
        d="M11 11 L24 11 L24 13.5 L13.5 13.5 L13.5 24 L11 24 Z"
        fill="#EA580C"
        opacity="0.95"
        className="patrika-svg-fill"
      />
      <rect
        x="17"
        y="17"
        width="4.5"
        height="4.5"
        transform="rotate(45 19.25 19.25)"
        fill="#D97706"
        className="patrika-svg-fill"
      />
    </svg>
  );
}

/**
 * High-contrast vector SVG Lord Ganesha emblem tuned for crisp B&W and color printing.
 */
function GaneshaEmblem() {
  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label="Lord Ganesha"
      className="w-[58px] h-[58px] select-none shrink-0"
    >
      <path
        d="M22 46 A30 30 0 0 1 78 46"
        fill="none"
        stroke="#D97706"
        strokeWidth="2"
        strokeDasharray="2 3.5"
        strokeLinecap="round"
        opacity="0.9"
      />
      <path d="M36 28 C37 20, 43 16, 50 15 C57 16, 63 20, 64 28 Z" fill="#B91C1C" />
      <path
        d="M42 16 C43 11, 47 9, 50 8 C53 9, 57 11, 58 16"
        fill="none"
        stroke="#EA580C"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="50" cy="6.5" r="2.2" fill="#D97706" />
      <path
        d="M34 29 Q50 25 66 29"
        fill="none"
        stroke="#EA580C"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M33 34 C19 30, 10 38, 12 52 C13 62, 22 68, 30 63 C31 58, 31 52, 33 48"
        fill="none"
        stroke="#B91C1C"
        strokeWidth="3.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M28 40 C20 39, 17 45, 19 52 C20 57, 25 59, 28 56"
        fill="none"
        stroke="#EA580C"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M67 34 C81 30, 90 38, 88 52 C87 62, 78 68, 70 63 C69 58, 69 52, 67 48"
        fill="none"
        stroke="#B91C1C"
        strokeWidth="3.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M72 40 C80 39, 83 45, 81 52 C80 57, 75 59, 72 56"
        fill="none"
        stroke="#EA580C"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M34 32 C34 27, 66 27, 66 32 C68 42, 67 54, 60 61"
        fill="none"
        stroke="#B91C1C"
        strokeWidth="3.1"
        strokeLinecap="round"
      />
      <path
        d="M34 32 C32 42, 33 54, 40 61"
        fill="none"
        stroke="#B91C1C"
        strokeWidth="3.1"
        strokeLinecap="round"
      />
      <path
        d="M46 34 C46 40, 54 40, 54 34"
        fill="none"
        stroke="#D97706"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <line x1="50" y1="33" x2="50" y2="41.5" stroke="#B91C1C" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="50" cy="44" r="1.5" fill="#B91C1C" />
      <path d="M38 45 Q42.5 42.5 46 45" fill="none" stroke="#1C1917" strokeWidth="2.1" strokeLinecap="round" />
      <circle cx="42.5" cy="47.5" r="1.6" fill="#1C1917" />
      <path d="M54 45 Q57.5 42.5 62 45" fill="none" stroke="#1C1917" strokeWidth="2.1" strokeLinecap="round" />
      <circle cx="57.5" cy="47.5" r="1.6" fill="#1C1917" />
      <path d="M40 59 L36 65" fill="none" stroke="#D97706" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M60 59 Q64 64 67 66" fill="none" stroke="#D97706" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M45 50 C43 60, 44 74, 52 80 C61 86, 72 82, 71 73 C70 67, 62 67, 61 73 C60 76, 63 78, 65 76"
        fill="none"
        stroke="#B91C1C"
        strokeWidth="4.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M55 50 C54 58, 54 66, 58 70"
        fill="none"
        stroke="#B91C1C"
        strokeWidth="2.7"
        strokeLinecap="round"
      />
      <path
        d="M32 88 Q50 93 68 88"
        fill="none"
        stroke="#EA580C"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <circle cx="50" cy="92.5" r="2.1" fill="#D97706" />
    </svg>
  );
}

/**
 * High-contrast vector SVG auspicious Swastik emblem tuned for crisp B&W and color printing.
 */
function SwastikEmblem() {
  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label="Swastik"
      className="w-[52px] h-[52px] select-none shrink-0"
    >
      <g fill="none" stroke="#B91C1C" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M50 50 V18 H82" />
        <path d="M50 50 H82 V82" />
        <path d="M50 50 V82 H18" />
        <path d="M50 50 H18 V18" />
        <path d="M82 18 L88 24" strokeWidth="5.5" />
        <path d="M82 82 L76 88" strokeWidth="5.5" />
        <path d="M18 82 L12 76" strokeWidth="5.5" />
        <path d="M18 18 L24 12" strokeWidth="5.5" />
      </g>
      <circle cx="34" cy="34" r="5" fill="#EA580C" />
      <circle cx="66" cy="34" r="5" fill="#EA580C" />
      <circle cx="66" cy="66" r="5" fill="#EA580C" />
      <circle cx="34" cy="66" r="5" fill="#EA580C" />
    </svg>
  );
}

export function JanmaPatrikaSheet({
  profile,
  lang,
  useOdiaDigits,
  showHouseNumbers,
  colorMode = 'color',
  compactMode = false,
  overflowMode = false,
  chartEditable = true,
  activeBoxIndex,
  editingCenter,
  onSelectBox,
  onSelectCenter,
  onTogglePlanetInBox,
  onSetLagnaRashi,
  onChangeBoxCustomText,
  onClearBox,
  onChangeCenterText,
  sheetRef,
}: JanmaPatrikaSheetProps) {
  const L = lang === 'or' ? PATRIKA_LABELS_OR : PATRIKA_LABELS_EN;
  const d = (val: string | number) => localizeDigits(val, useOdiaDigits);

  // Split 18 manual fields cleanly across two balanced columns (9 + 9)
  const leftColumnRows: ReadonlyArray<{ label: string; value: string }> = [
    { label: L.fieldBirthCentury, value: profile.birthCentury },
    { label: L.fieldBirthYearAd, value: profile.birthYearAd },
    { label: L.fieldBirthDate, value: profile.birthDateText },
    { label: L.fieldBirthWeekday, value: profile.birthWeekday },
    { label: L.fieldBirthMonth, value: profile.birthMonth },
    { label: L.fieldBirthTithi, value: profile.birthTithi },
    { label: L.fieldBirthTime, value: profile.birthTimeText },
    { label: L.fieldBirthLagna, value: profile.birthLagnaText },
    { label: L.fieldBirthNakshatra, value: profile.birthNakshatraText },
  ];

  const rightColumnRows: ReadonlyArray<{ label: string; value: string }> = [
    { label: L.fieldBirthRashi, value: profile.birthRashiText },
    { label: L.fieldBirthGana, value: profile.birthGana },
    { label: L.fieldBirthSamvatYear, value: profile.birthSamvatYear }, // ଜନ୍ମ ବର୍ଣ୍ଣ / Birth Varna
    { label: L.fieldBirthMahadasha, value: profile.birthMahadasha },
    { label: L.fieldGotra, value: profile.gotra },
    { label: L.fieldBirthPlace, value: profile.placeLabel },
    { label: L.fieldMotherName, value: profile.motherName },
    { label: L.fieldFatherName, value: profile.fatherName },
    { label: L.fieldAuspiciousName, value: profile.auspiciousName },
  ];

  // Clear B&W-friendly visual distinction (no reliance on color alone):
  // Prefilled labels -> Larger Bold Serif in deep dark espresso-vermilion (#3F160A)
  // Manually filled data -> Larger Clean Regular Sans (italic on English) in pure black (#000000)
  const prefilledLabelCls =
    lang === 'or'
      ? 'text-[14.5px] font-bold text-[#991B1B] leading-[1.36] font-display-odia'
      : 'text-[13px] font-bold text-[#991B1B] leading-[1.34] font-display-odia';
  const manualValueCls =
    lang === 'en'
      ? 'text-[15px] font-normal italic text-[#1C1917] leading-[1.38] font-sans break-words'
      : 'text-[15.5px] font-normal text-[#1C1917] leading-[1.4] font-sans break-words';

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div
      id="patrika-sheet"
      ref={sheetRef}
      className={`patrika-sheet-frame relative w-[794px] min-h-[1123px] h-auto max-w-none text-black shadow-sm p-2.5 flex flex-col box-border ${
        colorMode === 'bw'
          ? 'patrika-bw bg-white'
          : 'patrika-color-surface bg-[#FFFBEB]'
      }${compactMode ? ' patrika-compact' : ''}${overflowMode ? ' patrika-overflow' : ''}`}
    >
      {/* Outer High-Contrast Red Archival Border */}
      <div className="relative flex-1 border-[2.5px] border-[#B91C1C] p-1.5 flex flex-col">
        {/* Inner Crisp Orange Hairline Border */}
        <div className="patrika-inner-pad relative flex-1 border-[1.5px] border-[#EA580C] px-5 py-3 flex flex-col gap-3">
          {/* Four Corner Ornaments */}
          <CornerOrnament className="absolute top-1 left-1" />
          <CornerOrnament className="absolute top-1 right-1 scale-x-[-1]" />
          <CornerOrnament className="absolute bottom-1 left-1 scale-y-[-1]" />
          <CornerOrnament className="absolute bottom-1 right-1 scale-[-1]" />

          {/* Header Band — Ganesha | Invocation & Title | Swastik */}
          <header className="patrika-header-band shrink-0 grid grid-cols-[66px_1fr_66px] items-center gap-2 pt-0.5 pb-2 px-1 border-b-[1.8px] border-[#EA580C]">
            <div className="flex items-center justify-center">
              <GaneshaEmblem />
            </div>

            <div className="text-center min-w-0 px-1">
              <p className="text-[17px] font-bold text-[#B91C1C] tracking-wide font-display-odia whitespace-nowrap">
                {L.invocation}
              </p>
              <p className="mt-0.5 text-[12px] font-semibold text-[#C2410C] leading-snug font-display-odia">
                {L.invocationPrayer}
              </p>
              <h1 className="mt-0.5 text-[30px] leading-tight font-bold text-[#991B1B] font-display-odia whitespace-nowrap">
                {L.docTitle}
              </h1>
              <div className="mt-1 flex items-center justify-center gap-2">
                <span className="h-[1.5px] w-16 bg-[#EA580C]" />
                <span className="w-2 h-2 rotate-45 bg-[#D97706]" />
                <span className="h-[1.5px] w-16 bg-[#EA580C]" />
              </div>
            </div>

            <div className="flex items-center justify-center">
              <SwastikEmblem />
            </div>
          </header>

          {/* SECTION 1: Birth & Child Details in TWO High-Contrast Columns */}
          <section className="patrika-details-box shrink-0 border-[1.5px] border-[#EA580C] bg-[#FFFDF5]/95 px-4 py-3">
            <div className="grid grid-cols-2 gap-x-5">
              {[
                { rows: leftColumnRows, cls: 'pr-3 border-r border-[#D97706]/65' },
                { rows: rightColumnRows, cls: 'pl-1' },
              ].map((col, colIdx) => (
                <div
                  key={colIdx}
                  className={`patrika-details-col flex flex-col justify-between gap-2 ${col.cls}`}
                >
                  {col.rows.map((row) => {
                    // For long Odia labels (e.g. ଶିଶୁର ଶୁଭନାମ (ଆଦ୍ୟାକ୍ଷର) :, ଜନ୍ମ ସମୟରେ ମହାଦଶା :), keep label + colon on one line
                    const singleLineOdia = lang === 'or' && row.label.length >= 16;
                    return (
                      <div
                        key={row.label}
                        className={
                          singleLineOdia
                            ? 'flex items-baseline gap-2 py-[2px]'
                            : lang === 'or'
                              ? 'grid grid-cols-[46%_54%] items-baseline gap-1.5 py-[2px]'
                              : 'grid grid-cols-[48%_52%] items-baseline gap-1.5 py-[2px]'
                        }
                      >
                        <span
                          className={
                            singleLineOdia
                              ? `${prefilledLabelCls} whitespace-nowrap shrink-0`
                              : prefilledLabelCls
                          }
                        >
                          {row.label}&nbsp;:
                        </span>
                        <span
                          className={
                            singleLineOdia
                              ? `${manualValueCls} flex-1 min-w-0`
                              : manualValueCls
                          }
                        >
                          {row.value.trim() ? row.value.trim() : '\u00A0'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </section>

          {/* SECTION 2 (MIDDLE): Compact High-Contrast Lagna Chakra (NO heading above) + Rashi Chakra Figure */}
          <section className="patrika-charts-band shrink-0 py-1 flex flex-col items-center gap-2">
            <div className="w-full grid grid-cols-2 gap-4 items-center justify-items-center">
              <div className="w-full flex items-center justify-center">
                <ManualLagnaChart
                  manualChart={profile.manualChart}
                  lang={lang}
                  useOdiaDigits={useOdiaDigits}
                  showHouseNumbers={showHouseNumbers}
                  activeBoxIndex={chartEditable ? activeBoxIndex : null}
                  onBoxClick={
                    chartEditable
                      ? (idx) => {
                          onSelectCenter(false);
                          onSelectBox(activeBoxIndex === idx ? null : idx);
                        }
                      : undefined
                  }
                  onCenterClick={
                    chartEditable
                      ? () => {
                          onSelectBox(null);
                          onSelectCenter(!editingCenter);
                        }
                      : undefined
                  }
                  className="w-full max-w-[244px] aspect-square"
                />
              </div>

              <div className="w-full flex items-center justify-center">
                <RashiChakraDiagram
                  lang={lang}
                  useOdiaDigits={useOdiaDigits}
                  className="w-full max-w-[288px] max-h-[228px] select-none"
                />
              </div>
            </div>

            {/* Inline Box Editor Popover (Strictly Hidden in Print / Export) */}
            {activeBoxIndex !== null && (
              <div className="no-print w-full bg-white border border-[#9A3412]/45 rounded-md shadow-sm p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#7C2D12] font-display-odia">
                      {L.editBoxTitle}:{' '}
                      {lang === 'or'
                        ? RASHIS[activeBoxIndex].or
                        : RASHIS[activeBoxIndex].en}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onSetLagnaRashi(
                          profile.manualChart.lagnaRashiIndex === activeBoxIndex
                            ? null
                            : activeBoxIndex
                        )
                      }
                      className={`px-2 py-0.5 text-xs font-semibold rounded border cursor-pointer ${
                        profile.manualChart.lagnaRashiIndex === activeBoxIndex
                          ? 'bg-[#C2410C] text-white border-[#C2410C]'
                          : 'bg-orange-50 text-[#9A3412] border-[#C2410C]/35 hover:bg-orange-100'
                      }`}
                    >
                      {L.setLagnaBtn}
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onClearBox(activeBoxIndex)}
                      className="px-2 py-0.5 text-xs font-medium text-slate-600 border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
                    >
                      {L.clearBoxBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectBox(null)}
                      aria-label={L.doneBtn}
                      className="px-2 py-0.5 text-xs font-semibold text-white bg-slate-800 rounded hover:bg-slate-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                      <span>{L.doneBtn}</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {MANUAL_PLANET_ORDER.map((pid) => {
                    const selected = (
                      profile.manualChart.planetsByRashi[activeBoxIndex] ?? []
                    ).includes(pid);
                    const lbl = MANUAL_PLANET_LABELS[pid];
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => onTogglePlanetInBox(activeBoxIndex, pid)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded border cursor-pointer transition-colors ${
                          selected
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {lang === 'or' ? `${lbl.abbrOr} (${lbl.or})` : `${lbl.abbrEn} (${lbl.en})`}
                      </button>
                    );
                  })}
                </div>

                <input
                  type="text"
                  value={profile.manualChart.customTextByRashi[activeBoxIndex] ?? ''}
                  onChange={(e) =>
                    onChangeBoxCustomText(activeBoxIndex, e.target.value)
                  }
                  placeholder={L.customBoxPlaceholder}
                  className="w-full px-2.5 py-1.5 text-sm font-sans bg-white border border-slate-300 rounded focus-visible:outline-2 focus-visible:outline-[#C2410C]"
                />
              </div>
            )}

            {/* Inline Center Box Text Editor (Strictly Hidden in Print / Export) */}
            {editingCenter && (
              <div className="no-print w-full bg-white border border-[#9A3412]/45 rounded-md shadow-sm p-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#7C2D12] font-display-odia">
                  {L.centerBoxLabel}:
                </span>
                <input
                  type="text"
                  value={profile.manualChart.centerText}
                  onChange={(e) => onChangeCenterText(e.target.value)}
                  placeholder={L.centerBoxPlaceholder}
                  className="flex-1 min-w-[160px] px-2.5 py-1 text-sm font-sans bg-white border border-slate-300 rounded focus-visible:outline-2 focus-visible:outline-[#C2410C]"
                />
                <button
                  type="button"
                  onClick={() => onSelectCenter(false)}
                  className="px-2.5 py-1 text-xs font-semibold text-white bg-slate-800 rounded hover:bg-slate-700 cursor-pointer"
                >
                  {L.doneBtn}
                </button>
              </div>
            )}
          </section>

          {/* SECTION 3 (BOTTOM): First ଶିଶୁ ରିଷ୍ଟ, then ପ୍ରତିକାର below — strictly auto-sized to text content */}
          <section className="patrika-bottom-boxes shrink-0 flex flex-col gap-2.5">
            {/* Box 1: ଶିଶୁ ରିଷ୍ଟ */}
            <div className="border-[1.5px] border-[#EA580C] bg-[#FFFDF5]/95 flex flex-col h-auto">
              <div className="patrika-note-head px-4 py-1.5 border-b border-[#EA580C]/75 bg-[#FEF3C7] flex items-center justify-between gap-3 shrink-0">
                <h2 className="text-[16.5px] font-bold text-[#991B1B] font-display-odia whitespace-nowrap shrink-0 leading-[1.4]">
                  {L.fieldShishuRishta}
                </h2>
                <span className="w-1.5 h-1.5 rotate-45 bg-[#EA580C] shrink-0" />
              </div>
              <div
                className={`patrika-note-body px-4 py-2 min-h-[42px] h-auto whitespace-pre-wrap break-words leading-[1.55] ${manualValueCls}`}
              >
                {profile.shishuRishta.trim() ? profile.shishuRishta : ''}
              </div>
            </div>

            {/* Box 2: ପ୍ରତିକାର */}
            <div className="border-[1.5px] border-[#EA580C] bg-[#FFFDF5]/95 flex flex-col h-auto">
              <div className="patrika-note-head px-4 py-1.5 border-b border-[#EA580C]/75 bg-[#FEF3C7] flex items-center justify-between gap-3 shrink-0">
                <h2 className="text-[16.5px] font-bold text-[#991B1B] font-display-odia whitespace-nowrap shrink-0 leading-[1.4]">
                  {L.fieldRemedies}
                </h2>
                <span className="w-1.5 h-1.5 rotate-45 bg-[#EA580C] shrink-0" />
              </div>
              <div
                className={`patrika-note-body px-4 py-2 min-h-[42px] h-auto whitespace-pre-wrap break-words leading-[1.55] ${manualValueCls}`}
              >
                {profile.remedies.trim() ? profile.remedies : ''}
              </div>
            </div>
          </section>

          {/* Footer — Warm red/orange/yellow labels with high-contrast ink */}
          <footer className="patrika-footer-band mt-auto shrink-0 pt-2 border-t-[1.5px] border-[#EA580C] flex items-end justify-between gap-4 text-[13px] text-black">
            <span className="font-display-odia font-bold text-[#991B1B] whitespace-nowrap shrink-0">
              {L.footerLeft}
            </span>
            <div className="text-right leading-snug shrink-0">
              <div className="text-[14px] mb-1 flex items-baseline justify-end gap-2">
                <span className="font-bold text-[#991B1B] font-display-odia whitespace-nowrap shrink-0">
                  {L.footerGanaka}&nbsp;:
                </span>
                {profile.ganakaName.trim() ? (
                  <span
                    className={
                      lang === 'en'
                        ? 'font-sans font-normal italic text-[#1C1917] text-[15px]'
                        : 'font-sans font-normal text-[#1C1917] text-[15px]'
                    }
                  >
                    {profile.ganakaName.trim()}
                  </span>
                ) : (
                  <span aria-hidden="true" className="inline-block min-w-[110px]" />
                )}
              </div>
              <div className="tabular-nums font-sans text-[13px] text-[#1C1917] whitespace-nowrap">
                <span className="font-display-odia font-bold text-[#991B1B]">
                  {L.footerRight}&nbsp;:
                </span>{' '}
                {d(todayIso)}
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
