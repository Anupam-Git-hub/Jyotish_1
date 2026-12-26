import { useMemo, useState } from 'react';
import { ArrowUp, X } from 'lucide-react';
import {
  localizeDigits,
  type BodyId,
  type ChartResponse,
  type NodeDisplayMode,
} from '../shared/astronomy.ts';
import { RASHIS, type Language } from '../shared/i18n.ts';
import {
  evaluateVedicYogas,
  type MangalikaNetStatus,
  type YogaCategory,
  type YogaEvaluation,
} from '../shared/yogas.ts';
import { YOGA_COPY, YOGA_SECTION_UI } from '../shared/yogaI18n.ts';

const CATEGORY_ORDER: ReadonlyArray<YogaCategory> = [
  'major',
  'mahapurusha',
  'wealth',
  'luminary',
  'dosha',
];

interface YogaDetailsSectionProps {
  chart: ChartResponse;
  lang: Language;
  useOdiaDigits: boolean;
  nodeMode: NodeDisplayMode;
  selectedYogaId: string | null;
  onSelectYoga: (yogaId: string | null, triggerBodies: BodyId[]) => void;
  onJumpToChart: () => void;
}

function getStatusPresentation(
  yoga: YogaEvaluation,
  statusText: string
): { glyph: string; textClass: string; label: string } {
  if (yoga.status === 'absent') {
    return {
      glyph: '○',
      textClass: 'text-slate-500',
      label: statusText,
    };
  }
  if (yoga.status === 'cancelled') {
    return {
      glyph: '◐',
      textClass: 'text-amber-700 font-medium',
      label: statusText,
    };
  }
  if (yoga.polarity === 'challenging') {
    return {
      glyph: yoga.status === 'partial' ? '◐' : '▲',
      textClass:
        yoga.status === 'partial'
          ? 'text-amber-700 font-semibold'
          : 'text-rose-700 font-semibold',
      label: statusText,
    };
  }
  if (yoga.status === 'partial') {
    return {
      glyph: '◐',
      textClass: 'text-amber-700 font-medium',
      label: statusText,
    };
  }
  return {
    glyph: '●',
    textClass: 'text-emerald-700 font-semibold',
    label: statusText,
  };
}

function getMangalikaTone(status: MangalikaNetStatus): {
  glyph: string;
  textClass: string;
} {
  switch (status) {
    case 'active':
      return { glyph: '▲', textClass: 'text-rose-700 font-semibold' };
    case 'partial':
      return { glyph: '◐', textClass: 'text-amber-700 font-semibold' };
    case 'cancelled':
      return { glyph: '◐', textClass: 'text-amber-700 font-medium' };
    case 'none':
      return { glyph: '○', textClass: 'text-emerald-700 font-medium' };
  }
}

export function YogaDetailsSection({
  chart,
  lang,
  useOdiaDigits,
  nodeMode,
  selectedYogaId,
  onSelectYoga,
  onJumpToChart,
}: YogaDetailsSectionProps) {
  const ui = YOGA_SECTION_UI[lang];
  const d = (val: string | number) => localizeDigits(val, useOdiaDigits);

  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'present'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | YogaCategory>('all');

  const report = useMemo(
    () => evaluateVedicYogas(chart, nodeMode),
    [chart, nodeMode]
  );

  const activeYoga = useMemo(
    () => report.yogas.find((y) => y.id === selectedYogaId) ?? null,
    [report.yogas, selectedYogaId]
  );

  const visibleCategories = useMemo<ReadonlyArray<YogaCategory>>(
    () => (categoryFilter === 'all' ? CATEGORY_ORDER : [categoryFilter]),
    [categoryFilter]
  );

  const groupedYogas = useMemo(() => {
    const map: Record<YogaCategory, YogaEvaluation[]> = {
      major: [],
      mahapurusha: [],
      wealth: [],
      luminary: [],
      dosha: [],
    };
    for (const y of report.yogas) {
      if (visibilityFilter === 'present' && y.status === 'absent') continue;
      map[y.category].push(y);
    }
    return map;
  }, [report.yogas, visibilityFilter]);

  const mangalikaTone = getMangalikaTone(report.mangalika.netStatus);
  const marsRashi = RASHIS[report.mangalika.marsRashiIndex];
  const marsRashiText = lang === 'or' ? marsRashi.or : marsRashi.en;

  const mangalikaRow = report.yogas.find((y) => y.id === 'mangalika') ?? null;

  const handleRowClick = (yoga: YogaEvaluation) => {
    if (selectedYogaId === yoga.id) {
      onSelectYoga(null, []);
    } else {
      onSelectYoga(yoga.id, yoga.triggerBodies);
    }
  };

  const hasAnyVisible = visibleCategories.some((cat) => groupedYogas[cat].length > 0);

  return (
    <section id="yogas" className="w-full space-y-6">
      {/* Section Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <h2 className="text-xl font-semibold text-slate-900 font-display-odia">
            {ui.title}
          </h2>
          <p className="text-sm text-slate-600 mt-1 leading-relaxed">
            {ui.subtitle}
          </p>
        </div>

        <p className="text-xs text-slate-500">
          {report.nodeKindUsed === 'true' ? ui.nodeTrueNote : ui.nodeMeanNote}
        </p>
      </div>

      {/* Summary Strip — flat hairline matrix matching Parameters strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 border border-slate-200 rounded-md overflow-hidden">
        <div className="bg-white px-4 py-3.5">
          <div className="text-xs text-slate-500">{ui.summaryPresent}</div>
          <div className="mt-1 text-lg font-semibold font-data tabular-nums text-emerald-700">
            {d(report.counts.presentAuspicious)}
            {report.counts.partialAuspicious > 0 && (
              <span className="ml-1.5 text-xs font-normal text-amber-700">
                (+{d(report.counts.partialAuspicious)})
              </span>
            )}
          </div>
        </div>

        <div className="bg-white px-4 py-3.5">
          <div className="text-xs text-slate-500">{ui.summaryMahapurusha}</div>
          <div className="mt-1 text-lg font-semibold font-data tabular-nums text-slate-900">
            {d(`${report.counts.mahapurushaPresent} / 5`)}
          </div>
        </div>

        <div className="bg-white px-4 py-3.5">
          <div className="text-xs text-slate-500">{ui.summaryActiveDosha}</div>
          <div className="mt-1 text-lg font-semibold font-data tabular-nums text-slate-900">
            <span
              className={
                report.counts.activeDoshas > 0 ? 'text-rose-700' : 'text-emerald-700'
              }
            >
              {d(report.counts.activeDoshas)}
            </span>
            {report.counts.cancelledDoshas > 0 && (
              <span className="ml-1.5 text-xs font-normal text-amber-700">
                ({d(report.counts.cancelledDoshas)} {ui.statuses.cancelled})
              </span>
            )}
          </div>
        </div>

        <div className="bg-white px-4 py-3.5">
          <div className="text-xs text-slate-500">{ui.summaryMangalika}</div>
          <div className={`mt-1 text-sm sm:text-base flex items-center gap-1.5 ${mangalikaTone.textClass}`}>
            <span aria-hidden="true">{mangalikaTone.glyph}</span>
            <span>{ui.mangalikaStatuses[report.mangalika.netStatus]}</span>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 max-w-full">
          {/* Present / All segmented control */}
          <div
            role="group"
            aria-label={ui.filterAll}
            className="inline-flex p-0.5 bg-slate-200/80 rounded-md"
          >
            <button
              type="button"
              onClick={() => setVisibilityFilter('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                visibilityFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {ui.filterAll} ({d(report.counts.total)})
            </button>
            <button
              type="button"
              onClick={() => setVisibilityFilter('present')}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                visibilityFilter === 'present'
                  ? 'bg-white text-[#C2410C] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {ui.filterPresent} ({d(report.counts.totalPresentLike)})
            </button>
          </div>

          {/* Category tabs */}
          <div className="flex flex-wrap items-center gap-1.5 max-w-full">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === 'all'
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              {ui.categoryAll}
            </button>
            {CATEGORY_ORDER.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {ui.categories[cat].short}
              </button>
            ))}
          </div>
        </div>

        {/* Highlight status hint or active jump action */}
        {activeYoga ? (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-600">
              {ui.activeHighlightLabel}:{' '}
              <strong className="text-[#9A3412] font-semibold">
                {YOGA_COPY[activeYoga.id]?.[lang].name ?? activeYoga.id}
              </strong>
            </span>
            <button
              type="button"
              onClick={onJumpToChart}
              className="px-2.5 py-1 font-semibold text-[#C2410C] bg-orange-50 hover:bg-orange-100 border border-[#C2410C]/30 rounded transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowUp className="w-3 h-3" />
              <span>{ui.jumpToChart}</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectYoga(null, [])}
              className="px-2 py-1 text-slate-600 hover:text-slate-900 border border-slate-200 hover:border-slate-300 bg-white rounded transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>{ui.clearHighlight}</span>
            </button>
          </div>
        ) : (
          <p className="text-xs text-slate-500">{ui.highlightHint}</p>
        )}
      </div>

      {/* Empty Filtered State */}
      {!hasAnyVisible && (
        <div className="bg-white border border-slate-200 rounded-md px-5 py-8 text-center space-y-3">
          <p className="text-sm text-slate-600">{ui.emptyFiltered}</p>
          <button
            type="button"
            onClick={() => setVisibilityFilter('all')}
            className="px-3.5 py-1.5 text-xs font-semibold text-[#C2410C] bg-orange-50 hover:bg-orange-100 border border-[#C2410C]/30 rounded-md transition-colors cursor-pointer"
          >
            {ui.showAllBtn}
          </button>
        </div>
      )}

      {/* Categorized Yoga & Dosha Groups */}
      <div className="space-y-8">
        {visibleCategories.map((cat) => {
          const rows = groupedYogas[cat];
          const showMangalikaPanel =
            cat === 'dosha' &&
            mangalikaRow !== null &&
            (visibilityFilter === 'all' || mangalikaRow.status !== 'absent');

          if (rows.length === 0 && !showMangalikaPanel) return null;

          const catMeta = ui.categories[cat];

          return (
            <div key={cat} className="space-y-3">
              {/* Group Heading */}
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 font-display-odia">
                    {catMeta.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    {catMeta.desc}
                  </p>
                </div>
                <span className="text-xs text-slate-500 font-data tabular-nums">
                  {d(rows.filter((r) => r.status !== 'absent').length)} / {d(rows.length)}
                </span>
              </div>

              {/* Dedicated 3-Point Mangalika (Kuja) Dosha Breakdown inside Section E */}
              {showMangalikaPanel && mangalikaRow && (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => handleRowClick(mangalikaRow)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleRowClick(mangalikaRow);
                    }
                  }}
                  className={`border rounded-md overflow-hidden transition-colors cursor-pointer ${
                    selectedYogaId === 'mangalika'
                      ? 'border-[#C2410C]/60 bg-orange-50/40'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900 font-display-odia">
                        {ui.mangalikaHeading}
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {ui.mangalikaSubheading}
                      </p>
                    </div>
                    <div className={`text-xs sm:text-sm flex items-center gap-1.5 ${mangalikaTone.textClass}`}>
                      <span aria-hidden="true">{mangalikaTone.glyph}</span>
                      <span>{ui.mangalikaStatuses[report.mangalika.netStatus]}</span>
                    </div>
                  </div>

                  {/* 3 Reference Checkpoints: Lagna | Moon | Venus */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-slate-200">
                    {(
                      [
                        {
                          label: ui.mangalikaFromLagna,
                          data: report.mangalika.fromLagna,
                        },
                        {
                          label: ui.mangalikaFromMoon,
                          data: report.mangalika.fromMoon,
                        },
                        {
                          label: ui.mangalikaFromVenus,
                          data: report.mangalika.fromVenus,
                        },
                      ] as const
                    ).map((refItem) => {
                      const tone = getMangalikaTone(refItem.data.effectiveStatus);
                      return (
                        <div key={refItem.label} className="bg-white px-4 py-3">
                          <div className="text-xs text-slate-500">
                            {refItem.label}
                          </div>
                          <div className="mt-1 flex items-baseline justify-between gap-2">
                            <span className="text-sm font-semibold font-data tabular-nums text-slate-900">
                              {d(refItem.data.marsHouse)}{' '}
                              <span className="font-sans text-xs font-normal text-slate-500">
                                {ui.mangalikaHouseWord} · {marsRashiText}
                              </span>
                            </span>
                          </div>
                          <div className={`mt-1 text-xs flex items-center gap-1 ${tone.textClass}`}>
                            <span aria-hidden="true">{tone.glyph}</span>
                            <span>
                              {ui.mangalikaStatuses[refItem.data.effectiveStatus]}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Parihara / Cancellations Detail */}
                  <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/70 text-xs text-slate-600 space-y-1">
                    {report.mangalika.allCancellations.length > 0 ? (
                      <>
                        <div className="font-semibold text-slate-700">
                          {ui.mangalikaPariharaTitle}
                        </div>
                        <p className="leading-relaxed">
                          {report.mangalika.allCancellations
                            .map((cid) => ui.cancellations[cid])
                            .join(' · ')}
                        </p>
                      </>
                    ) : report.mangalika.netStatus === 'none' ? (
                      <p>{ui.mangalikaRuleNote}</p>
                    ) : (
                      <p className="text-rose-700/90">
                        {ui.mangalikaNoParihara}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Yoga Table (Desktop) / Stacked Hairline Rows (Mobile Android) */}
              <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
                {/* Desktop Column Header */}
                <div className="hidden lg:grid lg:grid-cols-[220px_135px_1.15fr_1.05fr_1.1fr] gap-4 px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <div>{ui.colYoga}</div>
                  <div>{ui.colStatus}</div>
                  <div>{ui.colRule}</div>
                  <div>{ui.colEvidence}</div>
                  <div>{ui.colEffect}</div>
                </div>

                <div className="divide-y divide-slate-100">
                  {rows.map((yoga) => {
                    const copy = YOGA_COPY[yoga.id]?.[lang];
                    if (!copy) return null;
                    const isSelected = selectedYogaId === yoga.id;
                    const st = getStatusPresentation(yoga, ui.statuses[yoga.status]);

                    return (
                      <div
                        key={yoga.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleRowClick(yoga)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleRowClick(yoga);
                          }
                        }}
                        className={`px-4 py-3.5 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-orange-50'
                            : yoga.status === 'absent'
                              ? 'bg-white hover:bg-slate-50/80'
                              : 'bg-white hover:bg-orange-50/40'
                        }`}
                      >
                        {/* Desktop 5-Column Row */}
                        <div className="hidden lg:grid lg:grid-cols-[220px_135px_1.15fr_1.05fr_1.1fr] gap-4 items-start text-sm">
                          <div className="min-w-0">
                            <div
                              className={`font-semibold leading-snug ${
                                isSelected
                                  ? 'text-[#9A3412]'
                                  : yoga.status === 'absent'
                                    ? 'text-slate-600'
                                    : 'text-slate-900'
                              }`}
                            >
                              {copy.name}
                            </div>
                            {yoga.subLabel && (
                              <div className="text-xs text-[#9A3412] mt-0.5">
                                {d(lang === 'or' ? yoga.subLabel.or : yoga.subLabel.en)}
                              </div>
                            )}
                          </div>

                          <div className={`text-xs flex items-center gap-1.5 pt-0.5 ${st.textClass}`}>
                            <span aria-hidden="true">{st.glyph}</span>
                            <span>{st.label}</span>
                          </div>

                          <div className="text-xs leading-relaxed text-slate-600">
                            {d(copy.rule)}
                          </div>

                          <div className="text-xs leading-relaxed text-slate-700 space-y-1">
                            {yoga.evidence && (
                              <p>{d(lang === 'or' ? yoga.evidence.or : yoga.evidence.en)}</p>
                            )}
                            {yoga.cancellation && (
                              <p className="text-amber-800 font-medium">
                                {d(
                                  lang === 'or'
                                    ? yoga.cancellation.or
                                    : yoga.cancellation.en
                                )}
                              </p>
                            )}
                          </div>

                          <div className="text-xs leading-relaxed text-slate-600">
                            {d(copy.effect)}
                          </div>
                        </div>

                        {/* Mobile / Tablet Stacked Row (Zero Horizontal Overflow) */}
                        <div className="lg:hidden space-y-2">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <div className="min-w-0">
                              <span
                                className={`text-sm font-semibold leading-snug ${
                                  isSelected
                                    ? 'text-[#9A3412]'
                                    : yoga.status === 'absent'
                                      ? 'text-slate-600'
                                      : 'text-slate-900'
                                }`}
                              >
                                {copy.name}
                              </span>
                              {yoga.subLabel && (
                                <span className="ml-2 text-xs text-[#9A3412]">
                                  {d(
                                    lang === 'or'
                                      ? yoga.subLabel.or
                                      : yoga.subLabel.en
                                  )}
                                </span>
                              )}
                            </div>
                            <span className={`text-xs inline-flex items-center gap-1 shrink-0 ${st.textClass}`}>
                              <span aria-hidden="true">{st.glyph}</span>
                              <span>{st.label}</span>
                            </span>
                          </div>

                          {yoga.evidence && (
                            <p className="text-xs text-slate-800 leading-relaxed">
                              {d(lang === 'or' ? yoga.evidence.or : yoga.evidence.en)}
                            </p>
                          )}

                          {yoga.cancellation && (
                            <p className="text-xs text-amber-800 font-medium leading-relaxed">
                              {d(
                                lang === 'or'
                                  ? yoga.cancellation.or
                                  : yoga.cancellation.en
                              )}
                            </p>
                          )}

                          <p className="text-xs text-slate-500 leading-relaxed">
                            <strong className="font-medium text-slate-600">
                              {ui.colRule}:
                            </strong>{' '}
                            {d(copy.rule)}
                          </p>

                          <p className="text-xs text-slate-600 leading-relaxed">
                            {d(copy.effect)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
