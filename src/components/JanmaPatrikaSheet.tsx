import React from 'react';
import {
  localizeDigits,
  type BodyId,
  type ChartResponse,
  type NodeDisplayMode,
} from '../shared/astronomy.ts';
import type { Language } from '../shared/i18n.ts';
import { PATRIKA_LABELS_OR } from '../shared/patrikaLabels.or.ts';
import { PATRIKA_LABELS_EN } from '../shared/patrikaLabels.en.ts';
import type { PersonProfile } from '../shared/profiles.ts';
import { PurbaBharatiyaChart } from './PurbaBharatiyaChart.tsx';
import { RashiChakraDiagram } from './RashiChakraDiagram.tsx';

interface JanmaPatrikaSheetProps {
  profile: PersonProfile;
  chart: ChartResponse;
  lang: Language;
  useOdiaDigits: boolean;
  showHouseNumbers: boolean;
  nodeMode: NodeDisplayMode;
  selectedBodyId: BodyId | null;
  onSelectBody: (id: BodyId | null) => void;
  sheetRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * Minimal traditional geometric corner ornament in antique gold & vermilion.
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
        fill="#9A3412"
        opacity="0.88"
      />
      <path
        d="M11 11 L24 11 L24 13.5 L13.5 13.5 L13.5 24 L11 24 Z"
        fill="#B45309"
        opacity="0.88"
      />
      <rect x="17" y="17" width="4.5" height="4.5" transform="rotate(45 19.25 19.25)" fill="#9A3412" />
    </svg>
  );
}

/**
 * Crisp pure vector SVG Lord Ganesha emblem (Vakratunda / Ekadanta silhouette)
 * designed in deep vermilion & antique gold to match the Swastik emblem on the right.
 */
function GaneshaEmblem() {
  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label="Lord Ganesha"
      className="w-[56px] h-[56px] select-none shrink-0"
    >
      {/* Subtle antique-gold auspicious halo arc */}
      <path
        d="M22 46 A30 30 0 0 1 78 46"
        fill="none"
        stroke="#B45309"
        strokeWidth="1.8"
        strokeDasharray="2 3.5"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Tiered Crown (Mukuta) */}
      <path
        d="M36 28 C37 20, 43 16, 50 15 C57 16, 63 20, 64 28 Z"
        fill="#9A3412"
      />
      <path
        d="M42 16 C43 11, 47 9, 50 8 C53 9, 57 11, 58 16"
        fill="none"
        stroke="#B45309"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="50" cy="6.5" r="2.2" fill="#B45309" />
      <path
        d="M34 29 Q50 25 66 29"
        fill="none"
        stroke="#B45309"
        strokeWidth="2.6"
        strokeLinecap="round"
      />

      {/* Left & Right Ears */}
      <path
        d="M33 34 C19 30, 10 38, 12 52 C13 62, 22 68, 30 63 C31 58, 31 52, 33 48"
        fill="none"
        stroke="#9A3412"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M28 40 C20 39, 17 45, 19 52 C20 57, 25 59, 28 56"
        fill="none"
        stroke="#B45309"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M67 34 C81 30, 90 38, 88 52 C87 62, 78 68, 70 63 C69 58, 69 52, 67 48"
        fill="none"
        stroke="#9A3412"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M72 40 C80 39, 83 45, 81 52 C80 57, 75 59, 72 56"
        fill="none"
        stroke="#B45309"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Head & Cheeks */}
      <path
        d="M34 32 C34 27, 66 27, 66 32 C68 42, 67 54, 60 61"
        fill="none"
        stroke="#9A3412"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M34 32 C32 42, 33 54, 40 61"
        fill="none"
        stroke="#9A3412"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Forehead Tilak */}
      <path
        d="M46 34 C46 40, 54 40, 54 34"
        fill="none"
        stroke="#B45309"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <line x1="50" y1="33" x2="50" y2="41.5" stroke="#9A3412" strokeWidth="2.1" strokeLinecap="round" />
      <circle cx="50" cy="44" r="1.4" fill="#9A3412" />

      {/* Serene Eyes & Eyebrows */}
      <path d="M38 45 Q42.5 42.5 46 45" fill="none" stroke="#9A3412" strokeWidth="2" strokeLinecap="round" />
      <circle cx="42.5" cy="47.5" r="1.5" fill="#9A3412" />
      <path d="M54 45 Q57.5 42.5 62 45" fill="none" stroke="#9A3412" strokeWidth="2" strokeLinecap="round" />
      <circle cx="57.5" cy="47.5" r="1.5" fill="#9A3412" />

      {/* Tusks (Ekadanta: viewer's left slightly shorter, viewer's right full curve) */}
      <path d="M40 59 L36 65" fill="none" stroke="#B45309" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M60 59 Q64 64 67 66" fill="none" stroke="#B45309" strokeWidth="2.4" strokeLinecap="round" />

      {/* Graceful Curved Trunk (Vamamukhi) */}
      <path
        d="M45 50 C43 60, 44 74, 52 80 C61 86, 72 82, 71 73 C70 67, 62 67, 61 73 C60 76, 63 78, 65 76"
        fill="none"
        stroke="#9A3412"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M55 50 C54 58, 54 66, 58 70"
        fill="none"
        stroke="#9A3412"
        strokeWidth="2.6"
        strokeLinecap="round"
      />

      {/* Base Lotus / Auspicious Dot */}
      <path
        d="M32 88 Q50 93 68 88"
        fill="none"
        stroke="#B45309"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="50" cy="92.5" r="2" fill="#9A3412" />
    </svg>
  );
}

/**
 * Crisp traditional auspicious Hindu Swastik emblem with four sacred bindus.
 */
function SwastikEmblem() {
  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label="Swastik"
      className="w-[48px] h-[48px] select-none shrink-0"
    >
      <g fill="none" stroke="#9A3412" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round">
        {/* Top arm: center to top then right */}
        <path d="M50 50 V18 H82" />
        {/* Right arm: center to right then down */}
        <path d="M50 50 H82 V82" />
        {/* Bottom arm: center to down then left */}
        <path d="M50 50 V82 H18" />
        {/* Left arm: center to left then up */}
        <path d="M50 50 H18 V18" />
        {/* Traditional outward curved/angled ticks at arm tips */}
        <path d="M82 18 L88 24" strokeWidth="5.5" />
        <path d="M82 82 L76 88" strokeWidth="5.5" />
        <path d="M18 82 L12 76" strokeWidth="5.5" />
        <path d="M18 18 L24 12" strokeWidth="5.5" />
      </g>
      {/* Four auspicious quadrant dots (bindus) in antique gold */}
      <circle cx="34" cy="34" r="5" fill="#B45309" />
      <circle cx="66" cy="34" r="5" fill="#B45309" />
      <circle cx="66" cy="66" r="5" fill="#B45309" />
      <circle cx="34" cy="66" r="5" fill="#B45309" />
    </svg>
  );
}

export function JanmaPatrikaSheet({
  profile,
  chart,
  lang,
  useOdiaDigits,
  showHouseNumbers,
  nodeMode,
  selectedBodyId,
  onSelectBody,
  sheetRef,
}: JanmaPatrikaSheetProps) {
  // Strictly pick pure Odia OR pure English labels from separate files
  const L = lang === 'or' ? PATRIKA_LABELS_OR : PATRIKA_LABELS_EN;
  const d = (val: string | number) => localizeDigits(val, useOdiaDigits);

  // Exact 18 manual fields on left (19th is Remedies below; gender removed per request)
  const manualRows: ReadonlyArray<{ label: string; value: string }> = [
    { label: L.fieldBirthCentury, value: profile.birthCentury },
    { label: L.fieldBirthYearAd, value: profile.birthYearAd },
    { label: L.fieldBirthDate, value: profile.birthDateText },
    { label: L.fieldBirthWeekday, value: profile.birthWeekday },
    { label: L.fieldBirthMonth, value: profile.birthMonth },
    { label: L.fieldBirthTithi, value: profile.birthTithi },
    { label: L.fieldBirthTime, value: profile.birthTimeText },
    { label: L.fieldBirthLagna, value: profile.birthLagnaText },
    { label: L.fieldBirthNakshatra, value: profile.birthNakshatraText },
    { label: L.fieldBirthRashi, value: profile.birthRashiText },
    { label: L.fieldBirthGana, value: profile.birthGana },
    { label: L.fieldBirthSamvatYear, value: profile.birthSamvatYear },
    { label: L.fieldBirthMahadasha, value: profile.birthMahadasha },
    { label: L.fieldGotra, value: profile.gotra },
    { label: L.fieldBirthPlace, value: profile.placeLabel },
    { label: L.fieldMotherName, value: profile.motherName },
    { label: L.fieldFatherName, value: profile.fatherName },
    { label: L.fieldAuspiciousName, value: profile.auspiciousName },
  ];

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div
      id="patrika-sheet"
      ref={sheetRef}
      className="patrika-sheet-frame relative w-[794px] h-[1123px] max-w-none bg-[#FBF9F5] text-slate-900 shadow-sm p-4 flex flex-col box-border"
    >
      {/* Outer Vermilion Archival Border */}
      <div className="relative flex-1 border-[2px] border-[#9A3412] p-1.5 flex flex-col min-h-0">
        {/* Inner Antique Gold Hairline Border */}
        <div className="relative flex-1 border border-[#B45309]/80 px-5 py-4 flex flex-col gap-3 min-h-0 overflow-hidden">
          {/* Four Corner Ornaments */}
          <CornerOrnament className="absolute top-1 left-1" />
          <CornerOrnament className="absolute top-1 right-1 scale-x-[-1]" />
          <CornerOrnament className="absolute bottom-1 left-1 scale-y-[-1]" />
          <CornerOrnament className="absolute bottom-1 right-1 scale-[-1]" />

          {/* Header Band — Ganesha (left) | Pure single-language invocation & title | Swastik (right) */}
          <header className="shrink-0 grid grid-cols-[72px_1fr_72px] items-center gap-2 pt-1 pb-2.5 px-3 border-b border-[#B45309]/45">
            <div className="flex items-center justify-center">
              <GaneshaEmblem />
            </div>

            <div className="text-center min-w-0 px-1">
              <p className="text-[14px] font-bold text-[#9A3412] tracking-wide font-display-odia">
                {L.invocation}
              </p>
              <p className="mt-0.5 text-[10.5px] font-medium text-[#7C2D12]/90 leading-snug font-display-odia">
                {L.invocationPrayer}
              </p>
              <h1 className="mt-1 text-[27px] leading-tight font-bold text-[#7C2D12] font-display-odia">
                {L.docTitle}
              </h1>
              <div className="mt-1 flex items-center justify-center gap-2">
                <span className="h-px w-14 bg-[#B45309]/60" />
                <span className="w-1.5 h-1.5 rotate-45 bg-[#9A3412]" />
                <span className="h-px w-14 bg-[#B45309]/60" />
              </div>
            </div>

            <div className="flex items-center justify-center">
              <SwastikEmblem />
            </div>
          </header>

          {/* Main Split: 18 Manual Fields (LEFT) + Borderless Lagna Chart & Rashi Chakra (RIGHT) */}
          <section className="grid grid-cols-[1.18fr_0.96fr] gap-4 items-stretch shrink-0">
            {/* LEFT: 18 Manual Entry Rows (strictly blank line if unfilled) */}
            <div className="border border-[#B45309]/35 bg-white/55 px-3 py-2 flex flex-col justify-between">
              {manualRows.map((row, index) => (
                <div
                  key={row.label}
                  className={`grid grid-cols-[49%_51%] items-baseline gap-1.5 py-[3.5px] ${
                    index < manualRows.length - 1
                      ? 'border-b border-[#B45309]/20'
                      : ''
                  }`}
                >
                  <span className="text-[11px] font-semibold text-[#7C2D12] leading-snug font-display-odia">
                    {row.label}
                  </span>
                  <span className="text-[11.5px] font-medium text-slate-900 leading-snug min-h-[16px] break-words border-b border-dotted border-stone-300/70 pb-[1px]">
                    {row.value.trim() ? row.value.trim() : '\u00A0'}
                  </span>
                </div>
              ))}
            </div>

            {/* RIGHT: Borderless Open-Frame Lagna Chart (UP) + Reference Chakra Diagram (BELOW) */}
            <div className="flex flex-col items-center justify-start gap-2.5 pt-0.5">
              <div className="w-full flex flex-col items-center">
                <h2 className="text-[13.5px] font-bold text-[#7C2D12] font-display-odia mb-1">
                  {L.chartHeading}
                </h2>
                <PurbaBharatiyaChart
                  chart={chart}
                  lang={lang}
                  useOdiaDigits={useOdiaDigits}
                  showHouseNumbers={showHouseNumbers}
                  nodeMode={nodeMode}
                  selectedBodyId={selectedBodyId}
                  onSelectBody={onSelectBody}
                  hideInspector
                  openFrame
                  hideNodeSubscript
                  frameClassName="w-full max-w-[228px] aspect-square mx-auto"
                />
              </div>

              <div className="w-full flex items-center justify-center pt-1">
                <RashiChakraDiagram
                  lang={lang}
                  useOdiaDigits={useOdiaDigits}
                  className="w-full max-w-[290px] max-h-[215px] select-none"
                />
              </div>
            </div>
          </section>

          {/* BOTTOM GENEROUS SECTION: Remedies / ପ୍ରତିକାର */}
          <section className="flex-1 min-h-[200px] border border-[#9A3412]/55 bg-white/75 flex flex-col overflow-hidden">
            <div className="px-3.5 py-2 border-b border-[#B45309]/40 bg-[#F6EFE2]/90 flex items-center justify-between shrink-0">
              <h2 className="text-[15px] font-bold text-[#7C2D12] font-display-odia">
                {L.fieldRemedies}
              </h2>
              <span className="h-px flex-1 mx-3 bg-[#B45309]/35" />
              <span className="w-1.5 h-1.5 rotate-45 bg-[#9A3412]/80" />
            </div>

            <div
              className="flex-1 px-4 py-2 text-[12.5px] text-slate-900 whitespace-pre-wrap break-words leading-[28px] border-none"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, rgba(180, 83, 9, 0.22) 27px, rgba(180, 83, 9, 0.22) 28px)',
                backgroundPosition: '0 8px',
              }}
            >
              {profile.remedies.trim() ? profile.remedies : ''}
            </div>
          </section>

          {/* Footer — pure single language with ଗଣକ directly above date/ତାରିଖ */}
          <footer className="shrink-0 pt-1.5 border-t border-[#B45309]/35 flex items-end justify-between text-[10px] text-stone-600">
            <span className="font-display-odia">{L.footerLeft}</span>
            <div className="text-right leading-tight">
              <div className="text-[11px] font-semibold text-[#7C2D12] font-display-odia mb-1 flex items-baseline justify-end gap-1.5">
                <span>{L.footerGanaka}:</span>
                {profile.ganakaName.trim() ? (
                  <span className="font-medium text-slate-900">
                    {profile.ganakaName.trim()}
                  </span>
                ) : (
                  <span
                    aria-hidden="true"
                    className="inline-block min-w-[116px] border-b border-dotted border-stone-500/80"
                  />
                )}
              </div>
              <div className="tabular-nums">
                {L.footerRight}: {d(todayIso)}
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
