import { Fragment, useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, Loader2 } from 'lucide-react';
import { localizeDigits, type ChartResponse } from '../shared/astronomy.ts';
import { BODY_LABELS, RASHIS, type Language } from '../shared/i18n.ts';
import {
  CLASSICAL_ORDER,
  computeStrengthsReport,
  type StrengthsReport,
} from '../shared/strengths.ts';
import type { ClassicalGrahaId } from '../shared/yogas.ts';

interface Props {
  chart: ChartResponse | null;
  lang: Language;
  useOdiaDigits: boolean;
}

export function StrengthsAndAVView({ chart, lang, useOdiaDigits }: Props) {
  const [report, setReport] = useState<StrengthsReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [expandedPlanet, setExpandedPlanet] = useState<ClassicalGrahaId | null>(null);
  const [selectedBav, setSelectedBav] = useState<ClassicalGrahaId | 'sav' | 'shodhana'>('sav');

  const d = (v: string | number) => localizeDigits(v, useOdiaDigits);
  const or = lang === 'or';

  useEffect(() => {
    if (!chart) return;
    let alive = true;
    setLoading(true);
    computeStrengthsReport(chart)
      .then((r) => {
        if (alive) setReport(r);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [chart]);

  if (!chart) {
    return (
      <div className="bg-white border border-slate-200 rounded-md p-8 text-center text-sm text-slate-500">
        {or ? 'ପ୍ରଥମେ ଲଗ୍ନ ଚକ୍ର ଗଣନା କରନ୍ତୁ।' : 'Generate a chart first to inspect Shadbala & Ashtakavarga.'}
      </div>
    );
  }

  const activeAvArray =
    !report
      ? []
      : selectedBav === 'sav'
        ? report.ashtakavarga.sav
        : selectedBav === 'shodhana'
          ? report.ashtakavarga.shodhanaSav
          : report.ashtakavarga.bav[selectedBav];

  const activeAvMax = selectedBav === 'sav' ? 54 : selectedBav === 'shodhana' ? 40 : 8;

  return (
    <div className="space-y-8">
      <section className="border-b border-slate-200 pb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {or ? 'ଷଡ଼ବଳ · ଭାବବଳ · ଅଷ୍ଟକବର୍ଗ (୩୩୭ ବିନ୍ଦୁ) · ବିଂଶୋପକ · ଜୈମିନୀ' : 'Shadbala · Bhavabala · Ashtakavarga (337 bindus) · Vimshopaka · Jaimini'}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 font-display-odia">
            {or ? 'ଗ୍ରହ ବଳ ଓ ଅଷ୍ଟକବର୍ଗ ବିଶ୍ଳେଷଣ' : 'Strengths, Ashtakavarga & Jaimini'}
          </h1>
        </div>
        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-[#C2410C]" />
            <span>{or ? 'ଗଣନା ଚାଲିଛି...' : 'Computing...'}</span>
          </div>
        )}
      </section>

      {/* Shadbala Visual Bars + Expandable 6-Component Table */}
      {report && (
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 font-display-odia">
              {or ? 'ଷଡ଼ବଳ (ରୂପ / ଷଷ୍ଠ୍ୟଂଶ) ଓ ଇଷ୍ଟ-କଷ୍ଟ ଫଳ' : 'Shadbala (Rupas vs Required) & Ishta/Kashta'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {or
                ? 'ଯେକୌଣସି ଗ୍ରହ ଉପରେ କ୍ଲିକ୍ କରି ସ୍ଥାନ, ଦିଗ୍, କାଳ, ଚେଷ୍ଟା, ନୈସର୍ଗିକ ଓ ଦୃକ୍ ବଳ ଦେଖନ୍ତୁ।'
                : 'Select any planet row to expand its exact Sthana, Dig, Kala, Chesta, Naisargika, and Drik components.'}
            </p>
          </div>

          <div className="overflow-x-auto bg-white border border-slate-200 rounded-md">
            <table className="w-full text-xs text-left border-collapse min-w-[700px]">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">{or ? 'ଗ୍ରହ' : 'Planet'}</th>
                  <th className="py-2.5 px-3 font-semibold w-[220px]">{or ? 'ବଳ ତୁଳନା' : 'Strength Bar'}</th>
                  <th className="py-2.5 px-3 font-semibold text-right">{or ? 'ମୋଟ ରୂପ' : 'Total Rupa'}</th>
                  <th className="py-2.5 px-3 font-semibold text-right">{or ? 'ଆବଶ୍ୟକ' : 'Req.'}</th>
                  <th className="py-2.5 px-3 font-semibold text-right">{or ? 'ଅନୁପାତ' : 'Ratio'}</th>
                  <th className="py-2.5 px-3 font-semibold text-right">{or ? 'ଇଷ୍ଟ / କଷ୍ଟ' : 'Ishta / Kashta'}</th>
                  <th className="py-2.5 px-3 font-semibold">{or ? 'ସ୍ଥିତି' : 'Result'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.shadbala.map((s) => {
                  const isOpen = expandedPlanet === s.id;
                  const pct = Math.min(100, (s.totalRupa / 10) * 100);
                  const reqPct = Math.min(100, (s.requiredRupa / 10) * 100);
                  return (
                    <Fragment key={s.id}>
                      <tr
                        onClick={() => setExpandedPlanet(isOpen ? null : s.id)}
                        className="hover:bg-slate-50/80 cursor-pointer"
                      >
                        <td className="py-2.5 px-3 font-medium text-slate-900 whitespace-nowrap flex items-center gap-1.5">
                          {isOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
                          <span>{or ? BODY_LABELS[s.id].or : BODY_LABELS[s.id].en}</span>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="relative h-2.5 w-full bg-slate-100 rounded-sm overflow-hidden">
                            <div
                              className={`h-full rounded-sm ${s.strong ? 'bg-[#C2410C]' : 'bg-slate-400'}`}
                              style={{ width: `${pct}%` }}
                            />
                            <div
                              className="absolute top-0 bottom-0 w-px bg-slate-900/70"
                              style={{ left: `${reqPct}%` }}
                              title={`Required: ${s.requiredRupa}`}
                            />
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-data font-semibold text-slate-900">
                          {d(s.totalRupa.toFixed(2))}
                        </td>
                        <td className="py-2.5 px-3 text-right font-data text-slate-500">
                          {d(s.requiredRupa.toFixed(1))}
                        </td>
                        <td className="py-2.5 px-3 text-right font-data text-slate-700">
                          {d(`${s.ratio.toFixed(2)}x`)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-data text-slate-600">
                          {d(s.ishtaPhala.toFixed(1))} / {d(s.kashtaPhala.toFixed(1))}
                        </td>
                        <td className="py-2.5 px-3">
                          {s.strong ? (
                            <span className="font-semibold text-emerald-700">{or ? 'ବଳବାନ୍' : 'Strong'}</span>
                          ) : (
                            <span className="font-medium text-amber-700">{or ? 'ମଧ୍ୟମ' : 'Below Min'}</span>
                          )}
                        </td>
                      </tr>
                      {isOpen && (
                        <tr key={`${s.id}-detail`} className="bg-slate-50/70">
                          <td colSpan={7} className="px-6 py-3">
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4 text-[11px] font-data">
                              <div>
                                <div className="text-slate-500 font-sans">{or ? 'ସ୍ଥାନ ବଳ' : 'Sthana'}</div>
                                <div className="font-semibold text-slate-900 mt-0.5">{d(s.sthana.toFixed(1))}</div>
                              </div>
                              <div>
                                <div className="text-slate-500 font-sans">{or ? 'ଦିଗ୍ ବଳ' : 'Dig'}</div>
                                <div className="font-semibold text-slate-900 mt-0.5">{d(s.dig.toFixed(1))}</div>
                              </div>
                              <div>
                                <div className="text-slate-500 font-sans">{or ? 'କାଳ ବଳ' : 'Kala'}</div>
                                <div className="font-semibold text-slate-900 mt-0.5">{d(s.kala.toFixed(1))}</div>
                              </div>
                              <div>
                                <div className="text-slate-500 font-sans">{or ? 'ଚେଷ୍ଟା ବଳ' : 'Chesta'}</div>
                                <div className="font-semibold text-slate-900 mt-0.5">{d(s.chesta.toFixed(1))}</div>
                              </div>
                              <div>
                                <div className="text-slate-500 font-sans">{or ? 'ନୈସର୍ଗିକ ବଳ' : 'Naisargika'}</div>
                                <div className="font-semibold text-slate-900 mt-0.5">{d(s.naisargika.toFixed(2))}</div>
                              </div>
                              <div>
                                <div className="text-slate-500 font-sans">{or ? 'ଦୃକ୍ ବଳ' : 'Drik'}</div>
                                <div className="font-semibold text-slate-900 mt-0.5">{d(`${s.drik >= 0 ? '+' : ''}${s.drik.toFixed(1)}`)}</div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Ashtakavarga 337-Bindu Matrix */}
      {report && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 font-display-odia">
                {or ? 'ଅଷ୍ଟକବର୍ଗ (ସର୍ବାଷ୍ଟକବର୍ଗ ଓ ଭିନ୍ନାଷ୍ଟକବର୍ଗ)' : 'Ashtakavarga (Exact 337-Bindu Matrix)'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 font-data">
                {or ? `ମୋଟ ସର୍ବାଷ୍ଟକବର୍ଗ ବିନ୍ଦୁ: ${d(report.ashtakavarga.savTotal)} / ${d(337)}` : `Verified SAV Total: ${report.ashtakavarga.savTotal} / 337`}
                {' · '}
                {or ? '୨୮+ ବିନ୍ଦୁ ଶୁଭ, ୩୦+ ଅତି ଶୁଭ' : '≥28 strong, ≥30 very strong'}
              </p>
            </div>
            <div className="flex flex-wrap gap-1">
              {([
                { id: 'sav', label: or ? 'ସର୍ବାଷ୍ଟକ' : 'SAV (337)' },
                { id: 'shodhana', label: or ? 'ଶୋଧନ' : 'Shodhana' },
                ...CLASSICAL_ORDER.map((id) => ({
                  id,
                  label: or ? BODY_LABELS[id].abbrOr : BODY_LABELS[id].abbrEn,
                })),
              ] as const).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedBav(item.id)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded border transition-colors cursor-pointer ${
                    selectedBav === item.id
                      ? 'bg-[#C2410C] border-[#C2410C] text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-px bg-slate-200 border border-slate-200 rounded-md overflow-hidden">
            {activeAvArray.map((val, signIdx) => {
              const houseFromLagna = ((signIdx - chart.lagna.rashiIndex + 12) % 12) + 1;
              const intensity = val / activeAvMax;
              const tone =
                selectedBav === 'sav'
                  ? val >= 30
                    ? 'bg-emerald-50 text-emerald-900'
                    : val < 25
                      ? 'bg-rose-50/70 text-rose-900'
                      : 'bg-white text-slate-900'
                  : intensity >= 0.65
                    ? 'bg-emerald-50 text-emerald-900'
                    : intensity <= 0.3
                      ? 'bg-slate-50 text-slate-500'
                      : 'bg-white text-slate-900';
              return (
                <div key={signIdx} className={`${tone} p-3 text-center`}>
                  <div className="text-[11px] font-medium text-slate-500">
                    {or ? RASHIS[signIdx].or : RASHIS[signIdx].shortEn}
                  </div>
                  <div className="text-xl font-bold font-data mt-1">{d(val)}</div>
                  <div className="text-[10px] font-data text-slate-400 mt-0.5">
                    {or ? `ଭାବ ${d(houseFromLagna)}` : `H${houseFromLagna}`}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Per-planet BAV total verification strip */}
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs font-data text-slate-600">
            {CLASSICAL_ORDER.map((id) => (
              <span key={id}>
                {or ? BODY_LABELS[id].abbrOr : BODY_LABELS[id].abbrEn}:{' '}
                <span className="font-semibold text-slate-900">{d(report.ashtakavarga.bavTotals[id])}</span>
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Jaimini Karakas + Vimshopaka + Bhavabala */}
      {report && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Jaimini */}
          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-slate-900 font-display-odia">
              {or ? 'ଜୈମିନୀ ଚର କାରକ, ଆରୂଢ଼ ଓ ବାଧକ' : 'Jaimini Karakas, Arudha & Badhaka'}
            </h2>
            <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3 font-semibold">{or ? 'କାରକ' : 'Karaka'}</th>
                    <th className="py-2 px-3 font-semibold">{or ? 'ଗ୍ରହ' : 'Planet'}</th>
                    <th className="py-2 px-3 font-semibold text-right">{or ? 'ଅଂଶ' : 'Deg'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.jaimini.karakas.map((k) => (
                    <tr key={k.code}>
                      <td className="py-2 px-3 text-slate-800">
                        <span className="font-data font-semibold text-[#C2410C] mr-1.5">{k.code}</span>
                        {or ? k.or : k.en}
                      </td>
                      <td className="py-2 px-3 font-medium text-slate-900">
                        {or ? BODY_LABELS[k.planet].or : BODY_LABELS[k.planet].en}
                      </td>
                      <td className="py-2 px-3 text-right font-data text-slate-600">
                        {d(`${k.degInSign.toFixed(2)}°`)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="px-3 py-3 border-t border-slate-200 bg-slate-50/60 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500">{or ? 'କାରକାଂଶ (D-9 AK):' : 'Karakamsha:'}</span>{' '}
                  <span className="font-semibold text-slate-900">
                    {or ? RASHIS[report.jaimini.karakamshaSign].or : RASHIS[report.jaimini.karakamshaSign].shortEn}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">{or ? 'ଆରୂଢ଼ ଲଗ୍ନ (AL):' : 'Arudha Lagna (AL):'}</span>{' '}
                  <span className="font-semibold text-slate-900">
                    {or ? RASHIS[report.jaimini.arudhaLagnaSign].or : RASHIS[report.jaimini.arudhaLagnaSign].shortEn}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">{or ? 'ଉପପଦ ଲଗ୍ନ (UL):' : 'Upapada (UL):'}</span>{' '}
                  <span className="font-semibold text-slate-900">
                    {or ? RASHIS[report.jaimini.upapadaSign].or : RASHIS[report.jaimini.upapadaSign].shortEn}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">{or ? `ବାଧକ (${d(report.jaimini.badhakaHouse)}ମ):` : `Badhaka (H${report.jaimini.badhakaHouse}):`}</span>{' '}
                  <span className="font-semibold text-slate-900">
                    {or ? BODY_LABELS[report.jaimini.badhakaLord].or : BODY_LABELS[report.jaimini.badhakaLord].en}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Vimshopaka & Bhavabala */}
          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-slate-900 font-display-odia">
              {or ? 'ବିଂଶୋପକ ବଳ (୨୦) ଓ ଭାବବଳ' : 'Vimshopaka Bala (Shodashvarga / 20)'}
            </h2>
            <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3 font-semibold">{or ? 'ଗ୍ରହ' : 'Planet'}</th>
                    <th className="py-2 px-3 font-semibold w-[55%]">{or ? 'ଷୋଡ଼ଶବର୍ଗ ବଳ' : 'Score / 20'}</th>
                    <th className="py-2 px-3 font-semibold text-right">{or ? 'ମୂଲ୍ୟ' : 'Points'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.vimshopaka.map((v) => (
                    <tr key={v.id}>
                      <td className="py-2 px-3 font-medium text-slate-900">
                        {or ? BODY_LABELS[v.id].or : BODY_LABELS[v.id].en}
                      </td>
                      <td className="py-2 px-3">
                        <div className="h-2 bg-slate-100 rounded-sm overflow-hidden">
                          <div
                            className="h-full bg-[#1E3A8A] rounded-sm"
                            style={{ width: `${Math.min(100, (v.score / 20) * 100)}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right font-data font-semibold text-slate-900">
                        {d(v.score.toFixed(2))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
