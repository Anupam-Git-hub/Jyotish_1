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
  // For squares: center coordinates. For triangles: right-angle corner & leg unit directions.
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
    cx: 300,
    cy: 115,
    dirX: 0,
    dirY: 0,
    labelX: 300,
    labelY: 25,
    houseX: 222,
    houseY: 25,
    lagnaBadgeX: 374,
    lagnaBadgeY: 25,
  },
  // 1: Vrisha (top-left, upper-right triangle) — right angle (200, 0)
  {
    rashiIndex: 1,
    kind: 'tri',
    points: '0,0 200,0 200,200',
    cx: 200,
    cy: 0,
    dirX: -1,
    dirY: 1,
    labelX: 114,
    labelY: 22,
    houseX: 179,
    houseY: 152,
    lagnaBadgeX: 173,
    lagnaBadgeY: 22,
  },
  // 2: Mithuna (top-left, lower-left triangle) — right angle (0, 200)
  {
    rashiIndex: 2,
    kind: 'tri',
    points: '0,0 200,200 0,200',
    cx: 0,
    cy: 200,
    dirX: 1,
    dirY: -1,
    labelX: 86,
    labelY: 178,
    houseX: 21,
    houseY: 48,
    lagnaBadgeX: 27,
    lagnaBadgeY: 178,
  },
  // 3: Karkata (middle-left square)
  {
    rashiIndex: 3,
    kind: 'rect',
    points: '0,200 200,200 200,400 0,400',
    cx: 100,
    cy: 315,
    dirX: 0,
    dirY: 0,
    labelX: 100,
    labelY: 225,
    houseX: 22,
    houseY: 225,
    lagnaBadgeX: 174,
    lagnaBadgeY: 225,
  },
  // 4: Simha (bottom-left, upper-left triangle) — right angle (0, 400)
  {
    rashiIndex: 4,
    kind: 'tri',
    points: '0,400 200,400 0,600',
    cx: 0,
    cy: 400,
    dirX: 1,
    dirY: 1,
    labelX: 86,
    labelY: 422,
    houseX: 21,
    houseY: 552,
    lagnaBadgeX: 27,
    lagnaBadgeY: 422,
  },
  // 5: Kanya (bottom-left, lower-right triangle) — right angle (200, 600)
  {
    rashiIndex: 5,
    kind: 'tri',
    points: '200,400 200,600 0,600',
    cx: 200,
    cy: 600,
    dirX: -1,
    dirY: -1,
    labelX: 114,
    labelY: 578,
    houseX: 179,
    houseY: 448,
    lagnaBadgeX: 173,
    lagnaBadgeY: 578,
  },
  // 6: Tula (bottom-center square)
  {
    rashiIndex: 6,
    kind: 'rect',
    points: '200,400 400,400 400,600 200,600',
    cx: 300,
    cy: 515,
    dirX: 0,
    dirY: 0,
    labelX: 300,
    labelY: 425,
    houseX: 222,
    houseY: 425,
    lagnaBadgeX: 374,
    lagnaBadgeY: 425,
  },
  // 7: Vrischika (bottom-right, lower-left triangle) — right angle (400, 600)
  {
    rashiIndex: 7,
    kind: 'tri',
    points: '400,400 600,600 400,600',
    cx: 400,
    cy: 600,
    dirX: 1,
    dirY: -1,
    labelX: 486,
    labelY: 578,
    houseX: 421,
    houseY: 448,
    lagnaBadgeX: 427,
    lagnaBadgeY: 578,
  },
  // 8: Dhanu (bottom-right, upper-right triangle) — right angle (600, 400)
  {
    rashiIndex: 8,
    kind: 'tri',
    points: '400,400 600,400 600,600',
    cx: 600,
    cy: 400,
    dirX: -1,
    dirY: 1,
    labelX: 514,
    labelY: 422,
    houseX: 579,
    houseY: 552,
    lagnaBadgeX: 573,
    lagnaBadgeY: 422,
  },
  // 9: Makara (middle-right square)
  {
    rashiIndex: 9,
    kind: 'rect',
    points: '400,200 600,200 600,400 400,400',
    cx: 500,
    cy: 315,
    dirX: 0,
    dirY: 0,
    labelX: 500,
    labelY: 225,
    houseX: 422,
    houseY: 225,
    lagnaBadgeX: 574,
    lagnaBadgeY: 225,
  },
  // 10: Kumbha (top-right, lower-right triangle) — right angle (600, 200)
  {
    rashiIndex: 10,
    kind: 'tri',
    points: '600,0 600,200 400,200',
    cx: 600,
    cy: 200,
    dirX: -1,
    dirY: -1,
    labelX: 514,
    labelY: 178,
    houseX: 579,
    houseY: 48,
    lagnaBadgeX: 573,
    lagnaBadgeY: 178,
  },
  // 11: Meena (top-right, upper-left triangle) — right angle (400, 0)
  {
    rashiIndex: 11,
    kind: 'tri',
    points: '400,0 600,0 400,200',
    cx: 400,
    cy: 0,
    dirX: 1,
    dirY: 1,
    labelX: 486,
    labelY: 22,
    houseX: 421,
    houseY: 152,
    lagnaBadgeX: 427,
    lagnaBadgeY: 22,
  },
];

/**
 * Compact-center open-frame geometry for Janma Patrika (inner square 128x128, lines at 236 & 364).
 * Gives outer Rashi chambers extra breathing room while keeping the center box traditionally small.
 */
const OPEN_B1 = 236;
const OPEN_B2 = 600 - OPEN_B1; // 364

const OPEN_FRAME_CHAMBERS: ReadonlyArray<ChamberGeometry> = [
  // 0: Mesha (top-center narrow tall rect: x 236..364, y 0..236)
  {
    rashiIndex: 0,
    kind: 'rect',
    points: `${OPEN_B1},0 ${OPEN_B2},0 ${OPEN_B2},${OPEN_B1} ${OPEN_B1},${OPEN_B1}`,
    cx: 300,
    cy: 146,
    dirX: 0,
    dirY: 0,
    labelX: 300,
    labelY: 28,
    houseX: OPEN_B1 + 22,
    houseY: 54,
    lagnaBadgeX: OPEN_B2 - 26,
    lagnaBadgeY: 54,
  },
  // 1: Vrisha (top-left, upper-right triangle)
  {
    rashiIndex: 1,
    kind: 'tri',
    points: `0,0 ${OPEN_B1},0 ${OPEN_B1},${OPEN_B1}`,
    cx: OPEN_B1,
    cy: 0,
    dirX: -1,
    dirY: 1,
    labelX: OPEN_B1 - 102,
    labelY: 26,
    houseX: OPEN_B1 - 24,
    houseY: OPEN_B1 - 62,
    lagnaBadgeX: OPEN_B1 - 34,
    lagnaBadgeY: 26,
  },
  // 2: Mithuna (top-left, lower-left triangle)
  {
    rashiIndex: 2,
    kind: 'tri',
    points: `0,0 ${OPEN_B1},${OPEN_B1} 0,${OPEN_B1}`,
    cx: 0,
    cy: OPEN_B1,
    dirX: 1,
    dirY: -1,
    labelX: 102,
    labelY: OPEN_B1 - 26,
    houseX: 24,
    houseY: 62,
    lagnaBadgeX: 34,
    lagnaBadgeY: OPEN_B1 - 26,
  },
  // 3: Karkata (middle-left wide rect: x 0..236, y 236..364)
  {
    rashiIndex: 3,
    kind: 'rect',
    points: `0,${OPEN_B1} ${OPEN_B1},${OPEN_B1} ${OPEN_B1},${OPEN_B2} 0,${OPEN_B2}`,
    cx: OPEN_B1 / 2,
    cy: 318,
    dirX: 0,
    dirY: 0,
    labelX: OPEN_B1 / 2,
    labelY: OPEN_B1 + 26,
    houseX: 24,
    houseY: OPEN_B1 + 26,
    lagnaBadgeX: OPEN_B1 - 30,
    lagnaBadgeY: OPEN_B1 + 26,
  },
  // 4: Simha (bottom-left, upper-left triangle)
  {
    rashiIndex: 4,
    kind: 'tri',
    points: `0,${OPEN_B2} ${OPEN_B1},${OPEN_B2} 0,600`,
    cx: 0,
    cy: OPEN_B2,
    dirX: 1,
    dirY: 1,
    labelX: 102,
    labelY: OPEN_B2 + 26,
    houseX: 24,
    houseY: 600 - 62,
    lagnaBadgeX: 34,
    lagnaBadgeY: OPEN_B2 + 26,
  },
  // 5: Kanya (bottom-left, lower-right triangle)
  {
    rashiIndex: 5,
    kind: 'tri',
    points: `${OPEN_B1},${OPEN_B2} ${OPEN_B1},600 0,600`,
    cx: OPEN_B1,
    cy: 600,
    dirX: -1,
    dirY: -1,
    labelX: OPEN_B1 - 102,
    labelY: 574,
    houseX: OPEN_B1 - 24,
    houseY: OPEN_B2 + 62,
    lagnaBadgeX: OPEN_B1 - 34,
    lagnaBadgeY: 574,
  },
  // 6: Tula (bottom-center narrow tall rect: x 236..364, y 364..600)
  {
    rashiIndex: 6,
    kind: 'rect',
    points: `${OPEN_B1},${OPEN_B2} ${OPEN_B2},${OPEN_B2} ${OPEN_B2},600 ${OPEN_B1},600`,
    cx: 300,
    cy: OPEN_B2 + 146,
    dirX: 0,
    dirY: 0,
    labelX: 300,
    labelY: OPEN_B2 + 28,
    houseX: OPEN_B1 + 22,
    houseY: OPEN_B2 + 54,
    lagnaBadgeX: OPEN_B2 - 26,
    lagnaBadgeY: OPEN_B2 + 54,
  },
  // 7: Vrischika (bottom-right, lower-left triangle)
  {
    rashiIndex: 7,
    kind: 'tri',
    points: `${OPEN_B2},${OPEN_B2} 600,600 ${OPEN_B2},600`,
    cx: OPEN_B2,
    cy: 600,
    dirX: 1,
    dirY: -1,
    labelX: OPEN_B2 + 102,
    labelY: 574,
    houseX: OPEN_B2 + 24,
    houseY: OPEN_B2 + 62,
    lagnaBadgeX: OPEN_B2 + 34,
    lagnaBadgeY: 574,
  },
  // 8: Dhanu (bottom-right, upper-right triangle)
  {
    rashiIndex: 8,
    kind: 'tri',
    points: `${OPEN_B2},${OPEN_B2} 600,${OPEN_B2} 600,600`,
    cx: 600,
    cy: OPEN_B2,
    dirX: -1,
    dirY: 1,
    labelX: 498,
    labelY: OPEN_B2 + 26,
    houseX: 576,
    houseY: 600 - 62,
    lagnaBadgeX: 566,
    lagnaBadgeY: OPEN_B2 + 26,
  },
  // 9: Makara (middle-right wide rect: x 364..600, y 236..364)
  {
    rashiIndex: 9,
    kind: 'rect',
    points: `${OPEN_B2},${OPEN_B1} 600,${OPEN_B1} 600,${OPEN_B2} ${OPEN_B2},${OPEN_B2}`,
    cx: OPEN_B2 + OPEN_B1 / 2,
    cy: 318,
    dirX: 0,
    dirY: 0,
    labelX: OPEN_B2 + OPEN_B1 / 2,
    labelY: OPEN_B1 + 26,
    houseX: OPEN_B2 + 24,
    houseY: OPEN_B1 + 26,
    lagnaBadgeX: 570,
    lagnaBadgeY: OPEN_B1 + 26,
  },
  // 10: Kumbha (top-right, lower-right triangle)
  {
    rashiIndex: 10,
    kind: 'tri',
    points: `600,0 600,${OPEN_B1} ${OPEN_B2},${OPEN_B1}`,
    cx: 600,
    cy: OPEN_B1,
    dirX: -1,
    dirY: -1,
    labelX: 498,
    labelY: OPEN_B1 - 26,
    houseX: 576,
    houseY: 62,
    lagnaBadgeX: 566,
    lagnaBadgeY: OPEN_B1 - 26,
  },
  // 11: Meena (top-right, upper-left triangle)
  {
    rashiIndex: 11,
    kind: 'tri',
    points: `${OPEN_B2},0 600,0 ${OPEN_B2},${OPEN_B1}`,
    cx: OPEN_B2,
    cy: 0,
    dirX: 1,
    dirY: 1,
    labelX: OPEN_B2 + 102,
    labelY: 26,
    houseX: OPEN_B2 + 24,
    houseY: OPEN_B1 - 62,
    lagnaBadgeX: OPEN_B2 + 34,
    lagnaBadgeY: 26,
  },
];

interface SlotLayout {
  x: number;
  y: number;
  pillW: number;
  pillH: number;
  fontSize: number;
}

function getOpenFrameSlotLayout(
  ch: ChamberGeometry,
  count: number,
  idx: number
): SlotLayout {
  if (ch.kind === 'rect') {
    const isNarrowVertical = ch.rashiIndex === 0 || ch.rashiIndex === 6;
    if (isNarrowVertical) {
      // 128px wide x ~158px vertical zone: keep single clean centered column
      const step = count <= 2 ? 36 : count === 3 ? 32 : count === 4 ? 28 : 23;
      const fontSize = count <= 2 ? 20 : count === 3 ? 18.5 : count === 4 ? 17 : 15;
      const y = ch.cy + (idx - (count - 1) / 2) * step;
      return { x: ch.cx, y, pillW: 116, pillH: 26, fontSize };
    }
    // 236px wide x ~82px vertical zone (Karkata / Makara)
    if (count <= 2) {
      const step = 31;
      const y = ch.cy + (idx - (count - 1) / 2) * step;
      return { x: ch.cx, y, pillW: 136, pillH: 26, fontSize: 19 };
    }
    const cols = 2;
    const rows = Math.ceil(count / cols);
    const row = Math.floor(idx / cols);
    const col = idx % cols;
    const itemsInRow = row === rows - 1 ? count - row * cols : cols;
    const colStep = 108;
    const rowStep = count <= 4 ? 29 : 23;
    const fontSize = count <= 4 ? 16.5 : 14.5;
    return {
      x: ch.cx + (col - (itemsInRow - 1) / 2) * colStep,
      y: ch.cy + (row - (rows - 1) / 2) * rowStep,
      pillW: 98,
      pillH: 24,
      fontSize,
    };
  }

  // Spacious 236x236 right-triangle local coordinates (u, v from right angle, u + v < 236)
  const toWorld = (u: number, v: number) => ({
    x: ch.cx + ch.dirX * u,
    y: ch.cy + ch.dirY * v,
  });

  if (count === 1) {
    const p = toWorld(76, 82);
    return { x: p.x, y: p.y, pillW: 116, pillH: 28, fontSize: 19.5 };
  }
  if (count === 2) {
    const slots = [
      { u: 80, v: 68, fontSize: 18 },
      { u: 66, v: 103, fontSize: 17 },
    ];
    const s = slots[idx];
    const p = toWorld(s.u, s.v);
    return { x: p.x, y: p.y, pillW: 104, pillH: 25, fontSize: s.fontSize };
  }
  if (count === 3) {
    const slots = [
      { u: 80, v: 62, fontSize: 16.5 },
      { u: 66, v: 93, fontSize: 16 },
      { u: 52, v: 124, fontSize: 15 },
    ];
    const s = slots[idx];
    const p = toWorld(s.u, s.v);
    return { x: p.x, y: p.y, pillW: 94, pillH: 23, fontSize: s.fontSize };
  }
  const slots = [
    { u: 44, v: 58, fontSize: 14.5 },
    { u: 120, v: 58, fontSize: 14.5 },
    { u: 64, v: 90, fontSize: 14.5 },
    { u: 48, v: 120, fontSize: 14 },
    { u: 102, v: 90, fontSize: 13.5 },
    { u: 38, v: 150, fontSize: 13 },
  ];
  const s = slots[Math.min(idx, slots.length - 1)];
  const p = toWorld(s.u, s.v);
  return { x: p.x, y: p.y, pillW: 78, pillH: 21, fontSize: s.fontSize };
}

/**
 * Hypotenuse-safe slot calculator for both 200x200 squares and right triangles.
 * In local triangle coordinates (u, v) from the right-angle corner: u + v < 200.
 */
function getSlotLayout(
  ch: ChamberGeometry,
  count: number,
  idx: number
): SlotLayout {
  if (ch.kind === 'rect') {
    if (count <= 2) {
      const rowStep = 40;
      const y = ch.cy + (idx - (count - 1) / 2) * rowStep;
      return { x: ch.cx, y, pillW: 136, pillH: 32, fontSize: 19 };
    }
    if (count === 3) {
      const rowStep = 36;
      const y = ch.cy + (idx - 1) * rowStep;
      return { x: ch.cx, y, pillW: 132, pillH: 30, fontSize: 18 };
    }
    const cols = 2;
    const rows = Math.ceil(count / cols);
    const row = Math.floor(idx / cols);
    const col = idx % cols;
    const itemsInRow = row === rows - 1 ? count - row * cols : cols;
    const colStep = count === 4 ? 94 : 92;
    const rowStep = count === 4 ? 36 : count <= 6 ? 30 : 25;
    const pillW = count === 4 ? 88 : 86;
    const pillH = count === 4 ? 29 : count <= 6 ? 25 : 22;
    const fontSize = count === 4 ? 15.5 : count <= 6 ? 14 : 12.5;
    return {
      x: ch.cx + (col - (itemsInRow - 1) / 2) * colStep,
      y: ch.cy + (row - (rows - 1) / 2) * rowStep,
      pillW,
      pillH,
      fontSize,
    };
  }

  // Right-triangle local coordinates (u along horizontal leg, v along vertical leg)
  const toWorld = (u: number, v: number) => ({
    x: ch.cx + ch.dirX * u,
    y: ch.cy + ch.dirY * v,
  });

  if (count === 1) {
    const p = toWorld(64, 68);
    return { x: p.x, y: p.y, pillW: 106, pillH: 27, fontSize: 17 };
  }

  if (count === 2) {
    const slots = [
      { u: 68, v: 56, pillW: 102, pillH: 25, fontSize: 15.5 },
      { u: 54, v: 87, pillW: 88, pillH: 24, fontSize: 14.5 },
    ];
    const s = slots[idx];
    const p = toWorld(s.u, s.v);
    return { x: p.x, y: p.y, pillW: s.pillW, pillH: s.pillH, fontSize: s.fontSize };
  }

  if (count === 3) {
    const slots = [
      { u: 68, v: 52, pillW: 102, pillH: 23, fontSize: 14 },
      { u: 55, v: 79, pillW: 86, pillH: 22, fontSize: 13.5 },
      { u: 42, v: 106, pillW: 72, pillH: 21, fontSize: 12.5 },
    ];
    const s = slots[idx];
    const p = toWorld(s.u, s.v);
    return { x: p.x, y: p.y, pillW: s.pillW, pillH: s.pillH, fontSize: s.fontSize };
  }

  if (count === 4) {
    const slots = [
      { u: 37, v: 48, pillW: 62, pillH: 22, fontSize: 12 },
      { u: 103, v: 48, pillW: 62, pillH: 22, fontSize: 12 },
      { u: 56, v: 78, pillW: 88, pillH: 22, fontSize: 13 },
      { u: 40, v: 106, pillW: 70, pillH: 21, fontSize: 12 },
    ];
    const s = slots[idx];
    const p = toWorld(s.u, s.v);
    return { x: p.x, y: p.y, pillW: s.pillW, pillH: s.pillH, fontSize: s.fontSize };
  }

  // 5+ occupants inside a triangle: safe 2-column rows clamped to the diagonal
  const row = Math.floor(idx / 2);
  const col = idx % 2;
  const v = 50 + row * 22;
  const availW = Math.max(46, 200 - v - 14);
  const isSingleLast = idx === count - 1 && count % 2 === 1;
  const pillW = isSingleLast ? Math.min(82, availW) : Math.min(58, (availW - 4) / 2);
  const u = isSingleLast
    ? 8 + availW / 2
    : 8 + pillW / 2 + col * (pillW + 4);
  const p = toWorld(u, v);
  return { x: p.x, y: p.y, pillW, pillH: 20, fontSize: 11 };
}

interface PurbaBharatiyaChartProps {
  chart: ChartResponse;
  lang: Language;
  useOdiaDigits: boolean;
  showHouseNumbers: boolean;
  nodeMode: NodeDisplayMode;
  selectedBodyId: BodyId | null;
  highlightedBodyIds?: ReadonlyArray<BodyId>;
  onSelectBody: (id: BodyId | null) => void;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  hideInspector?: boolean;
  frameClassName?: string;
  openFrame?: boolean;
  hideNodeSubscript?: boolean;
}

/**
 * Renders node base label with crisp cross-platform SVG subscript ('m'/'t')
 * instead of Unicode ₘ/ₜ glyphs that render inconsistently on Android & Windows.
 */
function renderBodyToken(
  body: BodyPosition,
  lang: Language,
  degText: string,
  hideNodeSubscript: boolean = false
) {
  const lbl = BODY_LABELS[body.id];
  const rawAbbr = lang === 'or' ? lbl.abbrOr : lbl.abbrEn;
  const baseAbbr = rawAbbr.replace(/[ₘₜ]$/, '');
  const subTag = hideNodeSubscript
    ? null
    : body.nodeKind === 'mean'
      ? 'm'
      : body.nodeKind === 'true'
        ? 't'
        : null;
  const retroSuffix = body.retrograde
    ? lang === 'or'
      ? '(ବ)'
      : '(R)'
    : '';

  if (subTag) {
    return (
      <>
        {baseAbbr}
        <tspan fontSize="0.72em" dy="2.5">
          {subTag}
        </tspan>
        <tspan dy="-2.5">{`${retroSuffix} ${degText}`}</tspan>
      </>
    );
  }
  return `${baseAbbr}${retroSuffix} ${degText}`;
}

export function PurbaBharatiyaChart({
  chart,
  lang,
  useOdiaDigits,
  showHouseNumbers,
  nodeMode,
  selectedBodyId,
  highlightedBodyIds,
  onSelectBody,
  svgRef,
  hideInspector = false,
  frameClassName,
  openFrame = false,
  hideNodeSubscript = false,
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

  const highlightSet = useMemo(() => {
    if (openFrame || !highlightedBodyIds || highlightedBodyIds.length === 0) {
      return null;
    }
    return new Set<BodyId>(highlightedBodyIds);
  }, [openFrame, highlightedBodyIds]);

  const moonBody = useMemo(
    () => chart.bodies.find((b) => b.id === 'moon') ?? null,
    [chart.bodies]
  );

  const moonCenterText = moonBody
    ? d(`${moonBody.nakshatraIndex + 1}/${moonBody.rashiIndex + 1}`)
    : '';
  const centerFontSize = openFrame
    ? moonCenterText.length >= 5
      ? 39
      : 44
    : moonCenterText.length >= 5
      ? 52
      : 58;
  const activeChambers = openFrame ? OPEN_FRAME_CHAMBERS : CHAMBERS;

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
      <div
        className={
          frameClassName ??
          'w-full max-w-[620px] aspect-square bg-white border border-slate-300 rounded-md overflow-hidden'
        }
      >
        <svg
          ref={svgRef}
          viewBox="0 0 600 600"
          className="w-full h-full select-none"
          role="img"
          aria-label={`${t.chartCenterTitle} — ${lagnaRashiName}`}
          style={{
            fontFamily:
              "'Noto Sans Oriya', 'Nirmala UI', 'Kalinga', 'Plus Jakarta Sans', system-ui, sans-serif",
          }}
          onClick={() => onSelectBody(null)}
        >
          <defs>
            {activeChambers.map((ch) => (
              <clipPath key={ch.rashiIndex} id={`chamber-clip-${ch.rashiIndex}`}>
                <polygon points={ch.points} />
              </clipPath>
            ))}
          </defs>

          {/* Outer pristine background (transparent in openFrame mode) */}
          {!openFrame && <rect x="0" y="0" width="600" height="600" fill="#FFFFFF" />}

          {/* 12 Fixed-Sign Chambers */}
          {activeChambers.map((ch) => {
            const isLagna = ch.rashiIndex === lagnaRashiIndex;
            const houseNum = ((ch.rashiIndex - lagnaRashiIndex + 12) % 12) + 1;
            const rashi = RASHIS[ch.rashiIndex];
            const rashiText = lang === 'or' ? rashi.or : rashi.shortEn;
            const occupants = byRashi[ch.rashiIndex];

            // Shift triangle Rashi label slightly away from the right-angle corner when Lagna badge sits there
            const labelX =
              ch.kind === 'tri' && isLagna
                ? ch.cx + ch.dirX * (openFrame ? 124 : 102)
                : ch.labelX;

            return (
              <g key={ch.rashiIndex}>
                {/* Chamber surface */}
                <polygon
                  points={ch.points}
                  fill={
                    openFrame
                      ? isLagna
                        ? '#FFF3E4'
                        : 'transparent'
                      : isLagna
                        ? '#FFF7ED'
                        : ch.kind === 'tri'
                          ? '#F8FAFC'
                          : '#FFFFFF'
                  }
                  stroke={openFrame ? 'none' : '#94A3B8'}
                  strokeWidth={openFrame ? 0 : 1.25}
                  strokeLinejoin="round"
                />

                {/* Clipped labels & planetary entries */}
                <g clipPath={`url(#chamber-clip-${ch.rashiIndex})`}>
                  {/* Rashi label */}
                  <text
                    x={labelX}
                    y={ch.labelY}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={
                      openFrame
                        ? ch.kind === 'rect'
                          ? 19
                          : 17
                        : ch.kind === 'rect'
                          ? 17
                          : 14.5
                    }
                    fontWeight="700"
                    fill={isLagna ? '#9A3412' : '#334155'}
                  >
                    {rashiText}
                  </text>

                  {/* Optional house number relative to Lagna */}
                  {showHouseNumbers && (
                    <text
                      x={ch.houseX}
                      y={ch.houseY}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={
                        openFrame
                          ? ch.kind === 'rect'
                            ? 15
                            : 14.5
                          : ch.kind === 'rect'
                            ? 14.5
                            : 13.5
                      }
                      fontWeight="600"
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
                      dominantBaseline="central"
                      fontSize={
                        openFrame
                          ? ch.kind === 'rect'
                            ? lang === 'or'
                              ? 15.5
                              : 14
                            : lang === 'or'
                              ? 14.5
                              : 13
                          : ch.kind === 'rect'
                            ? lang === 'or'
                              ? 14
                              : 13
                            : lang === 'or'
                              ? 12.5
                              : 11.5
                      }
                      fontWeight="700"
                      fill="#C2410C"
                    >
                      {lang === 'or' ? 'ଲଗ୍ନ' : 'ASC'}
                    </text>
                  )}

                  {/* Planetary occupants */}
                  {occupants.map((body, idx) => {
                    const slot = openFrame
                      ? getOpenFrameSlotLayout(ch, occupants.length, idx)
                      : getSlotLayout(ch, occupants.length, idx);
                    const isSingleSelected = !openFrame && selectedBodyId === body.id;
                    const isYogaHighlighted =
                      highlightSet !== null && highlightSet.has(body.id);
                    const isSelected = isSingleSelected || isYogaHighlighted;
                    const isDimmed =
                      !openFrame &&
                      highlightSet !== null &&
                      !highlightSet.has(body.id) &&
                      !isSingleSelected;
                    const lbl = BODY_LABELS[body.id];
                    const degInt = String(Math.floor(body.degInSign)).padStart(2, '0');
                    const degText = `${d(degInt)}°`;

                    return (
                      <g
                        key={body.id}
                        transform={`translate(${slot.x}, ${slot.y})`}
                        opacity={isDimmed ? 0.35 : 1}
                        className={openFrame ? undefined : 'cursor-pointer transition-opacity duration-150'}
                        onClick={
                          openFrame
                            ? undefined
                            : (e) => {
                                e.stopPropagation();
                                onSelectBody(selectedBodyId === body.id ? null : body.id);
                              }
                        }
                        onMouseEnter={openFrame ? undefined : () => onSelectBody(body.id)}
                      >
                        <title>
                          {`${lang === 'or' ? lbl.or : lbl.en} — ${formatDms(body.degInSign)} ${rashiText}`}
                        </title>
                        {!openFrame && (
                          <rect
                            x={-slot.pillW / 2}
                            y={-slot.pillH / 2}
                            width={slot.pillW}
                            height={slot.pillH}
                            rx="4"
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
                              isYogaHighlighted
                                ? '#C2410C'
                                : isSelected
                                  ? 'none'
                                  : body.category === 'ascendant'
                                    ? '#FDBA74'
                                    : body.nodeKind === 'true'
                                      ? '#BFDBFE'
                                      : body.nodeKind === 'mean'
                                        ? '#CBD5E1'
                                        : 'transparent'
                            }
                            strokeWidth={isYogaHighlighted ? 1.5 : 1}
                          />
                        )}
                        <text
                          x="0"
                          y="0"
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={slot.fontSize}
                          fontWeight={body.category === 'ascendant' ? '700' : '600'}
                          fill={getBodyFill(body, isSelected)}
                        >
                          {renderBodyToken(body, lang, degText, hideNodeSubscript)}
                        </text>
                      </g>
                    );
                  })}
                </g>
              </g>
            );
          })}

          {/* Outer square border only when not in openFrame mode */}
          {!openFrame && (
            <rect
              x="1"
              y="1"
              width="598"
              height="598"
              fill="none"
              stroke="#0F172A"
              strokeWidth="2"
            />
          )}

          {/* Horizontal & Vertical grid lines (compact 128x128 center in openFrame mode) */}
          <line
            x1={openFrame ? OPEN_B1 : 200}
            y1="0"
            x2={openFrame ? OPEN_B1 : 200}
            y2="600"
            stroke="#334155"
            strokeWidth={openFrame ? 1.9 : 1.75}
          />
          <line
            x1={openFrame ? OPEN_B2 : 400}
            y1="0"
            x2={openFrame ? OPEN_B2 : 400}
            y2="600"
            stroke="#334155"
            strokeWidth={openFrame ? 1.9 : 1.75}
          />
          <line
            x1="0"
            y1={openFrame ? OPEN_B1 : 200}
            x2="600"
            y2={openFrame ? OPEN_B1 : 200}
            stroke="#334155"
            strokeWidth={openFrame ? 1.9 : 1.75}
          />
          <line
            x1="0"
            y1={openFrame ? OPEN_B2 : 400}
            x2="600"
            y2={openFrame ? OPEN_B2 : 400}
            stroke="#334155"
            strokeWidth={openFrame ? 1.9 : 1.75}
          />

          {/* Oblique corner diagonals (always retained in openFrame mode) */}
          {openFrame && (
            <>
              <line x1="0" y1="0" x2={OPEN_B1} y2={OPEN_B1} stroke="#334155" strokeWidth="1.9" />
              <line x1="600" y1="0" x2={OPEN_B2} y2={OPEN_B1} stroke="#334155" strokeWidth="1.9" />
              <line x1="0" y1="600" x2={OPEN_B1} y2={OPEN_B2} stroke="#334155" strokeWidth="1.9" />
              <line x1="600" y1="600" x2={OPEN_B2} y2={OPEN_B2} stroke="#334155" strokeWidth="1.9" />
            </>
          )}

          {/* Center Summary Square: Moon Nakshatra / Moon Rashi (x/y) only */}
          {!openFrame && (
            <rect
              x="201"
              y="201"
              width="198"
              height="198"
              fill="#FFFFFF"
              stroke="#334155"
              strokeWidth="1"
            />
          )}

          <text
            x="300"
            y="300"
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={centerFontSize}
            fontWeight="700"
            fill="#0F172A"
            style={{
              fontFamily: useOdiaDigits
                ? "'Noto Sans Oriya', 'Nirmala UI', 'Kalinga', system-ui, sans-serif"
                : "'IBM Plex Mono', 'Plus Jakarta Sans', system-ui, sans-serif",
            }}
          >
            {moonCenterText}
          </text>
        </svg>
      </div>

      {/* Interactive Inspector Strip below chart */}
      {!hideInspector && (
      <div className="w-full max-w-[620px] mt-3 min-h-[78px] border border-slate-200 bg-white rounded-md px-4 py-3 flex flex-col justify-center">
        {selectedBody ? (
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-sm sm:text-[15px] font-semibold text-slate-900">
                  {lang === 'or'
                    ? BODY_LABELS[selectedBody.id].or
                    : BODY_LABELS[selectedBody.id].en}
                </span>
                <span className="text-xs sm:text-[13px] text-slate-500">
                  · {selectedBody.retrograde ? t.retroWord : t.directWord}
                </span>
                {selectedBody.nodeKind && (
                  <span className="text-xs sm:text-[13px] text-slate-500">
                    · {selectedBody.nodeKind === 'true' ? t.nodeTrue : t.nodeMean}
                  </span>
                )}
              </div>
              <div className="mt-1 text-xs sm:text-[13px] text-slate-600 flex flex-wrap gap-x-3 gap-y-1 font-data">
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
            <div className="text-left sm:text-right text-xs sm:text-[13px] text-slate-500 font-data">
              <div>
                {t.colTropical}: {d(formatDms(selectedBody.tropicalLon))}
              </div>
              <div>
                {t.colSidereal}: {d(formatDms(selectedBody.siderealLon))}
              </div>
              <div className="text-xs text-slate-400 mt-0.5 font-sans">
                {lang === 'or'
                  ? SOURCE_LABELS[selectedBody.source].or
                  : SOURCE_LABELS[selectedBody.source].en}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px] text-slate-500">
            <span>{t.tooltipHint}</span>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="text-[#C2410C] font-medium">{t.lagnaLabel}</span>
              <span className="text-[#334155] font-medium">
                {lang === 'or' ? 'ମଧ୍ୟମ ରାହୁ/କେତୁ' : 'Mean Rahu/Ketu'} (<sub>m</sub>)
              </span>
              <span className="text-[#1E3A8A] font-medium">
                {lang === 'or' ? 'ସ୍ପଷ୍ଟ ରାହୁ/କେତୁ' : 'True Rahu/Ketu'} (<sub>t</sub>)
              </span>
              <span className="text-slate-600">{t.legendRetro}</span>
            </div>
          </div>
        )}
      </div>
      )}
    </div>
  );
}
