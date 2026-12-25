import {
  formatDms,
  localizeDigits,
  signedDeltaDeg,
  type BodyPosition,
  type ChartResponse,
} from '../shared/astronomy.ts';
import { BODY_LABELS, RASHIS, UI_TEXT, type Language } from '../shared/i18n.ts';

interface ComparisonPanelProps {
  jplChart: ChartResponse;
  swissChart: ChartResponse;
  lang: Language;
  useOdiaDigits: boolean;
}

function flattenBodies(chart: ChartResponse): BodyPosition[] {
  const list: BodyPosition[] = [chart.lagna, ...chart.bodies];
  if (chart.nodes) {
    list.push(
      chart.nodes.mean.rahu,
      chart.nodes.mean.ketu,
      chart.nodes.true.rahu,
      chart.nodes.true.ketu
    );
  }
  return list;
}

export function ComparisonPanel({
  jplChart,
  swissChart,
  lang,
  useOdiaDigits,
}: ComparisonPanelProps) {
  const t = UI_TEXT[lang];
  const d = (val: string | number) => localizeDigits(val, useOdiaDigits);

  const jplRows = flattenBodies(jplChart);
  const swissMap = new Map(flattenBodies(swissChart).map((b) => [b.id, b]));

  const ayanDeltaArcsec =
    signedDeltaDeg(jplChart.ayanamsaTotalDeg, swissChart.ayanamsaTotalDeg) * 3600;

  return (
    <section className="w-full space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 font-display-odia">
            {t.compareTitle}
          </h2>
          <p className="text-sm text-slate-500 mt-1">{t.compareSubtitle}</p>
        </div>

        <div className="text-xs font-data text-slate-600">
          <span className="font-sans text-slate-500">{t.lblAyanamsa} Δ: </span>
          <span className="font-semibold text-slate-900">
            {d(`${ayanDeltaArcsec >= 0 ? '+' : ''}${ayanDeltaArcsec.toFixed(2)}″`)}
          </span>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs sm:text-[13px] font-semibold text-slate-600">
                <th className="py-3 px-4 whitespace-nowrap">{t.colPlanet}</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">{t.compareJplCol}</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">{t.compareSwissCol}</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">{t.compareDiffCol}</th>
                <th className="py-3 px-3 whitespace-nowrap">{t.colRashi}</th>
                <th className="py-3 px-4 text-center whitespace-nowrap">{t.compareParityCol}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px] sm:text-sm">
              {jplRows.map((jRow) => {
                const sRow = swissMap.get(jRow.id);
                if (!sRow) return null;
                const diffDeg = signedDeltaDeg(jRow.siderealLon, sRow.siderealLon);
                const diffArcsec = diffDeg * 3600;
                const absArcsec = Math.abs(diffArcsec);
                const diffText =
                  absArcsec >= 120
                    ? `${diffDeg >= 0 ? '+' : ''}${(diffDeg * 60).toFixed(2)}′`
                    : `${diffArcsec >= 0 ? '+' : ''}${diffArcsec.toFixed(2)}″`;
                const exactParity =
                  jRow.rashiIndex === sRow.rashiIndex &&
                  jRow.nakshatraIndex === sRow.nakshatraIndex;
                const lbl = BODY_LABELS[jRow.id];
                const rashi = RASHIS[sRow.rashiIndex];

                return (
                  <tr key={jRow.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-medium whitespace-nowrap">
                      <span
                        className={
                          jRow.category === 'ascendant'
                            ? 'text-[#C2410C] font-semibold'
                            : jRow.nodeKind === 'true'
                              ? 'text-[#1E3A8A]'
                              : 'text-slate-900'
                        }
                      >
                        {lang === 'or' ? lbl.or : lbl.en}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-data text-[13px] sm:text-sm text-slate-700 whitespace-nowrap">
                      {d(formatDms(jRow.siderealLon))}
                    </td>
                    <td className="py-3 px-3 text-right font-data text-[13px] sm:text-sm font-medium text-slate-900 whitespace-nowrap">
                      {d(formatDms(sRow.siderealLon))}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-data text-[13px] sm:text-sm font-semibold whitespace-nowrap ${
                        absArcsec > 30 ? 'text-amber-700' : 'text-emerald-700'
                      }`}
                    >
                      {d(diffText)}
                    </td>
                    <td className="py-3 px-3 text-[13px] sm:text-sm text-slate-700 whitespace-nowrap">
                      {lang === 'or' ? rashi.or : rashi.en}
                    </td>
                    <td className="py-3 px-4 text-center text-xs sm:text-[13px] font-medium whitespace-nowrap">
                      <span
                        className={
                          exactParity ? 'text-emerald-700' : 'text-amber-700'
                        }
                      >
                        {exactParity ? t.compareMatch : t.compareDiffer}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
