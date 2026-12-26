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

export type SubDashaLevel = 3 | 4 | 5;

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

export interface DashaPeriodBase {
  id: string;
  lordId: DashaLordId;
  startDate: Date;
  endDate: Date;
  startIso: string;
  endIso: string;
  durationYears: number;
  durationMs: number;
  theoreticalStartMs: number;
  fullDurationMs: number;
  isActive: boolean;
  isPartialAtBirth: boolean;
}

export interface SubDashaPeriod extends DashaPeriodBase {
  level: SubDashaLevel;
}

export interface AntardashaPeriod extends DashaPeriodBase {
  mahadashaLord: DashaLordId;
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
  birthUtcMs: number;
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

export interface ActiveDashaChain {
  md: MahadashaPeriod | null;
  ad: AntardashaPeriod | null;
  pd: SubDashaPeriod | null;
  sd: SubDashaPeriod | null;
  pr: SubDashaPeriod | null;
}

export function formatIsoDateLocal(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Formats a UTC Date shifted into the chart's fixed timezone offset (hours).
 * Use 'none' for YYYY-MM-DD, 'hm' for Sookshma, and 'hms' for Prana Dasha.
 */
export function formatDashaTimestamp(
  date: Date,
  tzOffsetHours: number,
  timeMode: 'none' | 'hm' | 'hms' = 'none'
): string {
  const shifted = new Date(date.getTime() + Math.round(tzOffsetHours * 3600 * 1000));
  const y = shifted.getUTCFullYear();
  const mo = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const da = String(shifted.getUTCDate()).padStart(2, '0');
  if (timeMode === 'none') return `${y}-${mo}-${da}`;
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mi = String(shifted.getUTCMinutes()).padStart(2, '0');
  if (timeMode === 'hm') return `${y}-${mo}-${da} ${hh}:${mi}`;
  const ss = String(shifted.getUTCSeconds()).padStart(2, '0');
  return `${y}-${mo}-${da} ${hh}:${mi}:${ss}`;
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
 * Formats durations cleanly across all 5 Vimshottari levels (years down to minutes/seconds).
 */
export function formatDurationSmart(
  durationMs: number,
  labels: { y: string; m: string; d: string; h: string; min: string; s: string }
): string {
  const safeMs = Math.max(0, durationMs);
  const dayMs = 24 * 3600 * 1000;
  if (safeMs >= 30 * dayMs) {
    return formatDurationYMD(safeMs / SOLAR_YEAR_MS, labels);
  }
  const totalSeconds = Math.round(safeMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (days > 0) {
    return hours > 0 ? `${days}${labels.d} ${hours}${labels.h}` : `${days}${labels.d}`;
  }
  if (hours > 0) {
    return mins > 0 ? `${hours}${labels.h} ${mins}${labels.min}` : `${hours}${labels.h}`;
  }
  if (mins > 0) {
    return secs > 0 ? `${mins}${labels.min} ${secs}${labels.s}` : `${mins}${labels.min}`;
  }
  return `${secs}${labels.s}`;
}

/**
 * Lazily computes the 9 exact sub-periods for any parent Dasha node:
 * - Level 3: Pratyantardasha (inside an Antardasha)
 * - Level 4: Sookshma Dasha (inside a Pratyantardasha)
 * - Level 5: Prana Dasha (inside a Sookshma Dasha)
 */
export function computeSubDashas(
  parent: DashaPeriodBase,
  level: SubDashaLevel,
  birthUtcMs: number,
  referenceNowMs: number = Date.now()
): SubDashaPeriod[] {
  const startIdx = VIMSHOTTARI_ORDER.findIndex((item) => item.id === parent.lordId);
  if (startIdx < 0) return [];

  const levelPrefix = level === 3 ? 'pd' : level === 4 ? 'sd' : 'pr';
  const results: SubDashaPeriod[] = [];
  let cursorMs = parent.theoreticalStartMs;

  for (let i = 0; i < 9; i++) {
    const spec = VIMSHOTTARI_ORDER[(startIdx + i) % 9];
    const fullDurationMs =
      (parent.fullDurationMs * spec.years) / VIMSHOTTARI_TOTAL_YEARS;
    const endMs = cursorMs + fullDurationMs;

    // Skip sub-periods that ended completely before birth
    if (endMs > birthUtcMs + 1000) {
      const clampedStartMs = Math.max(cursorMs, birthUtcMs);
      const isPartialAtBirth = clampedStartMs > cursorMs + 1000;
      const durationMs = Math.max(0, endMs - clampedStartMs);
      const startDate = new Date(clampedStartMs);
      const endDate = new Date(endMs);

      results.push({
        id: `${parent.id}-${levelPrefix}-${i}-${spec.id}`,
        level,
        lordId: spec.id,
        startDate,
        endDate,
        startIso: formatIsoDateLocal(startDate),
        endIso: formatIsoDateLocal(endDate),
        durationYears: durationMs / SOLAR_YEAR_MS,
        durationMs,
        theoreticalStartMs: cursorMs,
        fullDurationMs,
        isActive: referenceNowMs >= clampedStartMs && referenceNowMs < endMs,
        isPartialAtBirth,
      });
    }

    cursorMs = endMs;
  }

  return results;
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

  // Theoretical start of the birth Mahadasha (before birth) so sub-period balances are exact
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
      const adFullDurationMs = adFullYears * SOLAR_YEAR_MS;
      const adEndMs = adCursorMs + adFullDurationMs;

      // Skip Antardashas that finished completely before birth
      if (adEndMs > birthUtcMs + 1000) {
        const clampedStartMs = Math.max(adCursorMs, birthUtcMs);
        const isPartialAtBirth = clampedStartMs > adCursorMs + 1000;
        const durationMs = Math.max(0, adEndMs - clampedStartMs);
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
          durationYears: durationMs / SOLAR_YEAR_MS,
          durationMs,
          theoreticalStartMs: adCursorMs,
          fullDurationMs: adFullDurationMs,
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
    birthUtcMs,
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

/**
 * Finds the exact active 5-level chain (Mahadasha -> Antardasha -> Pratyantardasha -> Sookshma -> Prana)
 * covering referenceNowMs (defaults to current time).
 */
export function findActiveDashaChain(
  dasha: VimshottariResult,
  referenceNowMs: number = Date.now()
): ActiveDashaChain {
  const md = dasha.mahadashas.find((m) => m.id === dasha.activeMahadashaId) ?? null;
  if (!md) return { md: null, ad: null, pd: null, sd: null, pr: null };

  const ad = md.antardashas.find((a) => a.id === dasha.activeAntardashaId) ?? null;
  if (!ad) return { md, ad: null, pd: null, sd: null, pr: null };

  const pds = computeSubDashas(ad, 3, dasha.birthUtcMs, referenceNowMs);
  const pd = pds.find((p) => p.isActive) ?? null;
  if (!pd) return { md, ad, pd: null, sd: null, pr: null };

  const sds = computeSubDashas(pd, 4, dasha.birthUtcMs, referenceNowMs);
  const sd = sds.find((s) => s.isActive) ?? null;
  if (!sd) return { md, ad, pd, sd: null, pr: null };

  const prs = computeSubDashas(sd, 5, dasha.birthUtcMs, referenceNowMs);
  const pr = prs.find((p) => p.isActive) ?? null;

  return { md, ad, pd, sd, pr };
}
