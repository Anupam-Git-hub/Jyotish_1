import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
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
  computeVimshottariDasha,
  formatDurationYMD,
  type DashaLordId,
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
  const [expandedMdId, setExpandedMdId] = useState<string | null>(null);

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
    return computeVimshottariDasha(moonBody.siderealLon, birthMs);
  }, [chart, moonBody]);

  // Expand active Mahadasha by default once calculated
  useEffect(() => {
    if (dasha?.activeMahadashaId) {
      setExpandedMdId(dasha.activeMahadashaId);
    } else if (dasha?.mahadashas[0]) {
      setExpandedMdId(dasha.mahadashas[0].id);
    }
  }, [dasha]);

  const activeMd = useMemo(
    () => dasha?.mahadashas.find((m) => m.id === dasha.activeMahadashaId) ?? null,
    [dasha]
  );
  const activeAd = useMemo(() => {
    if (!activeMd || !dasha?.activeAntardashaId) return null;
    return activeMd.antardashas.find((a) => a.id === dasha.activeAntardashaId) ?? null;
  }, [activeMd, dasha]);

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

  const durUnits = {
    y: pt.dashaYearShort,
    m: pt.dashaMonthShort,
    d: pt.dashaDayShort,
  };

  return (
    <div className="space-y-8 print:space-y-0">
      {/* Header & Display Toolbar */}
      <section className="no-print flex flex-col gap-5 border-b border-slate-200 pb-6">
        <div className="max-w-3xl">
          <p className="text-xs font-medium text-[#9A3412]">
            {lang === 'or'
              ? 'Swiss Ephemeris ଆଧାରିତ · ୧୨୦ ବର୍ଷ ବିଂଶୋତ୍ତରୀ ଦଶା'
              : 'Swiss Ephemeris Static Engine · 120-Year Vimshottari Cycle'}
          </p>
          <h1 className="mt-1.5 text-[clamp(1.6rem,2.8vw,2.25rem)] font-bold leading-tight text-slate-900 font-display-odia">
            {pt.menuDashaTitle}
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl leading-relaxed">
            {lang === 'or'
              ? 'ଜନ୍ମ ତାରିଖ, ସମୟ ଓ ସ୍ଥାନ ଦେଇ ଚନ୍ଦ୍ରଙ୍କ ନିରୟନ ସ୍ପଷ୍ଟ ଆଧାରରେ ମହାଦଶା, ଜନ୍ମ ସମୟର ଦଶା ଶେଷ ଏବଂ ସମ୍ପୂର୍ଣ୍ଣ ଅନ୍ତର୍ଦଶା ବିବରଣୀ ଦେଖନ୍ତୁ।'
              : 'Calculate complete 120-year Mahadasha balances and exact Antardasha sub-periods from Swiss Ephemeris sidereal Moon longitude.'}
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

          <div className="flex items-center gap-2">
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
            <div className="bg-[#FBF9F5] border border-[#9A3412]/35 rounded-md p-5 sm:p-6 space-y-5">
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
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-px bg-[#B45309]/25 border border-[#B45309]/30 rounded overflow-hidden">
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

                <div className="bg-white/85 p-3.5">
                  <div className="text-[11px] text-stone-500">{pt.dashaActiveLabel}</div>
                  <div className="mt-0.5 text-sm font-bold text-[#1E3A8A] font-display-odia">
                    {activeMd ? lordLabel(activeMd.lordId) : '—'}
                    {activeAd ? ` / ${lordLabel(activeAd.lordId)}` : ''}
                  </div>
                  {activeAd && (
                    <div className="text-[11px] font-data text-stone-600">
                      {d(activeAd.startIso)} → {d(activeAd.endIso)}
                    </div>
                  )}
                </div>
              </div>

              {/* 9 Mahadasha Table with Expandable Antardashas */}
              <div className="bg-white border border-[#B45309]/30 rounded overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm min-w-[560px]">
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
                      const isPast = md.endDate.getTime() < Date.now();
                      return (
                        <React.Fragment key={md.id}>
                          <tr
                            onClick={() =>
                              setExpandedMdId((curr) =>
                                curr === md.id ? null : md.id
                              )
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
                              <td colSpan={5} className="px-4 py-3">
                                <div className="text-xs font-semibold text-stone-700 mb-2">
                                  {lordLabel(md.lordId)} — {pt.dashaAntarHeading}
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                  {md.antardashas.map((ad) => (
                                    <div
                                      key={ad.id}
                                      className={`px-3 py-2 rounded border text-xs flex flex-col gap-0.5 ${
                                        ad.isActive
                                          ? 'bg-white border-[#9A3412] text-slate-900'
                                          : 'bg-white/75 border-stone-200 text-stone-700'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-2 font-semibold font-display-odia">
                                        <span>
                                          {lordLabel(md.lordId)} /{' '}
                                          {lordLabel(ad.lordId)}
                                        </span>
                                        {ad.isActive && (
                                          <span className="text-[10px] text-[#9A3412]">
                                            {pt.dashaCurrentTag}
                                          </span>
                                        )}
                                      </div>
                                      <div className="font-data text-[11px] text-stone-600">
                                        {d(ad.startIso)} → {d(ad.endIso)}
                                      </div>
                                      <div className="font-data text-[11px] text-stone-500">
                                        {d(
                                          formatDurationYMD(
                                            ad.durationYears,
                                            durUnits
                                          )
                                        )}
                                      </div>
                                    </div>
                                  ))}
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
