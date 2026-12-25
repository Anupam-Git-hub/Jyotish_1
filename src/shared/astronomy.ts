/**
 * Shared pure-TypeScript astronomical engine for the Purba Bharatiya Lagna Chart.
 * Zero Node-only or browser-only imports so both server.ts and React share identical math.
 */

export type AyanamsaId = 'lahiri' | 'raman' | 'kp' | 'tropical' | 'biraja_custom';

export type EphemerisSource =
  | 'jpl-horizons'
  | 'jpl-horizons-cached'
  | 'swisseph'
  | 'swisseph-moseph'
  | 'fallback-offline'
  | 'analytical-meeus-mean-node'
  | 'analytical-meeus-true-node'
  | 'computed-ascendant';

export type EngineId = 'jpl' | 'swiss';

export type NodeKind = 'mean' | 'true';
export type NodeDisplayMode = 'both' | 'mean' | 'true';

export type BodyId =
  | 'lagna'
  | 'sun'
  | 'moon'
  | 'mercury'
  | 'venus'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'rahu_mean'
  | 'ketu_mean'
  | 'rahu_true'
  | 'ketu_true';

export interface BodyPosition {
  id: BodyId;
  jplId: string | null;
  category: 'ascendant' | 'graha' | 'node';
  nodeKind?: NodeKind;
  tropicalLon: number;
  siderealLon: number;
  rashiIndex: number; // 0 = Mesha .. 11 = Meena
  degInSign: number; // 0..30
  houseFromLagna: number; // 1..12
  nakshatraIndex: number; // 0..26
  pada: number; // 1..4
  retrograde: boolean;
  speedDegPerDay: number | null;
  source: EphemerisSource;
  note?: string;
}

export interface ChartQueryInput {
  date: string; // YYYY-MM-DD
  time: string; // HH:MM:SS
  tzOffsetHours: number;
  lat: number;
  lon: number;
  ayanamsa: AyanamsaId;
  customOffsetDeg: number; // Used when ayanamsa === 'biraja_custom' (or fine-tune offset)
  includeNodes: boolean;
  forceOffline: boolean;
}

export interface ChartResponse {
  engine?: EngineId;
  swissVersion?: string;
  input: ChartQueryInput;
  utcIso: string;
  utcIsoMinute: string;
  julianDayUT: number;
  julianDayTT: number;
  deltaTSeconds: number;
  gmstDeg: number;
  gastDeg: number;
  lstDeg: number;
  meanObliquityDeg: number;
  trueObliquityDeg: number;
  nutationPsiDeg: number;
  ayanamsaId: AyanamsaId;
  ayanamsaBaseDeg: number;
  customOffsetDeg: number;
  ayanamsaTotalDeg: number;
  polarWarning: boolean;
  tropicalAscendantDeg: number;
  siderealAscendantDeg: number;
  lagna: BodyPosition;
  bodies: BodyPosition[]; // Grahas (7 planets)
  nodes: {
    mean: { rahu: BodyPosition; ketu: BodyPosition };
    true: { rahu: BodyPosition; ketu: BodyPosition };
    deltaRahuArcmin: number; // signed True - Mean in arcminutes
  } | null;
  ephemerisSource:
    | 'jpl-horizons'
    | 'jpl-horizons-mixed'
    | 'swisseph'
    | 'swisseph-moseph'
    | 'fallback-offline';
  cacheStats: {
    hits: number;
    misses: number;
    fallbackBodies: number;
  };
  warnings: string[];
  generatedAtIso: string;
}

export const JPL_PLANETS: ReadonlyArray<{
  id: 'sun' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn';
  jplId: string;
}> = [
  { id: 'sun', jplId: '10' },
  { id: 'moon', jplId: '301' },
  { id: 'mercury', jplId: '199' },
  { id: 'venus', jplId: '299' },
  { id: 'mars', jplId: '499' },
  { id: 'jupiter', jplId: '599' },
  { id: 'saturn', jplId: '699' },
];

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function norm360(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

/** Shortest signed angle difference (b - a) in (-180, 180] */
export function signedDeltaDeg(a: number, b: number): number {
  return ((b - a + 540) % 360) - 180;
}

export function degToDms(deg: number): { d: number; m: number; s: number } {
  const abs = Math.abs(deg);
  let d = Math.floor(abs);
  const mFloat = (abs - d) * 60;
  let m = Math.floor(mFloat);
  let s = Math.round((mFloat - m) * 60);
  if (s >= 60) {
    s = 0;
    m += 1;
  }
  if (m >= 60) {
    m = 0;
    d += 1;
  }
  return { d, m, s };
}

export function formatDms(deg: number, includeSign = false): string {
  const sign = deg < 0 ? '-' : includeSign && deg > 0 ? '+' : '';
  const { d, m, s } = degToDms(deg);
  return `${sign}${String(d).padStart(2, '0')}° ${String(m).padStart(2, '0')}′ ${String(s).padStart(2, '0')}″`;
}

export function formatDm(deg: number): string {
  const { d, m } = degToDms(Math.abs(deg));
  const clampedD = d === 30 ? 29 : d;
  const clampedM = d === 30 ? 59 : m;
  return `${String(clampedD).padStart(2, '0')}° ${String(clampedM).padStart(2, '0')}′`;
}

/** Convert ASCII digits 0-9 to Odia Unicode digits ୦-୯ */
const ODIA_DIGITS = ['୦', '୧', '୨', '୩', '୪', '୫', '୬', '୭', '୮', '୯'];

export function localizeDigits(value: string | number, useOdiaDigits: boolean): string {
  const str = String(value);
  if (!useOdiaDigits) return str;
  return str.replace(/[0-9]/g, (ch) => ODIA_DIGITS[Number(ch)]);
}

/** Parse date (YYYY-MM-DD), time (HH:MM:SS), and fixed tz offset (hours) to exact UTC Date */
export function localToUtcDate(dateStr: string, timeStr: string, tzOffsetHours: number): Date {
  const [y, mo, d] = dateStr.split('-').map(Number);
  const parts = timeStr.split(':').map(Number);
  const h = parts[0] ?? 0;
  const mi = parts[1] ?? 0;
  const s = parts[2] ?? 0;
  const utcMs =
    Date.UTC(y, mo - 1, d, h, mi, s) - Math.round(tzOffsetHours * 3600 * 1000);
  return new Date(utcMs);
}

/** Julian Day (UT) from UTC Date (Meeus Ch. 7, valid for Gregorian calendar dates) */
export function dateToJulianDay(date: Date): number {
  return date.getTime() / 86400000 + 2440587.5;
}

/** Approximate ΔT = TT - UT in seconds (Espenak & Meeus polynomial segments) */
export function deltaTSeconds(decimalYear: number): number {
  const y = decimalYear;
  if (y >= 2005 && y < 2050) {
    const t = y - 2000;
    return 62.92 + 0.32217 * t + 0.005589 * t * t;
  }
  if (y >= 2050 && y < 2150) {
    return -20 + 32 * ((y - 1820) / 100) ** 2 - 0.5628 * (2150 - y);
  }
  if (y >= 1986 && y < 2005) {
    const t = y - 2000;
    return (
      63.86 +
      0.3345 * t -
      0.060374 * t * t +
      0.0017275 * t ** 3 +
      0.000651814 * t ** 4 +
      0.00002373599 * t ** 5
    );
  }
  if (y >= 1961 && y < 1986) {
    const t = y - 1975;
    return 45.45 + 1.067 * t - t * t / 260 - t ** 3 / 718;
  }
  if (y >= 1941 && y < 1961) {
    const t = y - 1950;
    return 29.07 + 0.407 * t - t * t / 233 + t ** 3 / 2547;
  }
  if (y >= 1920 && y < 1941) {
    const t = y - 1920;
    return 21.20 + 0.84493 * t - 0.076100 * t * t + 0.0020936 * t ** 3;
  }
  if (y >= 1900 && y < 1920) {
    const t = y - 1900;
    return -2.79 + 1.494119 * t - 0.0598939 * t * t + 0.0061966 * t ** 3 - 0.000197 * t ** 4;
  }
  const u = (y - 1820) / 100;
  return -20 + 32 * u * u;
}

/** Nutation in longitude (Δψ), obliquity (Δε), mean obliquity (ε₀), and true obliquity (ε) in degrees (Meeus Ch. 22) */
export function nutationAndObliquity(jdTT: number): {
  nutationPsiDeg: number;
  nutationEpsDeg: number;
  meanObliquityDeg: number;
  trueObliquityDeg: number;
} {
  const T = (jdTT - 2451545.0) / 36525.0;

  // Fundamental arguments (degrees)
  const omega = norm360(125.04452 - 1934.136261 * T + 0.0020708 * T * T + (T ** 3) / 450000);
  const L = norm360(280.4665 + 36000.7698 * T);
  const Lprime = norm360(218.3165 + 481267.8813 * T);

  const dPsiArcsec =
    -17.20 * Math.sin(omega * DEG2RAD) -
    1.32 * Math.sin(2 * L * DEG2RAD) -
    0.23 * Math.sin(2 * Lprime * DEG2RAD) +
    0.21 * Math.sin(2 * omega * DEG2RAD);

  const dEpsArcsec =
    9.20 * Math.cos(omega * DEG2RAD) +
    0.57 * Math.cos(2 * L * DEG2RAD) +
    0.10 * Math.cos(2 * Lprime * DEG2RAD) -
    0.09 * Math.cos(2 * omega * DEG2RAD);

  const eps0Arcsec =
    84381.448 - 46.8150 * T - 0.00059 * T * T + 0.001813 * T ** 3;

  const meanObliquityDeg = eps0Arcsec / 3600;
  const nutationPsiDeg = dPsiArcsec / 3600;
  const nutationEpsDeg = dEpsArcsec / 3600;

  return {
    nutationPsiDeg,
    nutationEpsDeg,
    meanObliquityDeg,
    trueObliquityDeg: meanObliquityDeg + nutationEpsDeg,
  };
}

/** Greenwich Mean Sidereal Time in degrees (Meeus Ch. 12, Eq. 12.4) */
export function gmstDeg(jdUT: number): number {
  const T = (jdUT - 2451545.0) / 36525.0;
  const theta =
    280.46061837 +
    360.98564736629 * (jdUT - 2451545.0) +
    0.000387933 * T * T -
    (T ** 3) / 38710000;
  return norm360(theta);
}

/**
 * Quadrant-safe Tropical Ascendant (Lagna) longitude in degrees (0..360).
 * θ = Local Sidereal Time (RAMC), φ = geographic latitude (North positive), ε = true obliquity.
 */
export function tropicalAscendantDeg(
  lstDegrees: number,
  latDegrees: number,
  obliquityDegrees: number
): number {
  const theta = lstDegrees * DEG2RAD;
  const phi = Math.max(-89.9, Math.min(89.9, latDegrees)) * DEG2RAD;
  const eps = obliquityDegrees * DEG2RAD;

  const y = Math.cos(theta);
  const x = -(Math.sin(theta) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps));
  return norm360(Math.atan2(y, x) * RAD2DEG);
}

/**
 * Standard Ayanamsa calculations referenced to J2000.0 (TT centuries T).
 * - lahiri: Chitrapaksha / Indian Astronomical Ephemeris (Drik Siddhanta)
 * - raman: B.V. Raman (397 AD zero-year convention)
 * - kp: New Krishnamurti (KP) Ayanamsa (~5'54" less than Lahiri)
 * - tropical: 0° (Sayana)
 * - biraja_custom: Lahiri base + user-calibrated offset for Biraja / Odia Panjika comparison
 */
export function computeAyanamsa(
  jdTT: number,
  ayanamsaId: AyanamsaId,
  customOffsetDeg: number
): { baseDeg: number; appliedCustomDeg: number; totalDeg: number } {
  const T = (jdTT - 2451545.0) / 36525.0;
  // IAU/Newcomb general precession rate in longitude (deg/century)
  const precessionFromJ2000 = 1.39604176 * T + 0.0003086 * T * T;

  let baseDeg = 0;
  switch (ayanamsaId) {
    case 'lahiri':
    case 'biraja_custom':
      // Chitrapaksha Lahiri at J2000.0 = 23° 51' 25.5324"
      baseDeg = 23.85709233 + precessionFromJ2000;
      break;
    case 'kp':
      // KP (New) at J2000.0 = 23° 45' 31.32"
      baseDeg = 23.758700 + precessionFromJ2000;
      break;
    case 'raman':
      // B.V. Raman at J2000.0 = 22° 24' 40.39"
      baseDeg = 22.411220 + precessionFromJ2000;
      break;
    case 'tropical':
      baseDeg = 0;
      break;
  }

  const appliedCustomDeg =
    ayanamsaId === 'biraja_custom' ? customOffsetDeg : 0;

  return {
    baseDeg,
    appliedCustomDeg,
    totalDeg: baseDeg + appliedCustomDeg,
  };
}

/**
 * Mean and True (Osculating) Ascending Lunar Node (Rahu) using Jean Meeus,
 * Astronomical Algorithms, Chapter 47 (Eq. 47.7).
 */
export function computeLunarNodesAtJD(jdTT: number): {
  meanRahu: number;
  trueRahu: number;
} {
  const T = (jdTT - 2451545.0) / 36525.0;
  const T2 = T * T;
  const T3 = T2 * T;
  const T4 = T3 * T;

  // Mean Longitude of Ascending Node (Ω)
  const meanOmega = norm360(
    125.0445479 -
      1934.1362891 * T +
      0.0020754 * T2 +
      T3 / 467441 -
      T4 / 60616000
  );

  // Fundamental lunar-solar arguments (degrees)
  const D = norm360(
    297.8501921 +
      445267.1114034 * T -
      0.0018819 * T2 +
      T3 / 545868 -
      T4 / 113065000
  );
  const M = norm360(
    357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000
  );
  const Mprime = norm360(
    134.9633964 +
      477198.8675055 * T +
      0.0087414 * T2 +
      T3 / 69699 -
      T4 / 14712000
  );
  const F = norm360(
    93.2720950 +
      483202.0175233 * T -
      0.0036539 * T2 -
      T3 / 3526000 +
      T4 / 863310000
  );

  // Meeus Ch. 47 periodic corrections for True/Osculating Node (degrees)
  const dOmega =
    -1.4979 * Math.sin(2 * (D - F) * DEG2RAD) -
    0.1500 * Math.sin(M * DEG2RAD) -
    0.1226 * Math.sin(2 * D * DEG2RAD) +
    0.1176 * Math.sin(2 * F * DEG2RAD) -
    0.0801 * Math.sin(2 * (Mprime - F) * DEG2RAD);

  return {
    meanRahu: meanOmega,
    trueRahu: norm360(meanOmega + dOmega),
  };
}

/** Build a normalized BodyPosition object */
export function buildBodyPosition(params: {
  id: BodyId;
  jplId: string | null;
  category: 'ascendant' | 'graha' | 'node';
  nodeKind?: NodeKind;
  tropicalLon: number;
  ayanamsaDeg: number;
  lagnaRashiIndex: number;
  retrograde: boolean;
  speedDegPerDay: number | null;
  source: EphemerisSource;
  note?: string;
}): BodyPosition {
  const trop = norm360(params.tropicalLon);
  const sid = norm360(trop - params.ayanamsaDeg);
  const rashiIndex = Math.floor(sid / 30) % 12;
  const degInSign = sid - rashiIndex * 30;
  const houseFromLagna = ((rashiIndex - params.lagnaRashiIndex + 12) % 12) + 1;
  const nakWidth = 360 / 27;
  const nakshatraIndex = Math.floor(sid / nakWidth) % 27;
  const pada = Math.floor((sid % nakWidth) / (nakWidth / 4)) + 1;

  return {
    id: params.id,
    jplId: params.jplId,
    category: params.category,
    nodeKind: params.nodeKind,
    tropicalLon: trop,
    siderealLon: sid,
    rashiIndex,
    degInSign,
    houseFromLagna,
    nakshatraIndex,
    pada,
    retrograde: params.retrograde,
    speedDegPerDay: params.speedDegPerDay,
    source: params.source,
    note: params.note,
  };
}

// ---------------------------------------------------------------------------
// Analytical Offline Fallback Ephemeris (Meeus / J2000 Keplerian elements)
// Explicitly flagged as 'fallback-offline' — NEVER passed off as JPL Horizons.
// ---------------------------------------------------------------------------

function solveKepler(Mrad: number, e: number): number {
  let E = Mrad;
  for (let i = 0; i < 6; i++) {
    E = E - (E - e * Math.sin(E) - Mrad) / (1 - e * Math.cos(E));
  }
  return E;
}

interface OrbitalElements {
  a: number;
  e0: number;
  eRate: number;
  i0: number;
  iRate: number;
  L0: number;
  LRate: number;
  wBar0: number;
  wBarRate: number;
  O0: number;
  ORate: number;
}

// Standish / JPL approximate J2000 Keplerian elements (1800–2050 AD)
const PLANET_ELEMENTS: Record<'earth' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn', OrbitalElements> = {
  earth: {
    a: 1.00000261, e0: 0.01671123, eRate: -0.00004392,
    i0: 0.0, iRate: -0.01294668, L0: 100.46457166, LRate: 35999.37244981,
    wBar0: 102.93768193, wBarRate: 0.32327364, O0: 0.0, ORate: 0.0,
  },
  mercury: {
    a: 0.38709927, e0: 0.20563593, eRate: 0.00001906,
    i0: 7.00497902, iRate: -0.00594749, L0: 252.25032350, LRate: 149472.67411175,
    wBar0: 77.45779628, wBarRate: 0.16047689, O0: 48.33076593, ORate: -0.12534081,
  },
  venus: {
    a: 0.72333566, e0: 0.00677672, eRate: -0.00004107,
    i0: 3.39467605, iRate: -0.00078890, L0: 181.97909950, LRate: 58517.81538729,
    wBar0: 131.60246718, wBarRate: 0.00268329, O0: 76.67984255, ORate: -0.27769418,
  },
  mars: {
    a: 1.52371034, e0: 0.09339410, eRate: 0.00007882,
    i0: 1.84969142, iRate: -0.00813131, L0: -4.55343205, LRate: 19140.30268499,
    wBar0: -23.94362959, wBarRate: 0.44441088, O0: 49.55953891, ORate: -0.29257343,
  },
  jupiter: {
    a: 5.20288700, e0: 0.04838624, eRate: -0.00013253,
    i0: 1.30439695, iRate: -0.00183714, L0: 34.39644051, LRate: 3034.74612775,
    wBar0: 14.72847983, wBarRate: 0.21252668, O0: 100.47390909, ORate: 0.20469106,
  },
  saturn: {
    a: 9.53667594, e0: 0.05386179, eRate: -0.00050991,
    i0: 2.48599187, iRate: 0.00193609, L0: 49.95424423, LRate: 1222.49362201,
    wBar0: 92.59887831, wBarRate: -0.41897216, O0: 113.66242448, ORate: -0.28867794,
  },
};

function heliocentricEclipticJ2000(el: OrbitalElements, T: number): { x: number; y: number; z: number } {
  const e = el.e0 + el.eRate * T;
  const inc = (el.i0 + el.iRate * T) * DEG2RAD;
  const L = norm360(el.L0 + el.LRate * T);
  const wBar = el.wBar0 + el.wBarRate * T;
  const O = norm360(el.O0 + el.ORate * T) * DEG2RAD;
  const w = (wBar - O * RAD2DEG) * DEG2RAD;
  const M = norm360(L - wBar) * DEG2RAD;

  const E = solveKepler(M, e);
  const xOrb = el.a * (Math.cos(E) - e);
  const yOrb = el.a * Math.sqrt(1 - e * e) * Math.sin(E);

  const cosO = Math.cos(O);
  const sinO = Math.sin(O);
  const cosW = Math.cos(w);
  const sinW = Math.sin(w);
  const cosI = Math.cos(inc);
  const sinI = Math.sin(inc);

  const x = (cosW * cosO - sinW * sinO * cosI) * xOrb + (-sinW * cosO - cosW * sinO * cosI) * yOrb;
  const y = (cosW * sinO + sinW * cosO * cosI) * xOrb + (-sinW * sinO + cosW * cosO * cosI) * yOrb;
  const z = (sinW * sinI) * xOrb + (cosW * sinI) * yOrb;
  return { x, y, z };
}

/** Approximate apparent geocentric tropical longitude of the Sun (Meeus Ch. 25) */
function offlineSunLon(jdTT: number): number {
  const T = (jdTT - 2451545.0) / 36525.0;
  const L0 = norm360(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
  const M = norm360(357.52911 + 35999.05029 * T - 0.0001537 * T * T) * DEG2RAD;
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * M) +
    0.000289 * Math.sin(3 * M);
  const trueLon = L0 + C;
  const omega = (125.04 - 1934.136 * T) * DEG2RAD;
  return norm360(trueLon - 0.00569 - 0.00478 * Math.sin(omega));
}

/** Approximate apparent geocentric tropical longitude of the Moon (Meeus Ch. 47 major terms) */
function offlineMoonLon(jdTT: number): number {
  const T = (jdTT - 2451545.0) / 36525.0;
  const Lp = norm360(218.3164477 + 481267.88123421 * T - 0.0015786 * T * T);
  const D = norm360(297.8501921 + 445267.1114034 * T - 0.0018819 * T * T) * DEG2RAD;
  const M = norm360(357.5291092 + 35999.0502909 * T - 0.0001536 * T * T) * DEG2RAD;
  const Mp = norm360(134.9633964 + 477198.8675055 * T + 0.0087414 * T * T) * DEG2RAD;
  const F = norm360(93.2720950 + 483202.0175233 * T - 0.0036539 * T * T) * DEG2RAD;

  const lonCorr =
    6.288774 * Math.sin(Mp) +
    1.274027 * Math.sin(2 * D - Mp) +
    0.658314 * Math.sin(2 * D) +
    0.213618 * Math.sin(2 * Mp) -
    0.185116 * Math.sin(M) -
    0.114332 * Math.sin(2 * F) +
    0.058793 * Math.sin(2 * D - 2 * Mp) +
    0.057066 * Math.sin(2 * D - M - Mp) +
    0.053322 * Math.sin(2 * D + Mp) +
    0.045758 * Math.sin(2 * D - M) -
    0.040923 * Math.sin(M - Mp) -
    0.034720 * Math.sin(D) -
    0.030383 * Math.sin(M + Mp) +
    0.015327 * Math.sin(2 * D - 2 * F) -
    0.012528 * Math.sin(Mp + 2 * F) +
    0.010980 * Math.sin(Mp - 2 * F);

  const { nutationPsiDeg } = nutationAndObliquity(jdTT);
  return norm360(Lp + lonCorr + nutationPsiDeg);
}

/** Fallback geocentric apparent tropical longitude for any of the 7 classical grahas */
export function offlinePlanetLon(
  planetId: 'sun' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn',
  jdTT: number
): number {
  if (planetId === 'sun') return offlineSunLon(jdTT);
  if (planetId === 'moon') return offlineMoonLon(jdTT);

  const T = (jdTT - 2451545.0) / 36525.0;
  const earth = heliocentricEclipticJ2000(PLANET_ELEMENTS.earth, T);
  const planet = heliocentricEclipticJ2000(PLANET_ELEMENTS[planetId], T);

  const dx = planet.x - earth.x;
  const dy = planet.y - earth.y;
  const lonJ2000 = Math.atan2(dy, dx) * RAD2DEG;
  // General precession from J2000 to equinox of date + approximate nutation
  const { nutationPsiDeg } = nutationAndObliquity(jdTT);
  const precession = 1.39604176 * T + 0.0003086 * T * T;
  return norm360(lonJ2000 + precession + nutationPsiDeg);
}
