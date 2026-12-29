/**
 * Live Gochara (Transits) with Vedha & SAV/Kaksha scoring,
 * Sade Sati / Dhaiya / Ashtama Shani timeline with retrograde ingress root-finding,
 * and Additional Classical Dasha Systems:
 *   - Yogini Dasha (36-year cycle)
 *   - Ashtottari Dasha (108-year cycle with applicability check)
 *   - Jaimini Chara Dasha (sign-based K.N. Rao method)
 */

import { localToUtcDate, norm360, signedDeltaDeg, type ChartResponse } from './astronomy.ts';
import { computeAshtakavarga, CLASSICAL_ORDER, doesKakshaGiveBindu } from './strengths.ts';
import { computeSwissChart, getSwissEph } from './swissEngine.ts';
import { SIGN_LORDS, type ClassicalGrahaId } from './yogas.ts';

export interface GocharaEntry {
  id: ClassicalGrahaId;
  transitSign: number;
  degInSign: number;
  retrograde: boolean;
  houseFromMoon: number;
  houseFromLagna: number;
  isBeneficFromMoon: boolean;
  vedhaHouse: number | null;
  vedhaBlockedBy: ClassicalGrahaId | null;
  vedhaExempt: boolean;
  netStatus: 'benefic' | 'obstructed' | 'neutral' | 'challenging';
  bavBindu: number;
  savBindu: number;
  kakshaLord: ClassicalGrahaId | 'lagna';
  kakshaGivesBindu: boolean;
}

export interface SaturnPhaseSpan {
  phase: 'rising' | 'peak' | 'setting' | 'kantaka4' | 'ashtama8';
  labelEn: string;
  labelOr: string;
  startDate: string;
  endDate: string;
  saturnSign: number;
  isCurrent: boolean;
}

export interface GocharaReport {
  transitDate: string;
  transitTime: string;
  transitChart: ChartResponse;
  entries: GocharaEntry[];
  saturnPhaseNow: SaturnPhaseSpan['phase'] | 'none';
  saturnTimeline: SaturnPhaseSpan[];
}

// Classical Gochara benefic houses from Natal Moon + corresponding Vedha (obstruction) house
const GOCHARA_BENEFIC_VEDHA: Record<ClassicalGrahaId, Record<number, number | null>> = {
  sun: { 3: 9, 6: 12, 10: 4, 11: 5 },
  moon: { 1: 5, 3: 9, 6: 12, 7: 2, 10: 4, 11: 8 },
  mars: { 3: 12, 6: 9, 11: 5 },
  mercury: { 2: 5, 4: 3, 6: 9, 8: 1, 10: 7, 11: 12 },
  jupiter: { 2: 12, 5: 4, 7: 3, 9: 10, 11: 8 },
  venus: { 1: 8, 2: 7, 3: 1, 4: 10, 5: 9, 8: 5, 9: 11, 11: 6, 12: 3 },
  saturn: { 3: 12, 6: 9, 11: 5 },
};

// Mutual Vedha exemptions: Sun<->Saturn and Moon<->Mercury do not obstruct each other
function isVedhaExemptPair(a: ClassicalGrahaId, b: ClassicalGrahaId): boolean {
  return (
    (a === 'sun' && b === 'saturn') ||
    (a === 'saturn' && b === 'sun') ||
    (a === 'moon' && b === 'mercury') ||
    (a === 'mercury' && b === 'moon')
  );
}

const UNIX_EPOCH_JD = 2440587.5;
function jdToIsoDate(jd: number, tzOffsetHours: number): string {
  const ms = (jd - UNIX_EPOCH_JD) * 86400000 + tzOffsetHours * 3600000;
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * Computes full Gochara transit report for `transitDate` / `transitTime` against `natalChart`,
 * including Vedha obstruction, SAV/BAV bindus, Kaksha, and Sade Sati / Dhaiya timeline.
 */
export async function computeGocharaReport(
  natalChart: ChartResponse,
  transitDate: string,
  transitTime: string
): Promise<GocharaReport> {
  const tz = natalChart.input.tzOffsetHours;
  const transitChart = await computeSwissChart({
    ...natalChart.input,
    date: transitDate,
    time: transitTime.length === 5 ? `${transitTime}:00` : transitTime,
  });

  const natalMoonSign = natalChart.bodies.find((b) => b.id === 'moon')!.rashiIndex;
  const natalLagnaSign = natalChart.lagna.rashiIndex;
  const av = computeAshtakavarga(natalChart);

  const transitHouseFromMoon: Record<ClassicalGrahaId, number> = {} as Record<
    ClassicalGrahaId,
    number
  >;
  for (const id of CLASSICAL_ORDER) {
    const tb = transitChart.bodies.find((b) => b.id === id)!;
    transitHouseFromMoon[id] = ((tb.rashiIndex - natalMoonSign + 12) % 12) + 1;
  }

  const entries: GocharaEntry[] = CLASSICAL_ORDER.map((id) => {
    const tb = transitChart.bodies.find((b) => b.id === id)!;
    const hMoon = transitHouseFromMoon[id];
    const hLagna = ((tb.rashiIndex - natalLagnaSign + 12) % 12) + 1;
    const rules = GOCHARA_BENEFIC_VEDHA[id];
    const isBenefic = Object.prototype.hasOwnProperty.call(rules, hMoon);
    const vedhaHouse = isBenefic ? rules[hMoon] : null;

    let vedhaBlockedBy: ClassicalGrahaId | null = null;
    let vedhaExempt = false;
    if (isBenefic && vedhaHouse !== null) {
      for (const other of CLASSICAL_ORDER) {
        if (other === id) continue;
        if (transitHouseFromMoon[other] === vedhaHouse) {
          if (isVedhaExemptPair(id, other)) {
            vedhaExempt = true;
          } else {
            vedhaBlockedBy = other;
            break;
          }
        }
      }
    }

    const kaksha = doesKakshaGiveBindu(natalChart, id, tb.rashiIndex, tb.degInSign);
    const bavBindu = av.bav[id][tb.rashiIndex];
    const savBindu = av.sav[tb.rashiIndex];

    let netStatus: GocharaEntry['netStatus'] = 'challenging';
    if (isBenefic && !vedhaBlockedBy) netStatus = 'benefic';
    else if (isBenefic && vedhaBlockedBy) netStatus = 'obstructed';
    else if (bavBindu >= 5) netStatus = 'neutral';

    return {
      id,
      transitSign: tb.rashiIndex,
      degInSign: tb.degInSign,
      retrograde: tb.retrograde,
      houseFromMoon: hMoon,
      houseFromLagna: hLagna,
      isBeneficFromMoon: isBenefic,
      vedhaHouse,
      vedhaBlockedBy,
      vedhaExempt,
      netStatus,
      bavBindu,
      savBindu,
      kakshaLord: kaksha.kakshaLord,
      kakshaGivesBindu: kaksha.givesBindu,
    };
  });

  // Compute Sade Sati / Kantaka (4th) / Ashtama (8th) Shani timeline scanning ±15 years around transitDate
  const swe = await getSwissEph();
  const appliedCustomDeg =
    natalChart.input.ayanamsa === 'biraja_custom' ? natalChart.input.customOffsetDeg : 0;
  let sidMode: number | null = null;
  if (natalChart.input.ayanamsa === 'lahiri' || natalChart.input.ayanamsa === 'biraja_custom') {
    sidMode = swe.SE_SIDM_LAHIRI;
  } else if (natalChart.input.ayanamsa === 'raman') {
    sidMode = swe.SE_SIDM_RAMAN;
  } else if (natalChart.input.ayanamsa === 'kp') {
    sidMode = swe.SE_SIDM_KRISHNAMURTI;
  }
  if (sidMode !== null) swe.set_sid_mode(sidMode, 0, 0);

  const saturnSidSign = (jd: number) => {
    const lon = swe.calc_ut(jd, swe.SE_SATURN, swe.SEFLG_SWIEPH)[0];
    let ayan = 0;
    if (sidMode !== null) {
      const a = swe.get_ayanamsa_ex_ut(jd, swe.SEFLG_SWIEPH);
      if (a !== null && Number.isFinite(a)) ayan = a;
    }
    return Math.floor(norm360(lon - ayan - appliedCustomDeg) / 30) % 12;
  };

  const phaseForHouse = (h: number): SaturnPhaseSpan['phase'] | null => {
    if (h === 12) return 'rising';
    if (h === 1) return 'peak';
    if (h === 2) return 'setting';
    if (h === 4) return 'kantaka4';
    if (h === 8) return 'ashtama8';
    return null;
  };

  const phaseMeta: Record<SaturnPhaseSpan['phase'], { en: string; or: string }> = {
    rising: { en: 'Sade Sati — Rising (12th)', or: 'ସାଢ଼େସାତୀ — ଆରୋହ (୧୨ଶ)' },
    peak: { en: 'Sade Sati — Peak (1st)', or: 'ସାଢ଼େସାତୀ — ଶିଖର (୧ମ)' },
    setting: { en: 'Sade Sati — Setting (2nd)', or: 'ସାଢ଼େସାତୀ — ଅବରୋହ (୨ୟ)' },
    kantaka4: { en: 'Dhaiya / Kantaka Shani (4th)', or: 'ଢୈୟା / କଣ୍ଟକ ଶନି (୪ର୍ଥ)' },
    ashtama8: { en: 'Ashtama Shani (8th)', or: 'ଅଷ୍ଟମ ଶନି (୮ମ)' },
  };

  const centerJd = transitChart.julianDayUT;
  const startScanJd = centerJd - 15 * 365.25;
  const endScanJd = centerJd + 15 * 365.25;
  const stepDays = 10; // Saturn moves ~0.033°/day -> 0.33°/step, bisected to exact day

  const bisectSignChange = (lo: number, hi: number, startSign: number) => {
    let a = lo;
    let b = hi;
    for (let i = 0; i < 16; i++) {
      const mid = (a + b) * 0.5;
      if (saturnSidSign(mid) === startSign) a = mid;
      else b = mid;
    }
    return b;
  };

  const saturnTimeline: SaturnPhaseSpan[] = [];
  let prevSign = saturnSidSign(startScanJd);
  let segStart = startScanJd;

  for (let jd = startScanJd + stepDays; jd <= endScanJd; jd += stepDays) {
    const s = saturnSidSign(jd);
    if (s !== prevSign) {
      const exactChange = bisectSignChange(jd - stepDays, jd, prevSign);
      const hFromMoon = ((prevSign - natalMoonSign + 12) % 12) + 1;
      const ph = phaseForHouse(hFromMoon);
      if (ph) {
        saturnTimeline.push({
          phase: ph,
          labelEn: phaseMeta[ph].en,
          labelOr: phaseMeta[ph].or,
          startDate: jdToIsoDate(segStart, tz),
          endDate: jdToIsoDate(exactChange, tz),
          saturnSign: prevSign,
          isCurrent: centerJd >= segStart && centerJd < exactChange,
        });
      }
      prevSign = s;
      segStart = exactChange;
    }
  }
  const tailH = ((prevSign - natalMoonSign + 12) % 12) + 1;
  const tailPh = phaseForHouse(tailH);
  if (tailPh) {
    saturnTimeline.push({
      phase: tailPh,
      labelEn: phaseMeta[tailPh].en,
      labelOr: phaseMeta[tailPh].or,
      startDate: jdToIsoDate(segStart, tz),
      endDate: jdToIsoDate(endScanJd, tz),
      saturnSign: prevSign,
      isCurrent: centerJd >= segStart && centerJd <= endScanJd,
    });
  }

  const nowSaturnHouse = transitHouseFromMoon.saturn;
  const saturnPhaseNow = phaseForHouse(nowSaturnHouse) ?? 'none';

  return {
    transitDate,
    transitTime,
    transitChart,
    entries,
    saturnPhaseNow,
    saturnTimeline,
  };
}

// ---------------------------------------------------------------------------
// Additional Classical Dasha Systems: Yogini, Ashtottari, Jaimini Chara
// ---------------------------------------------------------------------------

export interface GenericDashaPeriod {
  id: string;
  labelEn: string;
  labelOr: string;
  lordKey: string;
  years: number;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  subPeriods: Array<{
    id: string;
    labelEn: string;
    labelOr: string;
    years: number;
    startDate: string;
    endDate: string;
    isCurrent: boolean;
  }>;
}

export interface YoginiDashaReport {
  startingYoginiEn: string;
  balanceYears: number;
  periods: GenericDashaPeriod[];
}

export interface AshtottariDashaReport {
  applicable: boolean;
  reasonEn: string;
  reasonOr: string;
  startingLord: string;
  balanceYears: number;
  periods: GenericDashaPeriod[];
}

export interface CharaDashaReport {
  periods: GenericDashaPeriod[];
}

const MS_PER_YEAR = 365.2425 * 86400000;

function msToIso(ms: number, tzOffsetHours: number): string {
  return new Date(ms + tzOffsetHours * 3600000).toISOString().slice(0, 10);
}

const YOGINI_SEQ: ReadonlyArray<{ key: string; en: string; or: string; years: number }> = [
  { key: 'mangala', en: 'Mangala (Moon)', or: 'ମଙ୍ଗଳା (ଚନ୍ଦ୍ର)', years: 1 },
  { key: 'pingala', en: 'Pingala (Sun)', or: 'ପିଙ୍ଗଳା (ରବି)', years: 2 },
  { key: 'dhanya', en: 'Dhanya (Jupiter)', or: 'ଧାନ୍ୟା (ଗୁରୁ)', years: 3 },
  { key: 'bhramari', en: 'Bhramari (Mars)', or: 'ଭ୍ରାମରୀ (ମଙ୍ଗଳ)', years: 4 },
  { key: 'bhadrika', en: 'Bhadrika (Mercury)', or: 'ଭଦ୍ରିକା (ବୁଧ)', years: 5 },
  { key: 'ulka', en: 'Ulka (Saturn)', or: 'ଉଲ୍କା (ଶନି)', years: 6 },
  { key: 'siddha', en: 'Siddha (Venus)', or: 'ସିଦ୍ଧା (ଶୁକ୍ର)', years: 7 },
  { key: 'sankata', en: 'Sankata (Rahu)', or: 'ସଙ୍କଟା (ରାହୁ)', years: 8 },
];

export function computeYoginiDasha(chart: ChartResponse): YoginiDashaReport {
  const moon = chart.bodies.find((b) => b.id === 'moon')!;
  const tz = chart.input.tzOffsetHours;
  const birthMs = localToUtcDate(chart.input.date, chart.input.time, tz).getTime();
  const nowMs = Date.now();
  const nakWidth = 360 / 27;
  const nakIdx = Math.floor(moon.siderealLon / nakWidth) % 27; // 0..26 (Ashwini=0 -> 1-based = 1)
  const fracElapsed = (moon.siderealLon % nakWidth) / nakWidth;
  // Classical formula: (Nakshatra_1based + 3) mod 8; 1=Mangala(0), ..., 0=Sankata(7)
  const startIdx = ((nakIdx + 1 + 3 - 1) % 8 + 8) % 8;
  const balanceYears = YOGINI_SEQ[startIdx].years * (1 - fracElapsed);

  const periods: GenericDashaPeriod[] = [];
  let cursorMs = birthMs - fracElapsed * YOGINI_SEQ[startIdx].years * MS_PER_YEAR;
  // 2 full cycles = 72 years (enough for full lifespan display)
  for (let i = 0; i < 24; i++) {
    const spec = YOGINI_SEQ[(startIdx + i) % 8];
    const startMs = cursorMs;
    const endMs = startMs + spec.years * MS_PER_YEAR;
    const subPeriods: GenericDashaPeriod['subPeriods'] = [];
    let subCur = startMs;
    for (let j = 0; j < 8; j++) {
      const subSpec = YOGINI_SEQ[(startIdx + i + j) % 8];
      const subYrs = (spec.years * subSpec.years) / 36;
      const subEnd = subCur + subYrs * MS_PER_YEAR;
      subPeriods.push({
        id: `${i}-${j}`,
        labelEn: subSpec.en,
        labelOr: subSpec.or,
        years: subYrs,
        startDate: msToIso(subCur, tz),
        endDate: msToIso(subEnd, tz),
        isCurrent: nowMs >= subCur && nowMs < subEnd,
      });
      subCur = subEnd;
    }
    periods.push({
      id: `yog-${i}`,
      labelEn: spec.en,
      labelOr: spec.or,
      lordKey: spec.key,
      years: spec.years,
      startDate: msToIso(Math.max(startMs, birthMs), tz),
      endDate: msToIso(endMs, tz),
      isCurrent: nowMs >= Math.max(startMs, birthMs) && nowMs < endMs,
      subPeriods,
    });
    cursorMs = endMs;
  }

  return {
    startingYoginiEn: YOGINI_SEQ[startIdx].en,
    balanceYears,
    periods,
  };
}

const ASHTOTTARI_SEQ: ReadonlyArray<{ key: ClassicalGrahaId | 'rahu'; en: string; or: string; years: number }> = [
  { key: 'sun', en: 'Sun', or: 'ରବି', years: 6 },
  { key: 'moon', en: 'Moon', or: 'ଚନ୍ଦ୍ର', years: 15 },
  { key: 'mars', en: 'Mars', or: 'ମଙ୍ଗଳ', years: 8 },
  { key: 'mercury', en: 'Mercury', or: 'ବୁଧ', years: 17 },
  { key: 'saturn', en: 'Saturn', or: 'ଶନି', years: 10 },
  { key: 'jupiter', en: 'Jupiter', or: 'ଗୁରୁ', years: 19 },
  { key: 'rahu', en: 'Rahu', or: 'ରାହୁ', years: 12 },
  { key: 'venus', en: 'Venus', or: 'ଶୁକ୍ର', years: 21 },
];

export function computeAshtottariDasha(chart: ChartResponse): AshtottariDashaReport {
  const moon = chart.bodies.find((b) => b.id === 'moon')!;
  const tz = chart.input.tzOffsetHours;
  const birthMs = localToUtcDate(chart.input.date, chart.input.time, tz).getTime();
  const nowMs = Date.now();

  // Applicability check (BPHS): Rahu in Kendra/Trikona from Lagna lord, and not in Lagna itself
  const lagnaLord = SIGN_LORDS[chart.lagna.rashiIndex];
  const lagnaLordSign = chart.bodies.find((b) => b.id === lagnaLord)!.rashiIndex;
  const rahuSign = chart.nodes?.true.rahu.rashiIndex ?? chart.nodes?.mean.rahu.rashiIndex ?? 0;
  const rahuFromLagna = ((rahuSign - chart.lagna.rashiIndex + 12) % 12) + 1;
  const rahuFromLord = ((rahuSign - lagnaLordSign + 12) % 12) + 1;
  const applicable = rahuFromLagna !== 1 && [1, 4, 5, 7, 9, 10].includes(rahuFromLord);

  // Map 27 nakshatras (Ardra-based) to 8 lords (classic 4-3-4-3-4-3-4-3 grouping across 28 including Abhijit)
  const nakIdx = Math.floor(moon.siderealLon / (360 / 27)) % 27; // 0=Ashwini, 5=Ardra
  const ardaOffset = (nakIdx - 5 + 27) % 27; // 0=Ardra
  const groupStarts = [0, 4, 7, 11, 14, 17, 21, 24];
  let startIdx = 0;
  let spanNaks = 4;
  let offsetInGroup = 0;
  for (let g = 0; g < 8; g++) {
    const s = groupStarts[g];
    const e = g < 7 ? groupStarts[g + 1] : 27;
    if (ardaOffset >= s && ardaOffset < e) {
      startIdx = g;
      spanNaks = e - s;
      offsetInGroup = ardaOffset - s;
      break;
    }
  }
  const fracInNak = (moon.siderealLon % (360 / 27)) / (360 / 27);
  const fracElapsed = (offsetInGroup + fracInNak) / spanNaks;
  const balanceYears = ASHTOTTARI_SEQ[startIdx].years * (1 - fracElapsed);

  const periods: GenericDashaPeriod[] = [];
  let cursorMs = birthMs - fracElapsed * ASHTOTTARI_SEQ[startIdx].years * MS_PER_YEAR;
  for (let i = 0; i < 8; i++) {
    const spec = ASHTOTTARI_SEQ[(startIdx + i) % 8];
    const startMs = cursorMs;
    const endMs = startMs + spec.years * MS_PER_YEAR;
    const subPeriods: GenericDashaPeriod['subPeriods'] = [];
    let subCur = startMs;
    for (let j = 0; j < 8; j++) {
      const subSpec = ASHTOTTARI_SEQ[(startIdx + i + j) % 8];
      const subYrs = (spec.years * subSpec.years) / 108;
      const subEnd = subCur + subYrs * MS_PER_YEAR;
      subPeriods.push({
        id: `${i}-${j}`,
        labelEn: subSpec.en,
        labelOr: subSpec.or,
        years: subYrs,
        startDate: msToIso(subCur, tz),
        endDate: msToIso(subEnd, tz),
        isCurrent: nowMs >= subCur && nowMs < subEnd,
      });
      subCur = subEnd;
    }
    periods.push({
      id: `ash-${i}`,
      labelEn: spec.en,
      labelOr: spec.or,
      lordKey: spec.key,
      years: spec.years,
      startDate: msToIso(Math.max(startMs, birthMs), tz),
      endDate: msToIso(endMs, tz),
      isCurrent: nowMs >= Math.max(startMs, birthMs) && nowMs < endMs,
      subPeriods,
    });
    cursorMs = endMs;
  }

  return {
    applicable,
    reasonEn: applicable
      ? `Rahu is in house ${rahuFromLord} from Lagna lord (not in 1st house) — classically eligible.`
      : `Rahu is in house ${rahuFromLagna} (from Lagna) and ${rahuFromLord} from Lagna lord — Vimshottari is preferred.`,
    reasonOr: applicable
      ? `ରାହୁ ଲଗ୍ନାଧିପତିଙ୍କଠାରୁ ${rahuFromLord}ମ ଭାବରେ (ଲଗ୍ନରେ ନୁହେଁ) — ଅଷ୍ଟୋତ୍ତରୀ ଯୋଗ୍ୟ।`
      : `ରାହୁ ଲଗ୍ନରୁ ${rahuFromLagna}ମ ଓ ଲଗ୍ନାଧିପତିଙ୍କଠାରୁ ${rahuFromLord}ମ — ବିଂଶୋତ୍ତରୀ ଶ୍ରେୟସ୍କର।`,
    startingLord: ASHTOTTARI_SEQ[startIdx].en,
    balanceYears,
    periods,
  };
}

const RASHI_EN_SHORT = [
  'Mesha', 'Vrisha', 'Mithuna', 'Karkata', 'Simha', 'Kanya',
  'Tula', 'Vrischika', 'Dhanu', 'Makara', 'Kumbha', 'Meena',
];
const RASHI_OR_SHORT = [
  'ମେଷ', 'ବୃଷ', 'ମିଥୁନ', 'କର୍କଟ', 'ସିଂହ', 'କନ୍ୟା',
  'ତୁଳା', 'ବିଛା', 'ଧନୁ', 'ମକର', 'କୁମ୍ଭ', 'ମୀନ',
];

/**
 * K.N. Rao Jaimini Chara Dasha (direct progression for odd-footed Lagna group, reverse for even-footed).
 */
export function computeCharaDasha(chart: ChartResponse): CharaDashaReport {
  const tz = chart.input.tzOffsetHours;
  const birthMs = localToUtcDate(chart.input.date, chart.input.time, tz).getTime();
  const nowMs = Date.now();
  const lagna = chart.lagna.rashiIndex;
  // Direct group (K.N. Rao): Ari(0), Tau(1), Gem(2), Lib(6), Sco(7), Sag(8); else Reverse
  const direct = [0, 1, 2, 6, 7, 8].includes(lagna);

  const yearsForSign = (s: number): number => {
    const lord = SIGN_LORDS[s];
    const lordSign = chart.bodies.find((b) => b.id === lord)!.rashiIndex;
    if (lordSign === s) return 12;
    const isDirectCount = [0, 1, 2, 6, 7, 8].includes(s);
    const diff = isDirectCount ? (lordSign - s + 12) % 12 : (s - lordSign + 12) % 12;
    return diff; // 1..11 (own sign handled as 12)
  };

  const periods: GenericDashaPeriod[] = [];
  let cursorMs = birthMs;
  for (let i = 0; i < 12; i++) {
    const s = direct ? (lagna + i) % 12 : (lagna - i + 12) % 12;
    const yrs = yearsForSign(s);
    const startMs = cursorMs;
    const endMs = startMs + yrs * MS_PER_YEAR;
    const subPeriods: GenericDashaPeriod['subPeriods'] = [];
    const subYrs = yrs / 12;
    for (let j = 0; j < 12; j++) {
      const ss = direct ? (s + j) % 12 : (s - j + 12) % 12;
      const subStart = startMs + j * subYrs * MS_PER_YEAR;
      const subEnd = subStart + subYrs * MS_PER_YEAR;
      subPeriods.push({
        id: `ch-${i}-${j}`,
        labelEn: RASHI_EN_SHORT[ss],
        labelOr: RASHI_OR_SHORT[ss],
        years: subYrs,
        startDate: msToIso(subStart, tz),
        endDate: msToIso(subEnd, tz),
        isCurrent: nowMs >= subStart && nowMs < subEnd,
      });
    }
    periods.push({
      id: `ch-${i}`,
      labelEn: RASHI_EN_SHORT[s],
      labelOr: RASHI_OR_SHORT[s],
      lordKey: String(s),
      years: yrs,
      startDate: msToIso(startMs, tz),
      endDate: msToIso(endMs, tz),
      isCurrent: nowMs >= startMs && nowMs < endMs,
      subPeriods,
    });
    cursorMs = endMs;
  }

  return { periods };
}

export function getSignedAngleDiff(a: number, b: number): number {
  return signedDeltaDeg(a, b);
}
