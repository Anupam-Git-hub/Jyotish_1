import {
  localToUtcDate,
  norm360,
  signedDeltaDeg,
  type AyanamsaId,
} from './astronomy.ts';
import { getSwissEph } from './swissEngine.ts';

export interface PanjikaQueryInput {
  date: string; // YYYY-MM-DD (local date)
  time: string; // HH:MM:SS (local selected time)
  tzOffsetHours: number;
  lat: number;
  lon: number;
  ayanamsa: AyanamsaId;
  customOffsetDeg: number; // applied when ayanamsa === 'biraja_custom'
}

export interface DayNakshatraSpan {
  index: number; // 0..26
  startDate: string; // YYYY-MM-DD (local)
  startTime: string; // HH:MM:SS (local)
  endDate: string; // YYYY-MM-DD (local)
  endTime: string; // HH:MM:SS (local)
  isAtSelectedTime: boolean;
  isAtSunrise: boolean;
  durationHours: number;
}

export interface DailyPanjika {
  sunriseDate: string | null;
  sunriseTime: string | null;
  sunsetDate: string | null;
  sunsetTime: string | null;
  dayDurationSeconds: number | null;
  dayDurationFormatted: string | null;
  polarNoRiseOrSet: boolean;
  nakshatras: DayNakshatraSpan[];
  selectedDate: string;
  tzOffsetHours: number;
  ayanamsaId: AyanamsaId;
}

const UNIX_EPOCH_JD = 2440587.5;
const MS_PER_DAY = 86400 * 1000;
const NAKSHATRA_SPAN_DEG = 360 / 27; // 13°20' = 13.333333...°

function jdToLocalParts(
  jdUT: number,
  tzOffsetHours: number
): { date: string; time: string } {
  const localMs = (jdUT - UNIX_EPOCH_JD) * MS_PER_DAY + tzOffsetHours * 3600 * 1000;
  const iso = new Date(localMs).toISOString();
  return {
    date: iso.slice(0, 10),
    time: iso.slice(11, 19),
  };
}

function dateToJdUT(
  swe: Awaited<ReturnType<typeof getSwissEph>>,
  d: Date
): number {
  const hourDec =
    d.getUTCHours() +
    d.getUTCMinutes() / 60 +
    d.getUTCSeconds() / 3600 +
    d.getUTCMilliseconds() / 3600000;
  return swe.julday(
    d.getUTCFullYear(),
    d.getUTCMonth() + 1,
    d.getUTCDate(),
    hourDec
  );
}

function formatHmsDuration(totalSec: number): string {
  const sec = Math.max(0, Math.round(totalSec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}

/**
 * Computes exact local Sunrise, Sunset (upper limb with atmospheric refraction — Drik / IMD standard),
 * daylight duration, and all Nakshatra start-to-end spans intersecting the selected local calendar day.
 * Runs 100% statically in-browser via swisseph-wasm and honors the selected ayanamsa + Biraja offset.
 */
export async function computeDailyPanjika(
  input: PanjikaQueryInput
): Promise<DailyPanjika> {
  const swe = await getSwissEph();

  const localMidnightUtc = localToUtcDate(
    input.date,
    '00:00:00',
    input.tzOffsetHours
  );
  const selectedUtc = localToUtcDate(
    input.date,
    input.time.length === 5 ? `${input.time}:00` : input.time,
    input.tzOffsetHours
  );

  const jdLocalStart = dateToJdUT(swe, localMidnightUtc);
  const jdLocalEnd = jdLocalStart + 1;
  const jdSelected = dateToJdUT(swe, selectedUtc);

  // Sunrise & Sunset search (standard atmospheric conditions: 1013.25 mbar, 25°C)
  const geopos = [input.lon, input.lat, 0];
  let sunriseJd: number | null = null;
  let sunsetJd: number | null = null;

  const riseArr = swe.rise_trans(
    jdLocalStart,
    swe.SE_SUN,
    '',
    swe.SEFLG_SWIEPH,
    swe.SE_CALC_RISE,
    geopos,
    1013.25,
    25
  );
  if (riseArr && Number.isFinite(riseArr[0]) && riseArr[0] < jdLocalEnd) {
    sunriseJd = riseArr[0];
  }

  const setSearchStart = sunriseJd ?? jdLocalStart;
  const setArr = swe.rise_trans(
    setSearchStart,
    swe.SE_SUN,
    '',
    swe.SEFLG_SWIEPH,
    swe.SE_CALC_SET,
    geopos,
    1013.25,
    25
  );
  if (setArr && Number.isFinite(setArr[0]) && setArr[0] < jdLocalEnd + 0.25) {
    sunsetJd = setArr[0];
  }

  const polarNoRiseOrSet = sunriseJd === null || sunsetJd === null;
  const sunriseParts = sunriseJd !== null ? jdToLocalParts(sunriseJd, input.tzOffsetHours) : null;
  const sunsetParts = sunsetJd !== null ? jdToLocalParts(sunsetJd, input.tzOffsetHours) : null;

  let dayDurationSeconds: number | null = null;
  let dayDurationFormatted: string | null = null;
  if (sunriseJd !== null && sunsetJd !== null && sunsetJd > sunriseJd) {
    dayDurationSeconds = (sunsetJd - sunriseJd) * 86400;
    dayDurationFormatted = formatHmsDuration(dayDurationSeconds);
  }

  // Configure ayanamsa for exact Moon sidereal longitude (same convention as computeSwissChart)
  const appliedCustomDeg =
    input.ayanamsa === 'biraja_custom' ? input.customOffsetDeg : 0;

  let sidMode: number | null = null;
  if (input.ayanamsa === 'lahiri' || input.ayanamsa === 'biraja_custom') {
    sidMode = swe.SE_SIDM_LAHIRI;
  } else if (input.ayanamsa === 'raman') {
    sidMode = swe.SE_SIDM_RAMAN;
  } else if (input.ayanamsa === 'kp') {
    sidMode = swe.SE_SIDM_KRISHNAMURTI;
  }

  if (sidMode !== null) {
    swe.set_sid_mode(sidMode, 0, 0);
  }

  const moonSiderealDeg = (jd: number): number => {
    const res = swe.calc_ut(jd, swe.SE_MOON, swe.SEFLG_SWIEPH);
    let ayan = 0;
    if (sidMode !== null) {
      const a = swe.get_ayanamsa_ex_ut(jd, swe.SEFLG_SWIEPH);
      if (a !== null && Number.isFinite(a)) ayan = a;
    }
    return norm360(res[0] - (ayan + appliedCustomDeg));
  };

  /**
   * Finds the exact Julian Day when the Moon crosses targetLonDeg, searching in direction (+1 or -1)
   * from anchorJd using coarse stepping followed by 32-iteration bisection (< 0.001s accuracy).
   */
  const findBoundaryJd = (
    anchorJd: number,
    targetLonDeg: number,
    dir: 1 | -1
  ): number => {
    const stepDays = 1 / 24; // 1-hour step; Moon moves ~0.55°/hr so never skips a 13.33° span
    let prevJd = anchorJd;
    let prevDelta = signedDeltaDeg(targetLonDeg, moonSiderealDeg(prevJd));

    for (let i = 0; i < 48; i++) {
      const nextJd = prevJd + dir * stepDays;
      const nextDelta = signedDeltaDeg(targetLonDeg, moonSiderealDeg(nextJd));
      // Crossing occurs when signed distance changes sign (while staying well away from the ±180° seam)
      if (
        Math.abs(prevDelta) < 90 &&
        Math.abs(nextDelta) < 90 &&
        ((prevDelta <= 0 && nextDelta >= 0) || (prevDelta >= 0 && nextDelta <= 0))
      ) {
        let lo = Math.min(prevJd, nextJd);
        let hi = Math.max(prevJd, nextJd);
        let loDelta = signedDeltaDeg(targetLonDeg, moonSiderealDeg(lo));
        for (let iter = 0; iter < 32; iter++) {
          const mid = (lo + hi) * 0.5;
          const midDelta = signedDeltaDeg(targetLonDeg, moonSiderealDeg(mid));
          if ((loDelta <= 0 && midDelta >= 0) || (loDelta >= 0 && midDelta <= 0)) {
            hi = mid;
          } else {
            lo = mid;
            loDelta = midDelta;
          }
        }
        return (lo + hi) * 0.5;
      }
      prevJd = nextJd;
      prevDelta = nextDelta;
    }
    return anchorJd;
  };

  // Walk across every Nakshatra intersecting [jdLocalStart, jdLocalEnd]
  const nakshatras: DayNakshatraSpan[] = [];
  let probeJd = jdLocalStart;

  for (let guard = 0; guard < 4; guard++) {
    const mLon = moonSiderealDeg(probeJd);
    const idx = Math.floor(mLon / NAKSHATRA_SPAN_DEG) % 27;
    const startTarget = idx * NAKSHATRA_SPAN_DEG;
    const endTarget = ((idx + 1) % 27) * NAKSHATRA_SPAN_DEG;

    const spanStartJd =
      guard === 0 ? findBoundaryJd(probeJd, startTarget, -1) : probeJd;
    const spanEndJd = findBoundaryJd(probeJd, endTarget, 1);

    const startParts = jdToLocalParts(spanStartJd, input.tzOffsetHours);
    const endParts = jdToLocalParts(spanEndJd, input.tzOffsetHours);

    const isAtSelectedTime =
      jdSelected >= spanStartJd && jdSelected < spanEndJd;
    const isAtSunrise =
      sunriseJd !== null && sunriseJd >= spanStartJd && sunriseJd < spanEndJd;

    nakshatras.push({
      index: idx,
      startDate: startParts.date,
      startTime: startParts.time,
      endDate: endParts.date,
      endTime: endParts.time,
      isAtSelectedTime,
      isAtSunrise,
      durationHours: Math.max(0, (spanEndJd - spanStartJd) * 24),
    });

    if (spanEndJd >= jdLocalEnd || spanEndJd <= probeJd) {
      break;
    }
    probeJd = spanEndJd + 1e-5; // nudge just inside the next Nakshatra
  }

  return {
    sunriseDate: sunriseParts?.date ?? null,
    sunriseTime: sunriseParts?.time ?? null,
    sunsetDate: sunsetParts?.date ?? null,
    sunsetTime: sunsetParts?.time ?? null,
    dayDurationSeconds,
    dayDurationFormatted,
    polarNoRiseOrSet,
    nakshatras,
    selectedDate: input.date,
    tzOffsetHours: input.tzOffsetHours,
    ayanamsaId: input.ayanamsa,
  };
}
