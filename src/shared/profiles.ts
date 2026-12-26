import type { AyanamsaId } from './astronomy.ts';

export interface PersonProfile {
  id: string;
  // Core chart computation epoch (drives Swiss Ephemeris Lagna chart ONLY)
  date: string; // YYYY-MM-DD
  time: string; // HH:MM:SS
  tzOffsetHours: string;
  lat: string;
  lon: string;
  ayanamsa: AyanamsaId;
  customOffsetArcmin: number;

  // All 20 manual Personal Janma Patrika fields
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
  birthSamvatYear: string;
  birthMahadasha: string;
  gotra: string;
  placeLabel: string;
  motherName: string;
  fatherName: string;
  auspiciousName: string;
  gender: string;
  remedies: string;
  ganakaName: string;

  // Optional legacy display name for backwards compatibility
  name: string;
  updatedAt: string; // ISO string
}

const STORAGE_KEY = 'purba_bharatiya_person_profiles_v1';
const MAX_PROFILES = 30;

function str(val: unknown): string {
  return typeof val === 'string' ? val : '';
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
    remedies: str(p.remedies),
    ganakaName: str(p.ganakaName),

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
