import React, { useMemo } from 'react';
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

interface ChamberGeometry {
  rashiIndex: number; // 0 = Mesha .. 11 = Meena
  kind: 'rect' | 'tri';
  points: string;
  labelX: number;
  labelY: number;
  labelAnchor: 'start' | 'middle' | 'end';
  houseX: number;
  houseY: number;
  lagnaBadgeX: number;
  lagnaBadgeY: number;
  contentX: number;
  contentY: number;
  maxCols: number;
  colSpacing: number;
  rowSpacing: number;
}

/**
 * Exact Purba Bharatiya (Eastern Indian / Odia / Bengali) 3x3 fixed-sign geometry.
 * ViewBox: 0 0 600 600
 * Mesha (0) fixed at top-center, progressing strictly counter-clockwise.
 */
const CHAMBERS: ReadonlyArray<ChamberGeometry> = [
  // 0: Mesha (top-center square)
  {
    rashiIndex: 0,
    kind: 'rect',
    points: '200,0 400,0 400,200 200,200',
    labelX: 300,
    labelY: 26,
    labelAnchor: 'middle',
    houseX: 218,
    houseY: 24,
    lagnaBadgeX: 382,
    lagnaBadgeY: 24,
    contentX: 300,
    contentY: 108,
    maxCols: 2,
    colSpacing: 84,
    rowSpacing: 26,
  },
  // 1: Vrisha (top-left, upper-right triangle)
  {
    rashiIndex: 1,
    kind: 'tri',
    points: '0,0 200,0 200,200',
    labelX: 146,
    labelY: 24,
    labelAnchor: 'middle',
    houseX: 184,
    houseY: 158,
    lagnaBadgeX: 184,
    lagnaBadgeY: 24,
    contentX: 138,
    contentY: 74,
    maxCols: 2,
    colSpacing: 58,
    rowSpacing: 21,
  },
  // 2: Mithuna (top-left, lower-left triangle)
  {
    rashiIndex: 2,
    kind: 'tri',
    points: '0,0 200,200 0,200',
    labelX: 54,
    labelY: 186,
    labelAnchor: 'middle',
    houseX: 18,
    houseY: 44,
    lagnaBadgeX: 18,
    lagnaBadgeY: 186,
    contentX: 60,
    contentY: 126,
    maxCols: 2,
    colSpacing: 56,
    rowSpacing: 21,
  },
  // 3: Karkata (middle-left square)
  {
    rashiIndex: 3,
    kind: 'rect',
    points: '0,200 200,200 200,400 0,400',
    labelX: 100,
    labelY: 226,
    labelAnchor: 'middle',
    houseX: 18,
    houseY: 224,
    lagnaBadgeX: 182,
    lagnaBadgeY: 224,
    contentX: 100,
    contentY: 308,
    maxCols: 2,
    colSpacing: 84,
    rowSpacing: 26,
  },
  // 4: Simha (bottom-left, upper-left triangle)
  {
    rashiIndex: 4,
    kind: 'tri',
    points: '0,400 200,400 0,600',
    labelX: 54,
    labelY: 422,
    labelAnchor: 'middle',
    houseX: 18,
    houseY: 566,
    lagnaBadgeX: 18,
    lagnaBadgeY: 422,
    contentX: 60,
    contentY: 478,
    maxCols: 2,
    colSpacing: 56,
    rowSpacing: 21,
  },
  // 5: Kanya (bottom-left, lower-right triangle)
  {
    rashiIndex: 5,
    kind: 'tri',
    points: '200,400 200,600 0,600',
    labelX: 146,
    labelY: 586,
    labelAnchor: 'middle',
    houseX: 184,
    houseY: 444,
    lagnaBadgeX: 184,
    lagnaBadgeY: 586,
    contentX: 138,
    contentY: 530,
    maxCols: 2,
    colSpacing: 58,
    rowSpacing: 21,
  },
  // 6: Tula (bottom-center square)
  {
    rashiIndex: 6,
    kind: 'rect',
    points: '200,400 400,400 400,600 200,600',
    labelX: 300,
    labelY: 426,
    labelAnchor: 'middle',
    houseX: 218,
    houseY: 424,
    lagnaBadgeX: 382,
    lagnaBadgeY: 424,
    contentX: 300,
    contentY: 508,
    maxCols: 2,
    colSpacing: 84,
    rowSpacing: 26,
  },
  // 7: Vrischika (bottom-right, lower-left triangle)
  {
    rashiIndex: 7,
    kind: 'tri',
    points: '400,400 600,600 400,600',
    labelX: 454,
    labelY: 586,
    labelAnchor: 'middle',
    houseX: 416,
    houseY: 444,
    lagnaBadgeX: 416,
    lagnaBadgeY: 586,
    contentX: 462,
    contentY: 530,
    maxCols: 2,
    colSpacing: 58,
    rowSpacing: 21,
  },
  // 8: Dhanu (bottom-right, upper-right triangle)
  {
    rashiIndex: 8,
    kind: 'tri',
    points: '400,400 600,400 600,600',
    labelX: 546,
    labelY: 422,
    labelAnchor: 'middle',
    houseX: 582,
    houseY: 566,
    lagnaBadgeX: 582,
    lagnaBadgeY: 422,
    contentX: 540,
    contentY: 478,
    maxCols: 2,
    colSpacing: 56,
    rowSpacing: 21,
  },
  // 9: Makara (middle-right square)
  {
    rashiIndex: 9,
    kind: 'rect',
    points: '400,200 600,200 600,400 400,400',
    labelX: 500,
    labelY: 226,
    labelAnchor: 'middle',
    houseX: 418,
    houseY: 224,
    lagnaBadgeX: 582,
    lagnaBadgeY: 224,
    contentX: 500,
    contentY: 308,
    maxCols: 2,
    colSpacing: 84,
    rowSpacing: 26,
  },
  // 10: Kumbha (top-right, lower-right triangle)
  {
    rashiIndex: 10,
    kind: 'tri',
    points: '600,0 600,200 400,200',
    labelX: 546,
    labelY: 186,
    labelAnchor: 'middle',
    houseX: 582,
    houseY: 44,
    lagnaBadgeX: 582,
    lagnaBadgeY: 186,
    contentX: 540,
    contentY: 126,
    maxCols: 2,
    colSpacing: 56,
    rowSpacing: 21,
  },
  // 11: Meena (top-right, upper-left triangle)
  {
    rashiIndex: 11,
    kind: 'tri',
    points: '400,0 600,0 400,200',
    labelX: 454,
    labelY: 24,
    labelAnchor: 'middle',
    houseX: 416,
    houseY: 158,
    lagnaBadgeX: 416,
    lagnaBadgeY: 24,
    contentX: 462,
    contentY: 74,
    maxCols: 2,
    colSpacing: 58,
    rowSpacing: 21,
  },
];

interface PurbaBharatiyaChartProps {
  chart: ChartResponse;
  lang: Language;
  useOdiaDigits: boolean;
  showHouseNumbers: boolean;
  nodeMode: NodeDisplayMode;
  selectedBodyId: BodyId | null;
  onSelectBody: (id: BodyId | null) => void;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

export function PurbaBharatiyaChart({
  chart,
  lang,
  useOdiaDigits,
  showHouseNumbers,
  nodeMode,
  selectedBodyId,
  onSelectBody,
  svgRef,
}: PurbaBharatiyaChartProps) {
  const t = UI_TEXT[lang];
  const d = (val: string | number) => localizeDigits(val, useOdiaDigits);

  const visibleBodies = useMemo<BodyPosition[]>(() => {
    const items: BodyPosition[] = [chart.lagna, ...chart.bodies];
    if (chart.nodes) {
      if (nodeMode === 'mean' || nodeMode === 'both') {
        items.push(chart.nodes.mean.rahu, chart.nodes.mean.ketu);
      }
      if (nodeMode === 'true' || nodeMode === 'both') {
        items.push(chart.nodes.true.rahu, chart.nodes.true.ketu);
      }
    }
    return items;
  }, [chart, nodeMode]);

  const byRashi = useMemo(() => {
    const groups: BodyPosition[][] = Array.from({ length: 12 }, () => []);
    for (const body of visibleBodies) {
      groups[body.rashiIndex].push(body);
    }
    return groups;
  }, [visibleBodies]);

  const selectedBody = useMemo(
    () => visibleBodies.find((b) => b.id === selectedBodyId) ?? null,
    [visibleBodies, selectedBodyId]
  );

  const moonBody = useMemo(
    () => chart.bodies.find((b) => b.id === 'moon') ?? null,
    [chart.bodies]
  );

  const moonCenterText = moonBody
    ? d(`${moonBody.nakshatraIndex + 1}/${moonBody.rashiIndex + 1}`)
    : '';

  const lagnaRashiIndex = chart.lagna.rashiIndex;
  const lagnaRashiName =
    lang === 'or' ? RASHIS[lagnaRashiIndex].or : RASHIS[lagnaRashiIndex].en.split(' ')[0];

  const getBodyFill = (body: BodyPosition, isSelected: boolean): string => {
    if (isSelected) return '#FFFFFF';
    if (body.category === 'ascendant') return '#C2410C';
    if (body.nodeKind === 'true') return '#1E3A8A';
    if (body.nodeKind === 'mean') return '#334155';
    return '#0F172A';
  };

  return (
    <div className="relative flex flex-col items-center w-full">
      <div className="w-full max-w-[600px] aspect-square bg-white border border-slate-300 rounded-md overflow-hidden">
        <svg
          ref={svgRef}
          viewBox="0 0 600 600"
          className="w-full h-full select-none"
          role="img"
          aria-label={`${t.chartCenterTitle} — ${lagnaRashiName}`}
          style={{
            fontFamily:
              "'Noto Sans Oriya', 'Plus Jakarta Sans', system-ui, sans-serif",
          }}
          onClick={() => onSelectBody(null)}
        >
          <defs>
            {CHAMBERS.map((ch) => (
              <clipPath key={ch.rashiIndex} id={`chamber-clip-${ch.rashiIndex}`}>
                <polygon points={ch.points} />
              </clipPath>
            ))}
          </defs>

          {/* Outer pristine background */}
          <rect x="0" y="0" width="600" height="600" fill="#FFFFFF" />

          {/* 12 Fixed-Sign Chambers */}
          {CHAMBERS.map((ch) => {
            const isLagna = ch.rashiIndex === lagnaRashiIndex;
            const houseNum = ((ch.rashiIndex - lagnaRashiIndex + 12) % 12) + 1;
            const rashi = RASHIS[ch.rashiIndex];
            const rashiText = lang === 'or' ? rashi.or : rashi.shortEn;
            const occupants = byRashi[ch.rashiIndex];

            // Compute compact grid placement inside chamber
            const count = occupants.length;
            const cols =
              count <= 2
                ? 1
                : ch.kind === 'rect'
                  ? count <= 4
                    ? 2
                    : 2
                  : 2;
            const rows = Math.ceil(count / cols);
            const rowStep =
              ch.kind === 'tri' && rows >= 3
                ? 18
                : ch.rowSpacing;
            const colStep =
              ch.kind === 'tri' && cols === 2
                ? 54
                : ch.colSpacing;

            return (
              <g key={ch.rashiIndex}>
                {/* Chamber surface */}
                <polygon
                  points={ch.points}
                  fill={isLagna ? '#FFF7ED' : ch.kind === 'tri' ? '#F8FAFC' : '#FFFFFF'}
                  stroke="#94A3B8"
                  strokeWidth="1.25"
                  strokeLinejoin="round"
                />

                {/* Clipped labels & planetary entries */}
                <g clipPath={`url(#chamber-clip-${ch.rashiIndex})`}>
                  {/* Rashi label */}
                  <text
                    x={ch.labelX}
                    y={ch.labelY}
                    textAnchor={ch.labelAnchor}
                    fontSize={ch.kind === 'rect' ? 12.5 : 11}
                    fontWeight="600"
                    fill={isLagna ? '#9A3412' : '#475569'}
                  >
                    {rashiText}
                  </text>

                  {/* Optional house number relative to Lagna */}
                  {showHouseNumbers && (
                    <text
                      x={ch.houseX}
                      y={ch.houseY}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="500"
                      fill="#64748B"
                    >
                      {d(houseNum)}
                    </text>
                  )}

                  {/* Explicit Lagna chamber marker */}
                  {isLagna && (
                    <text
                      x={ch.lagnaBadgeX}
                      y={ch.lagnaBadgeY}
                      textAnchor="middle"
                      fontSize={lang === 'or' ? 10.5 : 9.5}
                      fontWeight="700"
                      fill="#C2410C"
                    >
                      {lang === 'or' ? 'ଲଗ୍ନ' : 'ASC'}
                    </text>
                  )}

                  {/* Planetary occupants */}
                  {occupants.map((body, idx) => {
                    const row = Math.floor(idx / cols);
                    const col = idx % cols;
                    const itemsInRow =
                      row === rows - 1 ? count - row * cols : cols;
                    const xOffset =
                      (col - (itemsInRow - 1) / 2) * colStep;
                    const yOffset =
                      (row - (rows - 1) / 2) * rowStep;

                    const px = ch.contentX + xOffset;
                    const py = ch.contentY + yOffset;
                    const isSelected = selectedBodyId === body.id;
                    const lbl = BODY_LABELS[body.id];
                    const abbr = lang === 'or' ? lbl.abbrOr : lbl.abbrEn;
                    const retroSuffix = body.retrograde
                      ? lang === 'or'
                        ? '(ବ)'
                        : '(R)'
                      : '';
                    const degInt = String(Math.floor(body.degInSign)).padStart(2, '0');
                    const degText = `${d(degInt)}°`;

                    const pillW =
                      ch.kind === 'tri' && cols === 2 ? 52 : ch.kind === 'rect' ? 76 : 68;
                    const pillH = ch.kind === 'tri' ? 18 : 22;

                    return (
                      <g
                        key={body.id}
                        transform={`translate(${px}, ${py})`}
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectBody(isSelected ? null : body.id);
                        }}
                        onMouseEnter={() => onSelectBody(body.id)}
                      >
                        <title>
                          {`${lang === 'or' ? lbl.or : lbl.en} — ${formatDms(body.degInSign)} ${rashiText}`}
                        </title>
                        <rect
                          x={-pillW / 2}
                          y={-pillH / 2}
                          width={pillW}
                          height={pillH}
                          rx="3"
                          fill={
                            isSelected
                              ? body.category === 'ascendant'
                                ? '#C2410C'
                                : body.nodeKind === 'true'
                                  ? '#1E3A8A'
                                  : '#0F172A'
                              : body.category === 'ascendant'
                                ? '#FFEDD5'
                                : body.nodeKind === 'true'
                                  ? '#EFF6FF'
                                  : body.nodeKind === 'mean'
                                    ? '#F1F5F9'
                                    : 'transparent'
                          }
                          stroke={
                            isSelected
                              ? 'none'
                              : body.category === 'ascendant'
                                ? '#FDBA74'
                                : body.nodeKind === 'true'
                                  ? '#BFDBFE'
                                  : body.nodeKind === 'mean'
                                    ? '#CBD5E1'
                                    : 'transparent'
                          }
                          strokeWidth="0.9"
                        />
                        <text
                          x="0"
                          y={ch.kind === 'tri' ? 3.5 : 4}
                          textAnchor="middle"
                          fontSize={ch.kind === 'tri' ? (cols === 2 ? 10 : 11) : 12}
                          fontWeight={body.category === 'ascendant' ? '700' : '600'}
                          fill={getBodyFill(body, isSelected)}
                        >
                          {`${abbr}${retroSuffix} ${degText}`}
                        </text>
                      </g>
                    );
                  })}
                </g>
              </g>
            );
          })}

          {/* Crisp Outer Frame & Inner 3x3 Dividers */}
          <rect
            x="1"
            y="1"
            width="598"
            height="598"
            fill="none"
            stroke="#0F172A"
            strokeWidth="2"
          />
          <line x1="200" y1="0" x2="200" y2="600" stroke="#334155" strokeWidth="1.5" />
          <line x1="400" y1="0" x2="400" y2="600" stroke="#334155" strokeWidth="1.5" />
          <line x1="0" y1="200" x2="600" y2="200" stroke="#334155" strokeWidth="1.5" />
          <line x1="0" y1="400" x2="600" y2="400" stroke="#334155" strokeWidth="1.5" />

          {/* Center Summary Square: Moon Nakshatra / Moon Rashi (x/y) only */}
          <rect
            x="201"
            y="201"
            width="198"
            height="198"
            fill="#FFFFFF"
            stroke="#334155"
            strokeWidth="1"
          />

          <text
            x="300"
            y="300"
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="44"
            fontWeight="700"
            fill="#0F172A"
            style={{
              fontFamily: useOdiaDigits
                ? "'Noto Sans Oriya', system-ui, sans-serif"
                : "'IBM Plex Mono', 'Plus Jakarta Sans', system-ui, sans-serif",
            }}
          >
            {moonCenterText}
          </text>
        </svg>
      </div>

      {/* Interactive Inspector Strip below chart */}
      <div className="w-full max-w-[600px] mt-3 min-h-[76px] border border-slate-200 bg-white rounded-md px-4 py-3 flex flex-col justify-center">
        {selectedBody ? (
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  {lang === 'or'
                    ? BODY_LABELS[selectedBody.id].or
                    : BODY_LABELS[selectedBody.id].en}
                </span>
                <span className="text-xs text-slate-500">
                  ·{' '}
                  {selectedBody.retrograde ? t.retroWord : t.directWord}
                </span>
                {selectedBody.nodeKind && (
                  <span className="text-xs text-slate-500">
                    ·{' '}
                    {selectedBody.nodeKind === 'true' ? t.nodeTrue : t.nodeMean}
                  </span>
                )}
              </div>
              <div className="mt-1 text-xs text-slate-600 flex flex-wrap gap-x-3 gap-y-1 font-data">
                <span>
                  {lang === 'or'
                    ? RASHIS[selectedBody.rashiIndex].or
                    : RASHIS[selectedBody.rashiIndex].en}{' '}
                  {d(formatDms(selectedBody.degInSign))}
                </span>
                <span className="text-slate-300">·</span>
                <span>
                  {t.colHouse}: {d(selectedBody.houseFromLagna)}
                </span>
                <span className="text-slate-300">·</span>
                <span>
                  {lang === 'or'
                    ? NAKSHATRAS[selectedBody.nakshatraIndex].or
                    : NAKSHATRAS[selectedBody.nakshatraIndex].en}{' '}
                  ({d(selectedBody.pada)})
                </span>
              </div>
            </div>
            <div className="text-right text-xs text-slate-500 font-data">
              <div>
                {t.colTropical}: {d(formatDms(selectedBody.tropicalLon))}
              </div>
              <div>
                {t.colSidereal}: {d(formatDms(selectedBody.siderealLon))}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 font-sans">
                {lang === 'or'
                  ? SOURCE_LABELS[selectedBody.source].or
                  : SOURCE_LABELS[selectedBody.source].en}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>{t.tooltipHint}</span>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="text-[#C2410C] font-medium">{t.lagnaLabel}</span>
              <span className="text-[#334155] font-medium">{t.legendMean}</span>
              <span className="text-[#1E3A8A] font-medium">{t.legendTrue}</span>
              <span className="text-slate-600">{t.legendRetro}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
