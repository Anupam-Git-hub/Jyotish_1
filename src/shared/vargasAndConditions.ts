/**
 * High-precision Shodashvarga (16 Divisional Charts), Bhava Chalit (Sripati / Placidus / Equal),
 * Planetary Conditions (Combustion, Planetary War, Vargottama, Pushkara, Gandanta),
 * and Graha / Sphuta Drishti (BPHS Ch. 6 & Ch. 26).
 */

import {
  norm360,
  signedDeltaDeg,
  type BodyId,
  type ChartResponse,
  type NodeDisplayMode,
} from './astronomy.ts';
import { getSwissEph } from './swissEngine.ts';
import {
  DEBILITATION_SIGN,
  EXALTATION_SIGN,
  OWN_SIGNS,
  SIGN_LORDS,
  type ClassicalGrahaId,
} from './yogas.ts';

export type VargaId =
  | 'D1'
  | 'D2'
  | 'D3'
  | 'D4'
  | 'D7'
  | 'D9'
  | 'D10'
  | 'D12'
  | 'D16'
  | 'D20'
  | 'D24'
  | 'D27'
  | 'D30'
  | 'D40'
  | 'D45'
  | 'D60';

export interface VargaMeta {
  id: VargaId;
  division: number;
  en: string;
  or: string;
  domainEn: string;
  domainOr: string;
}

export const SHODASHVARGA_LIST: ReadonlyArray<VargaMeta> = [
  { id: 'D1', division: 1, en: 'Rashi (D-1)', or: 'ରାଶି (D-1)', domainEn: 'Body, overall destiny', domainOr: 'ଶରୀର, ସାମଗ୍ରିକ ଜୀବନ' },
  { id: 'D2', division: 2, en: 'Hora (D-2)', or: 'ହୋରା (D-2)', domainEn: 'Wealth & resources', domainOr: 'ଧନ ଓ ସମ୍ପଦ' },
  { id: 'D3', division: 3, en: 'Drekkana (D-3)', or: 'ଦ୍ରେକ୍କାଣ (D-3)', domainEn: 'Siblings, courage', domainOr: 'ଭ୍ରାତା, ପରାକ୍ରମ' },
  { id: 'D4', division: 4, en: 'Chaturthamsa (D-4)', or: 'ଚତୁର୍ଥାଂଶ (D-4)', domainEn: 'Property, fortune', domainOr: 'ଭାଗ୍ୟ, ଗୃହ-ସମ୍ପତ୍ତି' },
  { id: 'D7', division: 7, en: 'Saptamsa (D-7)', or: 'ସପ୍ତମାଂଶ (D-7)', domainEn: 'Progeny, creativity', domainOr: 'ସନ୍ତାନ ଓ ସୃଜନଶକ୍ତି' },
  { id: 'D9', division: 9, en: 'Navamsa (D-9)', or: 'ନବାଂଶ (D-9)', domainEn: 'Marriage, dharma, strength', domainOr: 'ବିବାହ, ଧର୍ମ, ଗ୍ରହବଳ' },
  { id: 'D10', division: 10, en: 'Dashamsa (D-10)', or: 'ଦଶମାଂଶ (D-10)', domainEn: 'Career, status, karma', domainOr: 'କର୍ମ, ପଦବୀ, ଯଶ' },
  { id: 'D12', division: 12, en: 'Dwadashamsa (D-12)', or: 'ଦ୍ୱାଦଶାଂଶ (D-12)', domainEn: 'Parents, lineage', domainOr: 'ପିତାମାତା, ବଂଶ' },
  { id: 'D16', division: 16, en: 'Shodashamsa (D-16)', or: 'ଷୋଡ଼ଶାଂଶ (D-16)', domainEn: 'Vehicles, comforts', domainOr: 'ବାହନ, ସୁଖସମୃଦ୍ଧି' },
  { id: 'D20', division: 20, en: 'Vimshamsa (D-20)', or: 'ବିଂଶାଂଶ (D-20)', domainEn: 'Spirituality, worship', domainOr: 'ଉପାସନା, ଆଧ୍ୟାତ୍ମିକତା' },
  { id: 'D24', division: 24, en: 'Chaturvimshamsa (D-24)', or: 'ଚତୁର୍ବିଂଶାଂଶ (D-24)', domainEn: 'Education, learning', domainOr: 'ବିଦ୍ୟା, ଜ୍ଞାନ' },
  { id: 'D27', division: 27, en: 'Saptavimshamsa (D-27)', or: 'ସପ୍ତବିଂଶାଂଶ (D-27)', domainEn: 'Stamina, vitality', domainOr: 'ଶକ୍ତି, ସାମର୍ଥ୍ୟ' },
  { id: 'D30', division: 30, en: 'Trimshamsa (D-30)', or: 'ତ୍ରିଂଶାଂଶ (D-30)', domainEn: 'Misfortunes, character', domainOr: 'ରିଷ୍ଟ, ଚରିତ୍ର' },
  { id: 'D40', division: 40, en: 'Khavedamsa (D-40)', or: 'ଖବେଦାଂଶ (D-40)', domainEn: 'Maternal auspiciousness', domainOr: 'ମାତୃକୂଳ ଶୁଭାଶୁଭ' },
  { id: 'D45', division: 45, en: 'Akshavedamsa (D-45)', or: 'ଅକ୍ଷବେଦାଂଶ (D-45)', domainEn: 'General character, paternal', domainOr: 'ପିତୃକୂଳ, ଚରିତ୍ର' },
  { id: 'D60', division: 60, en: 'Shashtiamsa (D-60)', or: 'ଷଷ୍ଠ୍ୟଂଶ (D-60)', domainEn: 'Subtle past karma', domainOr: 'ସୂକ୍ଷ୍ମ ପୂର୍ବଜନ୍ମ କର୍ମ' },
];

/**
 * Exact BPHS Parashari sign index (0=Mesha .. 11=Meena) for any sidereal longitude (0..360)
 * in a given divisional chart.
 */
export function computeVargaSign(siderealLon: number, varga: VargaId): number {
  const lon = norm360(siderealLon);
  const sign = Math.floor(lon / 30) % 12;
  const deg = lon - sign * 30;
  const isOdd = sign % 2 === 0; // Mesha(0), Mithuna(2), ... = odd signs (1,3,5...)
  const mod3 = sign % 3; // 0=Movable, 1=Fixed, 2=Dual
  const mod4 = sign % 4; // 0=Fire, 1=Earth, 2=Air, 3=Water

  switch (varga) {
    case 'D1':
      return sign;

    case 'D2': // Parashari Hora: Odd 0-15 Sun(Leo=4), 15-30 Moon(Cancer=3); Even reversed
      if (isOdd) return deg < 15 ? 4 : 3;
      return deg < 15 ? 3 : 4;

    case 'D3': { // Drekkana: 1st, 5th, 9th
      const part = Math.min(2, Math.floor(deg / 10));
      return (sign + part * 4) % 12;
    }

    case 'D4': { // Chaturthamsa: 1st, 4th, 7th, 10th
      const part = Math.min(3, Math.floor(deg / 7.5));
      return (sign + part * 3) % 12;
    }

    case 'D7': { // Saptamsa: odd from same sign, even from 7th
      const part = Math.min(6, Math.floor(deg / (30 / 7)));
      const start = isOdd ? sign : (sign + 6) % 12;
      return (start + part) % 12;
    }

    case 'D9': { // Navamsa: 9 equal parts of 3°20'; continuous from Aries
      const navIdx = Math.floor(lon / (30 / 9));
      return navIdx % 12;
    }

    case 'D10': { // Dashamsa: odd from same sign, even from 9th
      const part = Math.min(9, Math.floor(deg / 3));
      const start = isOdd ? sign : (sign + 8) % 12;
      return (start + part) % 12;
    }

    case 'D12': { // Dwadashamsa: from same sign
      const part = Math.min(11, Math.floor(deg / 2.5));
      return (sign + part) % 12;
    }

    case 'D16': { // Shodashamsa: Movable->Mesha, Fixed->Simha, Dual->Dhanu
      const part = Math.min(15, Math.floor(deg / (30 / 16)));
      const start = mod3 === 0 ? 0 : mod3 === 1 ? 4 : 8;
      return (start + part) % 12;
    }

    case 'D20': { // Vimshamsa: Movable->Mesha, Fixed->Dhanu, Dual->Simha
      const part = Math.min(19, Math.floor(deg / 1.5));
      const start = mod3 === 0 ? 0 : mod3 === 1 ? 8 : 4;
      return (start + part) % 12;
    }

    case 'D24': { // Chaturvimshamsa (Siddhamsa): Odd->Simha(4), Even->Karkata(3)
      const part = Math.min(23, Math.floor(deg / (30 / 24)));
      const start = isOdd ? 4 : 3;
      return (start + part) % 12;
    }

    case 'D27': { // Saptavimshamsa (Bhamsa): Fire->Mesha(0), Earth->Karkata(3), Air->Tula(6), Water->Makara(9)
      const part = Math.min(26, Math.floor(deg / (30 / 27)));
      const start = mod4 * 3;
      return (start + part) % 12;
    }

    case 'D30': { // Parashari Trimshamsa (unequal spans)
      if (isOdd) {
        if (deg < 5) return 0; // Mars - Mesha
        if (deg < 10) return 10; // Saturn - Kumbha
        if (deg < 18) return 8; // Jupiter - Dhanu
        if (deg < 25) return 2; // Mercury - Mithuna
        return 6; // Venus - Tula
      } else {
        if (deg < 5) return 1; // Venus - Vrisha
        if (deg < 12) return 5; // Mercury - Kanya
        if (deg < 20) return 11; // Jupiter - Meena
        if (deg < 25) return 9; // Saturn - Makara
        return 7; // Mars - Vrischika
      }
    }

    case 'D40': { // Khavedamsa: Odd->Mesha(0), Even->Tula(6)
      const part = Math.min(39, Math.floor(deg / 0.75));
      const start = isOdd ? 0 : 6;
      return (start + part) % 12;
    }

    case 'D45': { // Akshavedamsa: Movable->Mesha(0), Fixed->Simha(4), Dual->Dhanu(8)
      const part = Math.min(44, Math.floor(deg / (30 / 45)));
      const start = mod3 === 0 ? 0 : mod3 === 1 ? 4 : 8;
      return (start + part) % 12;
    }

    case 'D60': { // Shashtiamsa: from same sign
      const part = Math.min(59, Math.floor(deg / 0.5));
      return (sign + part) % 12;
    }
  }
}

/**
 * Pushkara Navamsa sign indices (0-based) for each element (Fire, Earth, Air, Water).
 * Classic rule:
 *   Fire  (0,4,8):  Tula (6), Dhanu (8)
 *   Earth (1,5,9):  Meena (11), Vrisha (1)
 *   Air   (2,6,10): Meena (11), Vrisha (1) -- wait check! Classic Pushkara Navamsa:
 *     Fire  (Ari,Leo,Sag): 7th (20°–23°20′ -> Libra) & 9th (26°40′–30° -> Sagittarius)
 *     Earth (Tau,Vir,Cap): 3rd (6°40′–10° -> Pisces) & 5th (13°20′–16°40′ -> Taurus)
 *     Air   (Gem,Lib,Aqu): 6th (16°40′–20° -> Pisces) & 8th (23°20′–26°40′ -> Taurus)
 *     Water (Can,Sco,Pis): 1st (0°–3°20′ -> Cancer) & 3rd (6°40′–10° -> Virgo)
 */
export function isPushkaraNavamsa(siderealLon: number): boolean {
  const lon = norm360(siderealLon);
  const sign = Math.floor(lon / 30) % 12;
  const padaInSign = Math.min(8, Math.floor((lon - sign * 30) / (30 / 9))) + 1; // 1..9
  const element = sign % 4; // 0=Fire, 1=Earth, 2=Air, 3=Water
  if (element === 0) return padaInSign === 7 || padaInSign === 9;
  if (element === 1) return padaInSign === 3 || padaInSign === 5;
  if (element === 2) return padaInSign === 6 || padaInSign === 8;
  return padaInSign === 1 || padaInSign === 3;
}

/**
 * Pushkara Bhaga (exact auspicious degree ±0.5° within each sign per classical Jataka Parijata).
 */
const PUSHKARA_BHAGA_DEG = [21, 14, 24, 7, 19, 9, 24, 11, 23, 14, 19, 9];

export function isPushkaraBhaga(siderealLon: number): { active: boolean; exactDeg: number } {
  const lon = norm360(siderealLon);
  const sign = Math.floor(lon / 30) % 12;
  const deg = lon - sign * 30;
  const exactDeg = PUSHKARA_BHAGA_DEG[sign];
  return {
    active: Math.abs(deg - exactDeg) <= 0.5,
    exactDeg,
  };
}

/**
 * Gandanta: junction between Water signs (Cancer/Scorpio/Pisces) and Fire signs (Leo/Sagittarius/Aries),
 * within 3°20' (one Nakshatra pada) on either side of 120°, 240°, or 0°/360°.
 */
export function getGandantaInfo(siderealLon: number): {
  isGandanta: boolean;
  side: 'water' | 'fire' | null;
  distDeg: number;
} {
  const lon = norm360(siderealLon);
  const junctions = [0, 120, 240];
  let bestDist = 999;
  let bestSide: 'water' | 'fire' | null = null;
  for (const j of junctions) {
    const d = signedDeltaDeg(j, lon); // positive => fire side, negative => water side
    if (Math.abs(d) < bestDist) {
      bestDist = Math.abs(d);
      bestSide = d < 0 ? 'water' : 'fire';
    }
  }
  const threshold = 3 + 20 / 60; // 3°20'
  return {
    isGandanta: bestDist <= threshold,
    side: bestDist <= threshold ? bestSide : null,
    distDeg: bestDist,
  };
}

/**
 * Classical Surya Siddhanta / BPHS Combustion (Astangata) orbs from the Sun.
 */
const COMBUSTION_ORB_DEG: Record<Exclude<ClassicalGrahaId, 'sun'>, { direct: number; retro: number }> = {
  moon: { direct: 12, retro: 12 },
  mars: { direct: 17, retro: 17 },
  mercury: { direct: 14, retro: 12 },
  jupiter: { direct: 11, retro: 11 },
  venus: { direct: 10, retro: 8 },
  saturn: { direct: 15, retro: 15 },
};

export interface PlanetaryCondition {
  id: BodyId;
  rashiSign: number;
  navamsaSign: number;
  dignityD1: 'exalted' | 'own' | 'debilitated' | 'neutral';
  dignityD9: 'exalted' | 'own' | 'debilitated' | 'neutral';
  vargottama: boolean;
  pushkaraNavamsa: boolean;
  pushkaraBhaga: boolean;
  pushkaraBhagaDeg: number;
  gandanta: boolean;
  gandantaSide: 'water' | 'fire' | null;
  gandantaDistDeg: number;
  combust: boolean;
  sunDistanceDeg: number | null;
  combustionThresholdDeg: number | null;
  warPartner: ClassicalGrahaId | null;
  warWon: boolean | null;
  warDiffDeg: number | null;
  eclipticLatDeg: number | null;
  retrograde: boolean;
}

export interface PlanetaryWarEvent {
  planetA: ClassicalGrahaId;
  planetB: ClassicalGrahaId;
  separationDeg: number;
  winner: ClassicalGrahaId;
  loser: ClassicalGrahaId;
  latA: number;
  latB: number;
}

function getDignity(id: ClassicalGrahaId, sign: number): 'exalted' | 'own' | 'debilitated' | 'neutral' {
  if (EXALTATION_SIGN[id] === sign) return 'exalted';
  if (DEBILITATION_SIGN[id] === sign) return 'debilitated';
  if (OWN_SIGNS[id].includes(sign)) return 'own';
  return 'neutral';
}

export type BhavaSystem = 'sripati' | 'placidus' | 'equal';

export interface BhavaCusp {
  house: number; // 1..12
  midDeg: number; // Bhava Madhya (sidereal)
  startDeg: number; // Bhava Sandhi start (sidereal)
  endDeg: number; // Bhava Sandhi end (sidereal)
  midRashi: number;
  lord: ClassicalGrahaId;
}

export interface BhavaShiftEntry {
  id: BodyId;
  siderealLon: number;
  wholeSignHouse: number;
  chalitHouse: number;
  shifted: boolean;
}

export interface BhavaChalitReport {
  system: BhavaSystem;
  cusps: BhavaCusp[];
  placements: BhavaShiftEntry[];
  shiftedCount: number;
}

export interface AspectEntry {
  from: ClassicalGrahaId;
  to: ClassicalGrahaId;
  houseDiff: number; // 1..12 whole-sign
  isFullParashari: boolean;
  virupa: number; // 0..60 exact BPHS Sphuta Drishti
}

export interface VargasAndConditionsReport {
  vargaCharts: Record<VargaId, ChartResponse>;
  conditions: PlanetaryCondition[];
  wars: PlanetaryWarEvent[];
  chalit: Record<BhavaSystem, BhavaChalitReport>;
  aspects: AspectEntry[];
  d1HouseLordMap: Record<number, ClassicalGrahaId>;
}

/** Normalize angle into [0, 360) and compute forward arc a -> b */
function forwardArc(a: number, b: number): number {
  return norm360(b - a);
}

/**
 * Exact BPHS Ch. 26 Sphuta Drishti (continuous aspect strength in Virupas, 0..60)
 * from longitude `fromLon` onto `toLon` for classical graha `from`.
 */
export function computeSphutaDrishti(
  from: ClassicalGrahaId,
  fromLon: number,
  toLon: number
): number {
  const diff = forwardArc(fromLon, toLon); // 0..360
  let base = 0;

  if (diff >= 30 && diff < 60) {
    base = (diff - 30) / 2;
  } else if (diff >= 60 && diff < 90) {
    base = (diff - 60) + 15;
  } else if (diff >= 90 && diff < 120) {
    base = (120 - diff) / 2 + 30;
  } else if (diff >= 120 && diff < 150) {
    base = 150 - diff;
  } else if (diff >= 150 && diff <= 180) {
    base = (diff - 150) * 2;
  } else if (diff > 180 && diff < 300) {
    base = (300 - diff) / 2;
  } else {
    base = 0;
  }

  // BPHS Special full aspects (Vishesha Drishti)
  let bonus = 0;
  if (from === 'mars') {
    if (diff >= 90 && diff <= 120) bonus = 15; // 4th house peak (90°) -> 60
    else if (diff >= 210 && diff <= 240) bonus = 15; // 8th house (210°) -> 60
    // Exact classical formula adds flat bonus near 90° and 210°
    if (diff >= 90 && diff < 120) base = Math.max(base, 60 - (diff - 90) * 0.5);
    if (diff >= 210 && diff < 240) base = Math.max(base, 60 - (diff - 210) * 0.5);
    bonus = 0;
  } else if (from === 'jupiter') {
    if (diff >= 120 && diff < 150) base = Math.max(base, 60 - (diff - 120));
    if (diff >= 240 && diff < 270) base = Math.max(base, 60 - (diff - 240));
  } else if (from === 'saturn') {
    if (diff >= 60 && diff < 90) base = Math.max(base, 60 - (diff - 60) * 0.5);
    if (diff >= 270 && diff < 300) base = Math.max(base, 60 - (diff - 270) * 0.5);
  }

  return Math.max(0, Math.min(60, base + bonus));
}

function isFullParashariAspect(from: ClassicalGrahaId, houseDiff: number): boolean {
  if (houseDiff === 7) return true;
  if (from === 'mars' && (houseDiff === 4 || houseDiff === 8)) return true;
  if (from === 'jupiter' && (houseDiff === 5 || houseDiff === 9)) return true;
  if (from === 'saturn' && (houseDiff === 3 || houseDiff === 10)) return true;
  return false;
}

/** Build a synthetic ChartResponse for any divisional chart so PurbaBharatiyaChart renders it natively */
function buildVargaChartResponse(base: ChartResponse, varga: VargaId): ChartResponse {
  const mapBody = (b: ChartResponse['lagna'], lagnaSign: number) => {
    const newSign = computeVargaSign(b.siderealLon, varga);
    const houseFromLagna = ((newSign - lagnaSign + 12) % 12) + 1;
    return {
      ...b,
      rashiIndex: newSign,
      houseFromLagna,
    };
  };

  const newLagnaSign = computeVargaSign(base.lagna.siderealLon, varga);
  const newLagna = mapBody(base.lagna, newLagnaSign);
  const newBodies = base.bodies.map((b) => mapBody(b, newLagnaSign));
  const newNodes = base.nodes
    ? {
        mean: {
          rahu: mapBody(base.nodes.mean.rahu, newLagnaSign),
          ketu: mapBody(base.nodes.mean.ketu, newLagnaSign),
        },
        true: {
          rahu: mapBody(base.nodes.true.rahu, newLagnaSign),
          ketu: mapBody(base.nodes.true.ketu, newLagnaSign),
        },
        deltaRahuArcmin: base.nodes.deltaRahuArcmin,
      }
    : null;

  return {
    ...base,
    lagna: newLagna,
    bodies: newBodies,
    nodes: newNodes,
  };
}

/** Determine which Bhava cusp index (1..12) contains `lon` */
function findChalitHouse(lon: number, cusps: BhavaCusp[]): number {
  const x = norm360(lon);
  for (const c of cusps) {
    const span = forwardArc(c.startDeg, c.endDeg);
    const pos = forwardArc(c.startDeg, x);
    if (pos < span) return c.house;
  }
  return 1;
}

/** Compute Sripati (Porphyry) house madhyas and sandhis from Ascendant & MC */
function buildSripatiCusps(ascSid: number, mcSid: number): BhavaCusp[] {
  const desc = norm360(ascSid + 180);
  const ic = norm360(mcSid + 180);
  const madhya = new Array<number>(12).fill(0);
  madhya[0] = norm360(ascSid);
  madhya[3] = ic;
  madhya[6] = desc;
  madhya[9] = norm360(mcSid);

  const trisect = (a: number, b: number) => {
    const arc = forwardArc(a, b);
    return [norm360(a + arc / 3), norm360(a + (2 * arc) / 3)];
  };

  [madhya[1], madhya[2]] = trisect(ascSid, ic);
  [madhya[4], madhya[5]] = trisect(ic, desc);
  [madhya[7], madhya[8]] = trisect(desc, mcSid);
  [madhya[10], madhya[11]] = trisect(mcSid, ascSid);

  const sandhiStart = new Array<number>(12).fill(0);
  for (let i = 0; i < 12; i++) {
    const prev = madhya[(i + 11) % 12];
    const curr = madhya[i];
    sandhiStart[i] = norm360(prev + forwardArc(prev, curr) / 2);
  }

  return madhya.map((mid, i) => ({
    house: i + 1,
    midDeg: mid,
    startDeg: sandhiStart[i],
    endDeg: sandhiStart[(i + 1) % 12],
    midRashi: Math.floor(mid / 30) % 12,
    lord: SIGN_LORDS[Math.floor(mid / 30) % 12],
  }));
}

function buildEqualCusps(ascSid: number): BhavaCusp[] {
  return Array.from({ length: 12 }, (_, i) => {
    const mid = norm360(ascSid + i * 30);
    return {
      house: i + 1,
      midDeg: mid,
      startDeg: norm360(mid - 15),
      endDeg: norm360(mid + 15),
      midRashi: Math.floor(mid / 30) % 12,
      lord: SIGN_LORDS[Math.floor(mid / 30) % 12],
    };
  });
}

function buildPlacidusCusps(tropCusps: ArrayLike<number>, ayanDeg: number): BhavaCusp[] {
  // Swiss Ephemeris houses(sys='P') returns cusps[1..12] as house starts (sandhis)
  const starts = Array.from({ length: 12 }, (_, i) =>
    norm360((tropCusps[i + 1] ?? i * 30) - ayanDeg)
  );
  return starts.map((s, i) => {
    const e = starts[(i + 1) % 12];
    const mid = norm360(s + forwardArc(s, e) / 2);
    return {
      house: i + 1,
      midDeg: mid,
      startDeg: s,
      endDeg: e,
      midRashi: Math.floor(mid / 30) % 12,
      lord: SIGN_LORDS[Math.floor(mid / 30) % 12],
    };
  });
}

/**
 * Computes all 16 Vargas, planetary conditions (with true ecliptic latitude from Swiss Ephemeris
 * for Graha Yuddha), 3 Bhava Chalit systems, and full Graha/Sphuta Drishti matrix.
 */
export async function computeVargasAndConditions(
  chart: ChartResponse,
  nodeMode: NodeDisplayMode = 'true'
): Promise<VargasAndConditionsReport> {
  const swe = await getSwissEph();
  const jdUT = chart.julianDayUT;

  // Build all 16 divisional chart objects
  const vargaCharts = {} as Record<VargaId, ChartResponse>;
  for (const meta of SHODASHVARGA_LIST) {
    vargaCharts[meta.id] = buildVargaChartResponse(chart, meta.id);
  }

  // Query true ecliptic latitude from Swiss Ephemeris for Graha Yuddha
  const seIdMap: Record<ClassicalGrahaId, number> = {
    sun: swe.SE_SUN,
    moon: swe.SE_MOON,
    mars: swe.SE_MARS,
    mercury: swe.SE_MERCURY,
    jupiter: swe.SE_JUPITER,
    venus: swe.SE_VENUS,
    saturn: swe.SE_SATURN,
  };
  const latMap = {} as Record<ClassicalGrahaId, number>;
  for (const id of Object.keys(seIdMap) as ClassicalGrahaId[]) {
    const res = swe.calc_ut(jdUT, seIdMap[id], swe.SEFLG_SWIEPH);
    latMap[id] = Number.isFinite(res[1]) ? res[1] : 0;
  }

  // Graha Yuddha check among the 5 Tara grahas (within 1.0° longitude)
  const taraIds: ClassicalGrahaId[] = ['mars', 'mercury', 'jupiter', 'venus', 'saturn'];
  const wars: PlanetaryWarEvent[] = [];
  const warLookup = new Map<ClassicalGrahaId, { partner: ClassicalGrahaId; won: boolean; diff: number }>();

  for (let i = 0; i < taraIds.length; i++) {
    for (let j = i + 1; j < taraIds.length; j++) {
      const aId = taraIds[i];
      const bId = taraIds[j];
      const a = chart.bodies.find((b) => b.id === aId);
      const b = chart.bodies.find((b) => b.id === bId);
      if (!a || !b) continue;
      const sep = Math.abs(signedDeltaDeg(a.siderealLon, b.siderealLon));
      if (sep <= 1.0) {
        // BPHS rule: higher ecliptic latitude (more northern) wins planetary war
        // Venus is traditionally noted as exceptionally bright, but northern latitude is the astronomical rule
        const latA = latMap[aId];
        const latB = latMap[bId];
        const winner = latA >= latB ? aId : bId;
        const loser = winner === aId ? bId : aId;
        wars.push({
          planetA: aId,
          planetB: bId,
          separationDeg: sep,
          winner,
          loser,
          latA,
          latB,
        });
        warLookup.set(aId, { partner: bId, won: winner === aId, diff: sep });
        warLookup.set(bId, { partner: aId, won: winner === bId, diff: sep });
      }
    }
  }

  const sunBody = chart.bodies.find((b) => b.id === 'sun');
  const activeNodes = chart.nodes
    ? nodeMode === 'mean'
      ? [chart.nodes.mean.rahu, chart.nodes.mean.ketu]
      : [chart.nodes.true.rahu, chart.nodes.true.ketu]
    : [];
  const allBodies = [chart.lagna, ...chart.bodies, ...activeNodes];

  const conditions: PlanetaryCondition[] = allBodies.map((b) => {
    const rashiSign = b.rashiIndex;
    const navamsaSign = computeVargaSign(b.siderealLon, 'D9');
    const isClassical =
      b.id === 'sun' ||
      b.id === 'moon' ||
      b.id === 'mars' ||
      b.id === 'mercury' ||
      b.id === 'jupiter' ||
      b.id === 'venus' ||
      b.id === 'saturn';

    const pb = isPushkaraBhaga(b.siderealLon);
    const gand = getGandantaInfo(b.siderealLon);

    let sunDist: number | null = null;
    let combThreshold: number | null = null;
    let combust = false;
    if (isClassical && b.id !== 'sun' && sunBody) {
      sunDist = Math.abs(signedDeltaDeg(sunBody.siderealLon, b.siderealLon));
      const spec = COMBUSTION_ORB_DEG[b.id as Exclude<ClassicalGrahaId, 'sun'>];
      combThreshold = b.retrograde ? spec.retro : spec.direct;
      combust = sunDist <= combThreshold;
    }

    const warInfo = isClassical ? warLookup.get(b.id as ClassicalGrahaId) : undefined;

    return {
      id: b.id,
      rashiSign,
      navamsaSign,
      dignityD1: isClassical ? getDignity(b.id as ClassicalGrahaId, rashiSign) : 'neutral',
      dignityD9: isClassical ? getDignity(b.id as ClassicalGrahaId, navamsaSign) : 'neutral',
      vargottama: rashiSign === navamsaSign,
      pushkaraNavamsa: isPushkaraNavamsa(b.siderealLon),
      pushkaraBhaga: pb.active,
      pushkaraBhagaDeg: pb.exactDeg,
      gandanta: gand.isGandanta,
      gandantaSide: gand.side,
      gandantaDistDeg: gand.distDeg,
      combust,
      sunDistanceDeg: sunDist,
      combustionThresholdDeg: combThreshold,
      warPartner: warInfo?.partner ?? null,
      warWon: warInfo ? warInfo.won : null,
      warDiffDeg: warInfo?.diff ?? null,
      eclipticLatDeg: isClassical ? latMap[b.id as ClassicalGrahaId] : null,
      retrograde: b.retrograde,
    };
  });

  // Bhava Chalit systems using Swiss Ephemeris MC & Placidus cusps
  const housesP = swe.houses(jdUT, chart.input.lat, chart.input.lon, 'P');
  const mcSid = norm360(housesP.ascmc[1] - chart.ayanamsaTotalDeg);
  const ascSid = chart.lagna.siderealLon;

  const sripatiCusps = buildSripatiCusps(ascSid, mcSid);
  const placidusCusps = buildPlacidusCusps(housesP.cusps, chart.ayanamsaTotalDeg);
  const equalCusps = buildEqualCusps(ascSid);

  const buildReport = (system: BhavaSystem, cusps: BhavaCusp[]): BhavaChalitReport => {
    const placements: BhavaShiftEntry[] = [...chart.bodies, ...activeNodes].map((b) => {
      const chalitHouse = findChalitHouse(b.siderealLon, cusps);
      return {
        id: b.id,
        siderealLon: b.siderealLon,
        wholeSignHouse: b.houseFromLagna,
        chalitHouse,
        shifted: chalitHouse !== b.houseFromLagna,
      };
    });
    return {
      system,
      cusps,
      placements,
      shiftedCount: placements.filter((p) => p.shifted).length,
    };
  };

  // Planetary Aspects (Graha Drishti & Sphuta Drishti)
  const classicalOrder: ClassicalGrahaId[] = [
    'sun',
    'moon',
    'mars',
    'mercury',
    'jupiter',
    'venus',
    'saturn',
  ];
  const aspects: AspectEntry[] = [];
  for (const from of classicalOrder) {
    const fBody = chart.bodies.find((b) => b.id === from);
    if (!fBody) continue;
    for (const to of classicalOrder) {
      if (from === to) continue;
      const tBody = chart.bodies.find((b) => b.id === to);
      if (!tBody) continue;
      const houseDiff = ((tBody.rashiIndex - fBody.rashiIndex + 12) % 12) + 1;
      const virupa = computeSphutaDrishti(from, fBody.siderealLon, tBody.siderealLon);
      const isFull = isFullParashariAspect(from, houseDiff);
      if (isFull || virupa >= 15) {
        aspects.push({ from, to, houseDiff, isFullParashari: isFull, virupa });
      }
    }
  }

  const d1HouseLordMap: Record<number, ClassicalGrahaId> = {};
  for (let h = 1; h <= 12; h++) {
    const sign = (chart.lagna.rashiIndex + h - 1) % 12;
    d1HouseLordMap[h] = SIGN_LORDS[sign];
  }

  return {
    vargaCharts,
    conditions,
    wars,
    chalit: {
      sripati: buildReport('sripati', sripatiCusps),
      placidus: buildReport('placidus', placidusCusps),
      equal: buildReport('equal', equalCusps),
    },
    aspects,
    d1HouseLordMap,
  };
}
