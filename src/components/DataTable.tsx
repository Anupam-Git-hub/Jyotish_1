import { useMemo } from 'react';
import {
  formatDms,
  localizeDigits,
  type BodyId,
  type BodyPosition,
  type ChartResponse,
  type NodeDisplayMode,
} from '../shared/astronomy.ts';
import {
  BODY_LABELS,
  NAKSHATRAS,
  RASHIS,
  SOURCE_LABELS,
  UI_TEXT,
  type Language,
} from '../shared/i18n.ts';

interface DataTableProps {
  chart: ChartResponse;
  lang: Language;
  useOdiaDigits: boolean;
  nodeMode: NodeDisplayMode;
  selectedBodyId: BodyId | null;
  onSelectBody: (id: BodyId | null) => void;
}

export function DataTable({
  chart,
  lang,
  useOdiaDigits,
  nodeMode,
  selectedBodyId,
  onSelectBody,
}: DataTableProps) {
  const t = UI_TEXT[lang];
  const d = (val: string | number) => localizeDigits(val, useOdiaDigits);

  const rows = useMemo<BodyPosition[]>(() => {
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
  }, [chart]);

  return (
    <section id="positions" className="w-full">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 font-display-odia">
            {t.tableTitle}
          </h2>
          <p className="text-sm text-slate-500 mt-1">{t.tableSubtitle}</p>
        </div>

        {chart.nodes && (
          <div className="text-xs text-slate-600 flex items-center gap-2 font-data">
            <span className="font-sans text-slate-500">{t.nodeDeltaLabel}:</span>
            <span className="font-semibold text-[#1E3A8A]">
              {d(
                `${chart.nodes.deltaRahuArcmin >= 0 ? '+' : ''}${chart.nodes.deltaRahuArcmin.toFixed(2)}′`
              )}
            </span>
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs sm:text-[13px] font-semibold text-slate-600">
                <th className="py-3 px-4 whitespace-nowrap">{t.colPlanet}</th>
                <th className="py-3 px-3 whitespace-nowrap">{t.colRashi}</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">{t.colDegInSign}</th>
                <th className="py-3 px-3 text-center whitespace-nowrap">{t.colHouse}</th>
                <th className="py-3 px-3 whitespace-nowrap">{t.colNakshatra}</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">{t.colMotion}</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">{t.colTropical}</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">{t.colSidereal}</th>
                <th className="py-3 px-4 whitespace-nowrap">{t.colSource}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px] sm:text-sm">
              {rows.map((row) => {
                const isSelected = selectedBodyId === row.id;
                const isNodeHiddenInChart =
                  row.category === 'node' &&
                  ((nodeMode === 'mean' && row.nodeKind === 'true') ||
                    (nodeMode === 'true' && row.nodeKind === 'mean'));
                const lbl = BODY_LABELS[row.id];
                const rashi = RASHIS[row.rashiIndex];
                const nak = NAKSHATRAS[row.nakshatraIndex];
                const src = SOURCE_LABELS[row.source];

                return (
                  <tr
                    key={row.id}
                    onClick={() => onSelectBody(isSelected ? null : row.id)}
                    onMouseEnter={() => onSelectBody(row.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-orange-50'
                        : row.category === 'ascendant'
                          ? 'bg-amber-50/40 hover:bg-orange-50/70'
                          : isNodeHiddenInChart
                            ? 'bg-slate-50/50 text-slate-500 hover:bg-slate-100/70'
                            : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-3 px-4 font-medium whitespace-nowrap">
                      <span
                        className={
                          row.category === 'ascendant'
                            ? 'text-[#C2410C] font-semibold'
                            : row.nodeKind === 'true'
                              ? 'text-[#1E3A8A]'
                              : 'text-slate-900'
                        }
                      >
                        {lang === 'or' ? lbl.or : lbl.en}
                      </span>
                      {row.retrograde && (
                        <span className="ml-1.5 text-xs sm:text-[13px] text-slate-500 font-normal">
                          ({t.retroWord})
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                      {lang === 'or' ? rashi.or : rashi.en}
                    </td>
                    <td className="py-3 px-3 text-right font-data text-[13px] sm:text-sm text-slate-800 whitespace-nowrap">
                      {d(formatDms(row.degInSign))}
                    </td>
                    <td className="py-3 px-3 text-center font-data text-[13px] sm:text-sm font-semibold text-slate-800">
                      {d(row.houseFromLagna)}
                    </td>
                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                      {lang === 'or' ? nak.or : nak.en} ({d(row.pada)})
                    </td>
                    <td className="py-3 px-3 text-right font-data text-[13px] sm:text-sm text-slate-600 whitespace-nowrap">
                      {row.speedDegPerDay === null
                        ? '—'
                        : d(
                            `${row.speedDegPerDay >= 0 ? '+' : ''}${row.speedDegPerDay.toFixed(4)}`
                          )}
                    </td>
                    <td className="py-3 px-3 text-right font-data text-[13px] sm:text-sm text-slate-600 whitespace-nowrap">
                      {d(formatDms(row.tropicalLon))}
                    </td>
                    <td className="py-3 px-3 text-right font-data text-[13px] sm:text-sm font-medium text-slate-900 whitespace-nowrap">
                      {d(formatDms(row.siderealLon))}
                    </td>
                    <td
                      className={`py-3 px-4 text-xs sm:text-[13px] whitespace-nowrap ${
                        row.source === 'fallback-offline'
                          ? 'text-amber-700 font-medium'
                          : 'text-slate-500'
                      }`}
                    >
                      {lang === 'or' ? src.or : src.en}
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
