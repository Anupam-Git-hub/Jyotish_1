import React from 'react';
import { localizeDigits } from '../shared/astronomy.ts';
import { RASHIS, type Language } from '../shared/i18n.ts';
import {
  MANUAL_PLANET_LABELS,
  type ManualLagnaChartState,
  type ManualPlanetId,
} from '../shared/profiles.ts';

interface ChamberGeometry {
  rashiIndex: number; // 0 = Mesha .. 11 = Meena
  kind: 'rect' | 'tri';
  points: string;
  cx: number;
  cy: number;
  dirX: 1 | -1 | 0;
  dirY: 1 | -1 | 0;
  labelX: number;
  labelY: number;
  houseX: number;
  houseY: number;
  lagnaBadgeX: number;
  lagnaBadgeY: number;
}

/**
 * Spacious open-frame Purba Bharatiya (Eastern Indian / Odia) geometry
 * specifically tuned for crisp A4 print readability with manual planet entries
 * (no degrees, no retrograde tags, single medium Rahu/Ketu).
 * Inner square spans 228..372 (144x144); outer chambers are 228 deep.
 */
const B1 = 228;
const B2 = 600 - B1; // 372

const CHAMBERS: ReadonlyArray<ChamberGeometry> = [
  // 0: Mesha (top-center tall rect: x 228..372, y 0..228)
  {
    rashiIndex: 0,
    kind: 'rect',
    points: `${B1},0 ${B2},0 ${B2},${B1} ${B1},${B1}`,
    cx: 300,
    cy: 144,
    dirX: 0,
    dirY: 0,
    labelX: 300,
    labelY: 28,
    houseX: B1 + 24,
    houseY: 58,
    lagnaBadgeX: B2 - 28,
    lagnaBadgeY: 58,
  },
  // 1: Vrisha (top-left, upper-right triangle)
  {
    rashiIndex: 1,
    kind: 'tri',
    points: `0,0 ${B1},0 ${B1},${B1}`,
    cx: B1,
    cy: 0,
    dirX: -1,
    dirY: 1,
    labelX: B1 - 100,
    labelY: 26,
    houseX: B1 - 24,
    houseY: B1 - 62,
    lagnaBadgeX: B1 - 36,
    lagnaBadgeY: 26,
  },
  // 2: Mithuna (top-left, lower-left triangle)
  {
    rashiIndex: 2,
    kind: 'tri',
    points: `0,0 ${B1},${B1} 0,${B1}`,
    cx: 0,
    cy: B1,
    dirX: 1,
    dirY: -1,
    labelX: 100,
    labelY: B1 - 26,
    houseX: 24,
    houseY: 62,
    lagnaBadgeX: 36,
    lagnaBadgeY: B1 - 26,
  },
  // 3: Karkata (middle-left wide rect: x 0..228, y 228..372)
  {
    rashiIndex: 3,
    kind: 'rect',
    points: `0,${B1} ${B1},${B1} ${B1},${B2} 0,${B2}`,
    cx: B1 / 2,
    cy: 316,
    dirX: 0,
    dirY: 0,
    labelX: B1 / 2,
    labelY: B1 + 26,
    houseX: 24,
    houseY: B1 + 26,
    lagnaBadgeX: B1 - 34,
    lagnaBadgeY: B1 + 26,
  },
  // 4: Simha (bottom-left, upper-left triangle)
  {
    rashiIndex: 4,
    kind: 'tri',
    points: `0,${B2} ${B1},${B2} 0,600`,
    cx: 0,
    cy: B2,
    dirX: 1,
    dirY: 1,
    labelX: 100,
    labelY: B2 + 26,
    houseX: 24,
    houseY: 600 - 62,
    lagnaBadgeX: 36,
    lagnaBadgeY: B2 + 26,
  },
  // 5: Kanya (bottom-left, lower-right triangle)
  {
    rashiIndex: 5,
    kind: 'tri',
    points: `${B1},${B2} ${B1},600 0,600`,
    cx: B1,
    cy: 600,
    dirX: -1,
    dirY: -1,
    labelX: B1 - 100,
    labelY: 574,
    houseX: B1 - 24,
    houseY: B2 + 62,
    lagnaBadgeX: B1 - 36,
    lagnaBadgeY: 574,
  },
  // 6: Tula (bottom-center tall rect: x 228..372, y 372..600)
  {
    rashiIndex: 6,
    kind: 'rect',
    points: `${B1},${B2} ${B2},${B2} ${B2},600 ${B1},600`,
    cx: 300,
    cy: B2 + 144,
    dirX: 0,
    dirY: 0,
    labelX: 300,
    labelY: B2 + 28,
    houseX: B1 + 24,
    houseY: B2 + 58,
    lagnaBadgeX: B2 - 28,
    lagnaBadgeY: B2 + 58,
  },
  // 7: Vrischika (bottom-right, lower-left triangle)
  {
    rashiIndex: 7,
    kind: 'tri',
    points: `${B2},${B2} 600,600 ${B2},600`,
    cx: B2,
    cy: 600,
    dirX: 1,
    dirY: -1,
    labelX: B2 + 100,
    labelY: 574,
    houseX: B2 + 24,
    houseY: B2 + 62,
    lagnaBadgeX: B2 + 36,
    lagnaBadgeY: 574,
  },
  // 8: Dhanu (bottom-right, upper-right triangle)
  {
    rashiIndex: 8,
    kind: 'tri',
    points: `${B2},${B2} 600,${B2} 600,600`,
    cx: 600,
    cy: B2,
    dirX: -1,
    dirY: 1,
    labelX: 500,
    labelY: B2 + 26,
    houseX: 576,
    houseY: 600 - 62,
    lagnaBadgeX: 564,
    lagnaBadgeY: B2 + 26,
  },
  // 9: Makara (middle-right wide rect: x 372..600, y 228..372)
  {
    rashiIndex: 9,
    kind: 'rect',
    points: `${B2},${B1} 600,${B1} 600,${B2} ${B2},${B2}`,
    cx: B2 + B1 / 2,
    cy: 316,
    dirX: 0,
    dirY: 0,
    labelX: B2 + B1 / 2,
    labelY: B1 + 26,
    houseX: B2 + 24,
    houseY: B1 + 26,
    lagnaBadgeX: 566,
    lagnaBadgeY: B1 + 26,
  },
  // 10: Kumbha (top-right, lower-right triangle)
  {
    rashiIndex: 10,
    kind: 'tri',
    points: `600,0 600,${B1} ${B2},${B1}`,
    cx: 600,
    cy: B1,
    dirX: -1,
    dirY: -1,
    labelX: 500,
    labelY: B1 - 26,
    houseX: 576,
    houseY: 62,
    lagnaBadgeX: 564,
    lagnaBadgeY: B1 - 26,
  },
  // 11: Meena (top-right, upper-left triangle)
  {
    rashiIndex: 11,
    kind: 'tri',
    points: `${B2},0 600,0 ${B2},${B1}`,
    cx: B2,
    cy: 0,
    dirX: 1,
    dirY: 1,
    labelX: B2 + 100,
    labelY: 26,
    houseX: B2 + 24,
    houseY: B1 - 62,
    lagnaBadgeX: B2 + 36,
    lagnaBadgeY: 26,
  },
];

function getTokenLines(
  tokens: string[],
  kind: 'rect' | 'tri',
  isNarrowVertical: boolean
): { lines: string[]; fontSize: number; lineHeight: number } {
  if (tokens.length === 0) return { lines: [], fontSize: 28, lineHeight: 34 };

  // Compact planet abbreviations (no degrees / no retrograde!) allow large bold print type
  if (kind === 'rect') {
    if (isNarrowVertical) {
      if (tokens.length <= 2) {
        return { lines: tokens, fontSize: 30, lineHeight: 38 };
      }
      if (tokens.length === 3) {
        return { lines: tokens, fontSize: 27, lineHeight: 33 };
      }
      const lines: string[] = [];
      for (let i = 0; i < tokens.length; i += 2) {
        lines.push(tokens.slice(i, i + 2).join('  '));
      }
      return {
        lines,
        fontSize: lines.length <= 2 ? 25 : lines.length === 3 ? 23 : 20,
        lineHeight: lines.length <= 2 ? 32 : lines.length === 3 ? 29 : 25,
      };
    }
    // Wide rect (Karkata / Makara)
    if (tokens.length <= 3) {
      return { lines: [tokens.join('  ')], fontSize: 29, lineHeight: 36 };
    }
    if (tokens.length <= 6) {
      const mid = Math.ceil(tokens.length / 2);
      return {
        lines: [tokens.slice(0, mid).join('  '), tokens.slice(mid).join('  ')],
        fontSize: 25,
        lineHeight: 31,
      };
    }
    const perRow = 3;
    const lines: string[] = [];
    for (let i = 0; i < tokens.length; i += perRow) {
      lines.push(tokens.slice(i, i + perRow).join(' '));
    }
    return { lines, fontSize: 22, lineHeight: 26 };
  }

  // Right-triangle safe packing from the right angle
  if (tokens.length === 1) {
    return { lines: [tokens[0]], fontSize: 30, lineHeight: 36 };
  }
  if (tokens.length === 2) {
    return { lines: [tokens.join('  ')], fontSize: 25.5, lineHeight: 32 };
  }
  if (tokens.length === 3) {
    return {
      lines: [tokens.slice(0, 2).join(' '), tokens[2]],
      fontSize: 23,
      lineHeight: 29,
    };
  }
  if (tokens.length === 4) {
    return {
      lines: [tokens.slice(0, 2).join(' '), tokens.slice(2, 4).join(' ')],
      fontSize: 21.5,
      lineHeight: 27,
    };
  }
  const lines: string[] = [];
  let idx = 0;
  let take = 3;
  while (idx < tokens.length) {
    lines.push(tokens.slice(idx, idx + take).join(' '));
    idx += take;
    take = Math.max(1, take - 1);
  }
  return { lines, fontSize: 19, lineHeight: 24 };
}

function getManualTextAnchor(ch: ChamberGeometry): { x: number; y: number } {
  if (ch.kind === 'rect') {
    return { x: ch.cx, y: ch.cy };
  }
  return {
    x: ch.cx + ch.dirX * 72,
    y: ch.cy + ch.dirY * 78,
  };
}

interface ManualLagnaChartProps {
  manualChart: ManualLagnaChartState;
  lang: Language;
  useOdiaDigits: boolean;
  showHouseNumbers: boolean;
  activeBoxIndex?: number | null;
  onBoxClick?: (rashiIndex: number) => void;
  onCenterClick?: () => void;
  className?: string;
}

export function ManualLagnaChart({
  manualChart,
  lang,
  useOdiaDigits,
  showHouseNumbers,
  activeBoxIndex = null,
  onBoxClick,
  onCenterClick,
  className = 'w-full max-w-[300px] aspect-square',
}: ManualLagnaChartProps) {
  const d = (val: string | number) => localizeDigits(val, useOdiaDigits);
  const lagnaIdx = manualChart.lagnaRashiIndex;

  const getDisplayTokens = (rashiIndex: number): string[] => {
    const custom = (manualChart.customTextByRashi[rashiIndex] ?? '').trim();
    if (custom) {
      return custom
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
    const list: ManualPlanetId[] = manualChart.planetsByRashi[rashiIndex] ?? [];
    return list.map((pid) =>
      lang === 'or' ? MANUAL_PLANET_LABELS[pid].abbrOr : MANUAL_PLANET_LABELS[pid].abbrEn
    );
  };

  return (
    <div className={className}>
      <svg
        viewBox="0 0 600 600"
        className="w-full h-full select-none"
        role="img"
        aria-label={lang === 'or' ? 'ଲଗ୍ନ ଚକ୍ର' : 'Lagna Chart'}
      >
        <defs>
          {CHAMBERS.map((ch) => (
            <clipPath key={ch.rashiIndex} id={`manual-chamber-clip-${ch.rashiIndex}`}>
              <polygon points={ch.points} />
            </clipPath>
          ))}
        </defs>

        {CHAMBERS.map((ch) => {
          const isLagna = lagnaIdx === ch.rashiIndex;
          const isActive = activeBoxIndex === ch.rashiIndex;
          const houseNum =
            lagnaIdx !== null ? ((ch.rashiIndex - lagnaIdx + 12) % 12) + 1 : null;
          const rashi = RASHIS[ch.rashiIndex];
          const rashiText = lang === 'or' ? rashi.or : rashi.shortEn;
          const custom = (manualChart.customTextByRashi[ch.rashiIndex] ?? '').trim();
          const tokens = getDisplayTokens(ch.rashiIndex);
          const isNarrowVertical = ch.rashiIndex === 0 || ch.rashiIndex === 6;

          const labelX =
            ch.kind === 'tri' && isLagna
              ? ch.cx + ch.dirX * 124
              : ch.labelX;

          const anchor = getManualTextAnchor(ch);

          // Custom multi-line freeform text vs auto-arranged planet tokens
          let lines: string[] = [];
          let fontSize = 26;
          let lineHeight = 32;
          if (custom) {
            lines = tokens;
            const maxLen = Math.max(...lines.map((l) => l.length), 1);
            fontSize =
              ch.kind === 'tri'
                ? maxLen <= 4
                  ? 26
                  : maxLen <= 8
                    ? 21
                    : 17.5
                : maxLen <= 4
                  ? 27
                  : maxLen <= 8
                    ? 22
                    : 18;
            lineHeight = fontSize * 1.28;
          } else {
            const layout = getTokenLines(tokens, ch.kind, isNarrowVertical);
            lines = layout.lines;
            fontSize = layout.fontSize;
            lineHeight = layout.lineHeight;
          }

          return (
            <g
              key={ch.rashiIndex}
              onClick={onBoxClick ? () => onBoxClick(ch.rashiIndex) : undefined}
              className={
                onBoxClick ? 'cursor-pointer group focus:outline-none' : undefined
              }
            >
              {/* Chamber fill: soft turmeric yellow tint for Lagna (crisp light gray in B&W) */}
              <polygon
                points={ch.points}
                fill={
                  isActive
                    ? '#FED7AA'
                    : isLagna
                      ? '#FEF3C7'
                      : 'transparent'
                }
                className={`${isLagna ? 'lagna-chart-highlight ' : ''}${
                  onBoxClick
                    ? 'transition-colors duration-150 group-hover:fill-[#FFEDD5]'
                    : ''
                }`}
              />

              <g clipPath={`url(#manual-chamber-clip-${ch.rashiIndex})`}>
                {/* Prefilled Rashi label (bold serif, deep red in color mode) */}
                <text
                  x={labelX}
                  y={ch.labelY}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={ch.kind === 'rect' ? 24 : 22}
                  fontWeight="700"
                  fill="#991B1B"
                  className="lagna-chart-label"
                  style={{
                    fontFamily:
                      "'Noto Serif Oriya', 'Noto Sans Oriya', Georgia, serif",
                  }}
                >
                  {rashiText}
                </text>

                {/* Optional house number relative to chosen Lagna */}
                {showHouseNumbers && houseNum !== null && (
                  <text
                    x={ch.houseX}
                    y={ch.houseY}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={ch.kind === 'rect' ? 19.5 : 18.5}
                    fontWeight="700"
                    fill="#C2410C"
                    className="lagna-chart-accent"
                    style={{
                      fontFamily:
                        "'Noto Sans Oriya', 'Plus Jakarta Sans', system-ui, sans-serif",
                    }}
                  >
                    {d(houseNum)}
                  </text>
                )}

                {/* Lagna indicator marker */}
                {isLagna && (
                  <text
                    x={ch.lagnaBadgeX}
                    y={ch.lagnaBadgeY}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={
                      ch.kind === 'rect'
                        ? lang === 'or'
                          ? 20.5
                          : 17
                        : lang === 'or'
                          ? 19
                          : 16
                    }
                    fontWeight="700"
                    fill="#B91C1C"
                    className="lagna-chart-asc"
                    style={{
                      fontFamily:
                        "'Noto Serif Oriya', 'Noto Sans Oriya', Georgia, serif",
                    }}
                  >
                    {lang === 'or' ? 'ଲଗ୍ନ' : 'ASC'}
                  </text>
                )}

                {/* Manually filled planets / custom text (distinct clean sans dark ink for sharp legibility) */}
                {lines.map((line, lineIdx) => {
                  const yPos =
                    anchor.y + (lineIdx - (lines.length - 1) / 2) * lineHeight;
                  return (
                    <text
                      key={lineIdx}
                      x={anchor.x}
                      y={yPos}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={fontSize}
                      fontWeight="600"
                      fontStyle={lang === 'en' ? 'italic' : 'normal'}
                      fill="#1C1917"
                      className="lagna-chart-planet"
                      style={{
                        fontFamily:
                          "'Noto Sans Oriya', 'Plus Jakarta Sans', system-ui, sans-serif",
                      }}
                    >
                      {line}
                    </text>
                  );
                })}
              </g>
            </g>
          );
        })}

        {/* Open-frame horizontal & vertical dividing lines (deep saffron-red in color, black in B&W) */}
        <line className="lagna-chart-stroke" x1={B1} y1="0" x2={B1} y2="600" stroke="#B91C1C" strokeWidth="2.9" />
        <line className="lagna-chart-stroke" x1={B2} y1="0" x2={B2} y2="600" stroke="#B91C1C" strokeWidth="2.9" />
        <line className="lagna-chart-stroke" x1="0" y1={B1} x2="600" y2={B1} stroke="#B91C1C" strokeWidth="2.9" />
        <line className="lagna-chart-stroke" x1="0" y1={B2} x2="600" y2={B2} stroke="#B91C1C" strokeWidth="2.9" />

        {/* Oblique corner diagonals (warm orange accent in color, black in B&W) */}
        <line className="lagna-chart-diag" x1="0" y1="0" x2={B1} y2={B1} stroke="#EA580C" strokeWidth="2.8" />
        <line className="lagna-chart-diag" x1="600" y1="0" x2={B2} y2={B1} stroke="#EA580C" strokeWidth="2.8" />
        <line className="lagna-chart-diag" x1="0" y1="600" x2={B1} y2={B2} stroke="#EA580C" strokeWidth="2.8" />
        <line className="lagna-chart-diag" x1="600" y1="600" x2={B2} y2={B2} stroke="#EA580C" strokeWidth="2.8" />

        {/* Optional clickable center box */}
        <rect
          x={B1}
          y={B1}
          width={B2 - B1}
          height={B2 - B1}
          fill="transparent"
          onClick={onCenterClick}
          className={onCenterClick ? 'cursor-pointer hover:fill-[#FEF3C7]/70' : undefined}
        />

        {/* Manually filled center text (optional, e.g. Nakshatra/Rashi index) */}
        {manualChart.centerText.trim() && (
          <text
            x="300"
            y="300"
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={manualChart.centerText.trim().length >= 6 ? 34 : 44}
            fontWeight="700"
            fontStyle={lang === 'en' ? 'italic' : 'normal'}
            fill="#000000"
            pointerEvents="none"
            style={{
              fontFamily: useOdiaDigits
                ? "'Noto Sans Oriya', 'Plus Jakarta Sans', system-ui, sans-serif"
                : "'Plus Jakarta Sans', 'Noto Sans Oriya', system-ui, sans-serif",
            }}
          >
            {d(manualChart.centerText.trim())}
          </text>
        )}
      </svg>
    </div>
  );
}
