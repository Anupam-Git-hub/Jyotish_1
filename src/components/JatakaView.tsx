import { useEffect, useRef, useState } from 'react';
import { toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  AlertTriangle,
  Eye,
  FileDown,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Share2,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import { localizeDigits, type AyanamsaId } from '../shared/astronomy.ts';
import { RASHIS, type Language } from '../shared/i18n.ts';
import {
  createEmptyManualChart,
  MANUAL_PLANET_LABELS,
  MANUAL_PLANET_ORDER,
  type ManualLagnaChartState,
  type ManualPlanetId,
} from '../shared/profiles.ts';
import { computeSwissChart } from '../shared/swissEngine.ts';
import {
  dataUrlToBlob,
  downloadDataUrl,
  downloadPdfBlob,
  shareFileOrDownload,
} from '../shared/downloadHelper.ts';
import { ManualLagnaChart } from './ManualLagnaChart.tsx';
import { JatakaRashiChakra } from './JatakaRashiChakra.tsx';
import { SheetExportPreviewModal } from './SheetExportPreviewModal.tsx';
import {
  PATRIKA_BASE_HEIGHT,
  PATRIKA_BASE_WIDTH,
  ScaledPatrikaPreview,
} from './ScaledPatrikaPreview.tsx';

const JATAKA_STORAGE_KEY = 'jyotish_jataka_sheet_v1';
const JATAKA_PROFILES_STORAGE_KEY = 'jyotish_jataka_profiles_v1';
const JATAKA_EXPORT_WIDTH = PATRIKA_BASE_WIDTH;

type JatahaDayNumber = '1' | '2' | '3' | '4' | '5' | '6' | '7';
type AhnaMode = 'purvaha' | 'paraha';

const JATAHA_WEEKDAYS: ReadonlyArray<{
  num: JatahaDayNumber;
  or: string;
  en: string;
}> = [
  { num: '1', or: 'ରବିବାର', en: 'Sunday' },
  { num: '2', or: 'ସୋମବାର', en: 'Monday' },
  { num: '3', or: 'ମଙ୍ଗଳବାର', en: 'Tuesday' },
  { num: '4', or: 'ବୁଧବାର', en: 'Wednesday' },
  { num: '5', or: 'ଗୁରୁବାର', en: 'Thursday' },
  { num: '6', or: 'ଶୁକ୍ରବାର', en: 'Friday' },
  { num: '7', or: 'ଶନିବାର', en: 'Saturday' },
];

interface JatakaAutoInput {
  date: string;
  time: string;
  tzOffsetHours: string;
  lat: string;
  lon: string;
  ayanamsa: AyanamsaId;
}

interface JatakaState {
  fields: Record<string, string>;
  jatahaDay: JatahaDayNumber;
  ahnaMode: AhnaMode;
  ahnaX: string;
  chartMode: 'manual' | 'auto';
  manualChart: ManualLagnaChartState;
  autoInput: JatakaAutoInput;
}

interface FieldDef {
  name: string;
  or: string;
  en: string;
}

const PERSONAL_FIELDS: ReadonlyArray<FieldDef> = [
  { name: 'jataka_nama', or: 'ଜାତକଙ୍କ ନାମ', en: 'Name' },
  { name: 'mata_nama', or: 'ମାତାଙ୍କ ନାମ', en: "Mother's Name" },
  { name: 'pita_nama', or: "ପିତାଙ୍କ ନା'ମ", en: "Father's Name" },
  { name: 'janma_sthana', or: 'ଜନ୍ମ ସ୍ଥାନ', en: 'Birth Place' },
  { name: 'shakabda', or: 'ଶକାବ୍ଦ', en: 'Shaka Era' },
  { name: 'sana', or: 'ସନ', en: 'Year' },
  { name: 'tarikha', or: 'ତା.', en: 'Date' },
  { name: 'saura_masa', or: 'ମସିହା ସୌର ମାସ', en: 'Solar Month' },
  { name: 'chanda_paksha', or: 'ଚାନ୍ଦ ପକ୍ଷ', en: 'Paksha' },
  { name: 'tithi', or: 'ତିଥି', en: 'Tithi' },
  { name: 'bara', or: 'ବାର', en: 'Day' },
  { name: 'nakshatra', or: 'ନକ୍ଷତ୍ର', en: 'Nakshatra' },
  { name: 'rashi', or: 'ରାଶି', en: 'Rashi' },
  { name: 'yoga', or: 'ଯୋଗ', en: 'Yoga' },
  { name: 'karana', or: 'କରଣ', en: 'Karana' },
  { name: 'ghanta', or: 'ଘଣ୍ଟା', en: 'Hr' },
  { name: 'minute', or: 'ମିନିଟ୍', en: 'Min' },
  { name: 'second', or: 'ସେକେଣ୍ଡ', en: 'Sec' },
  { name: 'diba_ratri', or: 'ଦିବା/ରାତ୍ରି', en: 'Day/Night' },
  { name: 'danda', or: 'ଦଣ୍ଡ', en: 'Danda' },
  { name: 'pala', or: 'ପଳ', en: 'Pala' },
  { name: 'bipala', or: 'ବିପଳ', en: 'Bipala' },
  { name: 'lagna', or: 'ଲଗ୍ନ', en: 'Lagna' },
  { name: 'gana', or: 'ଗଣ', en: 'Gana' },
  { name: 'barna', or: 'ବର୍ଣ୍ଣ', en: 'Varna' },
  { name: 'kshetra', or: 'କ୍ଷେତ୍ର', en: 'Kshetra' },
  { name: 'hora', or: 'ହୋରା', en: 'Hora' },
  { name: 'drekkana', or: 'ଦ୍ରେକାଣ', en: 'Drekkana' },
  { name: 'nabamsha', or: 'ନବାଂଶ', en: 'Navamsa' },
  { name: 'dwadasamsha', or: 'ଦ୍ୱାଦଶାଂଶ', en: 'Dwadasamsa' },
  { name: 'trimsamsha', or: 'ତ୍ରୀଶାଂଶ', en: 'Trimsamsa' },
  { name: 'nakshatra_mana', or: 'ନକ୍ଷତ୍ର ମାନ', en: 'Nakshatra Mana' },
  { name: 'nakshatra_bhoga', or: 'ନକ୍ଷତ୍ର ଭୋଗ', en: 'Nakshatra Bhoga' },
  { name: 'nakshatra_bhogya', or: 'ନକ୍ଷତ୍ର ଭୋଗ୍ୟ', en: 'Nakshatra Bhogya' },
  { name: 'dibamana', or: 'ଦିବାମାନ', en: 'Dibamana' },
  { name: 'ratrimana', or: 'ରାତ୍ରିମାନ', en: 'Ratrimana' },
  { name: 'ahoratra', or: 'ଅହୋରାତ୍ର', en: 'Ahoratra' },
  { name: 'garbha', or: 'ଗର୍ଭ', en: 'Garbha' },
  { name: 'putra_kanya', or: 'ପୁତ୍ର/କନ୍ୟା', en: 'Son/Daughter' },
];

const FOOTER_FIELDS: ReadonlyArray<FieldDef> = [
  { name: 'ghatabara', or: 'ଘାତବାର', en: 'Ghata Day' },
  { name: 'ghata_nakshatra', or: 'ଘାତ ନକ୍ଷତ୍ର', en: 'Ghata Nakshatra' },
  { name: 'ghata_tithi', or: 'ଘାତ ତିଥି', en: 'Ghata Tithi' },
  { name: 'shubha_graha', or: 'ଶୁଭ ଗ୍ରହ', en: 'Lucky Planet' },
  { name: 'shubha_nakshatra', or: 'ଶୁଭ ନକ୍ଷତ୍ର', en: 'Lucky Nakshatra' },
  { name: 'shubha_bara', or: 'ଶୁଭ ବାର', en: 'Lucky Day' },
  { name: 'shubha_ranga', or: 'ଶୁଭ ରଙ୍ଗ', en: 'Lucky Color' },
  { name: 'mulanka', or: 'ମୂଳାଙ୍କ', en: 'Mulanka' },
  { name: 'bhagyanka', or: 'ଭାଗ୍ୟାଙ୍କ', en: 'Bhagyanka' },
];

const GRAHA_LIST_FIELDS: ReadonlyArray<FieldDef> = [
  { name: 'gl_lagna', or: 'ଲଗ୍ନ', en: 'Lag' },
  { name: 'gl_sun', or: 'ର', en: 'Sun' },
  { name: 'gl_moon', or: 'ଚ', en: 'Moo' },
  { name: 'gl_mars', or: 'ମ', en: 'Mar' },
  { name: 'gl_mercury', or: 'ବୁ', en: 'Mer' },
  { name: 'gl_jupiter', or: 'ବୃ', en: 'Jup' },
  { name: 'gl_venus', or: 'ଶୁ', en: 'Ven' },
  { name: 'gl_saturn', or: 'ଶ', en: 'Sat' },
  { name: 'gl_rahu', or: 'ରା', en: 'Rah' },
  { name: 'gl_ketu', or: 'କେ', en: 'Ket' },
];

function getDefaultNowIst(): { date: string; time: string } {
  const ist = new Date(Date.now() + 5.5 * 3600 * 1000);
  return {
    date: ist.toISOString().slice(0, 10),
    time: ist.toISOString().slice(11, 16),
  };
}

function createDefaultState(): JatakaState {
  const now = getDefaultNowIst();
  return {
    fields: {},
    jatahaDay: '1',
    ahnaMode: 'purvaha',
    ahnaX: '',
    chartMode: 'manual',
    manualChart: {
      ...createEmptyManualChart(),
      lagnaRashiIndex: 0,
    },
    autoInput: {
      date: now.date,
      time: now.time,
      tzOffsetHours: '5.5',
      lat: '20.2961',
      lon: '85.8245',
      ayanamsa: 'lahiri',
    },
  };
}

function sanitizeJatakaState(parsed: Partial<JatakaState> | null | undefined): JatakaState {
  const fallback = createDefaultState();
  if (!parsed || typeof parsed !== 'object') return fallback;

  const cleanFields: Record<string, string> = {};
  if (parsed.fields && typeof parsed.fields === 'object') {
    for (const [k, v] of Object.entries(parsed.fields)) {
      if (typeof v === 'string') cleanFields[k] = v;
    }
  }

  const mc = parsed.manualChart;
  const lagna =
    mc &&
    typeof mc.lagnaRashiIndex === 'number' &&
    Number.isInteger(mc.lagnaRashiIndex) &&
    mc.lagnaRashiIndex >= 0 &&
    mc.lagnaRashiIndex <= 11
      ? mc.lagnaRashiIndex
      : mc?.lagnaRashiIndex === null
        ? null
        : 0;

  const validPlanets = new Set<string>(MANUAL_PLANET_ORDER);
  const planetsByRashi: Record<number, ManualPlanetId[]> = {};
  if (mc?.planetsByRashi && typeof mc.planetsByRashi === 'object') {
    for (let i = 0; i < 12; i++) {
      const list = mc.planetsByRashi[i];
      if (Array.isArray(list)) {
        const clean = list.filter(
          (id): id is ManualPlanetId =>
            typeof id === 'string' && validPlanets.has(id)
        );
        if (clean.length > 0) planetsByRashi[i] = Array.from(new Set(clean));
      }
    }
  }

  const customTextByRashi: Record<number, string> = {};
  if (mc?.customTextByRashi && typeof mc.customTextByRashi === 'object') {
    for (let i = 0; i < 12; i++) {
      const text = mc.customTextByRashi[i];
      if (typeof text === 'string' && text.length > 0) {
        customTextByRashi[i] = text;
      }
    }
  }

  const validDay = new Set<string>(['1', '2', '3', '4', '5', '6', '7']);
  const jatahaDay: JatahaDayNumber =
    typeof parsed.jatahaDay === 'string' && validDay.has(parsed.jatahaDay)
      ? (parsed.jatahaDay as JatahaDayNumber)
      : '1';
  const ahnaMode: AhnaMode =
    parsed.ahnaMode === 'paraha' ? 'paraha' : 'purvaha';
  const ahnaX = typeof parsed.ahnaX === 'string' ? parsed.ahnaX : '';

  const ai = parsed.autoInput;
  return {
    fields: cleanFields,
    jatahaDay,
    ahnaMode,
    ahnaX,
    chartMode: parsed.chartMode === 'auto' ? 'auto' : 'manual',
    manualChart: {
      lagnaRashiIndex: lagna,
      centerText: typeof mc?.centerText === 'string' ? mc.centerText : '',
      planetsByRashi,
      customTextByRashi,
    },
    autoInput: {
      date:
        typeof ai?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(ai.date)
          ? ai.date
          : fallback.autoInput.date,
      time: typeof ai?.time === 'string' ? ai.time : fallback.autoInput.time,
      tzOffsetHours:
        typeof ai?.tzOffsetHours === 'string'
          ? ai.tzOffsetHours
          : fallback.autoInput.tzOffsetHours,
      lat: typeof ai?.lat === 'string' ? ai.lat : fallback.autoInput.lat,
      lon: typeof ai?.lon === 'string' ? ai.lon : fallback.autoInput.lon,
      ayanamsa:
        ai?.ayanamsa === 'raman' ||
        ai?.ayanamsa === 'kp' ||
        ai?.ayanamsa === 'biraja_custom'
          ? ai.ayanamsa
          : 'lahiri',
    },
  };
}

function loadJatakaState(): JatakaState {
  const fallback = createDefaultState();
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(JATAKA_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<JatakaState>;
    return sanitizeJatakaState(parsed);
  } catch {
    return fallback;
  }
}

interface SavedJatakaProfile {
  id: string;
  title: string;
  dateLabel: string;
  updatedAt: string;
  state: JatakaState;
}

function loadSavedJatakaProfiles(): SavedJatakaProfile[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(JATAKA_PROFILES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SavedJatakaProfile =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as SavedJatakaProfile).id === 'string' &&
          typeof (item as SavedJatakaProfile).state === 'object'
      )
      .map((item) => ({
        id: item.id,
        title: typeof item.title === 'string' ? item.title : '',
        dateLabel: typeof item.dateLabel === 'string' ? item.dateLabel : '',
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : '',
        state: sanitizeJatakaState(item.state),
      }));
  } catch {
    return [];
  }
}

function persistSavedJatakaProfiles(list: SavedJatakaProfile[]): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    window.localStorage.setItem(
      JATAKA_PROFILES_STORAGE_KEY,
      JSON.stringify(list)
    );
    return true;
  } catch {
    return false;
  }
}

function findPlanetRashiInManual(
  planetsByRashi: Record<number, ManualPlanetId[]>,
  planetId: ManualPlanetId
): number | null {
  for (let i = 0; i < 12; i++) {
    if ((planetsByRashi[i] ?? []).includes(planetId)) return i;
  }
  return null;
}

function JatakaCornerOrnament({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      aria-hidden="true"
      className={`jataka-corner-ornament pointer-events-none select-none ${className}`}
    >
      <path
        className="jataka-orn-primary"
        d="M3 3 L31 3 L31 6.5 L6.5 6.5 L6.5 31 L3 31 Z"
        fill="#B91C1C"
        opacity="0.95"
      />
      <path
        className="jataka-orn-secondary"
        d="M11 11 L24 11 L24 13.5 L13.5 13.5 L13.5 24 L11 24 Z"
        fill="#EA580C"
        opacity="0.95"
      />
      <rect
        className="jataka-orn-diamond"
        x="17"
        y="17"
        width="4.5"
        height="4.5"
        transform="rotate(45 19.25 19.25)"
        fill="#D97706"
      />
    </svg>
  );
}

/**
 * Vector SVG Lord Ganesha emblem (top-left) styled in crisp traditional line art
 * harmonizing with Janma Patrika and printing cleanly in black & white.
 */
function JatakaGaneshaEmblem() {
  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label="Lord Ganesha"
      className="w-[54px] h-[54px] select-none shrink-0"
    >
      <path
        className="jataka-svg-accent-stroke"
        d="M22 46 A30 30 0 0 1 78 46"
        fill="none"
        stroke="#D97706"
        strokeWidth="2"
        strokeDasharray="2 3.5"
        strokeLinecap="round"
        opacity="0.9"
      />
      <path className="jataka-svg-primary-fill" d="M36 28 C37 20, 43 16, 50 15 C57 16, 63 20, 64 28 Z" fill="#B91C1C" />
      <path
        className="jataka-svg-accent-stroke"
        d="M42 16 C43 11, 47 9, 50 8 C53 9, 57 11, 58 16"
        fill="none"
        stroke="#EA580C"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle className="jataka-svg-primary-fill" cx="50" cy="6.5" r="2.2" fill="#D97706" />
      <path
        className="jataka-svg-accent-stroke"
        d="M34 29 Q50 25 66 29"
        fill="none"
        stroke="#EA580C"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        className="jataka-svg-primary-stroke"
        d="M33 34 C19 30, 10 38, 12 52 C13 62, 22 68, 30 63 C31 58, 31 52, 33 48"
        fill="none"
        stroke="#B91C1C"
        strokeWidth="3.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="jataka-svg-accent-stroke"
        d="M28 40 C20 39, 17 45, 19 52 C20 57, 25 59, 28 56"
        fill="none"
        stroke="#EA580C"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        className="jataka-svg-primary-stroke"
        d="M67 34 C81 30, 90 38, 88 52 C87 62, 78 68, 70 63 C69 58, 69 52, 67 48"
        fill="none"
        stroke="#B91C1C"
        strokeWidth="3.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="jataka-svg-accent-stroke"
        d="M72 40 C80 39, 83 45, 81 52 C80 57, 75 59, 72 56"
        fill="none"
        stroke="#EA580C"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        className="jataka-svg-primary-stroke"
        d="M34 32 C34 27, 66 27, 66 32 C68 42, 67 54, 60 61"
        fill="none"
        stroke="#B91C1C"
        strokeWidth="3.1"
        strokeLinecap="round"
      />
      <path
        className="jataka-svg-primary-stroke"
        d="M34 32 C32 42, 33 54, 40 61"
        fill="none"
        stroke="#B91C1C"
        strokeWidth="3.1"
        strokeLinecap="round"
      />
      <path
        className="jataka-svg-accent-stroke"
        d="M46 34 C46 40, 54 40, 54 34"
        fill="none"
        stroke="#D97706"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <line className="jataka-svg-primary-stroke" x1="50" y1="33" x2="50" y2="41.5" stroke="#B91C1C" strokeWidth="2.2" strokeLinecap="round" />
      <circle className="jataka-svg-ink-fill" cx="50" cy="44" r="1.5" fill="#B91C1C" />
      <path className="jataka-svg-ink-stroke" d="M38 45 Q42.5 42.5 46 45" fill="none" stroke="#1C1917" strokeWidth="2.1" strokeLinecap="round" />
      <circle className="jataka-svg-ink-fill" cx="42.5" cy="47.5" r="1.6" fill="#1C1917" />
      <path className="jataka-svg-ink-stroke" d="M54 45 Q57.5 42.5 62 45" fill="none" stroke="#1C1917" strokeWidth="2.1" strokeLinecap="round" />
      <circle className="jataka-svg-ink-fill" cx="57.5" cy="47.5" r="1.6" fill="#1C1917" />
      <path className="jataka-svg-accent-stroke" d="M40 59 L36 65" fill="none" stroke="#D97706" strokeWidth="2.4" strokeLinecap="round" />
      <path className="jataka-svg-accent-stroke" d="M60 59 Q64 64 67 66" fill="none" stroke="#D97706" strokeWidth="2.4" strokeLinecap="round" />
      <path
        className="jataka-svg-primary-stroke"
        d="M45 50 C43 60, 44 74, 52 80 C61 86, 72 82, 71 73 C70 67, 62 67, 61 73 C60 76, 63 78, 65 76"
        fill="none"
        stroke="#B91C1C"
        strokeWidth="4.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="jataka-svg-primary-stroke"
        d="M55 50 C54 58, 54 66, 58 70"
        fill="none"
        stroke="#B91C1C"
        strokeWidth="2.7"
        strokeLinecap="round"
      />
      <path
        className="jataka-svg-accent-stroke"
        d="M32 88 Q50 93 68 88"
        fill="none"
        stroke="#EA580C"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <circle className="jataka-svg-primary-fill" cx="50" cy="92.5" r="2.1" fill="#D97706" />
    </svg>
  );
}

/**
 * Vector SVG Lord Shiva & Goddess Parvati (Uma-Maheshwara) emblem (top-right)
 * crafted in matching traditional sacred Indian line art for crisp color & B&W printing.
 */
function JatakaShivaParvatiEmblem() {
  return (
    <svg
      viewBox="0 0 112 100"
      role="img"
      aria-label="Lord Shiva and Goddess Parvati"
      className="w-[60px] h-[54px] select-none shrink-0"
    >
      {/* Sacred prabha mandala halo behind both deities */}
      <path
        className="jataka-svg-accent-stroke"
        d="M14 58 A42 42 0 0 1 98 58"
        fill="none"
        stroke="#D97706"
        strokeWidth="2"
        strokeDasharray="2 3.5"
        strokeLinecap="round"
        opacity="0.9"
      />

      {/* Trishul rising behind Lord Shiva on the left */}
      <line className="jataka-svg-primary-stroke" x1="15" y1="16" x2="15" y2="80" stroke="#B91C1C" strokeWidth="2.4" strokeLinecap="round" />
      <path
        className="jataka-svg-primary-stroke"
        d="M9 17 C9 26, 21 26, 21 17"
        fill="none"
        stroke="#B91C1C"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <path className="jataka-svg-primary-stroke" d="M15 11 L15 19" stroke="#B91C1C" strokeWidth="2.4" strokeLinecap="round" />
      <path className="jataka-svg-accent-stroke" d="M11 32 Q15 35 19 32 Q15 29 11 32 Z" fill="none" stroke="#EA580C" strokeWidth="1.6" />

      {/* LORD SHIVA (Left Figure) */}
      {/* Jatamukuta (matted locks topknot) & crescent moon */}
      <path
        className="jataka-svg-primary-fill"
        d="M31 28 C31 19, 36 14, 41 13 C46 14, 51 19, 51 28 Z"
        fill="#B91C1C"
      />
      <circle className="jataka-svg-accent-stroke" cx="41" cy="11.5" r="2.2" fill="none" stroke="#D97706" strokeWidth="1.7" />
      {/* Crescent moon (Chandra) on left side of Jatamukuta */}
      <path
        className="jataka-svg-accent-stroke"
        d="M31 18 C28.5 21, 30 24.5, 33.5 24"
        fill="none"
        stroke="#D97706"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Head / Face contour */}
      <path
        className="jataka-svg-primary-stroke"
        d="M30 29 C30 26, 52 26, 52 29 C53 40, 49 51, 41 53 C33 51, 29 40, 30 29 Z"
        fill="none"
        stroke="#B91C1C"
        strokeWidth="2.7"
        strokeLinejoin="round"
      />
      {/* Elongated ears with kundala */}
      <path className="jataka-svg-accent-stroke" d="M29.5 36 C27 38, 27.5 44, 30 45" fill="none" stroke="#EA580C" strokeWidth="1.9" strokeLinecap="round" />
      <circle className="jataka-svg-accent-fill" cx="29" cy="46.5" r="1.4" fill="#D97706" />
      {/* Tripundra (three horizontal sacred lines) & third eye */}
      <line className="jataka-svg-ink-stroke" x1="35" y1="31.5" x2="47" y2="31.5" stroke="#1C1917" strokeWidth="1.4" strokeLinecap="round" />
      <line className="jataka-svg-ink-stroke" x1="35.5" y1="34" x2="46.5" y2="34" stroke="#1C1917" strokeWidth="1.4" strokeLinecap="round" />
      <circle className="jataka-svg-accent-fill" cx="41" cy="36.3" r="1.3" fill="#B91C1C" />
      {/* Meditative eyes, nose & calm mouth */}
      <path className="jataka-svg-ink-stroke" d="M34 39.5 Q36.5 41.2 39 39.5" fill="none" stroke="#1C1917" strokeWidth="1.8" strokeLinecap="round" />
      <path className="jataka-svg-ink-stroke" d="M43 39.5 Q45.5 41.2 48 39.5" fill="none" stroke="#1C1917" strokeWidth="1.8" strokeLinecap="round" />
      <path className="jataka-svg-ink-stroke" d="M41 40 L41 44.5" fill="none" stroke="#1C1917" strokeWidth="1.4" strokeLinecap="round" />
      <path className="jataka-svg-ink-stroke" d="M38 47.5 Q41 49.2 44 47.5" fill="none" stroke="#1C1917" strokeWidth="1.6" strokeLinecap="round" />
      {/* Shoulders & Rudraksha Mala */}
      <path
        className="jataka-svg-primary-stroke"
        d="M24 76 C24 62, 31 56, 41 56 C50 56, 55 61, 57 74"
        fill="none"
        stroke="#B91C1C"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        className="jataka-svg-accent-stroke"
        d="M34 57 Q41 66 48 57"
        fill="none"
        stroke="#EA580C"
        strokeWidth="2"
        strokeDasharray="1.5 2.6"
        strokeLinecap="round"
      />

      {/* GODDESS PARVATI (Right Figure) */}
      {/* Decorative Crown / Mukuta */}
      <path
        className="jataka-svg-primary-fill"
        d="M65 30 L68 20 L74 16 L80 20 L83 30 Z"
        fill="#EA580C"
      />
      <circle className="jataka-svg-accent-fill" cx="74" cy="14" r="1.8" fill="#D97706" />
      {/* Head & Veil/Pallu */}
      <path
        className="jataka-svg-primary-stroke"
        d="M64 31 C64 28, 84 28, 84 31 C85 41, 81 51, 74 53 C67 51, 63 41, 64 31 Z"
        fill="none"
        stroke="#B91C1C"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        className="jataka-svg-accent-stroke"
        d="M84 27 C93 33, 96 52, 92 75"
        fill="none"
        stroke="#EA580C"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Forehead Bindu & serene eyes */}
      <circle className="jataka-svg-accent-fill" cx="74" cy="34.5" r="1.7" fill="#B91C1C" />
      <path className="jataka-svg-ink-stroke" d="M67.5 39 Q70 37.2 72.5 39" fill="none" stroke="#1C1917" strokeWidth="1.7" strokeLinecap="round" />
      <path className="jataka-svg-ink-stroke" d="M75.5 39 Q78 37.2 80.5 39" fill="none" stroke="#1C1917" strokeWidth="1.7" strokeLinecap="round" />
      <circle className="jataka-svg-ink-fill" cx="70" cy="40.5" r="1.2" fill="#1C1917" />
      <circle className="jataka-svg-ink-fill" cx="78" cy="40.5" r="1.2" fill="#1C1917" />
      <path className="jataka-svg-ink-stroke" d="M71.5 47.5 Q74 49 76.5 47.5" fill="none" stroke="#1C1917" strokeWidth="1.5" strokeLinecap="round" />
      {/* Shoulders & Necklace */}
      <path
        className="jataka-svg-primary-stroke"
        d="M58 75 C59 62, 65 56, 74 56 C83 56, 89 62, 90 76"
        fill="none"
        stroke="#B91C1C"
        strokeWidth="2.7"
        strokeLinecap="round"
      />
      <path
        className="jataka-svg-accent-stroke"
        d="M67 57 Q74 64 81 57"
        fill="none"
        stroke="#D97706"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Unified Lotus Pedestal */}
      <path
        className="jataka-svg-accent-stroke"
        d="M22 85 Q56 92 90 85"
        fill="none"
        stroke="#EA580C"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        className="jataka-svg-primary-stroke"
        d="M32 82 Q44 77 56 83 Q68 77 80 82"
        fill="none"
        stroke="#D97706"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Prominent vector SVG auspicious Swastik emblem matching Ganesha & Shiva-Parvati artwork.
 */
function JatakaSwastikEmblem() {
  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label="Swastik"
      className="w-[48px] h-[48px] select-none shrink-0"
    >
      <circle
        className="jataka-svg-accent-stroke"
        cx="50"
        cy="50"
        r="44"
        fill="none"
        stroke="#EA580C"
        strokeWidth="1.6"
        strokeDasharray="2.5 3.5"
        opacity="0.85"
      />
      <g
        className="jataka-svg-primary-stroke"
        fill="none"
        stroke="#B91C1C"
        strokeWidth="8.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M50 50 V19 H81" />
        <path d="M50 50 H81 V81" />
        <path d="M50 50 V81 H19" />
        <path d="M50 50 H19 V19" />
        <path d="M81 19 L87 25" strokeWidth="5.5" />
        <path d="M81 81 L75 87" strokeWidth="5.5" />
        <path d="M19 81 L13 75" strokeWidth="5.5" />
        <path d="M19 19 L25 13" strokeWidth="5.5" />
      </g>
      <circle className="jataka-svg-accent-fill" cx="34.5" cy="34.5" r="5" fill="#EA580C" />
      <circle className="jataka-svg-accent-fill" cx="65.5" cy="34.5" r="5" fill="#EA580C" />
      <circle className="jataka-svg-accent-fill" cx="65.5" cy="65.5" r="5" fill="#EA580C" />
      <circle className="jataka-svg-accent-fill" cx="34.5" cy="65.5" r="5" fill="#EA580C" />
    </svg>
  );
}

interface JatakaViewProps {
  lang: Language;
  useOdiaDigits: boolean;
  showHouseNumbers: boolean;
}

export function JatakaView({
  lang,
  useOdiaDigits,
  showHouseNumbers,
}: JatakaViewProps) {
  const or = lang === 'or';
  const d = (val: string | number) => localizeDigits(val, useOdiaDigits);
  const sheetRef = useRef<HTMLDivElement | null>(null);

  const [state, setState] = useState<JatakaState>(() => loadJatakaState());
  const [savedProfiles, setSavedProfiles] = useState<SavedJatakaProfile[]>(() =>
    loadSavedJatakaProfiles()
  );
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [savedPanelOpen, setSavedPanelOpen] = useState<boolean>(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState<boolean>(false);
  const [editSurfaceMode, setEditSurfaceMode] = useState<'sheet' | 'form'>('sheet');
  const [sheetCompact, setSheetCompact] = useState<boolean>(false);
  const [sheetOverflow, setSheetOverflow] = useState<boolean>(false);
  const [activeBoxIndex, setActiveBoxIndex] = useState<number | null>(null);
  const [editingCenter, setEditingCenter] = useState<boolean>(false);
  const [computingChart, setComputingChart] = useState<boolean>(false);
  const [exportState, setExportState] = useState<'idle' | 'pdf' | 'jpg' | 'share'>('idle');
  const [colorMode, setColorMode] = useState<'color' | 'bw'>('color');
  const [exportCapture, setExportCapture] = useState<boolean>(false);
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(JATAKA_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  // Single-A4 Print Overflow Guard: automatically tightens sheet spacing on tall inputs & warns if it still exceeds 1 A4 sheet
  useEffect(() => {
    const node = sheetRef.current;
    if (!node) return;
    const measure = () => {
      const h = Math.ceil(node.scrollHeight);
      if (h > 1134) {
        setSheetCompact(true);
        setSheetOverflow(true);
      } else if (h > 1126) {
        setSheetCompact(true);
        setSheetOverflow(false);
      } else {
        setSheetOverflow(false);
        if (h < 1075) {
          setSheetCompact(false);
        }
      }
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(node);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [state, lang]);

  const setField = (name: string, value: string) => {
    setState((prev) => ({
      ...prev,
      fields: { ...prev.fields, [name]: value },
    }));
  };

  const getField = (name: string) => state.fields[name] ?? '';

  const setAutoField = <K extends keyof JatakaAutoInput>(
    key: K,
    value: JatakaAutoInput[K]
  ) => {
    setState((prev) => ({
      ...prev,
      autoInput: { ...prev.autoInput, [key]: value },
    }));
  };

  const handleSetLagnaRashi = (idx: number | null) => {
    setState((prev) => ({
      ...prev,
      manualChart: { ...prev.manualChart, lagnaRashiIndex: idx },
    }));
  };

  const handleTogglePlanetInBox = (rashiIdx: number, pid: ManualPlanetId) => {
    setState((prev) => {
      const current = prev.manualChart.planetsByRashi[rashiIdx] ?? [];
      const next = current.includes(pid)
        ? current.filter((p) => p !== pid)
        : [...current, pid];
      return {
        ...prev,
        manualChart: {
          ...prev.manualChart,
          planetsByRashi: {
            ...prev.manualChart.planetsByRashi,
            [rashiIdx]: next,
          },
        },
      };
    });
  };

  const handleChangeBoxCustomText = (rashiIdx: number, text: string) => {
    setState((prev) => ({
      ...prev,
      manualChart: {
        ...prev.manualChart,
        customTextByRashi: {
          ...prev.manualChart.customTextByRashi,
          [rashiIdx]: text,
        },
      },
    }));
  };

  const handleClearBox = (rashiIdx: number) => {
    setState((prev) => {
      const nextPlanets = { ...prev.manualChart.planetsByRashi };
      const nextCustom = { ...prev.manualChart.customTextByRashi };
      delete nextPlanets[rashiIdx];
      delete nextCustom[rashiIdx];
      return {
        ...prev,
        manualChart: {
          ...prev.manualChart,
          planetsByRashi: nextPlanets,
          customTextByRashi: nextCustom,
        },
      };
    });
  };

  const handleChangeCenterText = (text: string) => {
    setState((prev) => ({
      ...prev,
      manualChart: { ...prev.manualChart, centerText: text },
    }));
  };

  const handleClearChart = () => {
    setState((prev) => ({
      ...prev,
      manualChart: createEmptyManualChart(),
    }));
    setActiveBoxIndex(null);
    setEditingCenter(false);
    setStatusMsg({
      kind: 'ok',
      text: or
        ? 'ଲଗ୍ନ ଚକ୍ରର ସମସ୍ତ ମାନ ଖାଲି କରାଗଲା।'
        : 'All values inside the Lagna chart have been cleared.',
    });
  };

  const handleAssignPlanetToRashi = (
    planetId: ManualPlanetId,
    rashiIndex: number | null
  ) => {
    setState((prev) => {
      const nextPlanets: Record<number, ManualPlanetId[]> = {
        ...prev.manualChart.planetsByRashi,
      };
      const nextCustom = { ...prev.manualChart.customTextByRashi };
      for (let i = 0; i < 12; i++) {
        if (nextPlanets[i]?.includes(planetId)) {
          const rem = nextPlanets[i].filter((p) => p !== planetId);
          if (rem.length > 0) nextPlanets[i] = rem;
          else delete nextPlanets[i];
        }
      }
      if (rashiIndex !== null) {
        delete nextCustom[rashiIndex];
        const existing = nextPlanets[rashiIndex] ?? [];
        nextPlanets[rashiIndex] = Array.from(new Set([...existing, planetId]));
      }
      return {
        ...prev,
        manualChart: {
          ...prev.manualChart,
          planetsByRashi: nextPlanets,
          customTextByRashi: nextCustom,
        },
      };
    });
  };

  const handleSaveJatakaProfile = () => {
    const id =
      activeProfileId ||
      `jataka_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const title =
      getField('jataka_nama').trim() ||
      getField('pita_nama').trim() ||
      getField('tarikha').trim() ||
      (or ? 'ନାମହୀନ ଜାତକ' : 'Untitled Jataka');
    const dateLabel = getField('tarikha').trim() || state.autoInput.date;
    const entry: SavedJatakaProfile = {
      id,
      title,
      dateLabel,
      updatedAt: new Date().toISOString(),
      state,
    };
    const nextList = [entry, ...savedProfiles.filter((item) => item.id !== id)];
    if (persistSavedJatakaProfiles(nextList)) {
      setSavedProfiles(nextList);
      setActiveProfileId(id);
      setStatusMsg({
        kind: 'ok',
        text: or
          ? 'ଜାତକ ବ୍ରାଉଜର୍‌ରେ ସଂରକ୍ଷିତ ହେଲା।'
          : 'Jataka saved locally in your browser.',
      });
    } else {
      setStatusMsg({
        kind: 'err',
        text: or ? 'ସଂରକ୍ଷଣ ସମ୍ଭବ ହେଲା ନାହିଁ।' : 'Could not save Jataka.',
      });
    }
  };

  const handleLoadJatakaProfile = (item: SavedJatakaProfile) => {
    setState(sanitizeJatakaState(item.state));
    setActiveProfileId(item.id);
    setActiveBoxIndex(null);
    setEditingCenter(false);
    setSavedPanelOpen(false);
    setSheetCompact(false);
    setStatusMsg({
      kind: 'ok',
      text: or
        ? `"${item.title}" ଜାତକ ଲୋଡ୍ ହେଲା।`
        : `Loaded "${item.title}".`,
    });
  };

  const handleDeleteJatakaProfile = (id: string) => {
    const nextList = savedProfiles.filter((item) => item.id !== id);
    persistSavedJatakaProfiles(nextList);
    setSavedProfiles(nextList);
    if (activeProfileId === id) setActiveProfileId(null);
    setStatusMsg({
      kind: 'ok',
      text: or ? 'ସଂରକ୍ଷିତ ଜାତକ ହଟାଗଲା।' : 'Saved Jataka deleted.',
    });
  };

  const handleResetAllJataka = () => {
    setState(createDefaultState());
    setActiveProfileId(null);
    setActiveBoxIndex(null);
    setEditingCenter(false);
    setConfirmResetOpen(false);
    setSheetCompact(false);
    setSheetOverflow(false);
    setStatusMsg({
      kind: 'ok',
      text: or
        ? 'ସମସ୍ତ ତଥ୍ୟ ସଫା କରି ନୂଆ ଜାତକ ଆରମ୍ଭ କରାଗଲା।'
        : 'All fields cleared — started a new Jataka.',
    });
  };

  const handleAutoComputeLagnaChart = async (target: JatakaAutoInput) => {
    const latNum = Number(target.lat);
    const lonNum = Number(target.lon);
    const tzNum = Number(target.tzOffsetHours);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(target.date) ||
      !Number.isFinite(latNum) ||
      !Number.isFinite(lonNum) ||
      !Number.isFinite(tzNum) ||
      latNum < -90 ||
      latNum > 90 ||
      lonNum < -180 ||
      lonNum > 180 ||
      tzNum < -14 ||
      tzNum > 14
    ) {
      setStatusMsg({
        kind: 'err',
        text: or
          ? 'ଦୟାକରି ସଠିକ୍ ତାରିଖ, ସମୟ, ଅକ୍ଷାଂଶ ଓ ଦ୍ରାଘିମା ଦିଅନ୍ତୁ।'
          : 'Please enter valid date, time, timezone, latitude, and longitude.',
      });
      return;
    }

    setComputingChart(true);
    setStatusMsg(null);
    try {
      const result = await computeSwissChart({
        date: target.date,
        time: target.time.length === 5 ? `${target.time}:00` : target.time,
        tzOffsetHours: tzNum,
        lat: latNum,
        lon: lonNum,
        ayanamsa: target.ayanamsa,
        customOffsetDeg: 0,
        includeNodes: true,
        forceOffline: true,
      });

      const planetsByRashi: Record<number, ManualPlanetId[]> = {};
      const addPlanet = (rashiIdx: number, pid: ManualPlanetId) => {
        if (!planetsByRashi[rashiIdx]) planetsByRashi[rashiIdx] = [];
        planetsByRashi[rashiIdx].push(pid);
      };
      const bodyIdMap: Partial<Record<string, ManualPlanetId>> = {
        sun: 'sun',
        moon: 'moon',
        mars: 'mars',
        mercury: 'mercury',
        jupiter: 'jupiter',
        venus: 'venus',
        saturn: 'saturn',
      };
      for (const b of result.bodies) {
        const mapped = bodyIdMap[b.id];
        if (mapped) addPlanet(b.rashiIndex, mapped);
      }
      // Strictly Medium (Mean) Rahu & Ketu only — no degrees or retrograde tags
      if (result.nodes?.mean) {
        addPlanet(result.nodes.mean.rahu.rashiIndex, 'rahu');
        addPlanet(result.nodes.mean.ketu.rashiIndex, 'ketu');
      }

      const moon = result.bodies.find((b) => b.id === 'moon');
      setState((prev) => ({
        ...prev,
        manualChart: {
          lagnaRashiIndex: result.lagna.rashiIndex,
          centerText: moon ? `${moon.nakshatraIndex + 1}/${moon.rashiIndex + 1}` : '',
          planetsByRashi,
          customTextByRashi: {},
        },
      }));
      setActiveBoxIndex(null);
      setEditingCenter(false);
      setStatusMsg({
        kind: 'ok',
        text: or
          ? 'ସ୍ୱିସ୍ ଏଫେମେରିସ୍ ଅନୁସାରେ ଲଗ୍ନ ଚକ୍ର ସ୍ୱୟଂଚାଳିତ ଭାବରେ ପୂରଣ ହେଲା (କେବଳ ମଧ୍ୟମ ରାହୁ/କେତୁ)।'
          : 'Lagna chart filled automatically from Swiss Ephemeris (medium Rahu/Ketu only).',
      });
    } catch (err) {
      setStatusMsg({
        kind: 'err',
        text:
          err instanceof Error
            ? err.message
            : or
              ? 'ଲଗ୍ନ ଚକ୍ର ଗଣନା ହୋଇପାରିଲା ନାହିଁ।'
              : 'Unable to compute Lagna chart.',
      });
    } finally {
      setComputingChart(false);
    }
  };

  const handleSetChartMode = (mode: 'manual' | 'auto') => {
    setActiveBoxIndex(null);
    setEditingCenter(false);
    setState((prev) => ({ ...prev, chartMode: mode }));
    if (mode === 'auto') {
      void handleAutoComputeLagnaChart(state.autoInput);
    }
  };

  const makeFileSlug = () => {
    const raw = (getField('jataka_nama') || state.autoInput.date || 'jataka')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\u0B00-\u0B7F]+/gi, '-')
      .replace(/^-+|-+$/g, '');
    return `jataka-${or ? 'odia' : 'english'}-${raw || 'sheet'}`;
  };

  const captureSheetJpeg = async (
    targetMode: 'color' | 'bw' = colorMode
  ): Promise<string> => {
    const node = sheetRef.current;
    if (!node) throw new Error('Jataka sheet unavailable');

    setActiveBoxIndex(null);
    setEditingCenter(false);
    setExportCapture(true);

    // Wait two frames so React renders static underlined values & chosen Color/B&W surface before capture
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );
    await new Promise((r) => setTimeout(r, 70));

    try {
      if (typeof document !== 'undefined' && document.fonts?.ready) {
        await document.fonts.ready;
      }
      const captureHeight = Math.max(PATRIKA_BASE_HEIGHT, Math.ceil(node.scrollHeight));
      const baseOpts = {
        width: JATAKA_EXPORT_WIDTH,
        height: captureHeight,
        quality: 0.95,
        pixelRatio: 2,
        backgroundColor: targetMode === 'bw' ? '#FFFFFF' : '#FFFBEB',
        cacheBust: true,
        style: {
          margin: '0',
          transform: 'none',
          width: `${JATAKA_EXPORT_WIDTH}px`,
          maxWidth: `${JATAKA_EXPORT_WIDTH}px`,
        },
        filter: (el: HTMLElement) =>
          !(el instanceof HTMLElement && el.classList.contains('no-print')),
      };
      try {
        return await toJpeg(node, baseOpts);
      } catch {
        try {
          return await toJpeg(node, { ...baseOpts, pixelRatio: 1.25 });
        } catch {
          return await toJpeg(node, {
            ...baseOpts,
            pixelRatio: 1.25,
            skipFonts: true,
          });
        }
      }
    } finally {
      setExportCapture(false);
    }
  };

  const renderPreview = async (mode: 'color' | 'bw') => {
    setPreviewLoading(true);
    try {
      const dataUrl = await captureSheetJpeg(mode);
      setPreviewDataUrl(dataUrl);
    } catch {
      setStatusMsg({
        kind: 'err',
        text: or
          ? 'ପ୍ରିଭ୍ୟୁ ପ୍ରସ୍ତୁତ ହୋଇପାରିଲା ନାହିଁ।'
          : 'Unable to render preview.',
      });
      setPreviewOpen(false);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleOpenPreview = () => {
    setStatusMsg(null);
    setPreviewOpen(true);
    void renderPreview(colorMode);
  };

  const handleChangeColorMode = (mode: 'color' | 'bw') => {
    setColorMode(mode);
    if (previewOpen) {
      void renderPreview(mode);
    }
  };

  const handleDownloadJpg = async () => {
    setExportState('jpg');
    setStatusMsg(null);
    try {
      const dataUrl = await captureSheetJpeg(colorMode);
      await downloadDataUrl(dataUrl, `${makeFileSlug()}-${colorMode}.jpg`);
      setStatusMsg({
        kind: 'ok',
        text: or
          ? colorMode === 'bw'
            ? 'କଳା-ଧଳା JPG ଡାଉନଲୋଡ୍ ସମ୍ପୂର୍ଣ୍ଣ ହେଲା।'
            : 'ରଙ୍ଗୀନ JPG ଡାଉନଲୋଡ୍ ସମ୍ପୂର୍ଣ୍ଣ ହେଲା।'
          : `${colorMode === 'bw' ? 'Black & white' : 'Color'} JPG downloaded.`,
      });
    } catch {
      setStatusMsg({
        kind: 'err',
        text: or
          ? 'JPG ଡାଉନଲୋଡ୍ ହୋଇପାରିଲା ନାହିଁ।'
          : 'Unable to export JPG.',
      });
    } finally {
      setExportState('idle');
    }
  };

  const handleShareSheet = async () => {
    setExportState('share');
    setStatusMsg(null);
    try {
      const dataUrl = await captureSheetJpeg(colorMode);
      const blob = await dataUrlToBlob(dataUrl);
      const title =
        getField('jataka_nama').trim() || (or ? 'ଜାତକ' : 'Jataka');
      const result = await shareFileOrDownload(
        blob,
        `${makeFileSlug()}-${colorMode}.jpg`,
        title
      );
      if (result === 'shared') {
        setStatusMsg({
          kind: 'ok',
          text: or ? 'ସଫଳତାର ସହ ସେୟାର୍ ହେଲା।' : 'Shared successfully.',
        });
      } else if (result === 'downloaded') {
        setStatusMsg({
          kind: 'ok',
          text: or
            ? 'ଏହି ବ୍ରାଉଜର୍‌ରେ ସିଧା ସେୟାର୍ ଉପଲବ୍ଧ ନଥିବାରୁ JPG ଡାଉନଲୋଡ୍ ହେଲା।'
            : 'Direct system share unavailable — JPG downloaded instead.',
        });
      }
    } catch {
      setStatusMsg({
        kind: 'err',
        text: or
          ? 'ସେୟାର୍ ହୋଇପାରିଲା ନାହିଁ।'
          : 'Unable to share Jataka.',
      });
    } finally {
      setExportState('idle');
    }
  };

  const handleDownloadPdf = async () => {
    setExportState('pdf');
    setStatusMsg(null);
    try {
      const dataUrl = await captureSheetJpeg(colorMode);
      const img = new Image();
      img.src = dataUrl;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image load failed'));
      });

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 4;
      const maxW = pageW - margin * 2;
      const maxH = pageH - margin * 2;
      const ratio = img.naturalWidth / img.naturalHeight;

      let drawW = maxW;
      let drawH = drawW / ratio;
      if (drawH > maxH) {
        drawH = maxH;
        drawW = drawH * ratio;
      }
      const x = (pageW - drawW) / 2;
      const y = (pageH - drawH) / 2;
      pdf.addImage(dataUrl, 'JPEG', x, y, drawW, drawH, undefined, 'FAST');
      await downloadPdfBlob(
        pdf.output('blob'),
        `${makeFileSlug()}-${colorMode}.pdf`
      );
      setStatusMsg({
        kind: 'ok',
        text: or
          ? colorMode === 'bw'
            ? 'କଳା-ଧଳା PDF ଡାଉନଲୋଡ୍ ସମ୍ପୂର୍ଣ୍ଣ ହେଲା।'
            : 'ରଙ୍ଗୀନ PDF ଡାଉନଲୋଡ୍ ସମ୍ପୂର୍ଣ୍ଣ ହେଲା।'
          : `${colorMode === 'bw' ? 'Black & white' : 'Color'} PDF downloaded.`,
      });
    } catch {
      setStatusMsg({
        kind: 'err',
        text: or
          ? 'PDF ଡାଉନଲୋଡ୍ ହୋଇପାରିଲା ନାହିଁ।'
          : 'Unable to export PDF.',
      });
    } finally {
      setExportState('idle');
    }
  };

  const handlePrint = () => {
    setActiveBoxIndex(null);
    setEditingCenter(false);
    setTimeout(() => window.print(), 60);
  };

  const renderInlineField = (f: FieldDef) => {
    const val = getField(f.name);
    const mirrorText = val.length > 0 ? val : '\u00A0';
    return (
      <span className="jataka-autosize">
        <span className="jataka-autosize-mirror" aria-hidden="true">
          {mirrorText}
        </span>
        {exportCapture ? (
          <span className="jataka-autosize-val">
            {val.trim() ? val.trim() : '\u00A0'}
          </span>
        ) : (
          <input
            type="text"
            name={f.name}
            value={val}
            aria-label={or ? f.or : f.en}
            onChange={(e) => setField(f.name, e.target.value)}
            className="jataka-autosize-input"
          />
        )}
      </span>
    );
  };

  const chartEditable = state.chartMode === 'manual' && !exportCapture;

  return (
    <div className="space-y-4">
      {/* Compact Android-friendly Toolbar — Easy Form/Sheet + Save/Saved/New + Manual/Auto + Clear Chart + Color/B&W + Preview/Share/JPG/PDF/Print */}
      <div className="no-print max-w-[794px] mx-auto flex flex-col gap-2 bg-[#FFFBEB] border border-[#EA580C]/45 px-3 sm:px-4 py-2.5 rounded-lg shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="text-sm font-bold text-[#991B1B] font-display-odia whitespace-nowrap mr-0.5">
              {or ? 'ଜାତକ' : 'Jataka'}
            </span>

            {/* Sheet vs Mobile-friendly Easy Form Toggle */}
            <div
              className="inline-flex p-0.5 bg-[#FEF3C7] border border-[#EA580C]/35 rounded-md"
              role="group"
              aria-label={or ? 'ସମ୍ପାଦନା ପଦ୍ଧତି' : 'Edit Mode'}
            >
              <button
                type="button"
                onClick={() => setEditSurfaceMode('sheet')}
                className={`min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap cursor-pointer ${
                  editSurfaceMode === 'sheet'
                    ? 'bg-white text-[#991B1B] shadow-xs'
                    : 'text-[#9A3412] hover:text-[#7C2D12]'
                }`}
              >
                {or ? 'A4 ପୃଷ୍ଠା' : 'Sheet'}
              </button>
              <button
                type="button"
                onClick={() => setEditSurfaceMode('form')}
                className={`min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap inline-flex items-center gap-1 cursor-pointer ${
                  editSurfaceMode === 'form'
                    ? 'bg-[#EA580C] text-white shadow-xs'
                    : 'text-[#9A3412] hover:text-[#7C2D12]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>{or ? 'ସହଜ ଫର୍ମ' : 'Easy Form'}</span>
              </button>
            </div>

            <div
              className="inline-flex p-0.5 bg-[#FEF3C7] border border-[#EA580C]/35 rounded-md"
              role="group"
              aria-label={or ? 'ଲଗ୍ନ ଚକ୍ର ମୋଡ୍' : 'Lagna Chart Mode'}
            >
              <button
                type="button"
                onClick={() => handleSetChartMode('manual')}
                className={`min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  state.chartMode === 'manual'
                    ? 'bg-white text-[#991B1B] shadow-xs'
                    : 'text-[#9A3412] hover:text-[#7C2D12]'
                }`}
              >
                {or ? 'ମାନୁଆଲ୍' : 'Manual'}
              </button>
              <button
                type="button"
                onClick={() => handleSetChartMode('auto')}
                className={`min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  state.chartMode === 'auto'
                    ? 'bg-[#B91C1C] text-white shadow-xs'
                    : 'text-[#9A3412] hover:text-[#7C2D12]'
                }`}
              >
                {or ? 'ସ୍ୱିସ୍ ଅଟୋ' : 'Auto'}
              </button>
            </div>

            <button
              type="button"
              onClick={handleClearChart}
              className="min-h-[34px] px-2.5 py-1 text-xs font-semibold text-[#991B1B] bg-white border border-[#EA580C]/50 hover:bg-[#FEF3C7] rounded-md inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              title={or ? 'ଲଗ୍ନ ଚକ୍ରର ସମସ୍ତ ମାନ ଖାଲି କରନ୍ତୁ' : 'Clear all values inside the Lagna chart'}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{or ? 'ଚକ୍ର ଖାଲି' : 'Clear Chart'}</span>
            </button>
          </div>

          {/* Save / Saved List / New-Clear-All */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleSaveJatakaProfile}
              className="min-h-[34px] px-2.5 py-1 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-md inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{or ? 'ସଂରକ୍ଷଣ' : 'Save'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSavedPanelOpen((v) => !v)}
              className={`min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded-md inline-flex items-center gap-1 whitespace-nowrap cursor-pointer border transition-colors ${
                savedPanelOpen
                  ? 'bg-[#991B1B] text-white border-[#991B1B]'
                  : 'bg-white text-[#991B1B] border-[#EA580C]/45 hover:bg-[#FEF3C7]'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>
                {or
                  ? `ସଂରକ୍ଷିତ (${d(savedProfiles.length)})`
                  : `Saved (${d(savedProfiles.length)})`}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmResetOpen((v) => !v)}
              className="min-h-[34px] px-2.5 py-1 text-xs font-semibold text-[#7C2D12] bg-white border border-[#EA580C]/45 hover:bg-red-50 hover:text-red-700 hover:border-red-300 rounded-md inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{or ? 'ନୂଆ / ସଫା' : 'New / Clear'}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#EA580C]/20">
          <div
            className="inline-flex p-0.5 bg-[#FEF3C7] border border-[#EA580C]/35 rounded-md"
            role="group"
            aria-label={or ? 'ରଙ୍ଗ ବିକଳ୍ପ' : 'Color Mode'}
          >
            <button
              type="button"
              onClick={() => handleChangeColorMode('color')}
              className={`min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                colorMode === 'color'
                  ? 'bg-[#EA580C] text-white shadow-xs'
                  : 'text-[#9A3412] hover:text-[#7C2D12]'
              }`}
            >
              {or ? 'ରଙ୍ଗୀନ' : 'Color'}
            </button>
            <button
              type="button"
              onClick={() => handleChangeColorMode('bw')}
              className={`min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                colorMode === 'bw'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-[#9A3412] hover:text-[#7C2D12]'
              }`}
            >
              {or ? 'କଳା-ଧଳା' : 'B&W'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleOpenPreview}
              disabled={exportState !== 'idle'}
              className="min-h-[34px] px-2.5 py-1 text-xs font-semibold text-[#991B1B] bg-white border border-[#EA580C]/55 hover:bg-[#FEF3C7] disabled:opacity-50 rounded-md inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{or ? 'ପ୍ରିଭ୍ୟୁ' : 'Preview'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleShareSheet()}
              disabled={exportState !== 'idle'}
              className="min-h-[34px] px-2.5 py-1 text-xs font-semibold text-[#991B1B] bg-[#FEF3C7] border border-[#EA580C]/55 hover:bg-[#FDE68A] disabled:opacity-50 rounded-md inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {exportState === 'share' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Share2 className="w-3.5 h-3.5" />
              )}
              <span>{or ? 'ସେୟାର୍' : 'Share'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadJpg()}
              disabled={exportState !== 'idle'}
              className="min-h-[34px] px-2.5 py-1 text-xs font-medium text-[#7C2D12] bg-white border border-[#EA580C]/45 hover:bg-[#FEF3C7] disabled:opacity-50 rounded-md inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {exportState === 'jpg' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ImageIcon className="w-3.5 h-3.5" />
              )}
              <span>JPG</span>
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadPdf()}
              disabled={exportState !== 'idle'}
              className="min-h-[34px] px-3 py-1 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] disabled:opacity-50 rounded-md inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {exportState === 'pdf' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileDown className="w-3.5 h-3.5" />
              )}
              <span>{or ? 'PDF ଡାଉନଲୋଡ୍' : 'PDF'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={exportState !== 'idle'}
              className="min-h-[34px] px-2.5 py-1 text-xs font-medium text-[#7C2D12] bg-white border border-[#EA580C]/45 hover:bg-[#FEF3C7] disabled:opacity-50 rounded-md inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{or ? 'ପ୍ରିଣ୍ଟ' : 'Print'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Inline Clear All Confirmation Bar */}
      {confirmResetOpen && (
        <div className="no-print max-w-[794px] mx-auto bg-red-50 border border-red-300 rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-red-900">
            {or
              ? 'ସମସ୍ତ ତଥ୍ୟ (ଲେଖା, ସାରଣୀ ଓ ମହାଦଶା) ସଫା କରି ନୂଆ ଜାତକ ଆରମ୍ଭ କରିବେ କି?'
              : 'Clear all fields, table cells, and Mahadasha to start a fresh Jataka?'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="min-h-[32px] px-3 py-1 font-medium text-slate-700 bg-white border border-slate-300 rounded cursor-pointer"
            >
              {or ? 'ନାହିଁ' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={handleResetAllJataka}
              className="min-h-[32px] px-3 py-1 font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded cursor-pointer"
            >
              {or ? 'ହଁ, ସଫା କରନ୍ତୁ' : 'Yes, Clear All'}
            </button>
          </div>
        </div>
      )}

      {/* Saved Jataka Profiles Collapsible Drawer */}
      {savedPanelOpen && (
        <div className="no-print max-w-[794px] mx-auto bg-white border border-[#EA580C]/45 rounded-lg p-3.5 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between gap-2 border-b border-orange-100 pb-2">
            <h2 className="text-xs sm:text-sm font-bold text-[#991B1B] font-display-odia">
              {or
                ? `ସଂରକ୍ଷିତ ଜାତକ (${d(savedProfiles.length)})`
                : `Saved Jatakas (${d(savedProfiles.length)})`}
            </h2>
            <button
              type="button"
              onClick={() => setSavedPanelOpen(false)}
              aria-label={or ? 'ବନ୍ଦ କରନ୍ତୁ' : 'Close'}
              className="p-1 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {savedProfiles.length === 0 ? (
            <p className="text-xs text-slate-500">
              {or
                ? 'ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଜାତକ ସଂରକ୍ଷିତ ହୋଇନାହିଁ। "ସଂରକ୍ଷଣ" ବଟନ୍ ଦବାଇ ବ୍ରାଉଜର୍‌ରେ ରଖନ୍ତୁ।'
                : 'No saved Jatakas yet. Click Save to store locally in your browser.'}
            </p>
          ) : (
            <ul className="divide-y divide-orange-100/80 max-h-[260px] overflow-y-auto">
              {savedProfiles.map((item) => {
                const isActive = item.id === activeProfileId;
                return (
                  <li
                    key={item.id}
                    className="py-2 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadJatakaProfile(item)}
                      className="text-left min-w-0 flex-1 cursor-pointer group"
                    >
                      <span
                        className={`block text-xs sm:text-sm font-semibold truncate font-display-odia ${
                          isActive
                            ? 'text-[#B91C1C]'
                            : 'text-slate-800 group-hover:text-[#EA580C]'
                        }`}
                      >
                        {item.title}
                      </span>
                      <span className="block text-[11px] font-data text-slate-500">
                        {d(item.dateLabel)}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteJatakaProfile(item.id)}
                      aria-label={or ? 'ହଟାନ୍ତୁ' : 'Delete'}
                      className="p-2 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* Auto Mode Birth Parameters (Strictly only fills the Lagna Chart) */}
      {state.chartMode === 'auto' && (
        <div className="no-print max-w-[794px] mx-auto bg-[#FFFBEB] border border-[#EA580C]/45 rounded-lg p-3.5 shadow-xs space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-600">
              {or
                ? 'କେବଳ ଲଗ୍ନ ଚକ୍ର ସ୍ୱିସ୍ ଏଫେମେରିସ୍ (ମଧ୍ୟମ ରାହୁ/କେତୁ) ରୁ ପୂରଣ ହେବ — ଆପଣଙ୍କ ଲେଖା ବିବରଣୀ ବଦଳିବ ନାହିଁ।'
                : 'Only the Lagna chart is computed from Swiss Ephemeris (medium Rahu/Ketu) — your manual text fields stay untouched.'}
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 items-end">
            <label className="block">
              <span className="block text-[11px] font-medium text-slate-600 mb-1">
                {or ? 'ତାରିଖ' : 'Date'}
              </span>
              <input
                type="date"
                value={state.autoInput.date}
                onChange={(e) => setAutoField('date', e.target.value)}
                className="w-full px-2 py-1.5 text-base sm:text-xs bg-white border border-slate-300 rounded-md tabular-nums"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] font-medium text-slate-600 mb-1">
                {or ? 'ସମୟ (IST)' : 'Time'}
              </span>
              <input
                type="time"
                value={state.autoInput.time}
                onChange={(e) => setAutoField('time', e.target.value)}
                className="w-full px-2 py-1.5 text-base sm:text-xs bg-white border border-slate-300 rounded-md tabular-nums"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] font-medium text-slate-600 mb-1">
                {or ? 'ଅକ୍ଷାଂଶ (Lat)' : 'Latitude'}
              </span>
              <input
                type="number"
                step="0.0001"
                value={state.autoInput.lat}
                onChange={(e) => setAutoField('lat', e.target.value)}
                className="w-full px-2 py-1.5 text-base sm:text-xs bg-white border border-slate-300 rounded-md tabular-nums"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] font-medium text-slate-600 mb-1">
                {or ? 'ଦ୍ରାଘିମା (Lon)' : 'Longitude'}
              </span>
              <input
                type="number"
                step="0.0001"
                value={state.autoInput.lon}
                onChange={(e) => setAutoField('lon', e.target.value)}
                className="w-full px-2 py-1.5 text-base sm:text-xs bg-white border border-slate-300 rounded-md tabular-nums"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] font-medium text-slate-600 mb-1">
                {or ? 'ଅୟନାଂଶ' : 'Ayanamsa'}
              </span>
              <select
                value={state.autoInput.ayanamsa}
                onChange={(e) =>
                  setAutoField('ayanamsa', e.target.value as AyanamsaId)
                }
                className="w-full px-2 py-1.5 text-base sm:text-xs bg-white border border-slate-300 rounded-md"
              >
                <option value="lahiri">{or ? 'ଲାହିରୀ (ଚିତ୍ରପକ୍ଷ)' : 'Lahiri'}</option>
                <option value="raman">{or ? 'ରମଣ' : 'Raman'}</option>
                <option value="kp">{or ? 'କେ.ପି.' : 'KP'}</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => void handleAutoComputeLagnaChart(state.autoInput)}
              disabled={computingChart}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] disabled:opacity-60 rounded-md inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer min-h-[38px]"
            >
              {computingChart ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>{or ? 'ଚକ୍ର ପୂରଣ' : 'Fill Chart'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Single-A4 Print Overflow Guard Warning */}
      {sheetOverflow && (
        <div
          role="alert"
          className="no-print max-w-[794px] mx-auto px-3.5 py-2 rounded-md text-xs font-medium flex items-center gap-2 border border-amber-300 bg-amber-50 text-amber-950"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
          <span>
            {or
              ? 'ଲେଖା ଟିକିଏ ଅଧିକ ଲମ୍ବା ହୋଇଥିବାରୁ A4 ପୃଷ୍ଠା ସୀମା ଟପିପାରେ — PDF ଡାଉନଲୋଡ୍ କଲେ ଏହା ସ୍ୱୟଂଚାଳିତ ଭାବେ ୧ ପୃଷ୍ଠାରେ ଫିଟ୍ ହେବ।'
              : 'Text is slightly long for direct A4 print — use PDF download to auto-fit cleanly onto 1 single page.'}
          </span>
        </div>
      )}

      {/* Non-blocking Status Message */}
      {statusMsg && (
        <div
          role="status"
          aria-live="polite"
          className={`no-print max-w-[794px] mx-auto px-3.5 py-2 rounded-md text-xs font-medium flex items-center justify-between gap-2 border ${
            statusMsg.kind === 'ok'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : 'bg-red-50 text-red-900 border-red-200'
          }`}
        >
          <span>{statusMsg.text}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            aria-label={or ? 'ବନ୍ଦ କରନ୍ତୁ' : 'Dismiss'}
            className="p-0.5 rounded hover:bg-black/5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Mobile-friendly 16px Touch Form View (no auto-zoom on Android) */}
      {editSurfaceMode === 'form' && (
        <div className="no-print max-w-[794px] mx-auto space-y-4">
          <div className="bg-[#FFFBEB] border border-[#EA580C]/45 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#991B1B]">
              {or
                ? 'ମୋବାଇଲ୍ ସହଜ ଫର୍ମ — ଏଠାରେ ଲେଖିଲେ A4 ପୃଷ୍ଠା ସ୍ୱୟଂଚାଳିତ ଅଦ୍ୟତନ ହେବ।'
                : 'Easy Mobile Form — everything typed here updates the A4 sheet automatically.'}
            </span>
            <button
              type="button"
              onClick={() => setEditSurfaceMode('sheet')}
              className="min-h-[34px] px-3 py-1 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-md cursor-pointer"
            >
              {or ? 'A4 ପୃଷ୍ଠା ଦେଖନ୍ତୁ' : 'View A4 Sheet'}
            </button>
          </div>

          {/* Card 1: Personal & Birth Fields */}
          <section className="bg-white border border-orange-200 rounded-lg p-3.5 sm:p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#991B1B] font-display-odia border-b border-orange-100 pb-2">
              {or ? 'ଜାତକଙ୍କ ବ୍ୟକ୍ତିଗତ ଓ ଜନ୍ମ ବିବରଣୀ' : 'Birth & Personal Details'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {PERSONAL_FIELDS.map((field) => (
                <label key={field.name} className="block">
                  <span className="block text-xs font-semibold text-[#991B1B] mb-1 font-display-odia">
                    {or ? field.or : field.en}
                  </span>
                  <input
                    type="text"
                    value={getField(field.name)}
                    onChange={(e) => setField(field.name, e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 text-base sm:text-sm bg-[#FFFDF5] border border-orange-200 rounded-md focus:border-[#B91C1C] outline-none"
                  />
                </label>
              ))}
            </div>
          </section>

          {/* Card 2: Lagna Chart Quick Editor */}
          <section className="bg-white border border-orange-200 rounded-lg p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-orange-100 pb-2">
              <h2 className="text-sm font-bold text-[#991B1B] font-display-odia">
                {or ? 'ଲଗ୍ନ ଚକ୍ର ସମ୍ପାଦନା' : 'Lagna Chart Editor'}
              </h2>
              <button
                type="button"
                onClick={handleClearChart}
                className="min-h-[32px] px-2.5 py-1 text-xs font-semibold text-[#991B1B] bg-[#FEF3C7] border border-[#EA580C]/45 rounded inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{or ? 'ଚକ୍ର ଖାଲି' : 'Clear Chart'}</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-semibold text-[#991B1B] mb-1 font-display-odia">
                  {or ? 'ଲଗ୍ନ ରାଶି' : 'Lagna Rashi'}
                </span>
                <select
                  value={
                    state.manualChart.lagnaRashiIndex === null
                      ? ''
                      : String(state.manualChart.lagnaRashiIndex)
                  }
                  onChange={(e) =>
                    handleSetLagnaRashi(
                      e.target.value === '' ? null : Number(e.target.value)
                    )
                  }
                  className="w-full min-h-[40px] px-3 py-1.5 text-base sm:text-sm bg-[#FFFDF5] border border-orange-200 rounded-md"
                >
                  <option value="">{or ? 'ବଛା ଯାଇନାହିଁ' : 'None'}</option>
                  {RASHIS.map((r, idx) => (
                    <option key={r.shortEn} value={String(idx)}>
                      {or ? r.or : r.en}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="block text-xs font-semibold text-[#991B1B] mb-1 font-display-odia">
                  {or ? 'ମଧ୍ୟ ଘର ଲେଖା' : 'Center Box Text'}
                </span>
                <input
                  type="text"
                  value={state.manualChart.centerText}
                  onChange={(e) => handleChangeCenterText(e.target.value)}
                  placeholder={or ? 'ଯଥା: ୨୩/୧୧' : 'e.g. 23/11'}
                  className="w-full min-h-[40px] px-3 py-1.5 text-base sm:text-sm bg-[#FFFDF5] border border-orange-200 rounded-md"
                />
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              {MANUAL_PLANET_ORDER.map((pid) => {
                const lbl = MANUAL_PLANET_LABELS[pid];
                const assigned = findPlanetRashiInManual(
                  state.manualChart.planetsByRashi,
                  pid
                );
                return (
                  <label key={pid} className="flex items-center justify-between gap-2 bg-[#FFFDF5] border border-orange-100 rounded-md px-2.5 py-1.5">
                    <span className="text-xs font-semibold text-[#991B1B] font-display-odia">
                      {or ? lbl.or : lbl.en}
                    </span>
                    <select
                      value={assigned === null ? '' : String(assigned)}
                      onChange={(e) =>
                        handleAssignPlanetToRashi(
                          pid,
                          e.target.value === '' ? null : Number(e.target.value)
                        )
                      }
                      className="min-h-[36px] px-2 py-1 text-base sm:text-xs bg-white border border-orange-200 rounded"
                    >
                      <option value="">—</option>
                      {RASHIS.map((r, idx) => (
                        <option key={r.shortEn} value={String(idx)}>
                          {or ? r.or : r.shortEn}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              })}
            </div>
            <div className="pt-2 border-t border-orange-100 space-y-2">
              <h3 className="text-xs font-bold text-[#991B1B] font-display-odia">
                {or ? 'ଲଗ୍ନ ଓ ଗ୍ରହ ସ୍ଫୁଟ ସ୍ତମ୍ଭ (ଲଗ୍ନ – କେ)' : 'Lagna & Graha Middle Column (Lag – Ket)'}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {GRAHA_LIST_FIELDS.map((item) => (
                  <label key={item.name} className="flex items-center gap-1.5 bg-[#FFFDF5] border border-orange-100 rounded-md px-2 py-1">
                    <span className="text-xs font-bold text-[#991B1B] whitespace-nowrap font-display-odia">
                      {or ? item.or : item.en}&nbsp;—
                    </span>
                    <input
                      type="text"
                      value={getField(item.name)}
                      onChange={(e) => setField(item.name, e.target.value)}
                      aria-label={or ? item.or : item.en}
                      className="flex-1 min-w-0 min-h-[34px] px-1.5 py-0.5 text-base sm:text-xs bg-white border border-orange-200 rounded"
                    />
                  </label>
                ))}
              </div>
            </div>
          </section>

          {/* Card 3: Jataha(x) & Purvaha / Paraha 6x7 Table */}
          <section className="bg-white border border-orange-200 rounded-lg p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-orange-100 pb-2">
              <h2 className="text-sm font-bold text-[#991B1B] font-display-odia">
                {or ? 'ଜାତାହ ଓ ପୂର୍ବାହ / ପରାହ ସାରଣୀ' : 'Jataha & Purvaha / Paraha Table'}
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={state.jatahaDay}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      jatahaDay: e.target.value as JatahaDayNumber,
                    }))
                  }
                  aria-label={or ? 'ଜାତାହ ବାର' : 'Jataha Day'}
                  className="min-h-[36px] px-2.5 py-1 text-base sm:text-xs font-semibold text-[#991B1B] bg-[#FEF3C7] border border-[#EA580C]/45 rounded-md"
                >
                  {JATAHA_WEEKDAYS.map((wd) => (
                    <option key={wd.num} value={wd.num}>
                      {or ? `ଜାତାହ(${d(wd.num)}) — ${wd.or}` : `Jataha(${d(wd.num)}) — ${wd.en}`}
                    </option>
                  ))}
                </select>
                <div className="inline-flex items-center gap-1 bg-[#FEF3C7] border border-[#EA580C]/45 rounded-md px-2 py-0.5">
                  <select
                    value={state.ahnaMode}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        ahnaMode: e.target.value as AhnaMode,
                      }))
                    }
                    aria-label={or ? 'ପୂର୍ବାହ / ପରାହ' : 'Purvaha / Paraha'}
                    className="min-h-[34px] text-base sm:text-xs font-semibold text-[#991B1B] bg-transparent outline-none"
                  >
                    <option value="purvaha">{or ? 'ପୂର୍ବାହ' : 'Purvaha'}</option>
                    <option value="paraha">{or ? 'ପରାହ' : 'Paraha'}</option>
                  </select>
                  <span className="text-xs font-bold text-[#991B1B]">(</span>
                  <input
                    type="text"
                    value={state.ahnaX}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, ahnaX: e.target.value }))
                    }
                    placeholder="x"
                    aria-label={or ? 'ପୂର୍ବାହ / ପରାହ (x)' : 'Purvaha / Paraha (x)'}
                    className="w-10 min-h-[30px] px-1 text-base sm:text-xs text-center font-semibold text-[#991B1B] bg-white border border-orange-200 rounded"
                  />
                  <span className="text-xs font-bold text-[#991B1B]">)</span>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              {Array.from({ length: 7 }, (_, r) => (
                <div
                  key={r}
                  className="bg-[#FFFDF5] border border-orange-100 rounded-md p-2.5 space-y-2"
                >
                  <div className="text-[11px] font-bold text-[#991B1B]">
                    {or ? `ଧାଡ଼ି ${d(r + 1)}` : `Row ${d(r + 1)}`}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[0, 1, 2].map((c) => {
                      const key = `g_${r}_${c}`;
                      return (
                        <input
                          key={key}
                          type="text"
                          value={getField(key)}
                          onChange={(e) => setField(key, e.target.value)}
                          placeholder={or ? `ଜା-${d(c + 1)}` : `J-${d(c + 1)}`}
                          className="w-full min-h-[38px] px-2 py-1 text-base sm:text-xs text-center bg-white border border-orange-200 rounded"
                        />
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[3, 4, 5].map((c) => {
                      const key = `g_${r}_${c}`;
                      const shortLbl =
                        state.ahnaMode === 'purvaha'
                          ? or
                            ? 'ପୂ'
                            : 'Pu'
                          : or
                            ? 'ପ'
                            : 'Pa';
                      return (
                        <input
                          key={key}
                          type="text"
                          value={getField(key)}
                          onChange={(e) => setField(key, e.target.value)}
                          placeholder={`${shortLbl}-${d(c - 2)}`}
                          className="w-full min-h-[38px] px-2 py-1 text-base sm:text-xs text-center bg-white border border-orange-200 rounded"
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Card 4: Mahadasha (6 boxed pairs of Bhokta / Bhogya) */}
          <section className="bg-white border border-orange-200 rounded-lg p-3.5 sm:p-4 space-y-2.5">
            <h2 className="text-sm font-bold text-[#991B1B] font-display-odia border-b border-orange-100 pb-2">
              {or ? 'ମହାଦଶା (୬ ଯୋଡ଼ା — ଭୋକ୍ତ ଓ ଭୋଗ୍ୟ)' : 'Mahadasha (6 Pairs — Bhokta & Bhogya)'}
            </h2>
            <div className="space-y-2">
              {Array.from({ length: 6 }, (_, i) => {
                const lordKey = `d_lord_${i}`;
                const bhogaKey = `d_bhoga_${i}`;
                const bhogyaKey = `d_bhogya_${i}`;
                return (
                  <div
                    key={i}
                    className="grid grid-cols-1 sm:grid-cols-[120px_1fr_1fr] gap-2 bg-[#FFFDF5] border border-orange-100 rounded-md p-2"
                  >
                    <label className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#991B1B] whitespace-nowrap">
                        {d(i + 1)}.
                      </span>
                      <input
                        type="text"
                        value={getField(lordKey)}
                        onChange={(e) => setField(lordKey, e.target.value)}
                        placeholder={or ? 'ଗ୍ରହ/ଦଶା' : 'Planet'}
                        aria-label={`${or ? 'ମହାଦଶା ଘର' : 'Mahadasha box'} ${d(i + 1)}`}
                        className="w-full min-w-0 min-h-[38px] px-2.5 py-1 text-base sm:text-sm bg-white border border-orange-200 rounded"
                      />
                    </label>
                    <label className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#991B1B] whitespace-nowrap min-w-[50px]">
                        {or ? 'ଭୋକ୍ତ :' : 'Bhokta :'}
                      </span>
                      <input
                        type="text"
                        value={getField(bhogaKey)}
                        onChange={(e) => setField(bhogaKey, e.target.value)}
                        className="flex-1 min-w-0 min-h-[38px] px-2.5 py-1 text-base sm:text-sm bg-white border border-orange-200 rounded"
                      />
                    </label>
                    <label className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#991B1B] whitespace-nowrap min-w-[50px]">
                        {or ? 'ଭୋଗ୍ୟ :' : 'Bhogya :'}
                      </span>
                      <input
                        type="text"
                        value={getField(bhogyaKey)}
                        onChange={(e) => setField(bhogyaKey, e.target.value)}
                        className="flex-1 min-w-0 min-h-[38px] px-2.5 py-1 text-base sm:text-sm bg-white border border-orange-200 rounded"
                      />
                    </label>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Card 5: Footer Fields + Place/Date + Ganaka */}
          <section className="bg-white border border-orange-200 rounded-lg p-3.5 sm:p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#991B1B] font-display-odia border-b border-orange-100 pb-2">
              {or ? 'ଶୁଭ-ଅଶୁଭ ବିବରଣୀ ଓ ଗଣକ' : 'Auspicious Details & Ganaka'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {FOOTER_FIELDS.map((field) => (
                <label key={field.name} className="block">
                  <span className="block text-xs font-semibold text-[#991B1B] mb-1 font-display-odia">
                    {or ? field.or : field.en}
                  </span>
                  <input
                    type="text"
                    value={getField(field.name)}
                    onChange={(e) => setField(field.name, e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 text-base sm:text-sm bg-[#FFFDF5] border border-orange-200 rounded-md focus:border-[#B91C1C] outline-none"
                  />
                </label>
              ))}
              <label className="block">
                <span className="block text-xs font-semibold text-[#991B1B] mb-1 font-display-odia">
                  {or ? 'ସ୍ଥାନ / ତାରିଖ' : 'Place / Date'}
                </span>
                <input
                  type="text"
                  value={getField('place_date')}
                  onChange={(e) => setField('place_date', e.target.value)}
                  className="w-full min-h-[40px] px-3 py-1.5 text-base sm:text-sm bg-[#FFFDF5] border border-orange-200 rounded-md focus:border-[#B91C1C] outline-none"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-semibold text-[#991B1B] mb-1 font-display-odia">
                  {or ? 'ଗଣକ (ନାମ)' : 'Astrologer (Ganaka)'}
                </span>
                <input
                  type="text"
                  value={getField('ganaka_name')}
                  onChange={(e) => setField('ganaka_name', e.target.value)}
                  placeholder={or ? 'ଗଣକଙ୍କ ନାମ ଲେଖନ୍ତୁ' : 'Enter Ganaka name'}
                  className="w-full min-h-[40px] px-3 py-1.5 text-base sm:text-sm bg-[#FFFDF5] border border-orange-200 rounded-md focus:border-[#B91C1C] outline-none"
                />
              </label>
            </div>
            <div className="pt-2 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditSurfaceMode('sheet')}
                className="min-h-[38px] px-4 py-1.5 text-xs font-semibold text-[#991B1B] bg-[#FEF3C7] border border-[#EA580C]/50 rounded-md cursor-pointer"
              >
                {or ? 'A4 ପୃଷ୍ଠା ଦେଖନ୍ତୁ' : 'View A4 Sheet'}
              </button>
              <button
                type="button"
                onClick={handleOpenPreview}
                className="min-h-[38px] px-4 py-1.5 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-md inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{or ? 'ପ୍ରିଭ୍ୟୁ ଓ ଡାଉନଲୋଡ୍' : 'Preview & Export'}</span>
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Main Single-A4 Formatted Jataka Paper Sheet wrapped in Android-friendly Fit / 100% Scaler (kept mounted for instant JPG/PDF/Print) */}
      <div
        className={
          editSurfaceMode === 'form'
            ? 'fixed -left-[2500px] top-0 w-[794px] opacity-0 pointer-events-none print:static print:w-auto print:opacity-100 print:pointer-events-auto'
            : undefined
        }
      >
      <ScaledPatrikaPreview lang={lang}>
        <div
          ref={sheetRef}
          id="jataka-sheet"
          className={`jataka-sheet ${
            colorMode === 'bw' ? 'jataka-bw' : 'patrika-color-surface'
          }${sheetCompact ? ' jataka-compact' : ''}${sheetOverflow ? ' jataka-overflow' : ''}`}
        >
        <div className="jataka-frame-outer">
          <div className="jataka-frame-inner">
            <JatakaCornerOrnament className="top-1 left-1" />
            <JatakaCornerOrnament className="top-1 right-1 scale-x-[-1]" />
            <JatakaCornerOrnament className="bottom-1 left-1 scale-y-[-1]" />
            <JatakaCornerOrnament className="bottom-1 right-1 scale-[-1]" />

            {/* 5-Column Sacred Header: Top-Left Vector Ganesha · Invocation · Center Prominent Swastik · Invocation · Top-Right Vector Shiva Parvati */}
            <header className="jataka-header-top">
              <div className="flex items-center justify-center">
                <JatakaGaneshaEmblem />
              </div>

              <div className="jataka-invocation font-display-odia">
                || ବକ୍ରତୁଣ୍ଡ ମହାକାୟ ସୂର୍ଯ୍ୟକୋଟି ସମପ୍ରଭ,
                <br />
                ନିର୍ବିଘ୍ନଂ କୁରୁ ମେ ଦେବ ସର୍ବକାର୍ଯ୍ୟେଷୁ ସର୍ବଦା ||
              </div>

              <div className="jataka-swastik-center flex items-center justify-center px-1">
                <JatakaSwastikEmblem />
              </div>

              <div className="jataka-invocation font-display-odia">
                || ଆଦିତ୍ୟାଦି ଗ୍ରହାଃ ସର୍ବେ ନକ୍ଷତ୍ରାଣି ସରାଶୟଃ,
                <br />
                ଦୀର୍ଘମାୟୁଃ ପ୍ରକୁର୍ବନ୍ତୁ ଯସ୍ୟୈଷା ଜନ୍ମପତ୍ରିକା ||
              </div>

              <div className="flex items-center justify-center">
                <JatakaShivaParvatiEmblem />
              </div>
            </header>

        {/* Continuous Flowing Paragraph from ଜାତକଙ୍କ ନାମ to ପୁତ୍ର/କନ୍ୟା — auto-adjusted width per text content */}
        <section className="jataka-form-paragraph">
          {PERSONAL_FIELDS.map((field) => (
            <span key={field.name} className="jataka-field-pair">
              <span className="jataka-lbl font-display-odia">
                {or ? field.or : field.en}&nbsp;:
              </span>
              {renderInlineField(field)}
            </span>
          ))}
        </section>

        {/* Middle Charts: Purba Bharatiya Lagna Chakra (no heading above) + Diamond-Lattice Rashi Chakra */}
        <section className="jataka-charts-section">
          <div className="flex flex-col items-center justify-center w-full gap-1">
            <ManualLagnaChart
              manualChart={state.manualChart}
              lang={lang}
              useOdiaDigits={useOdiaDigits}
              showHouseNumbers={showHouseNumbers}
              activeBoxIndex={chartEditable ? activeBoxIndex : null}
              onBoxClick={
                chartEditable
                  ? (idx) => {
                      setEditingCenter(false);
                      setActiveBoxIndex(activeBoxIndex === idx ? null : idx);
                    }
                  : undefined
              }
              onCenterClick={
                chartEditable
                  ? () => {
                      setActiveBoxIndex(null);
                      setEditingCenter(!editingCenter);
                    }
                  : undefined
              }
              className="w-full max-w-[222px] aspect-square"
            />
            {!exportCapture && (
              <button
                type="button"
                onClick={handleClearChart}
                className="no-print px-2 py-0.5 text-[10.5px] font-semibold text-[#991B1B] bg-[#FEF3C7]/85 hover:bg-[#FEF3C7] border border-[#EA580C]/45 rounded inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>{or ? 'ଲଗ୍ନ ଚକ୍ର ଖାଲି କରନ୍ତୁ' : 'Clear Lagna Chart'}</span>
              </button>
            )}
          </div>

          <div className="jataka-graha-col">
            {GRAHA_LIST_FIELDS.map((item) => {
              const val = getField(item.name);
              const mirrorText = val.length > 0 ? val : '\u00A0';
              return (
                <div key={item.name} className="jataka-graha-row">
                  <span className="jataka-graha-lbl font-display-odia">
                    {or ? item.or : item.en}&nbsp;—
                  </span>
                  <span className="jataka-autosize jataka-graha-autosize">
                    <span className="jataka-autosize-mirror" aria-hidden="true">
                      {mirrorText}
                    </span>
                    {exportCapture ? (
                      <span className="jataka-graha-val">
                        {val.trim() ? val.trim() : '\u00A0'}
                      </span>
                    ) : (
                      <input
                        type="text"
                        name={item.name}
                        value={val}
                        onChange={(e) => setField(item.name, e.target.value)}
                        aria-label={or ? item.or : item.en}
                        className="jataka-graha-input"
                      />
                    )}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-center w-full">
            <JatakaRashiChakra
              lang={lang}
              useOdiaDigits={useOdiaDigits}
              className="w-full max-w-[288px] h-auto select-none block"
            />
          </div>
        </section>

        {/* Inline Chamber Editor Popover (Hidden in Print / Export) */}
        {chartEditable && activeBoxIndex !== null && (
          <div className="no-print jataka-popover">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <strong className="text-sm font-display-odia text-[#3F160A]">
                  {or
                    ? `${RASHIS[activeBoxIndex].or} (${RASHIS[activeBoxIndex].en})`
                    : `${RASHIS[activeBoxIndex].en} (${RASHIS[activeBoxIndex].or})`}
                </strong>
                <button
                  type="button"
                  onClick={() =>
                    handleSetLagnaRashi(
                      state.manualChart.lagnaRashiIndex === activeBoxIndex
                        ? null
                        : activeBoxIndex
                    )
                  }
                  className={`px-2.5 py-1 text-xs font-semibold rounded border cursor-pointer transition-colors ${
                    state.manualChart.lagnaRashiIndex === activeBoxIndex
                      ? 'bg-[#9A3412] text-white border-[#9A3412]'
                      : 'bg-white text-[#3F160A] border-[#D6D3D1] hover:bg-[#FFF7ED]'
                  }`}
                >
                  {state.manualChart.lagnaRashiIndex === activeBoxIndex
                    ? or
                      ? '✓ ଲଗ୍ନ'
                      : '✓ Lagna'
                    : or
                      ? 'ଲଗ୍ନ କରନ୍ତୁ'
                      : 'Set as Lagna'}
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleClearBox(activeBoxIndex)}
                  className="px-2.5 py-1 text-xs font-semibold text-[#1C1917] bg-white border border-[#D6D3D1] rounded hover:bg-[#F5F5F4] cursor-pointer"
                >
                  {or ? 'ସଫା କରନ୍ତୁ' : 'Clear'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveBoxIndex(null)}
                  className="px-2.5 py-1 text-xs font-semibold text-white bg-[#3F160A] border border-[#3F160A] rounded hover:bg-[#5C1D0C] inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>{or ? 'ସମ୍ପୂର୍ଣ୍ଣ' : 'Done'}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {MANUAL_PLANET_ORDER.map((pid) => {
                const selected = (
                  state.manualChart.planetsByRashi[activeBoxIndex] ?? []
                ).includes(pid);
                const lbl = MANUAL_PLANET_LABELS[pid];
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => handleTogglePlanetInBox(activeBoxIndex, pid)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded border cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#1C1917] text-white border-[#1C1917]'
                        : 'bg-white text-[#1C1917] border-[#CBD5E1] hover:border-[#1C1917]'
                    }`}
                  >
                    {or
                      ? `${lbl.abbrOr} (${lbl.or})`
                      : `${lbl.abbrEn} (${lbl.en})`}
                  </button>
                );
              })}
            </div>

            <label className="block">
              <span className="block text-[11px] text-[#57534E] mb-1">
                {or
                  ? 'କଷ୍ଟମ୍ ଲେଖା (ଏକାଧିକ ଧାଡ଼ି ହୋଇପାରିବ, ଏହା ଥିଲେ ଗ୍ରହ ବଟନ୍ ବଦଳରେ ଏହା ଦେଖାଇବ):'
                  : 'Custom Text (overrides pills when filled, supports multiple lines):'}
              </span>
              <textarea
                rows={2}
                value={state.manualChart.customTextByRashi[activeBoxIndex] ?? ''}
                onChange={(e) =>
                  handleChangeBoxCustomText(activeBoxIndex, e.target.value)
                }
                className="w-full px-2.5 py-1.5 text-sm bg-white border border-[#D6D3D1] rounded-md outline-none focus:border-[#9A3412]"
              />
            </label>
          </div>
        )}

        {/* Inline Center Box Text Editor (Hidden in Print / Export) */}
        {chartEditable && editingCenter && (
          <div className="no-print jataka-popover flex flex-wrap items-center gap-2">
            <strong className="text-xs font-display-odia text-[#3F160A]">
              {or ? 'କେନ୍ଦ୍ର ଲେଖା:' : 'Center Text:'}
            </strong>
            <input
              type="text"
              value={state.manualChart.centerText}
              onChange={(e) => handleChangeCenterText(e.target.value)}
              placeholder={or ? 'ଉଦା: ଲଗ୍ନ / ଜନ୍ମ' : 'e.g., D-1 / Lagna'}
              className="flex-1 min-w-[160px] px-2.5 py-1 text-sm bg-white border border-[#D6D3D1] rounded-md outline-none focus:border-[#9A3412]"
            />
            <button
              type="button"
              onClick={() => setEditingCenter(false)}
              className="px-2.5 py-1 text-xs font-semibold text-white bg-[#3F160A] rounded hover:bg-[#5C1D0C] cursor-pointer"
            >
              {or ? 'ସମ୍ପୂର୍ଣ୍ଣ' : 'Done'}
            </button>
          </div>
        )}

        {/* 6x7 (42-cell) Jataha(x) & Purvaha/Paraha Table + Right-Side Mahadasha (Bhokta / Bhogya) */}
        <section className="jataka-dasha-section">
          <div className="jataka-gochara-wrap">
            <table className="jataka-gochara">
              <thead>
                <tr>
                  <th colSpan={3} className="jataka-gochara-split">
                    {exportCapture ? (
                      <span>
                        {or
                          ? `ଜାତାହ(${d(state.jatahaDay)})`
                          : `Jataha(${d(state.jatahaDay)})`}
                      </span>
                    ) : (
                      <>
                        <span className="print-only">
                          {or
                            ? `ଜାତାହ(${d(state.jatahaDay)})`
                            : `Jataha(${d(state.jatahaDay)})`}
                        </span>
                        <span className="no-print inline-flex items-center justify-center">
                          <span>{or ? 'ଜାତାହ(' : 'Jataha('}</span>
                          <span className="relative inline-flex items-center px-1 border-b border-dashed border-[#9A3412] text-[#9A3412] hover:bg-[#FFF7ED] rounded-xs">
                            <span>{d(state.jatahaDay)}</span>
                            <span className="ml-0.5 text-[9px] leading-none" aria-hidden="true">
                              ▾
                            </span>
                            <select
                              value={state.jatahaDay}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  jatahaDay: e.target.value as JatahaDayNumber,
                                }))
                              }
                              aria-label={
                                or
                                  ? 'ଜାତାହ ବାର ସଂଖ୍ୟା ବାଛନ୍ତୁ (୧ ରବିବାର .. ୭ ଶନିବାର)'
                                  : 'Select Jataha day (1 Sunday .. 7 Saturday)'
                              }
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            >
                              {JATAHA_WEEKDAYS.map((wd) => (
                                <option key={wd.num} value={wd.num}>
                                  {d(wd.num)} — {or ? wd.or : wd.en}
                                </option>
                              ))}
                            </select>
                          </span>
                          <span>)</span>
                        </span>
                      </>
                    )}
                  </th>

                  <th colSpan={3}>
                    {exportCapture ? (
                      <span>
                        {state.ahnaMode === 'purvaha'
                          ? or
                            ? 'ପୂର୍ବାହ'
                            : 'Purvaha'
                          : or
                            ? 'ପରାହ'
                            : 'Paraha'}
                        ({state.ahnaX.trim() ? state.ahnaX.trim() : '\u00A0'})
                      </span>
                    ) : (
                      <>
                        <span className="print-only">
                          {state.ahnaMode === 'purvaha'
                            ? or
                              ? 'ପୂର୍ବାହ'
                              : 'Purvaha'
                            : or
                              ? 'ପରାହ'
                              : 'Paraha'}
                          ({state.ahnaX.trim() ? state.ahnaX.trim() : '\u00A0'})
                        </span>
                        <span className="no-print inline-flex items-center justify-center gap-0.5">
                          <span className="relative inline-flex items-center justify-center px-1 border-b border-dashed border-[#9A3412] hover:bg-[#FFF7ED] rounded-xs">
                            <span>
                              {state.ahnaMode === 'purvaha'
                                ? or
                                  ? 'ପୂର୍ବାହ'
                                  : 'Purvaha'
                                : or
                                  ? 'ପରାହ'
                                  : 'Paraha'}
                            </span>
                            <span className="ml-0.5 text-[9px] leading-none text-[#9A3412]" aria-hidden="true">
                              ▾
                            </span>
                            <select
                              value={state.ahnaMode}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  ahnaMode: e.target.value as AhnaMode,
                                }))
                              }
                              aria-label={
                                or ? 'ପୂର୍ବାହ କିମ୍ବା ପରାହ ବାଛନ୍ତୁ' : 'Choose Purvaha or Paraha'
                              }
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            >
                              <option value="purvaha">{or ? 'ପୂର୍ବାହ' : 'Purvaha'}</option>
                              <option value="paraha">{or ? 'ପରାହ' : 'Paraha'}</option>
                            </select>
                          </span>
                          <span>(</span>
                          <input
                            type="text"
                            value={state.ahnaX}
                            onChange={(e) =>
                              setState((prev) => ({ ...prev, ahnaX: e.target.value }))
                            }
                            placeholder="x"
                            aria-label={
                              or ? 'ପୂର୍ବାହ / ପରାହ (x) ଲେଖନ୍ତୁ' : 'Enter Purvaha / Paraha (x)'
                            }
                            className="jataka-ahna-x-input"
                          />
                          <span>)</span>
                        </span>
                      </>
                    )}
                  </th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 7 }, (_, r) => (
                  <tr key={r}>
                    {([0, 1, 2, 3, 4, 5] as const).map((c) => {
                      const key = `g_${r}_${c}`;
                      const val = getField(key);
                      const ahnaLabel = `${
                        state.ahnaMode === 'purvaha'
                          ? or
                            ? 'ପୂର୍ବାହ'
                            : 'Purvaha'
                          : or
                            ? 'ପରାହ'
                            : 'Paraha'
                      }(${state.ahnaX.trim() || 'x'})`;
                      return (
                        <td
                          key={key}
                          className={c === 2 ? 'jataka-gochara-split' : undefined}
                        >
                          {exportCapture ? (
                            <span className="block px-1 py-0.5 text-[11.5px] leading-[1.3]">
                              {val.trim() ? val.trim() : '\u00A0'}
                            </span>
                          ) : (
                            <input
                              type="text"
                              name={key}
                              value={val}
                              onChange={(e) => setField(key, e.target.value)}
                              aria-label={`${
                                c < 3
                                  ? or
                                    ? `ଜାତାହ(${d(state.jatahaDay)})`
                                    : `Jataha(${d(state.jatahaDay)})`
                                  : ahnaLabel
                              } ${d(r + 1)}-${d((c % 3) + 1)}`}
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="jataka-dasha-panel">
            <div className="jataka-dasha-header-grid">
              <div className="jataka-dasha-heading font-display-odia">
                {or ? 'ମହାଦଶା' : 'Mahadasha'}
              </div>
              <div aria-hidden="true" />
            </div>
            <div className="jataka-dasha-table-rows">
              {Array.from({ length: 6 }, (_, i) => {
                const lordKey = `d_lord_${i}`;
                const bhogaKey = `d_bhoga_${i}`;
                const bhogyaKey = `d_bhogya_${i}`;
                const lordVal = getField(lordKey);
                const bhogaVal = getField(bhogaKey);
                const bhogyaVal = getField(bhogyaKey);
                return (
                  <div key={i} className="jataka-dasha-entry">
                    <div className="jataka-dasha-box">
                      {exportCapture ? (
                        <span className="jataka-dasha-box-val">
                          {lordVal.trim() ? lordVal.trim() : '\u00A0'}
                        </span>
                      ) : (
                        <input
                          type="text"
                          name={lordKey}
                          value={lordVal}
                          onChange={(e) => setField(lordKey, e.target.value)}
                          aria-label={`${or ? 'ମହାଦଶା' : 'Mahadasha'} ${d(i + 1)}`}
                        />
                      )}
                    </div>

                    <div className="jataka-dasha-lines">
                      <div className="jataka-dasha-line">
                        <span className="jataka-dasha-lbl font-display-odia">
                          {or ? 'ଭୋକ୍ତ' : 'Bhokta'}
                        </span>
                        {exportCapture ? (
                          <span className="jataka-dasha-line-val">
                            {bhogaVal.trim() ? bhogaVal.trim() : '\u00A0'}
                          </span>
                        ) : (
                          <input
                            type="text"
                            name={bhogaKey}
                            value={bhogaVal}
                            onChange={(e) => setField(bhogaKey, e.target.value)}
                            aria-label={`${or ? 'ଭୋକ୍ତ' : 'Bhokta'} ${d(i + 1)}`}
                          />
                        )}
                      </div>

                      <div className="jataka-dasha-line">
                        <span className="jataka-dasha-lbl font-display-odia">
                          {or ? 'ଭୋଗ୍ୟ' : 'Bhogya'}
                        </span>
                        {exportCapture ? (
                          <span className="jataka-dasha-line-val">
                            {bhogyaVal.trim() ? bhogyaVal.trim() : '\u00A0'}
                          </span>
                        ) : (
                          <input
                            type="text"
                            name={bhogyaKey}
                            value={bhogyaVal}
                            onChange={(e) => setField(bhogyaKey, e.target.value)}
                            aria-label={`${or ? 'ଭୋଗ୍ୟ' : 'Bhogya'} ${d(i + 1)}`}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Continuous Flowing Footer Paragraph (ଘାତବାର to ଭାଗ୍ୟାଙ୍କ) & Auto-Sizing Place/Date + Blank Editable Ganaka Name */}
        <footer className="jataka-footer-grid">
          <div className="jataka-form-paragraph">
            {FOOTER_FIELDS.map((field) => (
              <span key={field.name} className="jataka-field-pair">
                <span className="jataka-lbl font-display-odia">
                  {or ? field.or : field.en}&nbsp;:
                </span>
                {renderInlineField(field)}
              </span>
            ))}
          </div>

          <div className="jataka-sign-line">
            <div className="inline-flex items-baseline gap-2">
              <span className="jataka-lbl font-display-odia whitespace-nowrap">
                {or ? 'ସ୍ଥାନ / ତାରିଖ\u00A0:' : 'Place / Date\u00A0:'}
              </span>
              <span className="jataka-autosize">
                <span className="jataka-autosize-mirror" aria-hidden="true">
                  {getField('place_date').length > 0 ? getField('place_date') : '\u00A0'}
                </span>
                {exportCapture ? (
                  <span className="jataka-autosize-val">
                    {getField('place_date').trim() || '\u00A0'}
                  </span>
                ) : (
                  <input
                    type="text"
                    name="place_date"
                    value={getField('place_date')}
                    onChange={(e) => setField('place_date', e.target.value)}
                    aria-label={or ? 'ସ୍ଥାନ / ତାରିଖ' : 'Place / Date'}
                    className="jataka-autosize-input"
                  />
                )}
              </span>
            </div>

            <div className="jataka-ganaka">
              <div className="jataka-ganaka-role font-display-odia">
                {or ? 'ଗଣକ' : 'Astrologer (Ganaka)'}
              </div>
              <span className="jataka-autosize jataka-ganaka-autosize">
                <span className="jataka-autosize-mirror" aria-hidden="true">
                  {getField('ganaka_name').length > 0
                    ? getField('ganaka_name')
                    : or
                      ? 'ଗଣକଙ୍କ ନାମ'
                      : 'Ganaka name'}
                </span>
                {exportCapture ? (
                  <span className="jataka-ganaka-val">
                    {getField('ganaka_name').trim() || '\u00A0'}
                  </span>
                ) : (
                  <input
                    type="text"
                    name="ganaka_name"
                    value={getField('ganaka_name')}
                    onChange={(e) => setField('ganaka_name', e.target.value)}
                    placeholder={or ? 'ଗଣକଙ୍କ ନାମ ଲେଖନ୍ତୁ' : 'Enter Ganaka name'}
                    aria-label={or ? 'ଗଣକଙ୍କ ନାମ' : 'Ganaka name'}
                    className="jataka-ganaka-input"
                  />
                )}
              </span>
            </div>
          </div>
        </footer>
          </div>
        </div>
      </div>
      </ScaledPatrikaPreview>
      </div>

      <SheetExportPreviewModal
        open={previewOpen}
        title={
          or
            ? 'ଜାତକ ପ୍ରିଭ୍ୟୁ (ଡାଉନଲୋଡ୍ ପୂର୍ବରୁ)'
            : 'Jataka Preview (Before Download)'
        }
        lang={lang}
        colorMode={colorMode}
        onChangeColorMode={handleChangeColorMode}
        previewDataUrl={previewDataUrl}
        loading={previewLoading}
        exporting={exportState}
        onClose={() => setPreviewOpen(false)}
        onShare={() => void handleShareSheet()}
        onDownloadJpg={() => void handleDownloadJpg()}
        onDownloadPdf={() => void handleDownloadPdf()}
        onPrint={() => {
          setPreviewOpen(false);
          handlePrint();
        }}
      />
    </div>
  );
}
