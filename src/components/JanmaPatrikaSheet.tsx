import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import {
  formatDms,
  localizeDigits,
  type BodyId,
  type ChartResponse,
  type NodeDisplayMode,
} from '../shared/astronomy.ts';
import {
  AYANAMSA_OPTIONS,
  NAKSHATRAS,
  RASHIS,
  type Language,
} from '../shared/i18n.ts';
import { DASHA_LORD_LABELS, PATRIKA_TEXT } from '../shared/patrikaI18n.ts';
import {
  formatDurationYMD,
  formatIsoDateLocal,
  type MahadashaPeriod,
  type VimshottariResult,
} from '../shared/vimshottari.ts';
import type { PersonProfile } from '../shared/profiles.ts';
import { PurbaBharatiyaChart } from './PurbaBharatiyaChart.tsx';

function CornerOrnament({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      width="28"
      height="28"
      aria-hidden="true"
      className={className}
      fill="none"
    >
      <path d="M2 34V10C2 5.58 5.58 2 10 2H34" stroke="#9A3412" strokeWidth="1.5" />
      <path d="M7 30V13C7 9.69 9.69 7 13 7H30" stroke="#B45309" strokeWidth="1" />
      <path
        d="M11 11L17 11L11 17Z"
        fill="#B45309"
        fillOpacity="0.28"
        stroke="#9A3412"
        strokeWidth="0.9"
      />
      <circle cx="23" cy="11" r="1.4" fill="#9A3412" />
      <circle cx="11" cy="23" r="1.4" fill="#9A3412" />
    </svg>
  );
}

interface JanmaPatrikaSheetProps {
  profile: PersonProfile;
  chart: ChartResponse;
  dasha: VimshottariResult;
  lang: Language;
  useOdiaDigits: boolean;
  showHouseNumbers: boolean;
  nodeMode: NodeDisplayMode;
  sheetRef: React.RefObject<HTMLDivElement | null>;
}

export function JanmaPatrikaSheet({
  profile,
  chart,
  dasha,
  lang,
  useOdiaDigits,
  showHouseNumbers,
  nodeMode,
  sheetRef,
}: JanmaPatrikaSheetProps) {
  const [selectedBodyId, setSelectedBodyId] = useState<BodyId | null>(null);
  const [expandedMdId, setExpandedMdId] = useState<string | null>(
    dasha.activeMahadashaId ?? dasha.mahadashas[0]?.id ?? null
  );

  const pt = PATRIKA_TEXT[lang];
  const d = (val: string | number) => localizeDigits(val, useOdiaDigits);
  const durLabels = {
    y: pt.dashaYearShort,
    m: pt.dashaMonthShort,
    d: pt.dashaDayShort,
  };

  const moonBody = chart.bodies.find((b) => b.id === 'moon') ?? null;
  const lagnaRashi = RASHIS[chart.lagna.rashiIndex];
  const moonRashi = moonBody ? RASHIS[moonBody.rashiIndex] : null;
  const moonNak = NAKSHATRAS[dasha.birthNakshatraIndex];
  const ayanMeta = AYANAMSA_OPTIONS.find((a) => a.id === profile.ayanamsa);
  const ayanLabel = ayanMeta
    ? `${lang === 'or' ? ayanMeta.or : ayanMeta.en} (${d(formatDms(chart.ayanamsaTotalDeg))})`
    : d(formatDms(chart.ayanamsaTotalDeg));

  const tzNum = Number(profile.tzOffsetHours);
  const tzSign = tzNum >= 0 ? '+' : '';
  const coordsLine = `${d(Number(profile.lat).toFixed(4))}°, ${d(Number(profile.lon).toFixed(4))}° (UTC${tzSign}${d(profile.tzOffsetHours)})`;

  const activeMd =
    dasha.mahadashas.find((m) => m.id === dasha.activeMahadashaId) ?? null;
  const activeAd =
    activeMd?.antardashas.find((a) => a.id === dasha.activeAntardashaId) ?? null;

  const generatedIso = formatIsoDateLocal(new Date());
  const nowMs = Date.now();

  const getMdStatus = (md: MahadashaPeriod) => {
    if (md.isActive) return { text: pt.dashaCurrentTag, cls: 'text-[#9A3412] font-semibold' };
    if (md.endDate.getTime() < nowMs) return { text: pt.dashaCompletedTag, cls: 'text-stone-500' };
    if (md.isBalance) return { text: pt.dashaBalanceTag, cls: 'text-[#78350F] font-medium' };
    return { text: pt.dashaUpcomingTag, cls: 'text-stone-600' };
  };

  return (
    <div
      ref={sheetRef}
      id="janma-patrika-print-sheet"
      className="patrika-sheet-frame relative w-full max-w-[820px] bg-[#FBF9F5] text-[#1C1917] p-2 sm:p-2.5 border-2 border-[#9A3412] shadow-xs"
      style={{
        fontFamily:
          "'Noto Sans Oriya', 'Nirmala UI', 'Kalinga', 'Plus Jakarta Sans', system-ui, sans-serif",
      }}
    >
      {/* Inner Gold Double Frame */}
      <div className="relative border border-[#B45309]/80 px-4 py-6 sm:px-8 sm:py-8">
        {/* Four Ceremonial Vector Corner Ornaments */}
        <CornerOrnament className="absolute top-1.5 left-1.5 pointer-events-none" />
        <CornerOrnament className="absolute top-1.5 right-1.5 rotate-90 pointer-events-none" />
        <CornerOrnament className="absolute bottom-1.5 right-1.5 rotate-180 pointer-events-none" />
        <CornerOrnament className="absolute bottom-1.5 left-1.5 -rotate-90 pointer-events-none" />

        {/* Ceremonial Header */}
        <header className="text-center pb-5 border-b border-[#E2D6C3]">
          <p className="text-xs sm:text-sm font-semibold text-[#9A3412] tracking-wide font-display-odia">
            {pt.invocation}
          </p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#1C1917] font-display-odia [text-wrap:balance]">
            {pt.docTitle}
          </h2>
          <p className="mt-1 text-xs sm:text-[13px] text-[#78350F]">
            {pt.docSubtitle}
          </p>
          <div className="mt-3 flex items-center justify-center gap-3" aria-hidden="true">
            <span className="h-px w-16 bg-[#B45309]/50" />
            <span className="w-2 h-2 rotate-45 border border-[#9A3412] bg-[#FBF9F5]" />
            <span className="h-px w-16 bg-[#B45309]/50" />
          </div>
        </header>

        {/* Personal Particulars Grid (clean archival definition list, zero pills) */}
        <section className="py-5 border-b border-[#E2D6C3]">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-[13px] sm:text-sm">
            <div className="flex justify-between gap-4 border-b border-[#ECE4D6] pb-2">
              <dt className="text-[#78350F] font-medium shrink-0">{pt.labelName}</dt>
              <dd className="font-semibold text-[#1C1917] text-right font-display-odia">
                {profile.name.trim() || pt.unspecifiedValue}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[#ECE4D6] pb-2">
              <dt className="text-[#78350F] font-medium shrink-0">{pt.labelDob}</dt>
              <dd className="font-data font-medium text-[#1C1917] text-right">
                {d(profile.date)}
              </dd>
            </div>

            <div className="flex justify-between gap-4 border-b border-[#ECE4D6] pb-2">
              <dt className="text-[#78350F] font-medium shrink-0">{pt.labelFather}</dt>
              <dd className="text-[#1C1917] text-right">
                {profile.fatherName.trim() || pt.unspecifiedValue}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[#ECE4D6] pb-2">
              <dt className="text-[#78350F] font-medium shrink-0">{pt.labelTob}</dt>
              <dd className="font-data font-medium text-[#1C1917] text-right">
                {d(profile.time.length === 5 ? `${profile.time}:00` : profile.time)}
              </dd>
            </div>

            <div className="flex justify-between gap-4 border-b border-[#ECE4D6] pb-2">
              <dt className="text-[#78350F] font-medium shrink-0">{pt.labelMother}</dt>
              <dd className="text-[#1C1917] text-right">
                {profile.motherName.trim() || pt.unspecifiedValue}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[#ECE4D6] pb-2">
              <dt className="text-[#78350F] font-medium shrink-0">{pt.labelPlace}</dt>
              <dd className="text-[#1C1917] text-right">
                {profile.placeLabel.trim() || pt.unspecifiedValue}
              </dd>
            </div>

            <div className="flex justify-between gap-4 border-b border-[#ECE4D6] pb-2 sm:border-b-0 sm:pb-0">
              <dt className="text-[#78350F] font-medium shrink-0">{pt.labelCoords}</dt>
              <dd className="font-data text-xs sm:text-[13px] text-[#292524] text-right">
                {coordsLine}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#78350F] font-medium shrink-0">{pt.labelAyanamsa}</dt>
              <dd className="text-xs sm:text-[13px] text-[#292524] text-right">
                {ayanLabel}
              </dd>
            </div>
          </dl>
        </section>

        {/* Dominant Swiss Ephemeris Purba Bharatiya Lagna Chart */}
        <section className="py-6 border-b border-[#E2D6C3] flex flex-col items-center">
          <PurbaBharatiyaChart
            chart={chart}
            lang={lang}
            useOdiaDigits={useOdiaDigits}
            showHouseNumbers={showHouseNumbers}
            nodeMode={nodeMode}
            selectedBodyId={selectedBodyId}
            onSelectBody={setSelectedBodyId}
            hideInspector
            frameClassName="w-full max-w-[490px] aspect-square bg-white border border-[#B45309]/70 overflow-hidden"
          />

          {/* Compact 3-Column Lagna & Moon Summary */}
          <div className="mt-5 w-full grid grid-cols-1 sm:grid-cols-3 border border-[#E2D6C3] divide-y sm:divide-y-0 sm:divide-x divide-[#E2D6C3] bg-white/75">
            <div className="p-3 text-center">
              <div className="text-xs text-[#78350F]">{pt.labelLagna}</div>
              <div className="mt-0.5 text-sm sm:text-base font-bold text-[#9A3412] font-display-odia">
                {lang === 'or' ? lagnaRashi.or : lagnaRashi.en.split(' ')[0]}
              </div>
              <div className="text-xs font-data text-stone-600">
                {d(formatDms(chart.lagna.degInSign))}
              </div>
            </div>

            <div className="p-3 text-center">
              <div className="text-xs text-[#78350F]">{pt.labelJanmaRashi}</div>
              <div className="mt-0.5 text-sm sm:text-base font-bold text-[#1C1917] font-display-odia">
                {moonRashi
                  ? lang === 'or'
                    ? moonRashi.or
                    : moonRashi.en.split(' ')[0]
                  : '—'}
              </div>
              <div className="text-xs font-data text-stone-600">
                {moonBody ? d(formatDms(moonBody.degInSign)) : '—'}
              </div>
            </div>

            <div className="p-3 text-center">
              <div className="text-xs text-[#78350F]">{pt.labelJanmaNak}</div>
              <div className="mt-0.5 text-sm sm:text-base font-bold text-[#1C1917] font-display-odia">
                {lang === 'or' ? moonNak.or : moonNak.en} ({d(dasha.birthPada)})
              </div>
              <div className="text-xs font-data text-stone-600">
                {moonBody ? d(`${moonBody.nakshatraIndex + 1}/${moonBody.rashiIndex + 1}`) : '—'}
              </div>
            </div>
          </div>
        </section>

        {/* Vimshottari Dasha Calculator Section */}
        <section id="patrika-dasha" className="pt-6">
          <div className="text-center mb-4">
            <h3 className="text-lg sm:text-xl font-bold text-[#9A3412] font-display-odia">
              {pt.dashaTitle}
            </h3>
            <p className="mt-1 text-xs text-stone-600">{pt.dashaSubtitle}</p>
          </div>

          {/* Birth Balance & Active Dasha Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 border border-[#E2D6C3] divide-y sm:divide-y-0 sm:divide-x divide-[#E2D6C3] bg-white/80 mb-4">
            <div className="p-3.5">
              <div className="text-xs text-[#78350F]">{pt.dashaBalanceLabel}</div>
              <div className="mt-1 text-sm font-semibold text-[#1C1917]">
                {lang === 'or'
                  ? DASHA_LORD_LABELS[dasha.startingLord].or
                  : DASHA_LORD_LABELS[dasha.startingLord].en}{' '}
                <span className="font-data font-medium text-stone-700">
                  · {d(formatDurationYMD(dasha.balanceYears, durLabels))}
                </span>
              </div>
            </div>

            <div className="p-3.5">
              <div className="text-xs text-[#78350F]">{pt.dashaActiveLabel}</div>
              <div className="mt-1 text-sm font-semibold text-[#9A3412]">
                {activeMd ? (
                  <>
                    {lang === 'or'
                      ? DASHA_LORD_LABELS[activeMd.lordId].or
                      : DASHA_LORD_LABELS[activeMd.lordId].en}
                    {activeAd && (
                      <>
                        {' / '}
                        {lang === 'or'
                          ? DASHA_LORD_LABELS[activeAd.lordId].or
                          : DASHA_LORD_LABELS[activeAd.lordId].en}
                      </>
                    )}
                    {activeAd && (
                      <span className="block text-xs font-data font-normal text-stone-600 mt-0.5">
                        {d(activeAd.startIso)} — {d(activeAd.endIso)}
                      </span>
                    )}
                  </>
                ) : (
                  '—'
                )}
              </div>
            </div>
          </div>

          {/* 9 Mahadasha Rows + Expandable Antardasha Breakdown */}
          <div className="border border-[#E2D6C3] bg-white/85 overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-[#E2D6C3] bg-[#F5EFE4] text-xs font-semibold text-[#78350F]">
                  <th className="py-2.5 px-3 whitespace-nowrap">{pt.dashaColLord}</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">{pt.dashaColStart}</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">{pt.dashaColEnd}</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">{pt.dashaColDuration}</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">{pt.dashaColStatus}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE4D6] text-[13px]">
                {dasha.mahadashas.map((md) => {
                  const isExpanded = expandedMdId === md.id;
                  const status = getMdStatus(md);
                  const lordLabel =
                    lang === 'or'
                      ? DASHA_LORD_LABELS[md.lordId].or
                      : DASHA_LORD_LABELS[md.lordId].en;

                  return (
                    <React.Fragment key={md.id}>
                      <tr
                        onClick={() => setExpandedMdId(isExpanded ? null : md.id)}
                        className={`cursor-pointer transition-colors ${
                          md.isActive
                            ? 'bg-[#FFF5EB] hover:bg-[#FDEBD9]'
                            : 'hover:bg-[#FBF7F0]'
                        }`}
                      >
                        <td className="py-2.5 px-3 font-semibold text-[#1C1917] whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5">
                            {isExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-[#9A3412] shrink-0 no-print" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-stone-400 shrink-0 no-print" />
                            )}
                            <span>{lordLabel}</span>
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-data text-stone-700 whitespace-nowrap">
                          {d(md.startIso)}
                        </td>
                        <td className="py-2.5 px-3 font-data text-stone-700 whitespace-nowrap">
                          {d(md.endIso)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-data text-stone-700 whitespace-nowrap">
                          {d(formatDurationYMD(md.durationYears, durLabels))}
                        </td>
                        <td className={`py-2.5 px-3 text-right text-xs whitespace-nowrap ${status.cls}`}>
                          {status.text}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-[#FAF5EC]/70">
                          <td colSpan={5} className="px-4 py-2.5">
                            <div className="text-[11px] font-semibold text-[#78350F] mb-2">
                              {lordLabel} — {pt.dashaAntarHeading}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-1.5 text-xs">
                              {md.antardashas.map((ad) => {
                                const adLord =
                                  lang === 'or'
                                    ? DASHA_LORD_LABELS[ad.lordId].or
                                    : DASHA_LORD_LABELS[ad.lordId].en;
                                return (
                                  <div
                                    key={ad.id}
                                    className={`flex items-center justify-between gap-2 py-1 border-b border-[#E7DEC9] ${
                                      ad.isActive
                                        ? 'text-[#9A3412] font-semibold'
                                        : 'text-stone-700'
                                    }`}
                                  >
                                    <span className="truncate">
                                      {adLord}
                                      {ad.isActive ? ` (${pt.dashaCurrentTag})` : ''}
                                    </span>
                                    <span className="font-data text-[11px] shrink-0 text-stone-600">
                                      {d(ad.startIso.slice(0, 7))}–{d(ad.endIso.slice(0, 7))}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="mt-3 text-[11px] text-stone-500 text-center leading-relaxed">
            {pt.dashaNote}
          </p>
        </section>

        {/* Ceremonial Patrika Footer */}
        <footer className="mt-5 pt-3 border-t border-[#E2D6C3] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#78350F]">
          <span>{pt.patrikaFooterLeft}</span>
          <span className="font-data">
            {pt.patrikaFooterRight}: {d(generatedIso)}
          </span>
        </footer>
      </div>
    </div>
  );
}
