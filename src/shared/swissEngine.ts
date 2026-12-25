import SwissEph from 'swisseph-wasm';
import {
  buildBodyPosition,
  localToUtcDate,
  norm360,
  signedDeltaDeg,
  type BodyPosition,
  type ChartQueryInput,
  type ChartResponse,
  type EphemerisSource,
} from './astronomy.ts';

/**
 * Shared Swiss Ephemeris v2.10.03 WebAssembly Engine.
 * Works identically in static browsers (GitHub Pages / Cloudflare Pages / Capacitor APK)
 * AND inside Node.js (server.ts) with zero network requests and zero backend dependency.
 */

let swissPromise: Promise<SwissEph> | null = null;

export function getSwissEph(): Promise<SwissEph> {
  if (!swissPromise) {
    swissPromise = (async () => {
      const swe = new SwissEph();
      await swe.initSwissEph();
      return swe;
    })().catch((err) => {
      swissPromise = null;
      throw err;
    });
  }
  return swissPromise;
}

export async function computeSwissChart(
  input: ChartQueryInput
): Promise<ChartResponse> {
  const swe = await getSwissEph();
  const warnings: string[] = [];

  const utcDate = localToUtcDate(input.date, input.time, input.tzOffsetHours);
  const utcMinuteDate = new Date(Math.floor(utcDate.getTime() / 60000) * 60000);
  const utcIsoMinute = utcMinuteDate.toISOString().slice(0, 16) + 'Z';

  const hourDecimal =
    utcDate.getUTCHours() +
    utcDate.getUTCMinutes() / 60 +
    utcDate.getUTCSeconds() / 3600;

  const jdUT = swe.julday(
    utcDate.getUTCFullYear(),
    utcDate.getUTCMonth() + 1,
    utcDate.getUTCDate(),
    hourDecimal
  );

  // deltat() returns days; convert to seconds
  const dT = swe.deltat(jdUT) * 86400;
  const jdTT = jdUT + dT / 86400;

  const eclNut = swe.calc_ut(jdUT, swe.SE_ECL_NUT, 0);
  const trueObliquityDeg = eclNut[0];
  const meanObliquityDeg = eclNut[1];
  const nutationPsiDeg = eclNut[2];

  const gmst = norm360(swe.sidtime(jdUT) * 15);
  const gast = norm360(
    gmst + nutationPsiDeg * Math.cos((trueObliquityDeg * Math.PI) / 180)
  );
  const lst = norm360(gast + input.lon);

  const flags = swe.SEFLG_SWIEPH | swe.SEFLG_SPEED;

  const readSwissAyanamsa = (sidMode: number): number => {
    swe.set_sid_mode(sidMode, 0, 0);
    const val = swe.get_ayanamsa_ex_ut(jdUT, swe.SEFLG_SWIEPH);
    if (val === null || !Number.isFinite(val)) {
      throw new Error(
        `Swiss Ephemeris ayanamsa calculation failed: ${swe.getLastError() || 'unknown error'}`
      );
    }
    return val;
  };

  let ayanBaseDeg = 0;
  if (input.ayanamsa === 'lahiri' || input.ayanamsa === 'biraja_custom') {
    ayanBaseDeg = readSwissAyanamsa(swe.SE_SIDM_LAHIRI);
  } else if (input.ayanamsa === 'raman') {
    ayanBaseDeg = readSwissAyanamsa(swe.SE_SIDM_RAMAN);
  } else if (input.ayanamsa === 'kp') {
    ayanBaseDeg = readSwissAyanamsa(swe.SE_SIDM_KRISHNAMURTI);
  }

  const appliedCustomDeg =
    input.ayanamsa === 'biraja_custom' ? input.customOffsetDeg : 0;
  const ayanTotalDeg = ayanBaseDeg + appliedCustomDeg;

  const polarWarning = Math.abs(input.lat) >= 66.5;
  if (polarWarning) {
    warnings.push('High latitude (|lat| >= 66.5°): Ascendant may be unstable.');
  }

  // Exact Tropical Ascendant from Swiss Ephemeris houses()
  const houses = swe.houses(jdUT, input.lat, input.lon, 'W');
  const tropAsc = norm360(houses.ascmc[0]);
  const sidAsc = norm360(tropAsc - ayanTotalDeg);
  const lagnaRashiIndex = Math.floor(sidAsc / 30) % 12;

  const lagna: BodyPosition = buildBodyPosition({
    id: 'lagna',
    jplId: null,
    category: 'ascendant',
    tropicalLon: tropAsc,
    ayanamsaDeg: ayanTotalDeg,
    lagnaRashiIndex,
    retrograde: false,
    speedDegPerDay: null,
    source: 'swisseph',
    note: 'Swiss Ephemeris houses()',
  });

  const planetMap: ReadonlyArray<{
    id: 'sun' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn';
    seId: number;
    jplId: string;
  }> = [
    { id: 'sun', seId: swe.SE_SUN, jplId: '10' },
    { id: 'moon', seId: swe.SE_MOON, jplId: '301' },
    { id: 'mercury', seId: swe.SE_MERCURY, jplId: '199' },
    { id: 'venus', seId: swe.SE_VENUS, jplId: '299' },
    { id: 'mars', seId: swe.SE_MARS, jplId: '499' },
    { id: 'jupiter', seId: swe.SE_JUPITER, jplId: '599' },
    { id: 'saturn', seId: swe.SE_SATURN, jplId: '699' },
  ];

  let usedMoseph = false;
  const bodies: BodyPosition[] = planetMap.map((p) => {
    const res = swe.calc_ut_ex(jdUT, p.seId, flags);
    const isMoseph = (res.retflag & swe.SEFLG_MOSEPH) !== 0;
    if (isMoseph) usedMoseph = true;
    const isSunOrMoon = p.id === 'sun' || p.id === 'moon';
    const speedDegPerDay = res.xx[3];

    return buildBodyPosition({
      id: p.id,
      jplId: p.jplId,
      category: 'graha',
      tropicalLon: res.xx[0],
      ayanamsaDeg: ayanTotalDeg,
      lagnaRashiIndex,
      retrograde: isSunOrMoon ? false : speedDegPerDay < 0,
      speedDegPerDay,
      source: isMoseph ? 'swisseph-moseph' : 'swisseph',
      note: isMoseph ? 'Swiss Moshier fallback' : 'Swiss Ephemeris SEFLG_SWIEPH',
    });
  });

  if (usedMoseph) {
    warnings.push(
      'Date outside bundled Swiss Ephemeris files (1800–2400 AD); Moshier analytical fallback used.'
    );
  }

  let nodes: ChartResponse['nodes'] = null;
  if (input.includeNodes) {
    const meanRes = swe.calc_ut_ex(jdUT, swe.SE_MEAN_NODE, flags);
    const trueRes = swe.calc_ut_ex(jdUT, swe.SE_TRUE_NODE, flags);

    const meanSrc: EphemerisSource =
      (meanRes.retflag & swe.SEFLG_MOSEPH) !== 0 ? 'swisseph-moseph' : 'swisseph';
    const trueSrc: EphemerisSource =
      (trueRes.retflag & swe.SEFLG_MOSEPH) !== 0 ? 'swisseph-moseph' : 'swisseph';

    const meanRahu = buildBodyPosition({
      id: 'rahu_mean',
      jplId: null,
      category: 'node',
      nodeKind: 'mean',
      tropicalLon: meanRes.xx[0],
      ayanamsaDeg: ayanTotalDeg,
      lagnaRashiIndex,
      retrograde: meanRes.xx[3] < 0,
      speedDegPerDay: meanRes.xx[3],
      source: meanSrc,
      note: 'Swiss Ephemeris SE_MEAN_NODE',
    });

    const meanKetu = buildBodyPosition({
      id: 'ketu_mean',
      jplId: null,
      category: 'node',
      nodeKind: 'mean',
      tropicalLon: norm360(meanRes.xx[0] + 180),
      ayanamsaDeg: ayanTotalDeg,
      lagnaRashiIndex,
      retrograde: meanRes.xx[3] < 0,
      speedDegPerDay: meanRes.xx[3],
      source: meanSrc,
      note: 'SE_MEAN_NODE + 180°',
    });

    const trueRahu = buildBodyPosition({
      id: 'rahu_true',
      jplId: null,
      category: 'node',
      nodeKind: 'true',
      tropicalLon: trueRes.xx[0],
      ayanamsaDeg: ayanTotalDeg,
      lagnaRashiIndex,
      retrograde: trueRes.xx[3] < 0,
      speedDegPerDay: trueRes.xx[3],
      source: trueSrc,
      note: 'Swiss Ephemeris SE_TRUE_NODE',
    });

    const trueKetu = buildBodyPosition({
      id: 'ketu_true',
      jplId: null,
      category: 'node',
      nodeKind: 'true',
      tropicalLon: norm360(trueRes.xx[0] + 180),
      ayanamsaDeg: ayanTotalDeg,
      lagnaRashiIndex,
      retrograde: trueRes.xx[3] < 0,
      speedDegPerDay: trueRes.xx[3],
      source: trueSrc,
      note: 'SE_TRUE_NODE + 180°',
    });

    nodes = {
      mean: { rahu: meanRahu, ketu: meanKetu },
      true: { rahu: trueRahu, ketu: trueKetu },
      deltaRahuArcmin: signedDeltaDeg(meanRes.xx[0], trueRes.xx[0]) * 60,
    };
  }

  return {
    engine: 'swiss',
    swissVersion: swe.version(),
    input,
    utcIso: utcDate.toISOString(),
    utcIsoMinute,
    julianDayUT: jdUT,
    julianDayTT: jdTT,
    deltaTSeconds: dT,
    gmstDeg: gmst,
    gastDeg: gast,
    lstDeg: lst,
    meanObliquityDeg,
    trueObliquityDeg,
    nutationPsiDeg,
    ayanamsaId: input.ayanamsa,
    ayanamsaBaseDeg: ayanBaseDeg,
    customOffsetDeg: appliedCustomDeg,
    ayanamsaTotalDeg: ayanTotalDeg,
    polarWarning,
    tropicalAscendantDeg: tropAsc,
    siderealAscendantDeg: sidAsc,
    lagna,
    bodies,
    nodes,
    ephemerisSource: usedMoseph ? 'swisseph-moseph' : 'swisseph',
    cacheStats: {
      hits: 0,
      misses: 0,
      fallbackBodies: usedMoseph ? bodies.length : 0,
    },
    warnings,
    generatedAtIso: new Date().toISOString(),
  };
}
