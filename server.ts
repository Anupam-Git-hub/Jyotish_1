import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { computeSwissChart } from './src/shared/swissEngine.ts';
import {
  buildBodyPosition,
  computeAyanamsa,
  computeLunarNodesAtJD,
  dateToJulianDay,
  deltaTSeconds,
  gmstDeg,
  JPL_PLANETS,
  localToUtcDate,
  norm360,
  nutationAndObliquity,
  offlinePlanetLon,
  signedDeltaDeg,
  tropicalAscendantDeg,
  type AyanamsaId,
  type BodyPosition,
  type ChartQueryInput,
  type ChartResponse,
  type EphemerisSource,
} from './src/shared/astronomy.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const HORIZONS_URL = 'https://ssd.jpl.nasa.gov/api/horizons.api';
const HORIZONS_CENTER = '500@399';
const HORIZONS_TIMEOUT_MS = Number(process.env.HORIZONS_TIMEOUT_MS || 7500);
const HORIZONS_DELAY_MS = Number(process.env.HORIZONS_DELAY_MS || 120);
const HORIZONS_USER_AGENT =
  process.env.HORIZONS_USER_AGENT ||
  'PurbaBharatiyaLagnaChart/1.0 (ephemeris-proxy; contact: ephemeris-user@localhost)';

const CACHE_DIR = process.env.CACHE_DIR || path.join(__dirname, '.cache');
const CACHE_FILE = path.join(CACHE_DIR, 'horizons-cache.json');
const MAX_CACHE_ENTRIES = 2000;

interface CachedPlanetSample {
  lonDeg: number;
  lonPlus1hDeg: number;
  speedDegPerDay: number;
  retrograde: boolean;
  fetchedAtIso: string;
}

const memoryCache = new Map<string, CachedPlanetSample>();
let persistTimer: ReturnType<typeof setTimeout> | null = null;

function loadDiskCache(): void {
  try {
    if (!fs.existsSync(CACHE_FILE)) return;
    const raw = fs.readFileSync(CACHE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, CachedPlanetSample>;
    for (const [k, v] of Object.entries(parsed)) {
      if (
        v &&
        typeof v.lonDeg === 'number' &&
        Number.isFinite(v.lonDeg) &&
        typeof v.speedDegPerDay === 'number'
      ) {
        memoryCache.set(k, v);
      }
    }
  } catch (err) {
    console.warn('[cache] Could not load disk cache:', err instanceof Error ? err.message : err);
  }
}

function scheduleDiskPersist(): void {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    try {
      fs.mkdirSync(CACHE_DIR, { recursive: true });
      const obj: Record<string, CachedPlanetSample> = {};
      for (const [k, v] of memoryCache.entries()) {
        obj[k] = v;
      }
      const tmp = `${CACHE_FILE}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(obj), 'utf8');
      fs.renameSync(tmp, CACHE_FILE);
    } catch (err) {
      console.warn('[cache] Could not persist disk cache:', err instanceof Error ? err.message : err);
    }
  }, 500);
}

function setCacheEntry(key: string, value: CachedPlanetSample): void {
  if (memoryCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey !== undefined) memoryCache.delete(oldestKey);
  }
  memoryCache.set(key, value);
  scheduleDiskPersist();
}

function formatHorizonsTimestamp(date: Date): string {
  const y = date.getUTCFullYear();
  const mo = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const h = String(date.getUTCHours()).padStart(2, '0');
  const mi = String(date.getUTCMinutes()).padStart(2, '0');
  return `${y}-${mo}-${d} ${h}:${mi}:00`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseHorizonsCsvLongitudes(resultText: string): { lon1: number; lon2: number } {
  const lines = resultText.split(/\r?\n/);
  const soeIdx = lines.findIndex((line) => line.trim() === '$$SOE');
  const eoeIdx = lines.findIndex((line) => line.trim() === '$$EOE');
  if (soeIdx === -1 || eoeIdx === -1 || eoeIdx <= soeIdx + 1) {
    throw new Error('Horizons response missing $$SOE/$$EOE ephemeris block');
  }

  // Locate header line containing ObsEcLon column index
  let lonColIdx = -1;
  for (let i = soeIdx - 1; i >= Math.max(0, soeIdx - 12); i--) {
    if (/obseclon/i.test(lines[i])) {
      const headers = lines[i].split(',').map((h) => h.trim().toLowerCase());
      lonColIdx = headers.findIndex((h) => h.includes('obseclon'));
      break;
    }
  }
  if (lonColIdx === -1) {
    // Default CSV position for QUANTITIES=31: date, solarFlag, lunarFlag, ObsEcLon, ObsEcLat
    lonColIdx = 3;
  }

  const dataRows = lines
    .slice(soeIdx + 1, eoeIdx)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (dataRows.length < 2) {
    throw new Error(`Expected 2 ephemeris rows for retrograde check, received ${dataRows.length}`);
  }

  const parseLon = (row: string): number => {
    const cols = row.split(',').map((c) => c.trim());
    const val = Number(cols[lonColIdx]);
    if (!Number.isFinite(val)) {
      throw new Error(`Failed to parse ObsEcLon at column ${lonColIdx} from row: ${row}`);
    }
    return norm360(val);
  };

  return {
    lon1: parseLon(dataRows[0]),
    lon2: parseLon(dataRows[1]),
  };
}

async function fetchHorizonsBody(
  jplId: string,
  utcMinuteDate: Date
): Promise<{ sample: CachedPlanetSample; cached: boolean }> {
  const utcIsoMinute = utcMinuteDate.toISOString().slice(0, 16) + 'Z';
  const cacheKey = `${utcIsoMinute}|${jplId}|${HORIZONS_CENTER}`;

  const hit = memoryCache.get(cacheKey);
  if (hit) {
    return { sample: hit, cached: true };
  }

  const plus1h = new Date(utcMinuteDate.getTime() + 3600 * 1000);
  const params = new URLSearchParams({
    format: 'json',
    COMMAND: `'${jplId}'`,
    OBJ_DATA: 'NO',
    MAKE_EPHEM: 'YES',
    EPHEM_TYPE: 'OBSERVER',
    CENTER: `'${HORIZONS_CENTER}'`,
    START_TIME: `'${formatHorizonsTimestamp(utcMinuteDate)}'`,
    STOP_TIME: `'${formatHorizonsTimestamp(plus1h)}'`,
    STEP_SIZE: "'1h'",
    QUANTITIES: "'31'",
    ANG_FORMAT: 'DEG',
    CSV_FORMAT: 'YES',
    TIME_DIGITS: 'SECONDS',
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), HORIZONS_TIMEOUT_MS);

  try {
    const response = await fetch(`${HORIZONS_URL}?${params.toString()}`, {
      method: 'GET',
      headers: {
        'User-Agent': HORIZONS_USER_AGENT,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`JPL Horizons HTTP ${response.status}`);
    }

    const payload = (await response.json()) as { result?: string; error?: string };
    if (payload.error) {
      throw new Error(`JPL Horizons error: ${payload.error}`);
    }
    if (!payload.result || typeof payload.result !== 'string') {
      throw new Error('JPL Horizons returned empty result');
    }

    const { lon1, lon2 } = parseHorizonsCsvLongitudes(payload.result);
    const delta1h = signedDeltaDeg(lon1, lon2);
    const speedDegPerDay = delta1h * 24;
    const isSunOrMoon = jplId === '10' || jplId === '301';

    const sample: CachedPlanetSample = {
      lonDeg: lon1,
      lonPlus1hDeg: lon2,
      speedDegPerDay,
      retrograde: isSunOrMoon ? false : delta1h < 0,
      fetchedAtIso: new Date().toISOString(),
    };

    setCacheEntry(cacheKey, sample);
    return { sample, cached: false };
  } finally {
    clearTimeout(timeout);
  }
}

const VALID_AYANAMSAS = new Set<AyanamsaId>([
  'lahiri',
  'raman',
  'kp',
  'tropical',
  'biraja_custom',
]);

function parseChartQuery(query: express.Request['query']): {
  ok: true;
  data: ChartQueryInput;
} | {
  ok: false;
  error: string;
} {
  const date = typeof query.date === 'string' ? query.date.trim() : '';
  const timeRaw = typeof query.time === 'string' ? query.time.trim() : '';
  const tzOffsetHours = Number(query.tz_offset_hours ?? 5.5);
  const lat = Number(query.lat);
  const lon = Number(query.lon);
  const ayanamsa = (typeof query.ayanamsa === 'string'
    ? query.ayanamsa.trim().toLowerCase()
    : 'lahiri') as AyanamsaId;
  const customOffsetDeg = Number(query.custom_offset_deg ?? 0);
  const includeNodes = String(query.include_nodes ?? 'true').toLowerCase() !== 'false';
  const forceOffline = String(query.force_offline ?? 'false').toLowerCase() === 'true';

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { ok: false, error: 'Invalid date format. Expected YYYY-MM-DD.' };
  }
  const [yy, mm, dd] = date.split('-').map(Number);
  const checkDate = new Date(Date.UTC(yy, mm - 1, dd));
  if (
    checkDate.getUTCFullYear() !== yy ||
    checkDate.getUTCMonth() !== mm - 1 ||
    checkDate.getUTCDate() !== dd
  ) {
    return { ok: false, error: 'Invalid calendar date.' };
  }
  if (yy < 1600 || yy > 2200) {
    return { ok: false, error: 'Date must be between years 1600 and 2200.' };
  }

  let time = timeRaw;
  if (/^\d{2}:\d{2}$/.test(timeRaw)) {
    time = `${timeRaw}:00`;
  }
  if (!/^\d{2}:\d{2}:\d{2}$/.test(time)) {
    return { ok: false, error: 'Invalid time format. Expected HH:MM:SS.' };
  }
  const [hh, mi, ss] = time.split(':').map(Number);
  if (hh > 23 || mi > 59 || ss > 59) {
    return { ok: false, error: 'Time values out of range (00:00:00–23:59:59).' };
  }

  if (!Number.isFinite(tzOffsetHours) || tzOffsetHours < -14 || tzOffsetHours > 14) {
    return { ok: false, error: 'tz_offset_hours must be between -14 and +14.' };
  }
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    return { ok: false, error: 'Latitude must be between -90 and +90.' };
  }
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    return { ok: false, error: 'Longitude must be between -180 and +180.' };
  }
  if (!VALID_AYANAMSAS.has(ayanamsa)) {
    return {
      ok: false,
      error: 'Invalid ayanamsa. Allowed: lahiri, raman, kp, tropical, biraja_custom.',
    };
  }
  if (!Number.isFinite(customOffsetDeg) || customOffsetDeg < -5 || customOffsetDeg > 5) {
    return { ok: false, error: 'custom_offset_deg must be between -5° and +5°.' };
  }

  return {
    ok: true,
    data: {
      date,
      time,
      tzOffsetHours,
      lat,
      lon,
      ayanamsa,
      customOffsetDeg,
      includeNodes,
      forceOffline,
    },
  };
}

interface ProgressEvent {
  stage: 'fetching' | 'ayanamsa' | 'rendering' | 'complete';
  bodyId?: string;
  jplId?: string;
  index?: number;
  total?: number;
  status?: 'live' | 'cached' | 'fallback';
}

async function computeChart(
  input: ChartQueryInput,
  onProgress?: (event: ProgressEvent) => void
): Promise<ChartResponse> {
  const warnings: string[] = [];

  // Exact UTC timestamp (to the second) for Ascendant / Lagna
  const utcDate = localToUtcDate(input.date, input.time, input.tzOffsetHours);
  // Minute-rounded UTC timestamp strictly for JPL planet cache lookup
  const utcMinuteDate = new Date(Math.floor(utcDate.getTime() / 60000) * 60000);
  const utcIsoMinute = utcMinuteDate.toISOString().slice(0, 16) + 'Z';

  const jdUT = dateToJulianDay(utcDate);
  const decimalYear =
    utcDate.getUTCFullYear() +
    (utcDate.getUTCMonth() + utcDate.getUTCDate() / 30.44) / 12;
  const dT = deltaTSeconds(decimalYear);
  const jdTT = jdUT + dT / 86400;

  // For planet minute-cache interpolation to exact seconds
  const extraSeconds = (utcDate.getTime() - utcMinuteDate.getTime()) / 1000;

  let cacheHits = 0;
  let cacheMisses = 0;
  let fallbackBodies = 0;
  let liveFetchedAny = false;

  const rawBodies: Array<{
    id: 'sun' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn';
    jplId: string;
    tropicalLon: number;
    retrograde: boolean;
    speedDegPerDay: number;
    source: EphemerisSource;
    note?: string;
  }> = [];

  for (let idx = 0; idx < JPL_PLANETS.length; idx++) {
    const planet = JPL_PLANETS[idx];
    if (input.forceOffline) {
      const lon1 = offlinePlanetLon(planet.id, jdTT);
      const lon2 = offlinePlanetLon(planet.id, jdTT + 1 / 24);
      const delta1h = signedDeltaDeg(lon1, lon2);
      fallbackBodies++;
      onProgress?.({
        stage: 'fetching',
        bodyId: planet.id,
        jplId: planet.jplId,
        index: idx + 1,
        total: JPL_PLANETS.length,
        status: 'fallback',
      });
      rawBodies.push({
        id: planet.id,
        jplId: planet.jplId,
        tropicalLon: lon1,
        retrograde: planet.id === 'sun' || planet.id === 'moon' ? false : delta1h < 0,
        speedDegPerDay: delta1h * 24,
        source: 'fallback-offline',
        note: 'Manual offline fallback mode',
      });
      continue;
    }

    try {
      const { sample, cached } = await fetchHorizonsBody(planet.jplId, utcMinuteDate);
      if (cached) {
        cacheHits++;
      } else {
        cacheMisses++;
        liveFetchedAny = true;
      }
      // Linearly interpolate from minute stamp to exact seconds
      const tropicalLon = norm360(
        sample.lonDeg + (sample.speedDegPerDay * extraSeconds) / 86400
      );
      onProgress?.({
        stage: 'fetching',
        bodyId: planet.id,
        jplId: planet.jplId,
        index: idx + 1,
        total: JPL_PLANETS.length,
        status: cached ? 'cached' : 'live',
      });
      rawBodies.push({
        id: planet.id,
        jplId: planet.jplId,
        tropicalLon,
        retrograde: sample.retrograde,
        speedDegPerDay: sample.speedDegPerDay,
        source: cached ? 'jpl-horizons-cached' : 'jpl-horizons',
      });
      if (!cached && idx < JPL_PLANETS.length - 1) {
        await sleep(HORIZONS_DELAY_MS);
      }
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Upstream timeout';
      console.warn(`[horizons] ${planet.id} (${planet.jplId}) failed: ${reason}`);
      const lon1 = offlinePlanetLon(planet.id, jdTT);
      const lon2 = offlinePlanetLon(planet.id, jdTT + 1 / 24);
      const delta1h = signedDeltaDeg(lon1, lon2);
      fallbackBodies++;
      if (!warnings.some((w) => w.includes('Horizons'))) {
        warnings.push(`NASA JPL Horizons fallback triggered (${reason}).`);
      }
      onProgress?.({
        stage: 'fetching',
        bodyId: planet.id,
        jplId: planet.jplId,
        index: idx + 1,
        total: JPL_PLANETS.length,
        status: 'fallback',
      });
      rawBodies.push({
        id: planet.id,
        jplId: planet.jplId,
        tropicalLon: lon1,
        retrograde: planet.id === 'sun' || planet.id === 'moon' ? false : delta1h < 0,
        speedDegPerDay: delta1h * 24,
        source: 'fallback-offline',
        note: `Fallback after JPL error: ${reason}`,
      });
    }
  }

  onProgress?.({ stage: 'ayanamsa' });

  // Always compute Nutation, Obliquity, GMST, GAST, LST, and Ascendant from EXACT seconds
  const { nutationPsiDeg, meanObliquityDeg, trueObliquityDeg } = nutationAndObliquity(jdTT);
  const gmst = gmstDeg(jdUT);
  const gast = norm360(gmst + nutationPsiDeg * Math.cos((trueObliquityDeg * Math.PI) / 180));
  const lst = norm360(gast + input.lon);

  const polarWarning = Math.abs(input.lat) >= 66.5;
  if (polarWarning) {
    warnings.push('High latitude (|lat| >= 66.5°): Ascendant may be unstable.');
  }

  const ayan = computeAyanamsa(jdTT, input.ayanamsa, input.customOffsetDeg);
  const tropAsc = tropicalAscendantDeg(lst, input.lat, trueObliquityDeg);
  const sidAsc = norm360(tropAsc - ayan.totalDeg);
  const lagnaRashiIndex = Math.floor(sidAsc / 30) % 12;

  const lagna: BodyPosition = buildBodyPosition({
    id: 'lagna',
    jplId: null,
    category: 'ascendant',
    tropicalLon: tropAsc,
    ayanamsaDeg: ayan.totalDeg,
    lagnaRashiIndex,
    retrograde: false,
    speedDegPerDay: null,
    source: 'computed-ascendant',
  });

  const bodies: BodyPosition[] = rawBodies.map((b) =>
    buildBodyPosition({
      id: b.id,
      jplId: b.jplId,
      category: 'graha',
      tropicalLon: b.tropicalLon,
      ayanamsaDeg: ayan.totalDeg,
      lagnaRashiIndex,
      retrograde: b.retrograde,
      speedDegPerDay: b.speedDegPerDay,
      source: b.source,
      note: b.note,
    })
  );

  // Compute BOTH Mean and True Lunar Nodes (Rahu & Ketu) analytically (Meeus Ch. 47)
  let nodes: ChartResponse['nodes'] = null;
  if (input.includeNodes) {
    const nowNodes = computeLunarNodesAtJD(jdTT);
    const plus1hNodes = computeLunarNodesAtJD(jdTT + 1 / 24);

    const meanDelta1h = signedDeltaDeg(nowNodes.meanRahu, plus1hNodes.meanRahu);
    const meanSpeedDay = meanDelta1h * 24;
    const trueDelta1h = signedDeltaDeg(nowNodes.trueRahu, plus1hNodes.trueRahu);
    const trueSpeedDay = trueDelta1h * 24;

    const meanRahu = buildBodyPosition({
      id: 'rahu_mean',
      jplId: null,
      category: 'node',
      nodeKind: 'mean',
      tropicalLon: nowNodes.meanRahu,
      ayanamsaDeg: ayan.totalDeg,
      lagnaRashiIndex,
      retrograde: meanDelta1h < 0,
      speedDegPerDay: meanSpeedDay,
      source: 'analytical-meeus-mean-node',
      note: 'Analytical Meeus Ch. 47 Mean Node',
    });

    const meanKetu = buildBodyPosition({
      id: 'ketu_mean',
      jplId: null,
      category: 'node',
      nodeKind: 'mean',
      tropicalLon: norm360(nowNodes.meanRahu + 180),
      ayanamsaDeg: ayan.totalDeg,
      lagnaRashiIndex,
      retrograde: meanDelta1h < 0,
      speedDegPerDay: meanSpeedDay,
      source: 'analytical-meeus-mean-node',
      note: 'Mean Rahu + 180°',
    });

    const trueRahu = buildBodyPosition({
      id: 'rahu_true',
      jplId: null,
      category: 'node',
      nodeKind: 'true',
      tropicalLon: nowNodes.trueRahu,
      ayanamsaDeg: ayan.totalDeg,
      lagnaRashiIndex,
      retrograde: trueDelta1h < 0,
      speedDegPerDay: trueSpeedDay,
      source: 'analytical-meeus-true-node',
      note: 'Analytical Meeus Ch. 47 Eq. 47.7 True/Osculating Node',
    });

    const trueKetu = buildBodyPosition({
      id: 'ketu_true',
      jplId: null,
      category: 'node',
      nodeKind: 'true',
      tropicalLon: norm360(nowNodes.trueRahu + 180),
      ayanamsaDeg: ayan.totalDeg,
      lagnaRashiIndex,
      retrograde: trueDelta1h < 0,
      speedDegPerDay: trueSpeedDay,
      source: 'analytical-meeus-true-node',
      note: 'True Rahu + 180°',
    });

    nodes = {
      mean: { rahu: meanRahu, ketu: meanKetu },
      true: { rahu: trueRahu, ketu: trueKetu },
      deltaRahuArcmin: signedDeltaDeg(nowNodes.meanRahu, nowNodes.trueRahu) * 60,
    };
  }

  onProgress?.({ stage: 'rendering' });

  let ephemerisSource: ChartResponse['ephemerisSource'] = 'jpl-horizons';
  if (fallbackBodies === JPL_PLANETS.length) {
    ephemerisSource = 'fallback-offline';
  } else if (fallbackBodies > 0 || (cacheHits > 0 && liveFetchedAny)) {
    ephemerisSource = fallbackBodies > 0 ? 'jpl-horizons-mixed' : 'jpl-horizons';
  }

  return {
    engine: 'jpl',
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
    ayanamsaBaseDeg: ayan.baseDeg,
    customOffsetDeg: ayan.appliedCustomDeg,
    ayanamsaTotalDeg: ayan.totalDeg,
    polarWarning,
    tropicalAscendantDeg: tropAsc,
    siderealAscendantDeg: sidAsc,
    lagna,
    bodies,
    nodes,
    ephemerisSource,
    cacheStats: {
      hits: cacheHits,
      misses: cacheMisses,
      fallbackBodies,
    },
    warnings,
    generatedAtIso: new Date().toISOString(),
  };
}

async function startServer(): Promise<void> {
  loadDiskCache();

  const app = express();
  app.disable('x-powered-by');

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      cacheEntries: memoryCache.size,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/chart', async (req, res) => {
    const parsed = parseChartQuery(req.query);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    try {
      const chart = await computeChart(parsed.data);
      res.setHeader('Cache-Control', 'no-store');
      res.json(chart);
    } catch (err) {
      console.error('[api/chart] Unexpected error:', err);
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to compute chart.',
      });
    }
  });

  app.get('/api/swiss/chart', async (req, res) => {
    const parsed = parseChartQuery(req.query);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    try {
      const chart = await computeSwissChart(parsed.data);
      res.setHeader('Cache-Control', 'no-store');
      res.json(chart);
    } catch (err) {
      console.error('[api/swiss/chart] Unexpected error:', err);
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to compute Swiss Ephemeris chart.',
      });
    }
  });

  app.get('/api/chart/stream', async (req, res) => {
    const parsed = parseChartQuery(req.query);
    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    let closed = false;
    req.on('close', () => {
      closed = true;
    });

    const sendEvent = (event: string, data: unknown): void => {
      if (closed) return;
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    try {
      const chart = await computeChart(parsed.data, (progress) => {
        sendEvent('progress', progress);
      });
      sendEvent('result', chart);
    } catch (err) {
      sendEvent('error', {
        error: err instanceof Error ? err.message : 'Failed to compute chart.',
      });
    } finally {
      if (!closed) res.end();
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Purba Bharatiya Lagna Chart server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
