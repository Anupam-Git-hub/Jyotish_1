import type { AyanamsaId } from './astronomy.ts';

export type ManualPlanetId =
  | 'sun'
  | 'moon'
  | 'mars'
  | 'mercury'
  | 'jupiter'
  | 'venus'
  | 'saturn'
  | 'rahu'
  | 'ketu';

export const MANUAL_PLANET_ORDER: ReadonlyArray<ManualPlanetId> = [
  'sun',
  'moon',
  'mars',
  'mercury',
  'jupiter',
  'venus',
  'saturn',
  'rahu',
  'ketu',
];

export const MANUAL_PLANET_LABELS: Record<
  ManualPlanetId,
  { or: string; en: string; abbrOr: string; abbrEn: string }
> = {
  sun: { or: 'ରବି', en: 'Sun', abbrOr: 'ର', abbrEn: 'Su' },
  moon: { or: 'ଚନ୍ଦ୍ର', en: 'Moon', abbrOr: 'ଚ', abbrEn: 'Mo' },
  mars: { or: 'ମଙ୍ଗଳ', en: 'Mars', abbrOr: 'ମ', abbrEn: 'Ma' },
  mercury: { or: 'ବୁଧ', en: 'Mercury', abbrOr: 'ବୁ', abbrEn: 'Me' },
  jupiter: { or: 'ଗୁରୁ', en: 'Jupiter', abbrOr: 'ଗୁ', abbrEn: 'Ju' },
  venus: { or: 'ଶୁକ୍ର', en: 'Venus', abbrOr: 'ଶୁ', abbrEn: 'Ve' },
  saturn: { or: 'ଶନି', en: 'Saturn', abbrOr: 'ଶ', abbrEn: 'Sa' },
  rahu: { or: 'ରାହୁ (ମଧ୍ୟମ)', en: 'Rahu (Medium)', abbrOr: 'ରା', abbrEn: 'Ra' },
  ketu: { or: 'କେତୁ (ମଧ୍ୟମ)', en: 'Ketu (Medium)', abbrOr: 'କେ', abbrEn: 'Ke' },
};

export interface ManualLagnaChartState {
  lagnaRashiIndex: number | null; // 0 = Mesha .. 11 = Meena
  centerText: string; // Optional manual center box text
  planetsByRashi: Record<number, ManualPlanetId[]>;
  customTextByRashi: Record<number, string>;
}

export function createEmptyManualChart(): ManualLagnaChartState {
  return {
    lagnaRashiIndex: null,
    centerText: '',
    planetsByRashi: {},
    customTextByRashi: {},
  };
}

export interface PersonProfile {
  id: string;
  // Optional legacy chart metadata kept for backwards compatibility
  date: string; // YYYY-MM-DD
  time: string; // HH:MM:SS
  tzOffsetHours: string;
  lat: string;
  lon: string;
  ayanamsa: AyanamsaId;
  customOffsetArcmin: number;

  // Manual Personal Janma Patrika fields
  birthCentury: string;
  birthYearAd: string;
  birthDateText: string;
  birthWeekday: string;
  birthMonth: string;
  birthTithi: string;
  birthTimeText: string;
  birthLagnaText: string;
  birthNakshatraText: string;
  birthRashiText: string;
  birthGana: string;
  birthSamvatYear: string; // Now displayed as ଜନ୍ମ ବର୍ଣ୍ଣ (Birth Varna)
  birthMahadasha: string;
  gotra: string;
  placeLabel: string;
  motherName: string;
  fatherName: string;
  auspiciousName: string;
  gender: string;
  shishuRishta: string; // First bottom auto-resizing box: ଶିଶୁ ରିଷ୍ଟ
  remedies: string; // Second bottom auto-resizing box: ପ୍ରତିକାର
  ganakaName: string;

  // Lagna chart entry mode (ONLY affects the Lagna chart; all Patrika text fields remain manual)
  chartMode: 'manual' | 'auto';
  // Purely manual Purba Bharatiya Lagna chart state (no degrees, no retrograde, medium Rahu/Ketu only)
  manualChart: ManualLagnaChartState;

  // Optional legacy display name for backwards compatibility
  name: string;
  updatedAt: string; // ISO string
}

const STORAGE_KEY = 'purba_bharatiya_person_profiles_v1';
const MAX_PROFILES = 30;
const VALID_PLANETS = new Set<string>(MANUAL_PLANET_ORDER);

function str(val: unknown): string {
  return typeof val === 'string' ? val : '';
}

function normalizeManualChart(raw: unknown): ManualLagnaChartState {
  if (!raw || typeof raw !== 'object') return createEmptyManualChart();
  const obj = raw as Record<string, unknown>;
  const lagna =
    typeof obj.lagnaRashiIndex === 'number' &&
    Number.isInteger(obj.lagnaRashiIndex) &&
    obj.lagnaRashiIndex >= 0 &&
    obj.lagnaRashiIndex <= 11
      ? obj.lagnaRashiIndex
      : null;

  const planetsByRashi: Record<number, ManualPlanetId[]> = {};
  if (obj.planetsByRashi && typeof obj.planetsByRashi === 'object') {
    const src = obj.planetsByRashi as Record<string, unknown>;
    for (let i = 0; i < 12; i++) {
      const list = src[String(i)];
      if (Array.isArray(list)) {
        const clean = list.filter(
          (item): item is ManualPlanetId =>
            typeof item === 'string' && VALID_PLANETS.has(item)
        );
        if (clean.length > 0) {
          planetsByRashi[i] = Array.from(new Set(clean));
        }
      }
    }
  }

  const customTextByRashi: Record<number, string> = {};
  if (obj.customTextByRashi && typeof obj.customTextByRashi === 'object') {
    const src = obj.customTextByRashi as Record<string, unknown>;
    for (let i = 0; i < 12; i++) {
      const text = src[String(i)];
      if (typeof text === 'string' && text.length > 0) {
        customTextByRashi[i] = text;
      }
    }
  }

  return {
    lagnaRashiIndex: lagna,
    centerText: str(obj.centerText),
    planetsByRashi,
    customTextByRashi,
  };
}

function normalizeProfile(item: unknown): PersonProfile | null {
  if (!item || typeof item !== 'object') return null;
  const p = item as Record<string, unknown>;
  if (
    typeof p.id !== 'string' ||
    !p.id ||
    typeof p.date !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(p.date)
  ) {
    return null;
  }

  return {
    id: p.id,
    date: p.date,
    time: typeof p.time === 'string' ? p.time : '06:30:00',
    tzOffsetHours: typeof p.tzOffsetHours === 'string' ? p.tzOffsetHours : '5.5',
    lat: typeof p.lat === 'string' ? p.lat : '20.2961',
    lon: typeof p.lon === 'string' ? p.lon : '85.8245',
    ayanamsa: (typeof p.ayanamsa === 'string' ? p.ayanamsa : 'lahiri') as AyanamsaId,
    customOffsetArcmin:
      typeof p.customOffsetArcmin === 'number' && Number.isFinite(p.customOffsetArcmin)
        ? p.customOffsetArcmin
        : 0,

    birthCentury: str(p.birthCentury),
    birthYearAd: str(p.birthYearAd),
    birthDateText: str(p.birthDateText),
    birthWeekday: str(p.birthWeekday),
    birthMonth: str(p.birthMonth),
    birthTithi: str(p.birthTithi),
    birthTimeText: str(p.birthTimeText),
    birthLagnaText: str(p.birthLagnaText),
    birthNakshatraText: str(p.birthNakshatraText),
    birthRashiText: str(p.birthRashiText),
    birthGana: str(p.birthGana),
    birthSamvatYear: str(p.birthSamvatYear),
    birthMahadasha: str(p.birthMahadasha),
    gotra: str(p.gotra),
    placeLabel: str(p.placeLabel),
    motherName: str(p.motherName),
    fatherName: str(p.fatherName),
    auspiciousName: str(p.auspiciousName) || str(p.name),
    gender: str(p.gender),
    shishuRishta: str(p.shishuRishta),
    remedies: str(p.remedies),
    ganakaName: str(p.ganakaName),
    chartMode: p.chartMode === 'auto' ? 'auto' : 'manual',
    manualChart: normalizeManualChart(p.manualChart),

    name: str(p.name) || str(p.auspiciousName),
    updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : new Date().toISOString(),
  };
}

export function loadPersonProfiles(): PersonProfile[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeProfile)
      .filter((item): item is PersonProfile => item !== null)
      .slice(0, MAX_PROFILES);
  } catch {
    return [];
  }
}

export function persistPersonProfiles(profiles: PersonProfile[]): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(profiles.slice(0, MAX_PROFILES))
    );
    return true;
  } catch {
    return false;
  }
}

export function createProfileId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `profile-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
