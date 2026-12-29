import { localizeDigits } from '../shared/astronomy.ts';
import type { Language } from '../shared/i18n.ts';

interface RashiChakraDiagramProps {
  lang: Language;
  useOdiaDigits: boolean;
  className?: string;
}

const STROKE_COLOR = '#B91C1C';
const FLAG_COLOR = '#EA580C';
const DOT_COLOR = '#D97706';

/**
 * Pure vector SVG recreation of the traditional 3-flag Odia 12-Rashi Chakra mandala.
 * Matches exact 3x3 orthogonal + 12 diagonal lattice geometry, junction dots
 * (no dot at the very center), 3 top flags, and traditional Rashi values summing to 108.
 */
export function RashiChakraDiagram({
  lang,
  useOdiaDigits,
  className = 'w-full max-w-[285px] max-h-[225px] select-none',
}: RashiChakraDiagramProps) {
  const S = 62;
  const cx = 290;
  const cy = 258;

  const c0 = cx - S; // 228
  const c1 = cx; // 290
  const c2 = cx + S; // 352
  const r0 = cy - S; // 196
  const r1 = cy; // 258
  const r2 = cy + S; // 320

  const topY = r0 - S; // 134
  const botY = r2 + S; // 382
  const leftX = c0 - S; // 166
  const rightX = c2 + S; // 414

  const flagTopY = topY - 50; // 84
  const flagH = 22;
  const flagW = 34;

  // Use Odia numerals automatically on the pure Odia sheet unless user prefers Arabic
  const num = (n: number) => localizeDigits(n, useOdiaDigits);

  const label = (orName: string, enName: string, n: number) =>
    `${lang === 'or' ? orName : enName} (${num(n)})`;

  // All 12 outer apexes + 8 perimeter diamond intersections + 8 surrounding inner intersections
  // (Deliberately excludes the exact center crossing [c1, r1] to match the reference figure.)
  const dots: ReadonlyArray<[number, number]> = [
    // 3 Top apexes
    [c0, topY],
    [c1, topY],
    [c2, topY],
    // 3 Bottom apexes
    [c0, botY],
    [c1, botY],
    [c2, botY],
    // 3 Left apexes
    [leftX, r0],
    [leftX, r1],
    [leftX, r2],
    // 3 Right apexes
    [rightX, r0],
    [rightX, r1],
    [rightX, r2],
    // 8 Outer diagonal midpoint crossings
    [c0 + S / 2, r0 - S / 2],
    [c1 + S / 2, r0 - S / 2],
    [c0 + S / 2, r2 + S / 2],
    [c1 + S / 2, r2 + S / 2],
    [c0 - S / 2, r0 + S / 2],
    [c0 - S / 2, r1 + S / 2],
    [c2 + S / 2, r0 + S / 2],
    [c2 + S / 2, r1 + S / 2],
    // 8 Inner 3x3 lattice points (center [c1, r1] omitted intentionally)
    [c0, r0],
    [c1, r0],
    [c2, r0],
    [c0, r1],
    [c2, r1],
    [c0, r2],
    [c1, r2],
    [c2, r2],
  ];

  const fontStack =
    "'Noto Sans Oriya', 'Nirmala UI', 'Kalinga', 'Plus Jakarta Sans', system-ui, sans-serif";

  return (
    <svg
      viewBox="0 0 580 462"
      role="img"
      aria-label={lang === 'or' ? 'ରାଶି ଚକ୍ର' : 'Traditional Rashi Chakra'}
      className={className}
      style={{ fontFamily: fontStack }}
    >
      {/* Lattice Lines */}
      <g
        stroke={STROKE_COLOR}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* 3 Vertical lines */}
        <line x1={c0} y1={topY} x2={c0} y2={botY} />
        <line x1={c1} y1={topY} x2={c1} y2={botY} />
        <line x1={c2} y1={topY} x2={c2} y2={botY} />

        {/* 3 Horizontal lines */}
        <line x1={leftX} y1={r0} x2={rightX} y2={r0} />
        <line x1={leftX} y1={r1} x2={rightX} y2={r1} />
        <line x1={leftX} y1={r2} x2={rightX} y2={r2} />

        {/* 6 Down-Right (+1 slope) diagonals */}
        <line x1={c2} y1={topY} x2={rightX} y2={r0} />
        <line x1={c1} y1={topY} x2={rightX} y2={r1} />
        <line x1={c0} y1={topY} x2={rightX} y2={r2} />
        <line x1={leftX} y1={r0} x2={c2} y2={botY} />
        <line x1={leftX} y1={r1} x2={c1} y2={botY} />
        <line x1={leftX} y1={r2} x2={c0} y2={botY} />

        {/* 6 Down-Left (-1 slope) diagonals */}
        <line x1={c0} y1={topY} x2={leftX} y2={r0} />
        <line x1={c1} y1={topY} x2={leftX} y2={r1} />
        <line x1={c2} y1={topY} x2={leftX} y2={r2} />
        <line x1={rightX} y1={r0} x2={c0} y2={botY} />
        <line x1={rightX} y1={r1} x2={c1} y2={botY} />
        <line x1={rightX} y1={r2} x2={c2} y2={botY} />
      </g>

      {/* 3 Top Flagpoles & Right-Pointing Pennants */}
      {[c0, c1, c2].map((fx) => (
        <g key={fx}>
          <line
            x1={fx}
            y1={topY}
            x2={fx}
            y2={flagTopY}
            stroke={STROKE_COLOR}
            strokeWidth="3.2"
            strokeLinecap="round"
            className="patrika-rashi-stroke"
          />
          <polygon
            points={`${fx},${flagTopY} ${fx + flagW},${flagTopY + flagH / 2} ${fx},${flagTopY + flagH}`}
            fill={FLAG_COLOR}
            className="patrika-rashi-fill"
          />
        </g>
      ))}

      {/* 28 Junction Dots */}
      <g fill={DOT_COLOR} className="patrika-rashi-dot">
        {dots.map(([dx, dy], idx) => (
          <circle key={idx} cx={dx} cy={dy} r="4.8" />
        ))}
      </g>

      {/* 12 Rashi Labels */}
      <g
        fill="#991B1B"
        className="patrika-rashi-label"
        fontSize={lang === 'or' ? 24 : 20}
        fontWeight="700"
      >
        {/* Top Row (left to right) */}
        <text x={lang === 'or' ? 196 : 182} y={56} textAnchor="middle" dominantBaseline="central">
          {label('ମିଥୁନ', 'Mithuna', 20)}
        </text>
        <text x={290} y={56} textAnchor="middle" dominantBaseline="central">
          {label('ବୃଷ', 'Vrisha', 6)}
        </text>
        <text x={lang === 'or' ? 384 : 398} y={56} textAnchor="middle" dominantBaseline="central">
          {label('ମେଷ', 'Mesha', 10)}
        </text>

        {/* Bottom Row (left to right) */}
        <text x={lang === 'or' ? 196 : 182} y={422} textAnchor="middle" dominantBaseline="central">
          {label('ତୁଳା', 'Tula', 20)}
        </text>
        <text x={290} y={422} textAnchor="middle" dominantBaseline="central">
          {label('ବୃଶ୍ଚିକ', 'Vrischika', 6)}
        </text>
        <text x={lang === 'or' ? 384 : 398} y={422} textAnchor="middle" dominantBaseline="central">
          {label('ଧନୁ', 'Dhanu', 10)}
        </text>

        {/* Left Column (top to bottom) */}
        <text x={148} y={r0} textAnchor="end" dominantBaseline="central">
          {label('କର୍କଟ', 'Karkata', 5)}
        </text>
        <text x={148} y={r1} textAnchor="end" dominantBaseline="central">
          {label('ସିଂହ', 'Simha', 8)}
        </text>
        <text x={148} y={r2} textAnchor="end" dominantBaseline="central">
          {label('କନ୍ୟା', 'Kanya', 2)}
        </text>

        {/* Right Column (top to bottom) */}
        <text x={432} y={r0} textAnchor="start" dominantBaseline="central">
          {label('ମୀନ', 'Meena', 4)}
        </text>
        <text x={432} y={r1} textAnchor="start" dominantBaseline="central">
          {label('କୁମ୍ଭ', 'Kumbha', 3)}
        </text>
        <text x={432} y={r2} textAnchor="start" dominantBaseline="central">
          {label('ମକର', 'Makara', 14)}
        </text>
      </g>
    </svg>
  );
}
