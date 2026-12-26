import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  ChevronDown,
  ChevronRight,
  FileJson,
  Loader2,
  Printer,
  RefreshCw,
} from 'lucide-react';
import {
  formatDms,
  localizeDigits,
  type AyanamsaId,
  type ChartResponse,
} from '../shared/astronomy.ts';
import { computeSwissChart } from '../shared/swissEngine.ts';
import {
  AYANAMSA_OPTIONS,
  CITY_PRESETS,
  NAKSHATRAS,
  RASHIS,
  UI_TEXT,
  type Language,
} from '../shared/i18n.ts';
import { DASHA_LORD_LABELS, PATRIKA_TEXT } from '../shared/patrikaI18n.ts';
import {
  computeSubDashas,
  computeVimshottariDasha,
  findActiveDashaChain,
  formatDashaTimestamp,
  formatDurationSmart,
  formatDurationYMD,
  type AntardashaPeriod,
  type DashaLordId,
  type SubDashaPeriod,
} from '../shared/vimshottari.ts';

interface VimshottariDashaViewProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  useOdiaDigits: boolean;
  onChangeOdiaDigits: (val: boolean) => void;
  calculateTrigger: number;
}

interface DashaFormState {
  label: string;
  date: string;
  time: string;
  tzOffsetHours: string;
  lat: string;
  lon: string;
  ayanamsa: AyanamsaId;
  customOffsetArcmin: number;
}

function getDefaultBirth(): { date: string; time: string } {
  const istMs = Date.now() + 5.5 * 3600 * 1000;
  const ist = new Date(istMs);
  return {
    date: ist.toISOString().slice(0, 10),
    time: '06:30:00',
  };
}

export function VimshottariDashaView({
  lang,
  onChangeLang,
  useOdiaDigits,
  onChangeOdiaDigits,
  calculateTrigger,
}: VimshottariDashaViewProps) {
  const defaults = useMemo(() => getDefaultBirth(), []);
  const pt = PATRIKA_TEXT[lang];
  const t = UI_TEXT[lang];
  const d = (val: string | number) => localizeDigits(val, useOdiaDigits);

  const [form, setForm] = useState<DashaFormState>({
    label: '',
    date: defaults.date,
    time: defaults.time,
    tzOffsetHours: '5.5',
    lat: '20.2961',
    lon: '85.8245',
    ayanamsa: 'lahiri',
    customOffsetArcmin: 0,
  });

  const [chart, setChart] = useState<ChartResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // 5-level interactive accordion expansion state
  const [expandedMdId, setExpandedMdId] = useState<string | null>(null);
  const [expandedAdId, setExpandedAdId] = useState<string | null>(null);
  const [expandedPdId, setExpandedPdId] = useState<string | null>(null);
  const [expandedSdId, setExpandedSdId] = useState<string | null>(null);

  const lordLabel = (lordId: DashaLordId) =>
    lang === 'or' ? DASHA_LORD_LABELS[lordId].or : DASHA_LORD_LABELS[lordId].en;

  const calculate = useCallback(
    async (target: DashaFormState) => {
      const latNum = Number(target.lat);
      const lonNum = Number(target.lon);
      const tzNum = Number(target.tzOffsetHours);
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(target.date) ||
        !/^\d{2}:\d{2}(:\d{2})?$/.test(target.time) ||
        !Number.isFinite(latNum) ||
        latNum < -90 ||
        latNum > 90 ||
        !Number.isFinite(lonNum) ||
        lonNum < -180 ||
        lonNum > 180 ||
        !Number.isFinite(tzNum) ||
        tzNum < -14 ||
        tzNum > 14
      ) {
        setErrorMsg(pt.validationError);
        return;
      }

      setErrorMsg(null);
      setLoading(true);
      try {
        const customOffsetDeg =
          target.ayanamsa === 'biraja_custom' ? target.customOffsetArcmin / 60 : 0;
        const result = await computeSwissChart({
          date: target.date,
          time: target.time.length === 5 ? `${target.time}:00` : target.time,
          tzOffsetHours: tzNum,
          lat: latNum,
          lon: lonNum,
          ayanamsa: target.ayanamsa,
          customOffsetDeg,
          includeNodes: true,
          forceOffline: true,
        });
        setNowMs(Date.now());
        setChart(result);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : pt.validationError);
      } finally {
        setLoading(false);
      }
    },
    [pt.validationError]
  );

  // Initial computation on mount
  useEffect(() => {
    calculate(form);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Trigger from header primary button
  useEffect(() => {
    if (calculateTrigger > 0) {
      calculate(form);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calculateTrigger]);

  const moonBody = useMemo(
    () => chart?.bodies.find((b) => b.id === 'moon') ?? null,
    [chart]
  );

  const dasha = useMemo(() => {
    if (!chart || !moonBody) return null;
    const birthMs = Date.parse(chart.utcIso);
    if (!Number.isFinite(birthMs)) return null;
    return computeVimshottariDasha(moonBody.siderealLon, birthMs, nowMs);
  }, [chart, moonBody, nowMs]);

  const activeChain = useMemo(
    () => (dasha ? findActiveDashaChain(dasha, nowMs) : null),
    [dasha, nowMs]
  );

  // Expand active Mahadasha by default once calculated
  useEffect(() => {
    if (dasha?.activeMahadashaId) {
      setExpandedMdId(dasha.activeMahadashaId);
    } else if (dasha?.mahadashas[0]) {
      setExpandedMdId(dasha.mahadashas[0].id);
    }
    setExpandedAdId(null);
    setExpandedPdId(null);
    setExpandedSdId(null);
  }, [dasha]);

  const handleJumpToCurrent = () => {
    const freshNow = Date.now();
    setNowMs(freshNow);
    if (!dasha) return;
    const chain = findActiveDashaChain(dasha, freshNow);
    if (!chain.md) return;

    setExpandedMdId(chain.md.id);
    setExpandedAdId(chain.ad?.id ?? null);
    setExpandedPdId(chain.pd?.id ?? null);
    setExpandedSdId(chain.sd?.id ?? null);

    // Wait a tick for the expanded 5-level DOM to render, then scroll to active node
    window.setTimeout(() => {
      const targetId =
        chain.pr?.id ??
        chain.sd?.id ??
        chain.pd?.id ??
        chain.ad?.id ??
        chain.md?.id;
      if (targetId) {
        document
          .getElementById(`dasha-node-${targetId}`)
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    calculate(form);
  };

  const handleExportJson = () => {
    if (!chart || !dasha || !moonBody) return;
    const payload = {
      name: form.label.trim() || undefined,
      input: chart.input,
      moonSiderealLonDeg: moonBody.siderealLon,
      ayanamsaTotalDeg: chart.ayanamsaTotalDeg,
      activeChain: activeChain
        ? {
            mahadasha: activeChain.md?.lordId,
            antardasha: activeChain.ad?.lordId,
            pratyantardasha: activeChain.pd?.lordId,
            sookshma: activeChain.sd?.lordId,
            prana: activeChain.pr?.lordId,
          }
        : null,
      dasha,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vimshottari-dasha-${chart.input.date}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tzHours = chart?.input.tzOffsetHours ?? Number(form.tzOffsetHours);

  const durUnits = {
    y: pt.dashaYearShort,
    m: pt.dashaMonthShort,
    d: pt.dashaDayShort,
    h: lang === 'or' ? 'ଘ' : 'h',
    min: lang === 'or' ? 'ମି' : 'm',
    s: lang === 'or' ? 'ସେ' : 's',
  };

  const labels = {
    pratyantar: lang === 'or' ? 'ପ୍ରତ୍ୟନ୍ତର ଦଶା (୩ୟ ସ୍ତର)' : 'Pratyantardasha (Level 3)',
    sookshma: lang === 'or' ? 'ସୂକ୍ଷ୍ମ ଦଶା (୪ର୍ଥ ସ୍ତର)' : 'Sookshma Dasha (Level 4)',
    prana: lang === 'or' ? 'ପ୍ରାଣ ଦଶା (୫ମ ସ୍ତର)' : 'Prana Dasha (Level 5)',
    jumpCurrent: lang === 'or' ? 'ଆଜିକାର / ବର୍ତ୍ତମାନ ଦଶା' : 'Today / Current Period',
    drillHint:
      lang === 'or'
        ? 'ମହାଦଶା → ଅନ୍ତର୍ଦଶା → ପ୍ରତ୍ୟନ୍ତର → ସୂକ୍ଷ୍ମ → ପ୍ରାଣ ଦଶା ଦେଖିବା ପାଇଁ ପ୍ରତ୍ୟେକ ସ୍ତର ଉପରେ କ୍ଲିକ୍ କରନ୍ତୁ।'
        : 'Click any row to expand Antardasha → Pratyantardasha → Sookshma → Prana Dasha.',
    colActiveChain: lang === 'or' ? 'ବର୍ତ୍ତମାନର ୫-ସ୍ତର ଦଶା କ୍ରମ' : 'Active 5-Level Dasha Chain',
    levelNames:
      lang === 'or'
        ? ['ମହାଦଶା', 'ଅନ୍ତର୍ଦଶା', 'ପ୍ରତ୍ୟନ୍ତର', 'ସୂକ୍ଷ୍ମ', 'ପ୍ରାଣ']
        : ['Mahadasha', 'Antardasha', 'Pratyantar', 'Sookshma', 'Prana'],
  };

  const renderPranaGrid = (sd: SubDashaPeriod, pathLabel: string) => {
    if (!dasha) return null;
    const pranas = computeSubDashas(sd, 5, dasha.birthUtcMs, nowMs);
    return (
      <div className="mt-2.5 pt-2.5 border-t border-indigo-200/70">
        <div className="text-[11px] font-semibold text-indigo-900 mb-2">
          {pathLabel} — {labels.prana}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
          {pranas.map((pr) => (
            <div
              key={pr.id}
              id={`dasha-node-${pr.id}`}
              className={`px-2.5 py-2 rounded border text-[11px] flex flex-col gap-0.5 ${
                pr.isActive
                  ? 'bg-indigo-50 border-indigo-700 text-indigo-950'
                  : 'bg-white border-stone-200 text-stone-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-semibold font-display-odia">
                <span>{lordLabel(pr.lordId)}</span>
                {pr.isActive && (
                  <span className="text-[10px] text-indigo-800">
                    {pt.dashaCurrentTag}
                  </span>
                )}
              </div>
              <div className="font-data text-[10px] text-stone-600 leading-snug">
                {d(formatDashaTimestamp(pr.startDate, tzHours, 'hms'))}
              </div>
              <div className="font-data text-[10px] text-stone-600 leading-snug">
                → {d(formatDashaTimestamp(pr.endDate, tzHours, 'hms'))}
              </div>
              <div className="font-data text-[10px] text-stone-500">
                {d(formatDurationSmart(pr.durationMs, durUnits))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderSookshmaList = (pd: SubDashaPeriod, pathLabel: string) => {
    if (!dasha) return null;
    const sookshmas = computeSubDashas(pd, 4, dasha.birthUtcMs, nowMs);
    return (
      <div className="mt-2.5 pt-2.5 border-t border-amber-200/80">
        <div className="text-[11px] font-semibold text-[#7C2D12] mb-2">
          {pathLabel} — {labels.sookshma}
        </div>
        <div className="space-y-1.5">
          {sookshmas.map((sd) => {
            const isSdOpen = expandedSdId === sd.id;
            const sdLabel = `${pathLabel} / ${lordLabel(sd.lordId)}`;
            return (
              <div
                key={sd.id}
                id={`dasha-node-${sd.id}`}
                className={`rounded border transition-colors ${
                  sd.isActive
                    ? 'bg-amber-50/70 border-[#B45309]'
                    : 'bg-white border-stone-200'
                }`}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpandedSdId((curr) => (curr === sd.id ? null : sd.id));
                  }}
                  className="w-full px-3 py-2 text-left flex flex-wrap items-center justify-between gap-2 text-xs cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5 font-semibold font-display-odia text-slate-900">
                    {isSdOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-[#B45309] shrink-0 no-print" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-stone-400 shrink-0 no-print" />
                    )}
                    <span>{lordLabel(sd.lordId)}</span>
                    {sd.isActive && (
                      <span className="text-[10px] text-[#B45309]">
                        {pt.dashaCurrentTag}
                      </span>
                    )}
                  </span>
                  <span className="font-data text-[10.5px] text-stone-600">
                    {d(formatDashaTimestamp(sd.startDate, tzHours, 'hm'))} →{' '}
                    {d(formatDashaTimestamp(sd.endDate, tzHours, 'hm'))}
                  </span>
                  <span className="font-data text-[10.5px] text-stone-500">
                    {d(formatDurationSmart(sd.durationMs, durUnits))}
                  </span>
                </button>
                {isSdOpen && (
                  <div className="px-3 pb-3">{renderPranaGrid(sd, sdLabel)}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderPratyantarList = (
    ad: AntardashaPeriod,
    mdLord: DashaLordId
  ) => {
    if (!dasha) return null;
    const pathLabel = `${lordLabel(mdLord)} / ${lordLabel(ad.lordId)}`;
    const pratyantars = computeSubDashas(ad, 3, dasha.birthUtcMs, nowMs);
    return (
      <div className="mt-2.5 pt-2.5 border-t border-stone-200">
        <div className="text-[11px] font-semibold text-stone-700 mb-2">
          {pathLabel} — {labels.pratyantar}
        </div>
        <div className="space-y-1.5">
          {pratyantars.map((pd) => {
            const isPdOpen = expandedPdId === pd.id;
            const pdLabel = `${pathLabel} / ${lordLabel(pd.lordId)}`;
            return (
              <div
                key={pd.id}
                id={`dasha-node-${pd.id}`}
                className={`rounded border transition-colors ${
                  pd.isActive
                    ? 'bg-orange-50/70 border-[#C2410C]/80'
                    : 'bg-[#FCFBF8] border-stone-200'
                }`}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpandedPdId((curr) => {
                      const next = curr === pd.id ? null : pd.id;
                      if (next !== curr) setExpandedSdId(null);
                      return next;
                    });
                  }}
                  className="w-full px-3 py-2 text-left flex flex-wrap items-center justify-between gap-2 text-xs cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5 font-semibold font-display-odia text-slate-900">
                    {isPdOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-[#C2410C] shrink-0 no-print" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-stone-400 shrink-0 no-print" />
                    )}
                    <span>{lordLabel(pd.lordId)}</span>
                    {pd.isActive && (
                      <span className="text-[10px] text-[#C2410C]">
                        {pt.dashaCurrentTag}
                      </span>
                    )}
                  </span>
                  <span className="font-data text-[11px] text-stone-600">
                    {d(formatDashaTimestamp(pd.startDate, tzHours, 'none'))} →{' '}
                    {d(formatDashaTimestamp(pd.endDate, tzHours, 'none'))}
                  </span>
                  <span className="font-data text-[11px] text-stone-500">
                    {d(formatDurationSmart(pd.durationMs, durUnits))}
                  </span>
                </button>
                {isPdOpen && (
                  <div className="px-3 pb-3">{renderSookshmaList(pd, pdLabel)}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8 print:space-y-0">
      {/* Header & Display Toolbar */}
      <section className="no-print flex flex-col gap-5 border-b border-slate-200 pb-6">
        <div className="max-w-3xl">
          <p className="text-xs font-medium text-[#9A3412]">
            {lang === 'or'
              ? 'Swiss Ephemeris ଆଧାରିତ · ୫-ସ୍ତର ୧୨୦ ବର୍ଷ ବିଂଶୋତ୍ତରୀ ଦଶା'
              : 'Swiss Ephemeris Static Engine · 5-Level 120-Year Vimshottari Cycle'}
          </p>
          <h1 className="mt-1.5 text-[clamp(1.6rem,2.8vw,2.25rem)] font-bold leading-tight text-slate-900 font-display-odia">
            {pt.menuDashaTitle}
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl leading-relaxed">
            {lang === 'or'
              ? 'ଚନ୍ଦ୍ରଙ୍କ ନିରୟନ ସ୍ପଷ୍ଟ ଆଧାରରେ ମହାଦଶା, ଅନ୍ତର୍ଦଶା, ପ୍ରତ୍ୟନ୍ତର, ସୂକ୍ଷ୍ମ ଓ ପ୍ରାଣ ଦଶା ପର୍ଯ୍ୟନ୍ତ ସଠିକ୍ ସମୟ ଗଣନା କରନ୍ତୁ।'
              : 'Drill down through all 5 Vimshottari levels — Mahadasha, Antardasha, Pratyantardasha, Sookshma, and Prana Dasha — with exact timezone-adjusted dates and times.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            {/* Language Toggle */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 whitespace-nowrap">
                {t.langToggleLabel}
              </span>
              <div className="inline-flex p-0.5 bg-slate-200/80 rounded-md">
                <button
                  type="button"
                  onClick={() => onChangeLang('or')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    lang === 'or'
                      ? 'bg-white text-slate-900 shadow-xs'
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
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            {/* Numeral Toggle */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 whitespace-nowrap">
                {t.digitToggleLabel}
              </span>
              <div className="inline-flex p-0.5 bg-slate-200/80 rounded-md">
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
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleJumpToCurrent}
              disabled={!dasha || !activeChain?.md}
              className="px-3 py-1.5 text-xs font-semibold text-[#9A3412] bg-orange-50 border border-[#C2410C]/40 hover:bg-orange-100 disabled:opacity-50 rounded-md inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <CalendarCheck className="w-3.5 h-3.5" />
              <span>{labels.jumpCurrent}</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              disabled={!dasha}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:border-slate-400 disabled:opacity-50 rounded-md inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileJson className="w-3.5 h-3.5" />
              <span>{t.exportJson}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              disabled={!dasha}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#9A3412] hover:bg-[#7C2D12] disabled:opacity-50 rounded-md inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{pt.printA4Btn}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Split: Birth Controls Left + Dasha Tables Right */}
      <section className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-8 items-start print:block print:gap-0">
        <form
          onSubmit={handleSubmit}
          className="no-print bg-white border border-slate-200 rounded-md p-5 space-y-4"
        >
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900 font-display-odia">
              {pt.formHeading}
            </h2>
          </div>

          <div>
            <label
              htmlFor="dasha-name"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              {pt.fieldName} ({lang === 'or' ? 'ଇଚ୍ଛାଧୀନ' : 'Optional'})
            </label>
            <input
              id="dasha-name"
              type="text"
              value={form.label}
              onChange={(e) => setForm((p) => ({ ...p, label: e.target.value }))}
              placeholder={pt.fieldNamePlaceholder}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus-visible:outline-2 focus-visible:outline-[#C2410C]"
            />
          </div>

          {/* City Presets */}
          <div>
            <span className="block text-xs font-medium text-slate-500 mb-1.5">
              {t.cityPresetsLabel}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {CITY_PRESETS.map((city) => {
                const isActive =
                  Math.abs(Number(form.lat) - city.lat) < 0.01 &&
                  Math.abs(Number(form.lon) - city.lon) < 0.01;
                return (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        lat: city.lat.toFixed(4),
                        lon: city.lon.toFixed(4),
                        tzOffsetHours: String(city.tzOffsetHours),
                      }))
                    }
                    className={`px-2 py-1 text-xs rounded border cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-orange-50 border-[#C2410C] text-[#9A3412] font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {lang === 'or' ? city.label.or : city.label.en}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="min-w-0">
              <label
                htmlFor="dasha-date"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                {pt.labelDob}
              </label>
              <input
                id="dasha-date"
                type="date"
                value={form.date}
                onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                required
                className="w-full min-w-0 px-2.5 py-2 text-sm font-data bg-white border border-slate-300 rounded-md focus-visible:outline-2 focus-visible:outline-[#C2410C]"
              />
            </div>
            <div className="min-w-0">
              <label
                htmlFor="dasha-time"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                {pt.labelTob}
              </label>
              <input
                id="dasha-time"
                type="time"
                step="1"
                value={form.time}
                onChange={(e) => setForm((p) => ({ ...p, time: e.target.value }))}
                required
                className="w-full min-w-0 px-2.5 py-2 text-sm font-data bg-white border border-slate-300 rounded-md focus-visible:outline-2 focus-visible:outline-[#C2410C]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="min-w-0">
              <label
                htmlFor="dasha-lat"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                {t.latLabel}
              </label>
              <input
                id="dasha-lat"
                type="number"
                step="0.0001"
                min="-90"
                max="90"
                value={form.lat}
                onChange={(e) => setForm((p) => ({ ...p, lat: e.target.value }))}
                required
                className="w-full px-2 py-2 text-xs font-data bg-white border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label
                htmlFor="dasha-lon"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                {t.lonLabel}
              </label>
              <input
                id="dasha-lon"
                type="number"
                step="0.0001"
                min="-180"
                max="180"
                value={form.lon}
                onChange={(e) => setForm((p) => ({ ...p, lon: e.target.value }))}
                required
                className="w-full px-2 py-2 text-xs font-data bg-white border border-slate-300 rounded-md"
              />
            </div>
            <div className="col-span-2 sm:col-span-1 min-w-0">
              <label
                htmlFor="dasha-tz"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                UTC
              </label>
              <input
                id="dasha-tz"
                type="number"
                step="0.25"
                min="-14"
                max="14"
                value={form.tzOffsetHours}
                onChange={(e) =>
                  setForm((p) => ({ ...p, tzOffsetHours: e.target.value }))
                }
                required
                className="w-full px-2 py-2 text-xs font-data bg-white border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="dasha-ayanamsa"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              {t.ayanamsaLabel}
            </label>
            <select
              id="dasha-ayanamsa"
              value={form.ayanamsa}
              onChange={(e) =>
                setForm((p) => ({ ...p, ayanamsa: e.target.value as AyanamsaId }))
              }
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus-visible:outline-2 focus-visible:outline-[#C2410C]"
            >
              {AYANAMSA_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {lang === 'or' ? opt.or : opt.en}
                </option>
              ))}
            </select>
          </div>

          {form.ayanamsa === 'biraja_custom' && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="dasha-biraja" className="font-semibold text-slate-800">
                  {t.customOffsetLabel}
                </label>
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, customOffsetArcmin: 0 }))}
                  className="text-[11px] font-medium text-[#C2410C] cursor-pointer"
                >
                  {t.resetOffset}
                </button>
              </div>
              <input
                id="dasha-biraja"
                type="range"
                min="-300"
                max="300"
                step="0.5"
                value={form.customOffsetArcmin}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    customOffsetArcmin: Number(e.target.value),
                  }))
                }
                className="w-full calibration-slider"
              />
              <div className="flex items-center justify-between text-xs font-data text-slate-700">
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="-300"
                    max="300"
                    step="0.5"
                    value={form.customOffsetArcmin}
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      if (!Number.isFinite(raw)) return;
                      setForm((p) => ({
                        ...p,
                        customOffsetArcmin: Math.max(-300, Math.min(300, raw)),
                      }));
                    }}
                    className="w-20 px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  />
                  <span>′</span>
                </div>
                <span className="text-slate-500">
                  {d(`${form.customOffsetArcmin >= 0 ? '+' : ''}${(form.customOffsetArcmin / 60).toFixed(4)}°`)}
                </span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 rounded-md transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            <span>
              {loading
                ? pt.generatingPatrikaBtn
                : lang === 'or'
                  ? 'ଦଶା ଗଣନା କରନ୍ତୁ'
                  : 'Calculate Dasha'}
            </span>
          </button>
        </form>

        {/* Right Dasha Output Panel */}
        <div className="space-y-5 min-w-0">
          {!chart || !dasha || !moonBody ? (
            <div className="bg-white border border-slate-200 rounded-md p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
              {loading && <Loader2 className="w-4 h-4 animate-spin text-[#C2410C]" />}
              <span>{loading ? t.swissComputing : t.emptyChart}</span>
            </div>
          ) : (
            <div className="bg-[#FBF9F5] border border-[#9A3412]/35 rounded-md p-4 sm:p-6 space-y-5">
              {/* Printable Title Header */}
              <div className="border-b border-[#B45309]/35 pb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-[#7C2D12] font-display-odia">
                    {pt.dashaTitle}
                  </h2>
                  <p className="text-xs text-stone-600 mt-0.5">
                    {form.label.trim() ? `${form.label.trim()} · ` : ''}
                    {d(chart.input.date)} {d(chart.input.time)} (UTC
                    {chart.input.tzOffsetHours >= 0 ? '+' : ''}
                    {d(chart.input.tzOffsetHours)})
                  </p>
                </div>
                <span className="text-xs font-data text-stone-600">
                  {pt.labelAyanamsa}: {d(formatDms(chart.ayanamsaTotalDeg))}
                </span>
              </div>

              {/* Astronomical Moon & Balance Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-[#B45309]/25 border border-[#B45309]/30 rounded overflow-hidden">
                <div className="bg-white/85 p-3.5">
                  <div className="text-[11px] text-stone-500">{pt.labelJanmaRashi}</div>
                  <div className="mt-0.5 text-sm font-bold text-slate-900 font-display-odia">
                    {lang === 'or'
                      ? RASHIS[moonBody.rashiIndex].or
                      : RASHIS[moonBody.rashiIndex].en}
                  </div>
                  <div className="text-[11px] font-data text-stone-600">
                    {d(formatDms(moonBody.degInSign))}
                  </div>
                </div>

                <div className="bg-white/85 p-3.5">
                  <div className="text-[11px] text-stone-500">{pt.labelJanmaNak}</div>
                  <div className="mt-0.5 text-sm font-bold text-slate-900 font-display-odia">
                    {lang === 'or'
                      ? NAKSHATRAS[dasha.birthNakshatraIndex].or
                      : NAKSHATRAS[dasha.birthNakshatraIndex].en}{' '}
                    ({d(dasha.birthPada)})
                  </div>
                  <div className="text-[11px] font-data text-stone-600">
                    {d((dasha.fractionRemaining * 100).toFixed(2))}%{' '}
                    {lang === 'or' ? 'ଶେଷ' : 'rem.'}
                  </div>
                </div>

                <div className="bg-white/85 p-3.5">
                  <div className="text-[11px] text-stone-500">
                    {pt.dashaBalanceLabel}
                  </div>
                  <div className="mt-0.5 text-sm font-bold text-[#9A3412] font-display-odia">
                    {lordLabel(dasha.startingLord)}
                  </div>
                  <div className="text-xs font-data text-stone-700">
                    {d(formatDurationYMD(dasha.balanceYears, durUnits))}
                  </div>
                </div>
              </div>

              {/* Active 5-Level Chain Summary with Quick Jump */}
              {activeChain?.md && (
                <div className="bg-white/90 border border-[#B45309]/35 rounded px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="text-[11px] font-medium text-stone-500">
                      {labels.colActiveChain}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-bold text-[#1E3A8A] font-display-odia">
                      {[
                        activeChain.md?.lordId,
                        activeChain.ad?.lordId,
                        activeChain.pd?.lordId,
                        activeChain.sd?.lordId,
                        activeChain.pr?.lordId,
                      ]
                        .filter((id): id is DashaLordId => Boolean(id))
                        .map((id, idx) => (
                          <span key={`${idx}-${id}`} className="inline-flex items-center gap-1.5">
                            {idx > 0 && (
                              <span aria-hidden="true" className="text-stone-400 font-normal">
                                /
                              </span>
                            )}
                            <span title={labels.levelNames[idx]}>
                              {lordLabel(id)}
                            </span>
                          </span>
                        ))}
                    </div>
                    {activeChain.pr && (
                      <div className="text-[11px] font-data text-stone-600">
                        {labels.levelNames[4]}:{' '}
                        {d(formatDashaTimestamp(activeChain.pr.startDate, tzHours, 'hms'))}{' '}
                        →{' '}
                        {d(formatDashaTimestamp(activeChain.pr.endDate, tzHours, 'hms'))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleJumpToCurrent}
                    className="no-print px-3 py-1.5 text-xs font-semibold text-white bg-[#C2410C] hover:bg-[#9A3412] rounded-md inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <CalendarCheck className="w-3.5 h-3.5" />
                    <span>{labels.jumpCurrent}</span>
                  </button>
                </div>
              )}

              <p className="no-print text-xs text-stone-500">{labels.drillHint}</p>

              {/* 9 Mahadasha Table with 5-Level Drill-Down */}
              <div className="bg-white border border-[#B45309]/30 rounded overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm min-w-[540px]">
                  <thead>
                    <tr className="bg-[#F6F1E7] border-b border-[#B45309]/30 text-xs font-semibold text-stone-700">
                      <th className="py-2.5 px-3">{pt.dashaColLord}</th>
                      <th className="py-2.5 px-3">{pt.dashaColStart}</th>
                      <th className="py-2.5 px-3">{pt.dashaColEnd}</th>
                      <th className="py-2.5 px-3 text-right">{pt.dashaColDuration}</th>
                      <th className="py-2.5 px-3 text-right">{pt.dashaColStatus}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dasha.mahadashas.map((md) => {
                      const isExpanded = expandedMdId === md.id;
                      const isPast = md.endDate.getTime() < nowMs;
                      return (
                        <React.Fragment key={md.id}>
                          <tr
                            id={`dasha-node-${md.id}`}
                            onClick={() =>
                              setExpandedMdId((curr) => {
                                const next = curr === md.id ? null : md.id;
                                if (next !== curr) {
                                  setExpandedAdId(null);
                                  setExpandedPdId(null);
                                  setExpandedSdId(null);
                                }
                                return next;
                              })
                            }
                            className={`border-b border-stone-200 cursor-pointer transition-colors ${
                              md.isActive
                                ? 'bg-orange-50/70 font-semibold'
                                : 'hover:bg-stone-50'
                            }`}
                          >
                            <td className="py-2.5 px-3 font-display-odia text-slate-900">
                              <span className="inline-flex items-center gap-1.5">
                                {isExpanded ? (
                                  <ChevronDown className="w-4 h-4 text-[#9A3412] shrink-0 no-print" />
                                ) : (
                                  <ChevronRight className="w-4 h-4 text-stone-400 shrink-0 no-print" />
                                )}
                                <span>{lordLabel(md.lordId)}</span>
                                {md.isBalance && (
                                  <span className="text-[11px] font-normal text-[#9A3412]">
                                    ({pt.dashaBalanceTag})
                                  </span>
                                )}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-data text-xs text-stone-700 whitespace-nowrap">
                              {d(md.startIso)}
                            </td>
                            <td className="py-2.5 px-3 font-data text-xs text-stone-700 whitespace-nowrap">
                              {d(md.endIso)}
                            </td>
                            <td className="py-2.5 px-3 font-data text-xs text-stone-800 text-right whitespace-nowrap">
                              {d(formatDurationYMD(md.durationYears, durUnits))}
                            </td>
                            <td className="py-2.5 px-3 text-right text-xs whitespace-nowrap">
                              {md.isActive ? (
                                <span className="text-[#9A3412] font-semibold">
                                  {pt.dashaCurrentTag}
                                </span>
                              ) : isPast ? (
                                <span className="text-stone-400">
                                  {pt.dashaCompletedTag}
                                </span>
                              ) : (
                                <span className="text-stone-600">
                                  {pt.dashaUpcomingTag}
                                </span>
                              )}
                            </td>
                          </tr>

                          {isExpanded && (
                            <tr className="bg-[#FAF7F0] border-b border-stone-200">
                              <td colSpan={5} className="px-3 sm:px-4 py-3">
                                <div className="text-xs font-semibold text-stone-700 mb-2">
                                  {lordLabel(md.lordId)} — {pt.dashaAntarHeading}
                                </div>
                                <div className="space-y-2">
                                  {md.antardashas.map((ad) => {
                                    const isAdOpen = expandedAdId === ad.id;
                                    return (
                                      <div
                                        key={ad.id}
                                        id={`dasha-node-${ad.id}`}
                                        className={`rounded border text-xs transition-colors ${
                                          ad.isActive
                                            ? 'bg-white border-[#9A3412] text-slate-900'
                                            : 'bg-white/85 border-stone-200 text-stone-700'
                                        }`}
                                      >
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setExpandedAdId((curr) => {
                                              const next =
                                                curr === ad.id ? null : ad.id;
                                              if (next !== curr) {
                                                setExpandedPdId(null);
                                                setExpandedSdId(null);
                                              }
                                              return next;
                                            })
                                          }
                                          className="w-full px-3 py-2.5 text-left flex flex-wrap items-center justify-between gap-2 cursor-pointer"
                                        >
                                          <span className="inline-flex items-center gap-1.5 font-semibold font-display-odia text-slate-900">
                                            {isAdOpen ? (
                                              <ChevronDown className="w-3.5 h-3.5 text-[#9A3412] shrink-0 no-print" />
                                            ) : (
                                              <ChevronRight className="w-3.5 h-3.5 text-stone-400 shrink-0 no-print" />
                                            )}
                                            <span>
                                              {lordLabel(md.lordId)} /{' '}
                                              {lordLabel(ad.lordId)}
                                            </span>
                                            {ad.isActive && (
                                              <span className="text-[10px] text-[#9A3412]">
                                                {pt.dashaCurrentTag}
                                              </span>
                                            )}
                                          </span>
                                          <span className="font-data text-[11px] text-stone-600">
                                            {d(ad.startIso)} → {d(ad.endIso)}
                                          </span>
                                          <span className="font-data text-[11px] text-stone-500">
                                            {d(
                                              formatDurationYMD(
                                                ad.durationYears,
                                                durUnits
                                              )
                                            )}
                                          </span>
                                        </button>

                                        {isAdOpen && (
                                          <div className="px-3 pb-3">
                                            {renderPratyantarList(ad, md.lordId)}
                                          </div>
                                        )}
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

              <p className="text-xs text-stone-500 leading-relaxed">
                {pt.dashaNote}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
