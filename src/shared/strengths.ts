/**
 * High-precision BPHS Quantitative Strengths Engine:
 *   - Shadbala (6-fold planetary strength in Virupas & Rupas, plus Ishta/Kashta Phala)
 *   - Bhavabala (12-house strength)
 *   - Ashtakavarga (exact BAV for 7 grahas summing to 337 bindus, SAV, Trikona/Ekadhipatya Shodhana, Kaksha)
 *   - Vimshopaka Bala (Shodashvarga 20-point scale)
 *   - Jaimini System (7 Chara Karakas, Karakamsha, Arudha Lagna AL, Upapada UL, Badhaka, Maraka)
 */

import { norm360, signedDeltaDeg, type ChartResponse } from './astronomy.ts';
import { getSwissEph } from './swissEngine.ts';
import {
  computeSphutaDrishti,
  computeVargaSign,
  SHODASHVARGA_LIST,
  type VargaId,
} from './vargasAndConditions.ts';
import { OWN_SIGNS, SIGN_LORDS, type ClassicalGrahaId } from './yogas.ts';

export const CLASSICAL_ORDER: ReadonlyArray<ClassicalGrahaId> = [
  'sun',
  'moon',
  'mars',
  'mercury',
  'jupiter',
  'venus',
  'saturn',
];

/** Exact BPHS Natural Friendship Table (Naisargika Maitri) */
const NATURAL_FRIENDS: Record<ClassicalGrahaId, ReadonlyArray<ClassicalGrahaId>> = {
  sun: ['moon', 'mars', 'jupiter'],
  moon: ['sun', 'mercury'],
  mars: ['sun', 'moon', 'jupiter'],
  mercury: ['sun', 'venus'],
  jupiter: ['sun', 'moon', 'mars'],
  venus: ['mercury', 'saturn'],
  saturn: ['mercury', 'venus'],
};

const NATURAL_ENEMIES: Record<ClassicalGrahaId, ReadonlyArray<ClassicalGrahaId>> = {
  sun: ['venus', 'saturn'],
  moon: [],
  mars: ['mercury'],
  mercury: ['moon'],
  jupiter: ['mercury', 'venus'],
  venus: ['sun', 'moon'],
  saturn: ['sun', 'moon', 'mars'],
};

/** Exact deep exaltation & deep debilitation degrees (BPHS Ch. 3) */
const DEEP_EXALTATION_LON: Record<ClassicalGrahaId, number> = {
  sun: 10, // Aries 10°
  moon: 33, // Taurus 3°
  mars: 298, // Capricorn 28°
  mercury: 165, // Virgo 15°
  jupiter: 95, // Cancer 5°
  venus: 357, // Pisces 27°
  saturn: 200, // Libra 20°
};

const MOOLATRIKONA_SIGN: Record<ClassicalGrahaId, number> = {
  sun: 4, // Leo
  moon: 1, // Taurus
  mars: 0, // Aries
  mercury: 5, // Virgo
  jupiter: 8, // Sagittarius
  venus: 6, // Libra
  saturn: 10, // Aquarius
};

const NAISARGIKA_BALA: Record<ClassicalGrahaId, number> = {
  sun: 60.0,
  moon: 51.43,
  venus: 42.86,
  jupiter: 34.29,
  mercury: 25.71,
  mars: 17.14,
  saturn: 8.57,
};

const MIN_REQUIRED_RUPAS: Record<ClassicalGrahaId, number> = {
  sun: 6.5,
  moon: 6.0,
  mars: 5.0,
  mercury: 7.0,
  jupiter: 6.5,
  venus: 5.5,
  saturn: 5.0,
};

const NATURAL_BENEFICS = new Set<ClassicalGrahaId>(['jupiter', 'venus']);

/** Shortest unsigned distance in [0, 180] */
function shortestDist180(a: number, b: number): number {
  return Math.abs(signedDeltaDeg(a, b));
}

/** Compound relationship (Panchadha Maitri) score: 0=AdhiSatru, 1=Satru, 2=Sama, 3=Mitra, 4=AdhiMitra */
function getCompoundRelation(
  planet: ClassicalGrahaId,
  other: ClassicalGrahaId,
  planetSign: number,
  otherSign: number
): 'greatFriend' | 'friend' | 'neutral' | 'enemy' | 'greatEnemy' {
  if (planet === other) return 'greatFriend';
  let nat = 0; // -1 enemy, 0 neutral, +1 friend
  if (NATURAL_FRIENDS[planet].includes(other)) nat = 1;
  else if (NATURAL_ENEMIES[planet].includes(other)) nat = -1;

  // Temporal (Tatkalika) friendship: 2, 3, 4, 10, 11, 12 from planet
  const houseFrom = ((otherSign - planetSign + 12) % 12) + 1;
  const temp = [2, 3, 4, 10, 11, 12].includes(houseFrom) ? 1 : -1;

  const total = nat + temp;
  if (total === 2) return 'greatFriend';
  if (total === 1) return 'friend';
  if (total === 0) return 'neutral';
  if (total === -1) return 'enemy';
  return 'greatEnemy';
}

function saptavargajaScore(
  planet: ClassicalGrahaId,
  vargaSign: number,
  d1SignMap: Record<ClassicalGrahaId, number>,
  isD1: boolean
): number {
  if (isD1 && vargaSign === MOOLATRIKONA_SIGN[planet]) return 45;
  if (OWN_SIGNS[planet].includes(vargaSign)) return 30;
  const lord = SIGN_LORDS[vargaSign];
  const rel = getCompoundRelation(planet, lord, d1SignMap[planet], d1SignMap[lord]);
  switch (rel) {
    case 'greatFriend':
      return 22.5;
    case 'friend':
      return 15;
    case 'neutral':
      return 7.5;
    case 'enemy':
      return 3.75;
    case 'greatEnemy':
      return 1.875;
  }
}

export interface ShadbalaEntry {
  id: ClassicalGrahaId;
  sthana: number;
  uchcha: number;
  saptavargaja: number;
  ojhayugma: number;
  kendradi: number;
  drekkana: number;
  dig: number;
  kala: number;
  natonnata: number;
  paksha: number;
  tribhaga: number;
  varaHora: number;
  ayana: number;
  chesta: number;
  naisargika: number;
  drik: number;
  totalVirupa: number;
  totalRupa: number;
  requiredRupa: number;
  ratio: number;
  strong: boolean;
  ishtaPhala: number;
  kashtaPhala: number;
}

export interface BhavabalaEntry {
  house: number;
  sign: number;
  lord: ClassicalGrahaId;
  adhipatiBala: number;
  digBala: number;
  drishtiBala: number;
  totalVirupa: number;
  totalRupa: number;
}

export interface AshtakavargaReport {
  bav: Record<ClassicalGrahaId, number[]>; // 12 signs (0=Mesha..11=Meena)
  bavTotals: Record<ClassicalGrahaId, number>;
  sav: number[]; // 12 signs summing to 337
  savTotal: number;
  trikonaShodhana: Record<ClassicalGrahaId, number[]>;
  ekadhipatyaShodhana: Record<ClassicalGrahaId, number[]>;
  shodhanaSav: number[];
  kakshaAtBirth: Array<{
    id: ClassicalGrahaId;
    kakshaIndex: number; // 0..7
    kakshaLord: ClassicalGrahaId;
    contributedBindu: boolean;
  }>;
}

export interface VimshopakaEntry {
  id: ClassicalGrahaId;
  score: number; // 0..20 across Shodashvarga
}

export interface JaiminiKaraka {
  code: 'AK' | 'AmK' | 'BK' | 'MK' | 'PK' | 'GK' | 'DK';
  en: string;
  or: string;
  planet: ClassicalGrahaId;
  degInSign: number;
  rashiIndex: number;
}

export interface JaiminiReport {
  karakas: JaiminiKaraka[];
  atmakaraka: ClassicalGrahaId;
  karakamshaSign: number;
  arudhaLagnaSign: number; // AL
  upapadaSign: number; // UL (Arudha of 12th house)
  badhakaHouse: number;
  badhakaSign: number;
  badhakaLord: ClassicalGrahaId;
  marakaLords: ClassicalGrahaId[];
}

export interface StrengthsReport {
  shadbala: ShadbalaEntry[];
  bhavabala: BhavabalaEntry[];
  ashtakavarga: AshtakavargaReport;
  vimshopaka: VimshopakaEntry[];
  jaimini: JaiminiReport;
}

/**
 * Standard BPHS Ashtakavarga benefic house tables (1-indexed houses FROM each contributor).
 * Exact classic totals: Sun=48, Moon=49, Mars=39, Mercury=54, Jupiter=56, Venus=52, Saturn=39 (Sum = 337).
 */
type AvContributor = ClassicalGrahaId | 'lagna';

const BAV_TABLES: Record<ClassicalGrahaId, Record<AvContributor, ReadonlyArray<number>>> = {
  sun: {
    sun: [1, 2, 4, 7, 8, 9, 10, 11],
    moon: [3, 6, 10, 11],
    mars: [1, 2, 4, 7, 8, 9, 10, 11],
    mercury: [3, 5, 6, 9, 10, 11, 12],
    jupiter: [5, 6, 9, 11],
    venus: [6, 7, 12],
    saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    lagna: [3, 4, 6, 10, 11, 12],
  },
  moon: {
    sun: [3, 6, 7, 8, 10, 11],
    moon: [1, 3, 6, 7, 10, 11],
    mars: [2, 3, 5, 6, 9, 10, 11],
    mercury: [1, 3, 4, 5, 7, 8, 10, 11],
    jupiter: [1, 4, 7, 8, 10, 11, 12],
    venus: [3, 4, 5, 7, 9, 10, 11],
    saturn: [3, 5, 6, 11],
    lagna: [3, 6, 10, 11],
  },
  mars: {
    sun: [3, 5, 6, 10, 11],
    moon: [3, 6, 11],
    mars: [1, 2, 4, 7, 8, 10, 11],
    mercury: [3, 5, 6, 11],
    jupiter: [6, 10, 11, 12],
    venus: [6, 8, 11, 12],
    saturn: [1, 4, 7, 8, 9, 10, 11],
    lagna: [1, 3, 6, 10, 11],
  },
  mercury: {
    sun: [5, 6, 9, 11, 12],
    moon: [2, 4, 6, 8, 10, 11],
    mars: [1, 2, 4, 7, 8, 9, 10, 11],
    mercury: [1, 3, 5, 6, 9, 10, 11, 12],
    jupiter: [6, 8, 11, 12],
    venus: [1, 2, 3, 4, 5, 8, 9, 11],
    saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    lagna: [1, 2, 4, 6, 8, 10, 11],
  },
  jupiter: {
    sun: [1, 2, 3, 4, 7, 8, 9, 10, 11],
    moon: [2, 5, 7, 9, 11],
    mars: [1, 2, 4, 7, 8, 10, 11],
    mercury: [1, 2, 4, 5, 6, 9, 10, 11],
    jupiter: [1, 2, 3, 4, 7, 8, 10, 11],
    venus: [2, 5, 6, 9, 10, 11],
    saturn: [3, 5, 6, 12],
    lagna: [1, 2, 4, 5, 6, 7, 9, 10, 11],
  },
  venus: {
    sun: [8, 11, 12],
    moon: [1, 2, 3, 4, 5, 8, 9, 11, 12],
    mars: [3, 5, 6, 9, 11, 12],
    mercury: [3, 5, 6, 9, 11],
    jupiter: [5, 8, 9, 10, 11],
    venus: [1, 2, 3, 4, 5, 8, 9, 10, 11],
    saturn: [3, 4, 5, 8, 9, 10, 11],
    lagna: [1, 2, 3, 4, 5, 8, 9, 11],
  },
  saturn: {
    sun: [1, 2, 4, 7, 8, 10, 11],
    moon: [3, 6, 11],
    mars: [3, 5, 6, 10, 11, 12],
    mercury: [6, 8, 9, 10, 11, 12],
    jupiter: [5, 6, 11, 12],
    venus: [6, 11, 12],
    saturn: [3, 5, 6, 11],
    lagna: [1, 3, 4, 6, 10, 11],
  },
};

/** Fixed Kaksha lord order (each 3°45' = 3.75° of a sign) */
export const KAKSHA_LORDS: ReadonlyArray<ClassicalGrahaId | 'lagna'> = [
  'saturn',
  'jupiter',
  'mars',
  'sun',
  'venus',
  'mercury',
  'moon',
  'lagna',
];

/** Exact BPHS Shodashvarga weights (sum = 20) for Vimshopaka Bala */
const VIMSHOPAKA_WEIGHTS: Partial<Record<VargaId, number>> = {
  D1: 3.5,
  D2: 1.0,
  D3: 1.0,
  D4: 0.5,
  D7: 0.5,
  D9: 3.0,
  D10: 0.5,
  D12: 0.5,
  D16: 2.0,
  D20: 0.5,
  D24: 0.5,
  D27: 0.5,
  D30: 1.0,
  D40: 0.5,
  D45: 0.5,
  D60: 4.0,
};

function applyTrikonaShodhana(arr: number[]): number[] {
  const out = [...arr];
  for (let start = 0; start < 4; start++) {
    const i1 = start;
    const i2 = start + 4;
    const i3 = start + 8;
    const m = Math.min(out[i1], out[i2], out[i3]);
    if (m > 0) {
      out[i1] -= m;
      out[i2] -= m;
      out[i3] -= m;
    }
  }
  return out;
}

function applyEkadhipatyaShodhana(arr: number[], occupiedSigns: Set<number>): number[] {
  const out = [...arr];
  // Pairs of signs sharing the same lord (Sun & Moon own only one sign)
  const pairs: ReadonlyArray<[number, number]> = [
    [0, 7], // Mars: Aries, Scorpio
    [1, 6], // Venus: Taurus, Libra
    [2, 5], // Mercury: Gemini, Virgo
    [8, 11], // Jupiter: Sagittarius, Pisces
    [9, 10], // Saturn: Capricorn, Aquarius
  ];
  for (const [a, b] of pairs) {
    const occA = occupiedSigns.has(a);
    const occB = occupiedSigns.has(b);
    if (occA && occB) continue;
    if (out[a] === 0 || out[b] === 0) continue;
    if (!occA && !occB) {
      if (out[a] === out[b]) {
        out[a] = 0;
        out[b] = 0;
      } else {
        const m = Math.min(out[a], out[b]);
        out[a] = m;
        out[b] = m;
      }
    } else if (occA && !occB) {
      if (out[b] < out[a]) out[b] = 0;
      else out[b] = out[b] - out[a];
    } else if (!occA && occB) {
      if (out[a] < out[b]) out[a] = 0;
      else out[a] = out[a] - out[b];
    }
  }
  return out;
}

/**
 * Pure synchronous Ashtakavarga calculation (exact 337-bindu matrix).
 * Can be reused inside Gochara transits with zero WASM overhead!
 */
export function computeAshtakavarga(chart: ChartResponse): AshtakavargaReport {
  const signOf: Record<AvContributor, number> = {
    sun: 0,
    moon: 0,
    mars: 0,
    mercury: 0,
    jupiter: 0,
    venus: 0,
    saturn: 0,
    lagna: chart.lagna.rashiIndex,
  };
  for (const p of CLASSICAL_ORDER) {
    const body = chart.bodies.find((b) => b.id === p);
    if (body) signOf[p] = body.rashiIndex;
  }

  const occupiedSigns = new Set<number>(CLASSICAL_ORDER.map((p) => signOf[p]));
  const bav = {} as Record<ClassicalGrahaId, number[]>;
  const bavTotals = {} as Record<ClassicalGrahaId, number>;
  const sav = new Array<number>(12).fill(0);
  const trikonaShodhana = {} as Record<ClassicalGrahaId, number[]>;
  const ekadhipatyaShodhana = {} as Record<ClassicalGrahaId, number[]>;
  const shodhanaSav = new Array<number>(12).fill(0);

  for (const planet of CLASSICAL_ORDER) {
    const row = new Array<number>(12).fill(0);
    const rules = BAV_TABLES[planet];
    for (const contrib of [...CLASSICAL_ORDER, 'lagna'] as AvContributor[]) {
      const baseSign = signOf[contrib];
      for (const h of rules[contrib]) {
        const target = (baseSign + h - 1) % 12;
        row[target] += 1;
      }
    }
    bav[planet] = row;
    bavTotals[planet] = row.reduce((a, b) => a + b, 0);
    for (let s = 0; s < 12; s++) sav[s] += row[s];

    const tri = applyTrikonaShodhana(row);
    const eka = applyEkadhipatyaShodhana(tri, occupiedSigns);
    trikonaShodhana[planet] = tri;
    ekadhipatyaShodhana[planet] = eka;
    for (let s = 0; s < 12; s++) shodhanaSav[s] += eka[s];
  }

  const savTotal = sav.reduce((a, b) => a + b, 0);

  // Kaksha of each classical planet in its own BAV
  const kakshaAtBirth = CLASSICAL_ORDER.map((id) => {
    const b = chart.bodies.find((x) => x.id === id)!;
    const kakshaIndex = Math.min(7, Math.floor(b.degInSign / 3.75));
    const lord = KAKSHA_LORDS[kakshaIndex];
    const contributed = BAV_TABLES[id][lord].includes(
      ((b.rashiIndex - signOf[lord] + 12) % 12) + 1
    );
    return {
      id,
      kakshaIndex,
      kakshaLord: lord === 'lagna' ? SIGN_LORDS[chart.lagna.rashiIndex] : lord,
      contributedBindu: contributed,
    };
  });

  return {
    bav,
    bavTotals,
    sav,
    savTotal,
    trikonaShodhana,
    ekadhipatyaShodhana,
    shodhanaSav,
    kakshaAtBirth,
  };
}

/** Check whether a specific Kaksha lord (including lagna) contributed a bindu to `planet`'s BAV at `targetSign` */
export function doesKakshaGiveBindu(
  natalChart: ChartResponse,
  planet: ClassicalGrahaId,
  targetSign: number,
  degInSign: number
): { kakshaIndex: number; kakshaLord: AvContributor; givesBindu: boolean } {
  const kakshaIndex = Math.min(7, Math.floor(degInSign / 3.75));
  const lord = KAKSHA_LORDS[kakshaIndex];
  const refSign =
    lord === 'lagna'
      ? natalChart.lagna.rashiIndex
      : natalChart.bodies.find((b) => b.id === lord)?.rashiIndex ?? 0;
  const houseFromRef = ((targetSign - refSign + 12) % 12) + 1;
  return {
    kakshaIndex,
    kakshaLord: lord,
    givesBindu: BAV_TABLES[planet][lord].includes(houseFromRef),
  };
}

/** Compute Arudha Pada of any house (1..12) with classical BPHS exceptions */
function computeArudhaSign(houseNum: number, chart: ChartResponse): number {
  const houseSign = (chart.lagna.rashiIndex + houseNum - 1) % 12;
  const lord = SIGN_LORDS[houseSign];
  const lordSign = chart.bodies.find((b) => b.id === lord)?.rashiIndex ?? houseSign;
  const dist = (lordSign - houseSign + 12) % 12; // 0..11
  let arudha = (lordSign + dist) % 12;
  // Classical exception: Arudha cannot fall in the same sign (1st) or 7th from the house; shift +10 (10th from result)
  const relToHouse = (arudha - houseSign + 12) % 12;
  if (relToHouse === 0 || relToHouse === 6) {
    arudha = (arudha + 9) % 12;
  }
  return arudha;
}

/**
 * Computes complete Shadbala, Bhavabala, Ashtakavarga, Vimshopaka Bala, and Jaimini report.
 * Uses Swiss Ephemeris equatorial declination for exact Ayana Bala and exact MC/IC for Dig Bala.
 */
export async function computeStrengthsReport(chart: ChartResponse): Promise<StrengthsReport> {
  const swe = await getSwissEph();
  const jdUT = chart.julianDayUT;

  const bodiesMap = {} as Record<ClassicalGrahaId, ChartResponse['lagna']>;
  const signMap = {} as Record<ClassicalGrahaId, number>;
  for (const id of CLASSICAL_ORDER) {
    const b = chart.bodies.find((x) => x.id === id)!;
    bodiesMap[id] = b;
    signMap[id] = b.rashiIndex;
  }

  // Exact MC / IC (sidereal) for Dig Bala
  const housesP = swe.houses(jdUT, chart.input.lat, chart.input.lon, 'P');
  const asc = chart.lagna.siderealLon;
  const mc = norm360(housesP.ascmc[1] - chart.ayanamsaTotalDeg);
  const ic = norm360(mc + 180);
  const desc = norm360(asc + 180);

  // Declination (equatorial) for exact Ayana Bala
  const seIdMap: Record<ClassicalGrahaId, number> = {
    sun: swe.SE_SUN,
    moon: swe.SE_MOON,
    mars: swe.SE_MARS,
    mercury: swe.SE_MERCURY,
    jupiter: swe.SE_JUPITER,
    venus: swe.SE_VENUS,
    saturn: swe.SE_SATURN,
  };
  const declMap = {} as Record<ClassicalGrahaId, number>;
  for (const id of CLASSICAL_ORDER) {
    const eq = swe.calc_ut(jdUT, seIdMap[id], swe.SEFLG_SWIEPH | swe.SEFLG_EQUATORIAL);
    declMap[id] = Number.isFinite(eq[1]) ? eq[1] : 0;
  }

  // Exact Sun–Moon elongation for Paksha Bala
  const sunLon = bodiesMap.sun.siderealLon;
  const moonLon = bodiesMap.moon.siderealLon;
  const moonElong = shortestDist180(sunLon, moonLon); // 0..180
  const isWaxing = norm360(moonLon - sunLon) < 180;
  const moonBenefic = isWaxing && moonElong >= 72; // approx Shukla 6th onwards

  // Check local sunrise/sunset & weekday for Natonnata, Tribhaga, Vara, Hora Bala
  const geopos = [chart.input.lon, chart.input.lat, 0];
  const riseRes = swe.rise_trans(
    jdUT - 0.55,
    swe.SE_SUN,
    '',
    swe.SEFLG_SWIEPH,
    swe.SE_CALC_RISE,
    geopos,
    1013.25,
    25
  );
  const setRes = swe.rise_trans(
    jdUT - 0.05,
    swe.SE_SUN,
    '',
    swe.SEFLG_SWIEPH,
    swe.SE_CALC_SET,
    geopos,
    1013.25,
    25
  );
  const sunriseJd = riseRes && Number.isFinite(riseRes[0]) ? riseRes[0] : jdUT - 0.25;
  const sunsetJd = setRes && Number.isFinite(setRes[0]) ? setRes[0] : sunriseJd + 0.5;
  const isDay = jdUT >= sunriseJd && jdUT < sunsetJd;

  // Approximate local solar fraction from midnight (0 = midnight, 0.5 = noon)
  const localHours =
    (chart.input.time.split(':').map(Number)[0] ?? 12) +
    (chart.input.time.split(':').map(Number)[1] ?? 0) / 60;
  const distFromNoonHours = Math.abs(localHours - 12); // 0..12
  const natonnataDay = Math.max(0, Math.min(60, ((12 - distFromNoonHours) / 12) * 60));

  // Weekday & Hora lord (Chaldea order)
  const localMs = (jdUT - 2440587.5) * 86400000 + chart.input.tzOffsetHours * 3600000;
  const dow = new Date(localMs).getUTCDay(); // 0=Sun..6=Sat
  const varaLords: ClassicalGrahaId[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
  const varaLord = varaLords[dow];
  const chaldean: ClassicalGrahaId[] = ['saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'moon'];
  const startIdx = chaldean.indexOf(varaLord);
  const hoursSinceSunrise = ((jdUT - sunriseJd) * 24 + 24) % 24;
  const horaLord = chaldean[(startIdx + Math.floor(hoursSinceSunrise)) % 7];

  // Tribhaga lord (3 parts of day / 3 parts of night; Jupiter always gets 60)
  let tribhagaLord: ClassicalGrahaId = 'jupiter';
  if (isDay) {
    const frac = (jdUT - sunriseJd) / Math.max(0.01, sunsetJd - sunriseJd);
    tribhagaLord = frac < 1 / 3 ? 'mercury' : frac < 2 / 3 ? 'sun' : 'saturn';
  } else {
    const frac = (((jdUT - sunsetJd) % 1) + 1) % 1 / Math.max(0.01, 1 - (sunsetJd - sunriseJd));
    tribhagaLord = frac < 1 / 3 ? 'moon' : frac < 2 / 3 ? 'venus' : 'mars';
  }

  // Average daily motions for Chesta Bala estimate (BPHS)
  const avgSpeed: Record<ClassicalGrahaId, number> = {
    sun: 0.9856,
    moon: 13.1764,
    mars: 0.524,
    mercury: 1.3833,
    jupiter: 0.0831,
    venus: 1.2,
    saturn: 0.0335,
  };

  // Compute Saptavarga list for Saptavargaja Bala
  const saptaVargas: ReadonlyArray<VargaId> = ['D1', 'D2', 'D3', 'D7', 'D9', 'D12', 'D30'];

  const shadbala: ShadbalaEntry[] = CLASSICAL_ORDER.map((id) => {
    const b = bodiesMap[id];
    const lon = b.siderealLon;
    const deg = b.degInSign;
    const isOddSign = b.rashiIndex % 2 === 0;

    // 1a. Uchcha Bala (0..60)
    const debLon = norm360(DEEP_EXALTATION_LON[id] + 180);
    const uchcha = shortestDist180(lon, debLon) / 3;

    // 1b. Saptavargaja Bala
    let saptavargaja = 0;
    for (const v of saptaVargas) {
      const vSign = computeVargaSign(lon, v);
      saptavargaja += saptavargajaScore(id, vSign, signMap, v === 'D1');
    }

    // 1c. Ojhayugmarasiamsa Bala (0, 15, or 30)
    const navOdd = computeVargaSign(lon, 'D9') % 2 === 0;
    const wantsEven = id === 'moon' || id === 'venus';
    const ojhayugma =
      ((wantsEven ? !isOddSign : isOddSign) ? 15 : 0) +
      ((wantsEven ? !navOdd : navOdd) ? 15 : 0);

    // 1d. Kendradi Bala (Kendra=60, Panaphara=30, Apoklima=15)
    const h = b.houseFromLagna;
    const kendradi = [1, 4, 7, 10].includes(h) ? 60 : [2, 5, 8, 11].includes(h) ? 30 : 15;

    // 1e. Drekkana Bala (Male 1st, Neutral 2nd, Female 3rd)
    const dec = Math.min(2, Math.floor(deg / 10));
    const drekkana =
      (dec === 0 && (id === 'sun' || id === 'mars' || id === 'jupiter')) ||
      (dec === 1 && (id === 'mercury' || id === 'saturn')) ||
      (dec === 2 && (id === 'moon' || id === 'venus'))
        ? 15
        : 0;

    const sthana = uchcha + saptavargaja + ojhayugma + kendradi + drekkana;

    // 2. Dig Bala (directional strength, 0..60)
    const powerlessPoint =
      id === 'jupiter' || id === 'mercury'
        ? desc
        : id === 'sun' || id === 'mars'
          ? ic
          : id === 'saturn'
            ? asc
            : mc; // Moon & Venus weakest at MC (10th), strongest at IC (4th)
    const dig = shortestDist180(lon, powerlessPoint) / 3;

    // 3. Kala Bala
    const natonnata =
      id === 'mercury' ? 60 : id === 'sun' || id === 'jupiter' || id === 'venus' ? natonnataDay : 60 - natonnataDay;
    const isBeneficForPaksha =
      NATURAL_BENEFICS.has(id) || id === 'mercury' || (id === 'moon' && moonBenefic);
    let paksha = isBeneficForPaksha ? moonElong / 3 : (180 - moonElong) / 3;
    if (id === 'moon') paksha *= 2; // Classical BPHS doubles Moon's Paksha Bala
    paksha = Math.min(60, paksha);
    const tribhaga = id === 'jupiter' || id === tribhagaLord ? 60 : 0;
    const varaHora = (id === varaLord ? 45 : 0) + (id === horaLord ? 60 : 0);

    // Ayana Bala from exact Swiss Ephemeris declination (max ~23.44°)
    const decl = declMap[id];
    const ayanaBase =
      id === 'sun' || id === 'mars' || id === 'jupiter' || id === 'venus'
        ? 23.44 + decl
        : id === 'moon' || id === 'saturn'
          ? 23.44 - decl
          : 23.44 + Math.abs(decl);
    let ayana = Math.max(0, Math.min(60, (ayanaBase / 46.88) * 60));
    if (id === 'sun') ayana = Math.min(60, ayana * 2); // BPHS doubles Sun Ayana Bala
    const kala = natonnata + paksha + tribhaga + varaHora + ayana;

    // 4. Chesta Bala (motional strength, 0..60)
    let chesta = 0;
    if (id === 'sun') {
      chesta = Math.min(60, ayana / 2);
    } else if (id === 'moon') {
      chesta = Math.min(60, paksha / 2);
    } else {
      const spd = b.speedDegPerDay ?? avgSpeed[id];
      if (spd < 0) {
        chesta = 60; // Retrograde (Vakra) = full Chesta Bala
      } else {
        const ratio = spd / avgSpeed[id];
        if (ratio < 0.25) chesta = 45; // Stationary (Vikal/Anuvakra)
        else if (ratio < 0.7) chesta = 30; // Slow (Mandatara)
        else if (ratio > 1.25) chesta = 45; // Fast (Atichara / Shighra)
        else chesta = 20 + (1 - Math.abs(ratio - 1)) * 10;
      }
    }

    // 5. Naisargika Bala
    const naisargika = NAISARGIKA_BALA[id];

    // 6. Drik Bala (net benefic/malefic Sphuta Drishti from all other planets)
    let netAspect = 0;
    for (const other of CLASSICAL_ORDER) {
      if (other === id) continue;
      const v = computeSphutaDrishti(other, bodiesMap[other].siderealLon, lon);
      const otherBenefic =
        NATURAL_BENEFICS.has(other) || (other === 'moon' && moonBenefic);
      netAspect += otherBenefic ? v / 4 : -v / 4;
    }
    const drik = netAspect;

    const totalVirupa = sthana + dig + kala + chesta + naisargika + drik;
    const totalRupa = totalVirupa / 60;
    const requiredRupa = MIN_REQUIRED_RUPAS[id];

    // Ishta & Kashta Phala: sqrt(Uchcha * Chesta) and sqrt((60-Uchcha) * (60-Chesta))
    const uClamped = Math.max(0, Math.min(60, uchcha));
    const cClamped = Math.max(0, Math.min(60, chesta));
    const ishtaPhala = Math.sqrt(uClamped * cClamped);
    const kashtaPhala = Math.sqrt((60 - uClamped) * (60 - cClamped));

    return {
      id,
      sthana,
      uchcha,
      saptavargaja,
      ojhayugma,
      kendradi,
      drekkana,
      dig,
      kala,
      natonnata,
      paksha,
      tribhaga,
      varaHora,
      ayana,
      chesta,
      naisargika,
      drik,
      totalVirupa,
      totalRupa,
      requiredRupa,
      ratio: totalRupa / requiredRupa,
      strong: totalRupa >= requiredRupa,
      ishtaPhala,
      kashtaPhala,
    };
  });

  // Bhavabala (12 houses)
  const shadbalaById = Object.fromEntries(shadbala.map((s) => [s.id, s])) as Record<
    ClassicalGrahaId,
    ShadbalaEntry
  >;
  const bhavabala: BhavabalaEntry[] = Array.from({ length: 12 }, (_, idx) => {
    const house = idx + 1;
    const sign = (chart.lagna.rashiIndex + idx) % 12;
    const lord = SIGN_LORDS[sign];
    const adhipatiBala = shadbalaById[lord].totalVirupa;
    const midLon = norm360(chart.lagna.siderealLon + idx * 30);
    // Classical Bhava Digbala based on sign nature (human/quadruped/water/insect)
    const digBala = [0, 3, 6, 9].includes(idx) ? 60 : [1, 4, 7, 10].includes(idx) ? 40 : 25;
    let drishtiBala = 0;
    for (const p of CLASSICAL_ORDER) {
      const v = computeSphutaDrishti(p, bodiesMap[p].siderealLon, midLon);
      const isBen = NATURAL_BENEFICS.has(p) || (p === 'moon' && moonBenefic);
      drishtiBala += isBen ? v / 4 : -v / 4;
    }
    const totalVirupa = adhipatiBala + digBala + drishtiBala;
    return {
      house,
      sign,
      lord,
      adhipatiBala,
      digBala,
      drishtiBala,
      totalVirupa,
      totalRupa: totalVirupa / 60,
    };
  });

  // Ashtakavarga (exact 337-bindu matrix)
  const ashtakavarga = computeAshtakavarga(chart);

  // Vimshopaka Bala (Shodashvarga, 0..20 scale)
  const vimshopaka: VimshopakaEntry[] = CLASSICAL_ORDER.map((id) => {
    let score = 0;
    for (const meta of SHODASHVARGA_LIST) {
      const w = VIMSHOPAKA_WEIGHTS[meta.id] ?? 0;
      const vSign = computeVargaSign(bodiesMap[id].siderealLon, meta.id);
      const raw = saptavargajaScore(id, vSign, signMap, meta.id === 'D1');
      // Normalize (max 45 for moolatrikona, 30 own -> 100%; 22.5->90%, 15->75%, 7.5->50%, 3.75->25%, 1.875->12.5%)
      const pct =
        raw >= 30 ? 1.0 : raw >= 22.5 ? 0.9 : raw >= 15 ? 0.75 : raw >= 7.5 ? 0.5 : raw >= 3.75 ? 0.35 : 0.25;
      score += w * pct;
    }
    return { id, score };
  });

  // Jaimini 7 Chara Karakas (ordered strictly by degInSign descending)
  const karakaSpecs: ReadonlyArray<{ code: JaiminiKaraka['code']; en: string; or: string }> = [
    { code: 'AK', en: 'Atmakaraka (Self/Soul)', or: 'ଆତ୍ମକାରକ (ଆତ୍ମା)' },
    { code: 'AmK', en: 'Amatyakaraka (Career)', or: 'ଅମାତ୍ୟକାରକ (କର୍ମ)' },
    { code: 'BK', en: 'Bhratrukaraka (Siblings/Guru)', or: 'ଭ୍ରାତୃକାରକ (ଭାଇ/ଗୁରୁ)' },
    { code: 'MK', en: 'Matrukaraka (Mother)', or: 'ମାତୃକାରକ (ମାତା)' },
    { code: 'PK', en: 'Putrakaraka (Progeny)', or: 'ପୁତ୍ରକାରକ (ସନ୍ତାନ)' },
    { code: 'GK', en: 'Gnatikaraka (Obstacles)', or: 'ଜ୍ଞାତିକାରକ (ବାଧା)' },
    { code: 'DK', en: 'Darakaraka (Spouse)', or: 'ଦାରକାରକ (ଜୀବନସାଥୀ)' },
  ];
  const sortedByDeg = [...CLASSICAL_ORDER]
    .map((id) => bodiesMap[id])
    .sort((a, b) => b.degInSign - a.degInSign);
  const karakas: JaiminiKaraka[] = karakaSpecs.map((spec, i) => ({
    ...spec,
    planet: sortedByDeg[i].id as ClassicalGrahaId,
    degInSign: sortedByDeg[i].degInSign,
    rashiIndex: sortedByDeg[i].rashiIndex,
  }));
  const atmakaraka = karakas[0].planet;
  const karakamshaSign = computeVargaSign(bodiesMap[atmakaraka].siderealLon, 'D9');

  // Badhaka house (Movable=11th, Fixed=9th, Dual=7th) & Maraka lords (2nd & 7th)
  const lagnaMod3 = chart.lagna.rashiIndex % 3;
  const badhakaHouse = lagnaMod3 === 0 ? 11 : lagnaMod3 === 1 ? 9 : 7;
  const badhakaSign = (chart.lagna.rashiIndex + badhakaHouse - 1) % 12;
  const badhakaLord = SIGN_LORDS[badhakaSign];
  const marakaLords: ClassicalGrahaId[] = Array.from(
    new Set([
      SIGN_LORDS[(chart.lagna.rashiIndex + 1) % 12], // 2nd lord
      SIGN_LORDS[(chart.lagna.rashiIndex + 6) % 12], // 7th lord
    ])
  );

  return {
    shadbala,
    bhavabala,
    ashtakavarga,
    vimshopaka,
    jaimini: {
      karakas,
      atmakaraka,
      karakamshaSign,
      arudhaLagnaSign: computeArudhaSign(1, chart),
      upapadaSign: computeArudhaSign(12, chart),
      badhakaHouse,
      badhakaSign,
      badhakaLord,
      marakaLords,
    },
  };
}
