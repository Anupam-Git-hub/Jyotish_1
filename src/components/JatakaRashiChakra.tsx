import { localizeDigits } from '../shared/astronomy.ts';
import type { Language } from '../shared/i18n.ts';

interface JatakaRashiChakraProps {
  lang: Language;
  useOdiaDigits: boolean;
  className?: string;
}

const VERTEX_DOTS: ReadonlyArray<[number, number]> = [
  // Top peaks
  [228, 106],
  [300, 106],
  [372, 106],
  // Left peaks
  [156, 178],
  [156, 250],
  [156, 322],
  // Right peaks
  [444, 178],
  [444, 250],
  [444, 322],
  // Bottom peaks
  [228, 394],
  [300, 394],
  [372, 394],
  // 3x3 inner grid intersections
  [228, 178],
  [300, 178],
  [372, 178],
  [228, 250],
  [300, 250],
  [372, 250],
  [228, 322],
  [300, 322],
  [372, 322],
  // Diagonal midpoint intersections
  [264, 142],
  [336, 142],
  [192, 214],
  [408, 214],
  [192, 286],
  [408, 286],
  [264, 358],
  [336, 358],
];

/**
 * Exact 3x3 diamond-lattice Odia Rashi Chakra matching the uploaded Jataka HTML attachment.
 * Renders in traditional red (#A61C1C / #8B1515) on screen and switches to crisp
 * monochrome ink (#1C1917 / #000000) when printed or exported to PDF/JPG.
 */
export function JatakaRashiChakra({
  lang,
  useOdiaDigits,
  className = 'w-full max-w-[330px] h-auto select-none block',
}: JatakaRashiChakraProps) {
  const num = (n: number) => localizeDigits(n, useOdiaDigits);
  const label = (orName: string, enName: string, n: number) =>
    `${lang === 'or' ? orName : enName} (${num(n)})`;

  return (
    <svg
      viewBox="0 0 600 460"
      role="img"
      aria-label={lang === 'or' ? 'ରାଶି ଚକ୍ର' : 'Odia Rashi Chakra Diamond Lattice'}
      className={className}
    >
      {/* Grid lines, 45-degree diagonals, and 3 flag masts */}
      <g
        className="jataka-lattice-stroke"
        stroke="#B91C1C"
        strokeWidth="2.6"
        strokeLinecap="round"
      >
        <line x1="228" y1="106" x2="228" y2="394" />
        <line x1="300" y1="106" x2="300" y2="394" />
        <line x1="372" y1="106" x2="372" y2="394" />

        <line x1="156" y1="178" x2="444" y2="178" />
        <line x1="156" y1="250" x2="444" y2="250" />
        <line x1="156" y1="322" x2="444" y2="322" />

        {/* Down-left diagonals */}
        <line x1="228" y1="106" x2="156" y2="178" />
        <line x1="300" y1="106" x2="156" y2="250" />
        <line x1="372" y1="106" x2="156" y2="322" />
        <line x1="444" y1="178" x2="228" y2="394" />
        <line x1="444" y1="250" x2="300" y2="394" />
        <line x1="444" y1="322" x2="372" y2="394" />

        {/* Down-right diagonals */}
        <line x1="228" y1="106" x2="444" y2="322" />
        <line x1="300" y1="106" x2="444" y2="250" />
        <line x1="372" y1="106" x2="444" y2="178" />
        <line x1="156" y1="178" x2="372" y2="394" />
        <line x1="156" y1="250" x2="300" y2="394" />
        <line x1="156" y1="322" x2="228" y2="394" />

        {/* Three flag masts */}
        <line x1="228" y1="106" x2="228" y2="58" />
        <line x1="300" y1="106" x2="300" y2="58" />
        <line x1="372" y1="106" x2="372" y2="58" />
      </g>

      {/* Three triangular flags pointing right */}
      <g className="jataka-lattice-fill" fill="#EA580C">
        <polygon points="228,58 256,70 228,82" />
        <polygon points="300,58 328,70 300,82" />
        <polygon points="372,58 400,70 372,82" />
      </g>

      {/* 29 vertex & intersection dots */}
      <g className="jataka-lattice-fill" fill="#D97706">
        {VERTEX_DOTS.map(([cx, cy], idx) => (
          <circle key={idx} cx={cx} cy={cy} r="4.2" />
        ))}
      </g>

      {/* Perimeter Rashi labels (verbatim values from uploaded attachment) */}
      <g
        className="jataka-lattice-label"
        fill="#991B1B"
        fontSize={lang === 'or' ? 20 : 17}
        fontWeight="700"
        dominantBaseline="middle"
        style={{
          fontFamily: "'Noto Serif Oriya', 'Noto Sans Oriya', Georgia, serif",
        }}
      >
        {/* Top row */}
        <text x={lang === 'or' ? 208 : 196} y={34} textAnchor="middle">
          {label('ମିଥୁନ', 'Mithuna', 20)}
        </text>
        <text x={300} y={34} textAnchor="middle">
          {label('ବୃଷ', 'Vrisha', 6)}
        </text>
        <text x={lang === 'or' ? 392 : 404} y={34} textAnchor="middle">
          {label('ମେଷ', 'Mesha', 10)}
        </text>

        {/* Left column */}
        <text x={140} y={178} textAnchor="end">
          {label('କର୍କଟ', 'Karkata', 5)}
        </text>
        <text x={140} y={250} textAnchor="end">
          {label('ସିଂହ', 'Simha', 8)}
        </text>
        <text x={140} y={322} textAnchor="end">
          {label('କନ୍ୟା', 'Kanya', 6)}
        </text>

        {/* Right column */}
        <text x={460} y={178} textAnchor="start">
          {label('ମୀନ', 'Meena', 4)}
        </text>
        <text x={460} y={250} textAnchor="start">
          {label('କୁମ୍ଭ', 'Kumbha', 3)}
        </text>
        <text x={460} y={322} textAnchor="start">
          {label('ମକର', 'Makara', 14)}
        </text>

        {/* Bottom row */}
        <text x={lang === 'or' ? 208 : 196} y={428} textAnchor="middle">
          {label('ତୁଳା', 'Tula', 20)}
        </text>
        <text x={300} y={428} textAnchor="middle">
          {label('ବୃଶ୍ଚିକ', 'Vrischika', 6)}
        </text>
        <text x={lang === 'or' ? 392 : 404} y={428} textAnchor="middle">
          {label('ଧନୁ', 'Dhanu', 10)}
        </text>
      </g>
    </svg>
  );
}
