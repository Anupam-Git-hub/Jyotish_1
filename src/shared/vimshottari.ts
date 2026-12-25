import { norm360 } from './astronomy.ts';

export type DashaLordId =
  | 'ketu'
  | 'venus'
  | 'sun'
  | 'moon'
  | 'mars'
  | 'rahu'
  | 'jupiter'
  | 'saturn'
  | 'mercury';

export interface DashaLordSpec {
  id: DashaLordId;
  years: number;
}

/**
 * Classic 120-year Vimshottari Dasha order & durations (starting from Ashwini / Ketu).
 */
export const VIMSHOTTARI_ORDER: ReadonlyArray<DashaLordSpec> = [
  { id: 'ketu', years: 7 },
  { id: 'venus', years: 20 },
  { id: 'sun', years: 6 },
  { id: 'moon', years: 10 },
  { id: 'mars', years: 7 },
  { id: 'rahu', years: 18 },
  { id: 'jupiter', years: 16 },
  { id: 'saturn', years: 19 },
  { id: 'mercury', years: 17 },
];

export const VIMSHOTTARI_TOTAL_YEARS = 120;
const SOLAR_YEAR_MS = 365.25 * 24 * 3600 * 1000;
const NAKSHATRA_SPAN_DEG = 360 / 27; // 13°20'

export interface AntardashaPeriod {
  id: string;
  mahadashaLord: DashaLordId;
  lordId: DashaLordId;
  startDate: Date;
  endDate: Date;
  startIso: string;
  endIso: string;
  durationYears: number;
  isActive: boolean;
  isPartialAtBirth: boolean;
}

export interface MahadashaPeriod {
  id: string;
  lordId: DashaLordId;
  startDate: Date;
  endDate: Date;
  startIso: string;
  endIso: string;
  durationYears: number;
  fullYears: number;
  isBalance: boolean;
  isActive: boolean;
  antardashas: AntardashaPeriod[];
}

export interface VimshottariResult {
  birthNakshatraIndex: number; // 0..26
  birthPada: number; // 1..4
  startingLord: DashaLordId;
  fractionElapsed: number; // 0..1
  fractionRemaining: number; // 0..1
  balanceYears: number;
  mahadashas: MahadashaPeriod[];
  activeMahadashaId: string | null;
  activeAntardashaId: string | null;
  yearLengthDays: number;
}

export function formatIsoDateLocal(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDurationYMD(
  years: number,
  labels: { y: string; m: string; d: string }
): string {
  const totalDays = Math.max(0, Math.round(years * 365.25));
  let y = Math.floor(totalDays / 365.25);
  const remAfterYears = totalDays - Math.round(y * 365.25);
  let m = Math.floor(remAfterYears / 30.4375);
  let d = Math.max(0, Math.round(remAfterYears - m * 30.4375));
  if (d >= 30) {
    d = 0;
    m += 1;
  }
  if (m >= 12) {
    m = 0;
    y += 1;
  }
  const parts: string[] = [];
  if (y > 0) parts.push(`${y}${labels.y}`);
  if (m > 0) parts.push(`${m}${labels.m}`);
  if (d > 0 || parts.length === 0) parts.push(`${d}${labels.d}`);
  return parts.join(' ');
}

/**
 * Pure Vimshottari Dasha calculator from sidereal Moon longitude (0..360°) and exact birth UTC Date.
 * Uses the standard 365.25-day Julian/solar year convention.
 */
export function computeVimshottariDasha(
  moonSiderealLonDeg: number,
  birthUtcMs: number,
  referenceNowMs: number = Date.now()
): VimshottariResult {
  const moonLon = norm360(moonSiderealLonDeg);
  const nakFloat = moonLon / NAKSHATRA_SPAN_DEG;
  const birthNakshatraIndex = Math.min(26, Math.floor(nakFloat));
  const fractionElapsed = Math.max(0, Math.min(1, nakFloat - birthNakshatraIndex));
  const fractionRemaining = 1 - fractionElapsed;
  const birthPada = Math.min(4, Math.floor(fractionElapsed * 4) + 1);

  const startCycleIndex = birthNakshatraIndex % 9;
  const startingLordSpec = VIMSHOTTARI_ORDER[startCycleIndex];
  const balanceYears = startingLordSpec.years * fractionRemaining;

  const mahadashas: MahadashaPeriod[] = [];
  let activeMahadashaId: string | null = null;
  let activeAntardashaId: string | null = null;

  // Theoretical start of the birth Mahadasha (before birth) so Antardasha balance is exact
  const birthMdTheoreticalStartMs =
    birthUtcMs - startingLordSpec.years * fractionElapsed * SOLAR_YEAR_MS;

  let cursorStartMs = birthUtcMs;
  let theoreticalStartMs = birthMdTheoreticalStartMs;

  for (let i = 0; i < 9; i++) {
    const spec = VIMSHOTTARI_ORDER[(startCycleIndex + i) % 9];
    const isBalance = i === 0;
    const mdDurationYears = isBalance ? balanceYears : spec.years;
    const mdEndMs = cursorStartMs + mdDurationYears * SOLAR_YEAR_MS;
    const mdId = `md-${i}-${spec.id}`;
    const isMdActive =
      referenceNowMs >= cursorStartMs && referenceNowMs < mdEndMs;

    if (isMdActive) activeMahadashaId = mdId;

    // Build all 9 Antardashas starting from the Mahadasha lord itself
    const antardashas: AntardashaPeriod[] = [];
    let adCursorMs = theoreticalStartMs;
    const mdLordIdx = (startCycleIndex + i) % 9;

    for (let j = 0; j < 9; j++) {
      const adSpec = VIMSHOTTARI_ORDER[(mdLordIdx + j) % 9];
      const adFullYears = (spec.years * adSpec.years) / VIMSHOTTARI_TOTAL_YEARS;
      const adEndMs = adCursorMs + adFullYears * SOLAR_YEAR_MS;

      // Skip Antardashas that finished completely before birth
      if (adEndMs > birthUtcMs + 1000) {
        const clampedStartMs = Math.max(adCursorMs, birthUtcMs);
        const isPartialAtBirth = clampedStartMs > adCursorMs + 1000;
        const clampedDurationYears = Math.max(
          0,
          (adEndMs - clampedStartMs) / SOLAR_YEAR_MS
        );
        const adId = `${mdId}-ad-${j}-${adSpec.id}`;
        const isAdActive =
          referenceNowMs >= clampedStartMs && referenceNowMs < adEndMs;
        if (isAdActive) activeAntardashaId = adId;

        const adStartDate = new Date(clampedStartMs);
        const adEndDate = new Date(adEndMs);

        antardashas.push({
          id: adId,
          mahadashaLord: spec.id,
          lordId: adSpec.id,
          startDate: adStartDate,
          endDate: adEndDate,
          startIso: formatIsoDateLocal(adStartDate),
          endIso: formatIsoDateLocal(adEndDate),
          durationYears: clampedDurationYears,
          isActive: isAdActive,
          isPartialAtBirth,
        });
      }

      adCursorMs = adEndMs;
    }

    const mdStartDate = new Date(cursorStartMs);
    const mdEndDate = new Date(mdEndMs);

    mahadashas.push({
      id: mdId,
      lordId: spec.id,
      startDate: mdStartDate,
      endDate: mdEndDate,
      startIso: formatIsoDateLocal(mdStartDate),
      endIso: formatIsoDateLocal(mdEndDate),
      durationYears: mdDurationYears,
      fullYears: spec.years,
      isBalance,
      isActive: isMdActive,
      antardashas,
    });

    cursorStartMs = mdEndMs;
    theoreticalStartMs = mdEndMs;
  }

  return {
    birthNakshatraIndex,
    birthPada,
    startingLord: startingLordSpec.id,
    fractionElapsed,
    fractionRemaining,
    balanceYears,
    mahadashas,
    activeMahadashaId,
    activeAntardashaId,
    yearLengthDays: 365.25,
  };
}
