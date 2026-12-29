import { useEffect, useState } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';
import {
  formatDms,
  localizeDigits,
  type BodyId,
  type ChartResponse,
  type NodeDisplayMode,
} from '../shared/astronomy.ts';
import { BODY_LABELS, RASHIS, type Language } from '../shared/i18n.ts';
import {
  computeVargasAndConditions,
  SHODASHVARGA_LIST,
  type BhavaSystem,
  type VargaId,
  type VargasAndConditionsReport,
} from '../shared/vargasAndConditions.ts';
import { PurbaBharatiyaChart } from './PurbaBharatiyaChart.tsx';

interface Props {
  chart: ChartResponse | null;
  lang: Language;
  useOdiaDigits: boolean;
  nodeMode: NodeDisplayMode;
  showHouseNumbers: boolean;
}

export function VargasAndChalitView({
  chart,
  lang,
  useOdiaDigits,
  nodeMode,
  showHouseNumbers,
}: Props) {
  const [selectedVarga, setSelectedVarga] = useState<VargaId>('D9');
  const [bhavaSystem, setBhavaSystem] = useState<BhavaSystem>('sripati');
  const [report, setReport] = useState<VargasAndConditionsReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedBody, setSelectedBody] = useState<BodyId | null>(null);

  const d = (v: string | number) => localizeDigits(v, useOdiaDigits);
  const or = lang === 'or';

  useEffect(() => {
    if (!chart) return;
    let alive = true;
    setLoading(true);
    computeVargasAndConditions(chart, nodeMode)
      .then((res) => {
        if (alive) setReport(res);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [chart, nodeMode]);

  if (!chart) {
    return (
      <div className="bg-white border border-slate-200 rounded-md p-8 text-center text-sm text-slate-500">
        {or ? 'ପ୍ରଥମେ ଲଗ୍ନ ଚକ୍ର ଗଣନା କରନ୍ତୁ।' : 'Generate a chart first to inspect Divisional Charts & Conditions.'}
      </div>
    );
  }

  const activeVargaMeta = SHODASHVARGA_LIST.find((v) => v.id === selectedVarga)!;
  const chalitReport = report?.chalit[bhavaSystem];

  const dignityLabel = (dg: 'exalted' | 'own' | 'debilitated' | 'neutral') => {
    if (dg === 'exalted') return or ? 'ଉଚ୍ଚ' : 'Exalted';
    if (dg === 'own') return or ? 'ସ୍ୱକ୍ଷେତ୍ର' : 'Own';
    if (dg === 'debilitated') return or ? 'ନୀଚ' : 'Debil.';
    return '—';
  };

  return (
    <div className="space-y-8">
      {/* Header & Varga Selector */}
      <section className="border-b border-slate-200 pb-5 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {or ? 'ଷୋଡ଼ଶବର୍ଗ · ଭାବ ଚଳିତ · ଗ୍ରହ ଅବସ୍ଥା · ସ୍ପଷ୍ଟ ଦୃଷ୍ଟି' : 'Shodashvarga · Bhava Chalit · Graha Conditions · Sphuta Drishti'}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 font-display-odia">
              {or ? 'ବର୍ଗ ଚକ୍ର ଓ ଭାବ ଚଳିତ ବିଶ୍ଳେଷଣ' : 'Divisional Charts & Bhava Chalit'}
            </h1>
          </div>
          {loading && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-[#C2410C]" />
              <span>{or ? 'ଗଣନା ଚାଲିଛି...' : 'Computing...'}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Divisional charts">
          {SHODASHVARGA_LIST.map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={selectedVarga === v.id}
              onClick={() => setSelectedVarga(v.id)}
              className={`px-2.5 py-1.5 text-xs font-semibold rounded border transition-colors cursor-pointer whitespace-nowrap ${
                selectedVarga === v.id
                  ? 'bg-[#C2410C] border-[#C2410C] text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
              }`}
            >
              {d(v.id.replace('D', 'D-'))}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-600">
          <span className="font-semibold text-slate-900">{or ? activeVargaMeta.or : activeVargaMeta.en}</span>
          {' · '}
          {or ? activeVargaMeta.domainOr : activeVargaMeta.domainEn}
        </p>
      </section>

      {/* Side-by-Side D-1 Rashi & Selected Varga Chart */}
      {report && (
        <section className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
          <div className="space-y-2 flex flex-col items-center">
            <div className="w-full max-w-[540px] flex items-center justify-between text-xs border-b border-slate-200 pb-2">
              <span className="font-semibold text-slate-900">{or ? 'ରାଶି ଚକ୍ର (D-1)' : 'Rashi Chart (D-1)'}</span>
              <span className="font-data text-slate-500">
                {or ? RASHIS[chart.lagna.rashiIndex].or : RASHIS[chart.lagna.rashiIndex].shortEn} · {d(formatDms(chart.lagna.degInSign))}
              </span>
            </div>
            <PurbaBharatiyaChart
              chart={report.vargaCharts.D1}
              lang={lang}
              useOdiaDigits={useOdiaDigits}
              showHouseNumbers={showHouseNumbers}
              nodeMode={nodeMode}
              selectedBodyId={selectedBody}
              onSelectBody={setSelectedBody}
            />
          </div>

          <div className="space-y-2 flex flex-col items-center">
            <div className="w-full max-w-[540px] flex items-center justify-between text-xs border-b border-slate-200 pb-2">
              <span className="font-semibold text-[#C2410C]">
                {or ? activeVargaMeta.or : activeVargaMeta.en}
              </span>
              <span className="font-data text-slate-500">
                {or ? 'ଲଗ୍ନ: ' : 'Lagna: '}
                {or
                  ? RASHIS[report.vargaCharts[selectedVarga].lagna.rashiIndex].or
                  : RASHIS[report.vargaCharts[selectedVarga].lagna.rashiIndex].shortEn}
              </span>
            </div>
            <PurbaBharatiyaChart
              chart={report.vargaCharts[selectedVarga]}
              lang={lang}
              useOdiaDigits={useOdiaDigits}
              showHouseNumbers={showHouseNumbers}
              nodeMode={nodeMode}
              selectedBodyId={selectedBody}
              onSelectBody={setSelectedBody}
            />
          </div>
        </section>
      )}

      {/* Graha Yuddha Alert if active */}
      {report && report.wars.length > 0 && (
        <section className="p-4 bg-amber-50 border border-amber-200 rounded-md flex items-start gap-3 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <div className="space-y-1">
            <div className="font-semibold">
              {or ? 'ଗ୍ରହ ଯୁଦ୍ଧ (Graha Yuddha) ସକ୍ରିୟ' : 'Planetary War (Graha Yuddha) Detected'}
            </div>
            {report.wars.map((w) => (
              <p key={`${w.planetA}-${w.planetB}`} className="font-data">
                {or ? BODY_LABELS[w.planetA].or : BODY_LABELS[w.planetA].en} vs{' '}
                {or ? BODY_LABELS[w.planetB].or : BODY_LABELS[w.planetB].en} · Δ{' '}
                {d(`${w.separationDeg.toFixed(3)}°`)} · {or ? 'ବିଜୟୀ: ' : 'Winner (North Lat): '}
                <span className="font-semibold">{or ? BODY_LABELS[w.winner].or : BODY_LABELS[w.winner].en}</span>
              </p>
            ))}
          </div>
        </section>
      )}

      {/* Planetary Conditions Table */}
      {report && (
        <section className="space-y-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 font-display-odia">
              {or ? 'ଗ୍ରହ ଅବସ୍ଥା (ବର୍ଗୋତ୍ତମ, ପୁଷ୍କର, ଗଣ୍ଡାନ୍ତ, ଅସ୍ତଙ୍ଗତ)' : 'Planetary Conditions & Dignity'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {or
                ? 'ବକ୍ରୀ ପାଇଁ ବୁଧ ୧୨° ଓ ଶୁକ୍ର ୮° ଅସ୍ତଙ୍ଗତ ସୀମା · ଉତ୍ତର କ୍ରାନ୍ତିବୃତ୍ତ ଶର ଆଧାରରେ ଗ୍ରହଯୁଦ୍ଧ'
                : 'Uses exact retrograde combustion thresholds (Mercury 12°, Venus 8°) and Swiss Ephemeris ecliptic latitude'}
            </p>
          </div>
          <div className="overflow-x-auto bg-white border border-slate-200 rounded-md">
            <table className="w-full text-xs text-left border-collapse min-w-[740px]">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">{or ? 'ଗ୍ରହ' : 'Body'}</th>
                  <th className="py-2.5 px-3 font-semibold">D-1</th>
                  <th className="py-2.5 px-3 font-semibold">D-9</th>
                  <th className="py-2.5 px-3 font-semibold">{or ? 'ବର୍ଗୋତ୍ତମ' : 'Vargottama'}</th>
                  <th className="py-2.5 px-3 font-semibold">{or ? 'ପୁଷ୍କର ନବାଂଶ / ଭାଗ' : 'Pushkara'}</th>
                  <th className="py-2.5 px-3 font-semibold">{or ? 'ଗଣ୍ଡାନ୍ତ' : 'Gandanta'}</th>
                  <th className="py-2.5 px-3 font-semibold">{or ? 'ଅସ୍ତଙ୍ଗତ (ରବି ଦୂରତା)' : 'Combustion (Δ Sun)'}</th>
                  <th className="py-2.5 px-3 font-semibold text-right">{or ? 'ଶର (°)' : 'Ecl. Lat (°)'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.conditions.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="py-2 px-3 font-medium text-slate-900 whitespace-nowrap">
                      {or ? BODY_LABELS[c.id].or : BODY_LABELS[c.id].en}
                      {c.retrograde ? <span className="ml-1 text-[#C2410C] font-semibold">({or ? 'ବ' : 'R'})</span> : null}
                    </td>
                    <td className="py-2 px-3 text-slate-700 whitespace-nowrap">
                      {or ? RASHIS[c.rashiSign].or : RASHIS[c.rashiSign].shortEn} · {dignityLabel(c.dignityD1)}
                    </td>
                    <td className="py-2 px-3 text-slate-700 whitespace-nowrap">
                      {or ? RASHIS[c.navamsaSign].or : RASHIS[c.navamsaSign].shortEn} · {dignityLabel(c.dignityD9)}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      {c.vargottama ? (
                        <span className="font-semibold text-emerald-700">{or ? '✓ ହଁ' : '✓ Yes'}</span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      {c.pushkaraNavamsa || c.pushkaraBhaga ? (
                        <span className="font-medium text-emerald-700">
                          {[
                            c.pushkaraNavamsa ? (or ? 'ନବାଂଶ' : 'Nav.') : '',
                            c.pushkaraBhaga ? (or ? 'ଭାଗ' : 'Bhaga') : '',
                          ].filter(Boolean).join(' · ')}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      {c.gandanta ? (
                        <span className="font-semibold text-amber-700 font-data">
                          ▲ {c.gandantaSide === 'water' ? (or ? 'ଜଳ' : 'Water') : (or ? 'ଅଗ୍ନି' : 'Fire')} · {d(`${c.gandantaDistDeg.toFixed(2)}°`)}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap font-data">
                      {c.sunDistanceDeg === null ? (
                        <span className="text-slate-400">—</span>
                      ) : c.combust ? (
                        <span className="font-semibold text-rose-700">
                          {or ? 'ଅସ୍ତ' : 'Combust'} ({d(`${c.sunDistanceDeg.toFixed(2)}°`)} ≤ {d(`${c.combustionThresholdDeg}°`)})
                        </span>
                      ) : (
                        <span className="text-slate-600">{d(`${c.sunDistanceDeg.toFixed(2)}°`)}</span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-right font-data text-slate-600 whitespace-nowrap">
                      {c.eclipticLatDeg === null ? '—' : d(`${c.eclipticLatDeg >= 0 ? '+' : ''}${c.eclipticLatDeg.toFixed(2)}°`)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Bhava Chalit Cusps & Shifts */}
      {chalitReport && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 font-display-odia">
                {or ? 'ଭାବ ଚଳିତ (ଗୃହ ସନ୍ଧି ଓ ସ୍ଥାନାନ୍ତର)' : 'Bhava Chalit & House Shifts'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {or ? `ରାଶି ଚକ୍ର ତୁଳନାରେ ସ୍ଥାନାନ୍ତରିତ ଗ୍ରହ: ${d(chalitReport.shiftedCount)}` : `Planets shifting house vs Whole Sign: ${chalitReport.shiftedCount}`}
              </p>
            </div>
            <div className="inline-flex p-0.5 bg-slate-200/80 rounded-md" role="group" aria-label="House system">
              {(['sripati', 'placidus', 'equal'] as const).map((sys) => (
                <button
                  key={sys}
                  type="button"
                  onClick={() => setBhavaSystem(sys)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer capitalize ${
                    bhavaSystem === sys ? 'bg-white text-[#C2410C] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {sys === 'sripati' ? (or ? 'ଶ୍ରୀପତି' : 'Sripati') : sys === 'placidus' ? 'Placidus' : (or ? 'ସମାନ ଭାବ' : 'Equal')}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Cusps */}
            <div className="overflow-x-auto bg-white border border-slate-200 rounded-md">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3 font-semibold">{or ? 'ଭାବ' : 'House'}</th>
                    <th className="py-2 px-3 font-semibold">{or ? 'ଆରମ୍ଭ ସନ୍ଧି' : 'Start'}</th>
                    <th className="py-2 px-3 font-semibold">{or ? 'ଭାବ ମଧ୍ୟ' : 'Mid (Cusp)'}</th>
                    <th className="py-2 px-3 font-semibold">{or ? 'ଶେଷ ସନ୍ଧି' : 'End'}</th>
                    <th className="py-2 px-3 font-semibold">{or ? 'ଅଧିପତି' : 'Lord'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-data">
                  {chalitReport.cusps.map((c) => (
                    <tr key={c.house}>
                      <td className="py-1.5 px-3 font-semibold text-slate-900">{d(c.house)}</td>
                      <td className="py-1.5 px-3 text-slate-600 whitespace-nowrap">
                        {or ? RASHIS[Math.floor(c.startDeg / 30) % 12].or : RASHIS[Math.floor(c.startDeg / 30) % 12].shortEn}{' '}
                        {d((c.startDeg % 30).toFixed(2))}°
                      </td>
                      <td className="py-1.5 px-3 text-slate-900 font-medium whitespace-nowrap">
                        {or ? RASHIS[c.midRashi].or : RASHIS[c.midRashi].shortEn}{' '}
                        {d((c.midDeg % 30).toFixed(2))}°
                      </td>
                      <td className="py-1.5 px-3 text-slate-600 whitespace-nowrap">
                        {or ? RASHIS[Math.floor(c.endDeg / 30) % 12].or : RASHIS[Math.floor(c.endDeg / 30) % 12].shortEn}{' '}
                        {d((c.endDeg % 30).toFixed(2))}°
                      </td>
                      <td className="py-1.5 px-3 text-slate-700 font-sans">
                        {or ? BODY_LABELS[c.lord].or : BODY_LABELS[c.lord].abbrEn}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Shifts */}
            <div className="overflow-x-auto bg-white border border-slate-200 rounded-md">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3 font-semibold">{or ? 'ଗ୍ରହ' : 'Body'}</th>
                    <th className="py-2 px-3 font-semibold">{or ? 'ରାଶି ଭାବ' : 'Whole Sign'}</th>
                    <th className="py-2 px-3 font-semibold">{or ? 'ଚଳିତ ଭାବ' : 'Chalit House'}</th>
                    <th className="py-2 px-3 font-semibold">{or ? 'ସ୍ଥିତି' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {chalitReport.placements.map((p) => (
                    <tr key={p.id} className={p.shifted ? 'bg-amber-50/50' : ''}>
                      <td className="py-1.5 px-3 font-medium text-slate-900">
                        {or ? BODY_LABELS[p.id].or : BODY_LABELS[p.id].en}
                      </td>
                      <td className="py-1.5 px-3 font-data text-slate-600">{d(p.wholeSignHouse)}</td>
                      <td className="py-1.5 px-3 font-data font-semibold text-slate-900">{d(p.chalitHouse)}</td>
                      <td className="py-1.5 px-3">
                        {p.shifted ? (
                          <span className="font-semibold text-[#C2410C]">
                            {or ? 'ସ୍ଥାନାନ୍ତରିତ' : 'Shifted'}
                          </span>
                        ) : (
                          <span className="text-slate-400">{or ? 'ସମାନ' : 'Same'}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Sphuta Drishti / Planetary Aspects */}
      {report && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900 font-display-odia">
            {or ? 'ଗ୍ରହ ଦୃଷ୍ଟି ଓ ସ୍ପଷ୍ଟ ବିରୂପ (BPHS)' : 'Planetary Aspects & Sphuta Drishti (Virupa)'}
          </h2>
          <div className="overflow-x-auto bg-white border border-slate-200 rounded-md">
            <table className="w-full text-xs text-left border-collapse min-w-[540px]">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2 px-3 font-semibold">{or ? 'ଦୃଷ୍ଟିଦାତା' : 'From'}</th>
                  <th className="py-2 px-3 font-semibold">{or ? 'ଦୃଷ୍ଟିପ୍ରାପ୍ତ' : 'To'}</th>
                  <th className="py-2 px-3 font-semibold">{or ? 'ଭାବ ଅନ୍ତର' : 'House Diff'}</th>
                  <th className="py-2 px-3 font-semibold">{or ? 'ପରାଶରୀ ପୂର୍ଣ୍ଣ' : 'Full Aspect'}</th>
                  <th className="py-2 px-3 font-semibold text-right">{or ? 'ବିରୂପ (୦–୬୦)' : 'Virupa (0–60)'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.aspects.map((a, i) => (
                  <tr key={`${a.from}-${a.to}-${i}`} className="hover:bg-slate-50/70">
                    <td className="py-1.5 px-3 font-medium text-slate-900">
                      {or ? BODY_LABELS[a.from].or : BODY_LABELS[a.from].en}
                    </td>
                    <td className="py-1.5 px-3 text-slate-700">
                      {or ? BODY_LABELS[a.to].or : BODY_LABELS[a.to].en}
                    </td>
                    <td className="py-1.5 px-3 font-data text-slate-600">{d(a.houseDiff)}</td>
                    <td className="py-1.5 px-3">
                      {a.isFullParashari ? (
                        <span className="font-semibold text-[#1E3A8A]">{or ? 'ପୂର୍ଣ୍ଣ ଦୃଷ୍ଟି' : 'Full'}</span>
                      ) : (
                        <span className="text-slate-500">{or ? 'ଆଂଶିକ' : 'Partial'}</span>
                      )}
                    </td>
                    <td className="py-1.5 px-3 text-right font-data font-medium text-slate-900">
                      {d(a.virupa.toFixed(1))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
