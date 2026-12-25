import type { AyanamsaId } from './astronomy.ts';

export interface PersonProfile {
  id: string;
  name: string;
  fatherName: string;
  motherName: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM:SS
  tzOffsetHours: string;
  placeLabel: string;
  lat: string;
  lon: string;
  ayanamsa: AyanamsaId;
  customOffsetArcmin: number;
  updatedAt: string; // ISO string
}

const STORAGE_KEY = 'purba_bharatiya_person_profiles_v1';
const MAX_PROFILES = 30;

function isValidProfile(item: unknown): item is PersonProfile {
  if (!item || typeof item !== 'object') return false;
  const p = item as Record<string, unknown>;
  return (
    typeof p.id === 'string' &&
    p.id.length > 0 &&
    typeof p.name === 'string' &&
    typeof p.fatherName === 'string' &&
    typeof p.motherName === 'string' &&
    typeof p.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(p.date) &&
    typeof p.time === 'string' &&
    typeof p.tzOffsetHours === 'string' &&
    typeof p.placeLabel === 'string' &&
    typeof p.lat === 'string' &&
    typeof p.lon === 'string' &&
    typeof p.ayanamsa === 'string' &&
    typeof p.customOffsetArcmin === 'number' &&
    typeof p.updatedAt === 'string'
  );
}

export function loadPersonProfiles(): PersonProfile[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidProfile).slice(0, MAX_PROFILES);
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
