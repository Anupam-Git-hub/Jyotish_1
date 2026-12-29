/**
 * Extended High-Precision Panchanga, Muhurta, Avakahada Chakra,
 * Traditional Odia Ghataka Chakra, and Topocentric vs Geocentric Moon comparison.
 * Runs 100% in-browser via swisseph-wasm.
 */

import {
  localToUtcDate,
  norm360,
  signedDeltaDeg,
  type AyanamsaId,
} from './astronomy.ts';
import { getSwissEph } from './swissEngine.ts';
import { SIGN_LORDS, type ClassicalGrahaId } from './yogas.ts';

export interface PanchangaQuery {
  date: string; // YYYY-MM-DD
  time: string; // HH:MM:SS
  tzOffsetHours: number;
  lat: number;
  lon: number;
  ayanamsa: AyanamsaId;
  customOffsetDeg: number;
}

export interface TimedAnga {
  index: number; // 0-based
  nameEn: string;
  nameOr: string;
  paksha?: 'shukla' | 'krishna';
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
}

export interface MuhurtaWindow {
  id: 'rahu' | 'yamaganda' | 'gulika' | 'abhijit' | 'brahma';
  labelEn: string;
  labelOr: string;
  startTime: string;
  endTime: string;
  nature: 'inauspicious' | 'auspicious';
}

export interface AvakahadaChakra {
  varnaEn: string;
  varnaOr: string;
  vashyaEn: string;
  vashyaOr: string;
  yoniEn: string;
  yoniOr: string;
  ganaEn: string;
  ganaOr: string;
  nadiEn: string;
  nadiOr: string;
  payaEn: string;
  payaOr: string;
  tatwaEn: string;
  tatwaOr: string;
  rajjuEn: string;
  rajjuOr: string;
  rashiLord: ClassicalGrahaId;
  nakshatraLord: string;
}

export interface GhatakaChakra {
  moonRashiIndex: number;
  ghatakaMasaEn: string;
  ghatakaMasaOr: string;
  ghatakaTithi: string;
  ghatakaVaraEn: string;
  ghatakaVaraOr: string;
  ghatakaNakshatraIndex: number;
  ghatakaRashiIndex: number;
  ghatakaLagnaIndex: number;
  ghatakaYogaEn: string;
  ghatakaYogaOr: string;
  ghatakaKaranaEn: string;
  ghatakaKaranaOr: string;
}

export interface TopocentricComparison {
  geoMoonLon: number;
  topoMoonLon: number;
  diffArcmin: number; // topo - geo in arcminutes
  geoNakshatra: number;
  geoPada: number;
  topoNakshatra: number;
  topoPada: number;
  nakshatraChanged: boolean;
  padaChanged: boolean;
  dashaBalanceShiftDays: number;
}

export interface ExtendedPanjikaReport {
  date: string;
  time: string;
  weekdayIndex: number; // 0=Sun..6=Sat
  weekdayEn: string;
  weekdayOr: string;
  sunriseUpper: string | null;
  sunsetUpper: string | null;
  sunriseCenter: string | null;
  sunsetCenter: string | null;
  sunriseDiffSec: number | null;
  ishtakalaDanda: number | null;
  ishtakalaPala: number | null;
  ishtakalaVipala: number | null;
  tithi: TimedAnga;
  nakshatra: TimedAnga;
  yoga: TimedAnga;
  karana: TimedAnga;
  muhurtas: MuhurtaWindow[];
  horaLordAtBirth: ClassicalGrahaId;
  avakahada: AvakahadaChakra;
  ghataka: GhatakaChakra;
  topoMoon: TopocentricComparison;
}

const UNIX_EPOCH_JD = 2440587.5;
const MS_PER_DAY = 86400000;

export const WEEKDAY_NAMES: ReadonlyArray<{ en: string; or: string; lord: ClassicalGrahaId }> = [
  { en: 'Sunday', or: 'ରବିବାର', lord: 'sun' },
  { en: 'Monday', or: 'ସୋମବାର', lord: 'moon' },
  { en: 'Tuesday', or: 'ମଙ୍ଗଳବାର', lord: 'mars' },
  { en: 'Wednesday', or: 'ବୁଧବାର', lord: 'mercury' },
  { en: 'Thursday', or: 'ଗୁରୁବାର', lord: 'jupiter' },
  { en: 'Friday', or: 'ଶୁକ୍ରବାର', lord: 'venus' },
  { en: 'Saturday', or: 'ଶନିବାର', lord: 'saturn' },
];

export const TITHI_NAMES: ReadonlyArray<{ en: string; or: string }> = [
  { en: 'Pratipada', or: 'ପ୍ରତିପଦା' },
  { en: 'Dwitiya', or: 'ଦ୍ୱିତୀୟା' },
  { en: 'Tritiya', or: 'ତୃତୀୟା' },
  { en: 'Chaturthi', or: 'ଚତୁର୍ଥୀ' },
  { en: 'Panchami', or: 'ପଞ୍ଚମୀ' },
  { en: 'Shashthi', or: 'ଷଷ୍ଠୀ' },
  { en: 'Saptami', or: 'ସପ୍ତମୀ' },
  { en: 'Ashtami', or: 'ଅଷ୍ଟମୀ' },
  { en: 'Navami', or: 'ନବମୀ' },
  { en: 'Dashami', or: 'ଦଶମୀ' },
  { en: 'Ekadashi', or: 'ଏକାଦଶୀ' },
  { en: 'Dwadashi', or: 'ଦ୍ୱାଦଶୀ' },
  { en: 'Trayodashi', or: 'ତ୍ରୟୋଦଶୀ' },
  { en: 'Chaturdashi', or: 'ଚତୁର୍ଦ୍ଦଶୀ' },
  { en: 'Purnima', or: 'ପୂର୍ଣ୍ଣିମା' },
  { en: 'Pratipada', or: 'ପ୍ରତିପଦା' },
  { en: 'Dwitiya', or: 'ଦ୍ୱିତୀୟା' },
  { en: 'Tritiya', or: 'ତୃତୀୟା' },
  { en: 'Chaturthi', or: 'ଚତୁର୍ଥୀ' },
  { en: 'Panchami', or: 'ପଞ୍ଚମୀ' },
  { en: 'Shashthi', or: 'ଷଷ୍ଠୀ' },
  { en: 'Saptami', or: 'ସପ୍ତମୀ' },
  { en: 'Ashtami', or: 'ଅଷ୍ଟମୀ' },
  { en: 'Navami', or: 'ନବମୀ' },
  { en: 'Dashami', or: 'ଦଶମୀ' },
  { en: 'Ekadashi', or: 'ଏକାଦଶୀ' },
  { en: 'Dwadashi', or: 'ଦ୍ୱାଦଶୀ' },
  { en: 'Trayodashi', or: 'ତ୍ରୟୋଦଶୀ' },
  { en: 'Chaturdashi', or: 'ଚତୁର୍ଦ୍ଦଶୀ' },
  { en: 'Amavasya', or: 'ଅମାବାସ୍ୟା' },
];

export const NITYA_YOGA_NAMES: ReadonlyArray<{ en: string; or: string }> = [
  { en: 'Vishkambha', or: 'ବିଷ୍କମ୍ଭ' },
  { en: 'Priti', or: 'ପ୍ରୀତି' },
  { en: 'Ayushman', or: 'ଆୟୁଷ୍ମାନ' },
  { en: 'Saubhagya', or: 'ସୌଭାଗ୍ୟ' },
  { en: 'Shobhana', or: 'ଶୋଭନ' },
  { en: 'Atiganda', or: 'ଅତିଗଣ୍ଡ' },
  { en: 'Sukarma', or: 'ସୁକର୍ମା' },
  { en: 'Dhriti', or: 'ଧୃତି' },
  { en: 'Shula', or: 'ଶୂଳ' },
  { en: 'Ganda', or: 'ଗଣ୍ଡ' },
  { en: 'Vriddhi', or: 'ବୃଦ୍ଧି' },
  { en: 'Dhruva', or: 'ଧ୍ରୁବ' },
  { en: 'Vyaghata', or: 'ବ୍ୟାଘାତ' },
  { en: 'Harshana', or: 'ହର୍ଷଣ' },
  { en: 'Vajra', or: 'ବଜ୍ର' },
  { en: 'Siddhi', or: 'ସିଦ୍ଧି' },
  { en: 'Vyatipata', or: 'ବ୍ୟତୀପାତ' },
  { en: 'Variyana', or: 'ବରୀୟାନ' },
  { en: 'Parigha', or: 'ପରିଘ' },
  { en: 'Shiva', or: 'ଶିବ' },
  { en: 'Siddha', or: 'ସିଦ୍ଧ' },
  { en: 'Sadhya', or: 'ସାଧ୍ୟ' },
  { en: 'Shubha', or: 'ଶୁଭ' },
  { en: 'Shukla', or: 'ଶୁକ୍ଳ' },
  { en: 'Brahma', or: 'ବ୍ରହ୍ମ' },
  { en: 'Indra', or: 'ଇନ୍ଦ୍ର' },
  { en: 'Vaidhriti', or: 'ବୈଧୃତି' },
];

const KARANA_NAMES_11: ReadonlyArray<{ en: string; or: string }> = [
  { en: 'Bava', or: 'ବବ' },
  { en: 'Balava', or: 'ବାଳବ' },
  { en: 'Kaulava', or: 'କୌଳବ' },
  { en: 'Taitila', or: 'ତୈତିଳ' },
  { en: 'Garaja', or: 'ଗରଜ' },
  { en: 'Vanija', or: 'ବଣିଜ' },
  { en: 'Vishti (Bhadra)', or: 'ବିଷ୍ଟି (ଭଦ୍ରା)' },
  { en: 'Shakuni', or: 'ଶକୁନି' },
  { en: 'Chatushpada', or: 'ଚତୁଷ୍ପଦ' },
  { en: 'Naga', or: 'ନାଗ' },
  { en: 'Kimstughna', or: 'କିଂସ୍ତୁଘ୍ନ' },
];

function karanaIndexFromHalfTithi(halfIdx: number): number {
  // 0..59 half-tithis (each 6°): 0 = Kimstughna(10), 1..56 cycle Bava..Vishti(0..6), 57=Shakuni(7), 58=Chatushpada(8), 59=Naga(9)
  if (halfIdx === 0) return 10;
  if (halfIdx >= 57) return halfIdx - 50; // 57->7, 58->8, 59->9
  return (halfIdx - 1) % 7;
}

// Classical Avakahada tables indexed by 0..26 Nakshatra
export const NAK_GANA: ReadonlyArray<'Deva' | 'Manushya' | 'Rakshasa'> = [
  'Deva', 'Manushya', 'Rakshasa', 'Manushya', 'Deva', 'Manushya',
  'Deva', 'Deva', 'Rakshasa', 'Rakshasa', 'Manushya', 'Manushya',
  'Deva', 'Rakshasa', 'Deva', 'Rakshasa', 'Deva', 'Rakshasa',
  'Rakshasa', 'Manushya', 'Manushya', 'Deva', 'Rakshasa', 'Rakshasa',
  'Manushya', 'Manushya', 'Deva',
];

export const NAK_NADI: ReadonlyArray<'Aadi' | 'Madhya' | 'Antya'> = [
  'Aadi', 'Madhya', 'Antya', 'Antya', 'Madhya', 'Aadi',
  'Aadi', 'Madhya', 'Antya', 'Antya', 'Madhya', 'Aadi',
  'Aadi', 'Madhya', 'Antya', 'Antya', 'Madhya', 'Aadi',
  'Aadi', 'Madhya', 'Antya', 'Antya', 'Madhya', 'Aadi',
  'Aadi', 'Madhya', 'Antya',
];

export const NAK_YONI: ReadonlyArray<{ animal: number; gender: 'M' | 'F'; en: string; or: string }> = [
  { animal: 0, gender: 'M', en: 'Horse (M)', or: 'ଅଶ୍ୱ (ପୁ)' },
  { animal: 1, gender: 'M', en: 'Elephant (M)', or: 'ଗଜ (ପୁ)' },
  { animal: 2, gender: 'F', en: 'Sheep (F)', or: 'ମେଷ (ସ୍ତ୍ରୀ)' },
  { animal: 3, gender: 'M', en: 'Serpent (M)', or: 'ସର୍ପ (ପୁ)' },
  { animal: 3, gender: 'F', en: 'Serpent (F)', or: 'ସର୍ପ (ସ୍ତ୍ରୀ)' },
  { animal: 4, gender: 'F', en: 'Dog (F)', or: 'ଶ୍ୱାନ (ସ୍ତ୍ରୀ)' },
  { animal: 5, gender: 'F', en: 'Cat (F)', or: 'ମାର୍ଜାର (ସ୍ତ୍ରୀ)' },
  { animal: 2, gender: 'M', en: 'Sheep (M)', or: 'ମେଷ (ପୁ)' },
  { animal: 5, gender: 'M', en: 'Cat (M)', or: 'ମାର୍ଜାର (ପୁ)' },
  { animal: 6, gender: 'M', en: 'Rat (M)', or: 'ମୂଷିକ (ପୁ)' },
  { animal: 6, gender: 'F', en: 'Rat (F)', or: 'ମୂଷିକ (ସ୍ତ୍ରୀ)' },
  { animal: 7, gender: 'M', en: 'Cow (M)', or: 'ଗୋ (ପୁ)' },
  { animal: 8, gender: 'F', en: 'Buffalo (F)', or: 'ମହିଷ (ସ୍ତ୍ରୀ)' },
  { animal: 9, gender: 'F', en: 'Tiger (F)', or: 'ବ୍ୟାଘ୍ର (ସ୍ତ୍ରୀ)' },
  { animal: 8, gender: 'M', en: 'Buffalo (M)', or: 'ମହିଷ (ପୁ)' },
  { animal: 9, gender: 'M', en: 'Tiger (M)', or: 'ବ୍ୟାଘ୍ର (ପୁ)' },
  { animal: 10, gender: 'F', en: 'Deer (F)', or: 'ମୃଗ (ସ୍ତ୍ରୀ)' },
  { animal: 10, gender: 'M', en: 'Deer (M)', or: 'ମୃଗ (ପୁ)' },
  { animal: 4, gender: 'M', en: 'Dog (M)', or: 'ଶ୍ୱାନ (ପୁ)' },
  { animal: 11, gender: 'M', en: 'Monkey (M)', or: 'ବାନର (ପୁ)' },
  { animal: 12, gender: 'M', en: 'Mongoose (M)', or: 'ନେଉଳ (ପୁ)' },
  { animal: 11, gender: 'F', en: 'Monkey (F)', or: 'ବାନର (ସ୍ତ୍ରୀ)' },
  { animal: 13, gender: 'F', en: 'Lion (F)', or: 'ସିଂହ (ସ୍ତ୍ରୀ)' },
  { animal: 0, gender: 'F', en: 'Horse (F)', or: 'ଅଶ୍ୱ (ସ୍ତ୍ରୀ)' },
  { animal: 13, gender: 'M', en: 'Lion (M)', or: 'ସିଂହ (ପୁ)' },
  { animal: 7, gender: 'F', en: 'Cow (F)', or: 'ଗୋ (ସ୍ତ୍ରୀ)' },
  { animal: 1, gender: 'F', en: 'Elephant (F)', or: 'ଗଜ (ସ୍ତ୍ରୀ)' },
];

export const NAK_RAJJU: ReadonlyArray<{ en: string; or: string }> = [
  { en: 'Pada (Foot)', or: 'ପାଦ ରଜ୍ଜୁ' },
  { en: 'Kati (Waist)', or: 'କଟି ରଜ୍ଜୁ' },
  { en: 'Nabhi (Navel)', or: 'ନାଭି ରଜ୍ଜୁ' },
  { en: 'Kantha (Neck)', or: 'କଣ୍ଠ ରଜ୍ଜୁ' },
  { en: 'Sira (Head)', or: 'ଶିର ରଜ୍ଜୁ' },
  { en: 'Kantha (Neck)', or: 'କଣ୍ଠ ରଜ୍ଜୁ' },
  { en: 'Nabhi (Navel)', or: 'ନାଭି ରଜ୍ଜୁ' },
  { en: 'Kati (Waist)', or: 'କଟି ରଜ୍ଜୁ' },
  { en: 'Pada (Foot)', or: 'ପାଦ ରଜ୍ଜୁ' },
  { en: 'Pada (Foot)', or: 'ପାଦ ରଜ୍ଜୁ' },
  { en: 'Kati (Waist)', or: 'କଟି ରଜ୍ଜୁ' },
  { en: 'Nabhi (Navel)', or: 'ନାଭି ରଜ୍ଜୁ' },
  { en: 'Kantha (Neck)', or: 'କଣ୍ଠ ରଜ୍ଜୁ' },
  { en: 'Sira (Head)', or: 'ଶିର ରଜ୍ଜୁ' },
  { en: 'Kantha (Neck)', or: 'କଣ୍ଠ ରଜ୍ଜୁ' },
  { en: 'Nabhi (Navel)', or: 'ନାଭି ରଜ୍ଜୁ' },
  { en: 'Kati (Waist)', or: 'କଟି ରଜ୍ଜୁ' },
  { en: 'Pada (Foot)', or: 'ପାଦ ରଜ୍ଜୁ' },
  { en: 'Pada (Foot)', or: 'ପାଦ ରଜ୍ଜୁ' },
  { en: 'Kati (Waist)', or: 'କଟି ରଜ୍ଜୁ' },
  { en: 'Nabhi (Navel)', or: 'ନାଭି ରଜ୍ଜୁ' },
  { en: 'Kantha (Neck)', or: 'କଣ୍ଠ ରଜ୍ଜୁ' },
  { en: 'Sira (Head)', or: 'ଶିର ରଜ୍ଜୁ' },
  { en: 'Kantha (Neck)', or: 'କଣ୍ଠ ରଜ୍ଜୁ' },
  { en: 'Nabhi (Navel)', or: 'ନାଭି ରଜ୍ଜୁ' },
  { en: 'Kati (Waist)', or: 'କଟି ରଜ୍ଜୁ' },
  { en: 'Pada (Foot)', or: 'ପାଦ ରଜ୍ଜୁ' },
];

const NAK_LORDS = [
  'Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury',
];

// Traditional Odia / Eastern Indian Ghataka Chakra indexed by Moon Rashi (0=Mesha..11=Meena)
const GHATAKA_TABLE: ReadonlyArray<{
  masaEn: string; masaOr: string;
  tithi: string;
  varaEn: string; varaOr: string;
  nak: number;
  rashi: number;
  lagna: number;
  yogaEn: string; yogaOr: string;
  karanaEn: string; karanaOr: string;
}> = [
  { masaEn: 'Kartika', masaOr: 'କାର୍ତ୍ତିକ', tithi: '1 / 6 / 11 (Nanda)', varaEn: 'Sunday', varaOr: 'ରବିବାର', nak: 9, rashi: 0, lagna: 0, yogaEn: 'Viskambha', yogaOr: 'ବିଷ୍କମ୍ଭ', karanaEn: 'Gara', karanaOr: 'ଗରଜ' },
  { masaEn: 'Margashira', masaOr: 'ମାର୍ଗଶିର', tithi: '5 / 10 / 15 (Purna)', varaEn: 'Saturday', varaOr: 'ଶନିବାର', nak: 12, rashi: 5, lagna: 1, yogaEn: 'Ganda', yogaOr: 'ଗଣ୍ଡ', karanaEn: 'Vanija', karanaOr: 'ବଣିଜ' },
  { masaEn: 'Ashadha', masaOr: 'ଆଷାଢ଼', tithi: '2 / 7 / 12 (Bhadra)', varaEn: 'Monday', varaOr: 'ସୋମବାର', nak: 14, rashi: 10, lagna: 2, yogaEn: 'Atiganda', yogaOr: 'ଅତିଗଣ୍ଡ', karanaEn: 'Vishti', karanaOr: 'ବିଷ୍ଟି' },
  { masaEn: 'Pausha', masaOr: 'ପୌଷ', tithi: '2 / 7 / 12 (Bhadra)', varaEn: 'Wednesday', varaOr: 'ବୁଧବାର', nak: 16, rashi: 4, lagna: 3, yogaEn: 'Vyaghata', yogaOr: 'ବ୍ୟାଘାତ', karanaEn: 'Balava', karanaOr: 'ବାଳବ' },
  { masaEn: 'Jyeshtha', masaOr: 'ଜ୍ୟେଷ୍ଠ', tithi: '3 / 8 / 13 (Jaya)', varaEn: 'Saturday', varaOr: 'ଶନିବାର', nak: 18, rashi: 9, lagna: 4, yogaEn: 'Vajra', yogaOr: 'ବଜ୍ର', karanaEn: 'Kaulava', karanaOr: 'କୌଳବ' },
  { masaEn: 'Bhadrapada', masaOr: 'ଭାଦ୍ରବ', tithi: '5 / 10 / 15 (Purna)', varaEn: 'Saturday', varaOr: 'ଶନିବାର', nak: 21, rashi: 2, lagna: 5, yogaEn: 'Vyatipata', yogaOr: 'ବ୍ୟତୀପାତ', karanaEn: 'Taitila', karanaOr: 'ତୈତିଳ' },
  { masaEn: 'Phalguna', masaOr: 'ଫାଲ୍‌ଗୁନ', tithi: '4 / 9 / 14 (Rikta)', varaEn: 'Thursday', varaOr: 'ଗୁରୁବାର', nak: 23, rashi: 8, lagna: 6, yogaEn: 'Parigha', yogaOr: 'ପରିଘ', karanaEn: 'Gara', karanaOr: 'ଗରଜ' },
  { masaEn: 'Kartika', masaOr: 'କାର୍ତ୍ତିକ', tithi: '1 / 6 / 11 (Nanda)', varaEn: 'Friday', varaOr: 'ଶୁକ୍ରବାର', nak: 26, rashi: 1, lagna: 7, yogaEn: 'Vaidhriti', yogaOr: 'ବୈଧୃତି', karanaEn: 'Vanija', karanaOr: 'ବଣିଜ' },
  { masaEn: 'Ashwina', masaOr: 'ଆଶ୍ୱିନ', tithi: '3 / 8 / 13 (Jaya)', varaEn: 'Friday', varaOr: 'ଶୁକ୍ରବାର', nak: 18, rashi: 11, lagna: 8, yogaEn: 'Shula', yogaOr: 'ଶୂଳ', karanaEn: 'Vishti', karanaOr: 'ବିଷ୍ଟି' },
  { masaEn: 'Vaishakha', masaOr: 'ବୈଶାଖ', tithi: '4 / 9 / 14 (Rikta)', varaEn: 'Tuesday', varaOr: 'ମଙ୍ଗଳବାର', nak: 3, rashi: 4, lagna: 9, yogaEn: 'Ganda', yogaOr: 'ଗଣ୍ଡ', karanaEn: 'Balava', karanaOr: 'ବାଳବ' },
  { masaEn: 'Chaitra', masaOr: 'ଚୈତ୍ର', tithi: '3 / 8 / 13 (Jaya)', varaEn: 'Thursday', varaOr: 'ଗୁରୁବାର', nak: 5, rashi: 8, lagna: 10, yogaEn: 'Atiganda', yogaOr: 'ଅତିଗଣ୍ଡ', karanaEn: 'Kaulava', karanaOr: 'କୌଳବ' },
  { masaEn: 'Magha', masaOr: 'ମାଘ', tithi: '5 / 10 / 15 (Purna)', varaEn: 'Friday', varaOr: 'ଶୁକ୍ରବାର', nak: 8, rashi: 10, lagna: 11, yogaEn: 'Vajra', yogaOr: 'ବଜ୍ର', karanaEn: 'Taitila', karanaOr: 'ତୈତିଳ' },
];

// Classical Rahu Kalam / Yamaganda / Gulika 8th-part indices (1..8) by weekday (0=Sun..6=Sat)
const RAHU_KALAM_PART = [8, 2, 7, 5, 6, 4, 3];
const YAMAGANDA_PART = [5, 4, 3, 2, 1, 7, 6];
const GULIKA_PART = [7, 6, 5, 4, 3, 2, 1];

function jdToLocal(jdUT: number, tzOffsetHours: number): { date: string; time: string } {
  const localMs = (jdUT - UNIX_EPOCH_JD) * MS_PER_DAY + tzOffsetHours * 3600000;
  const iso = new Date(localMs).toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 19) };
}

function getVarna(rashi: number): { en: string; or: string } {
  const m = rashi % 4;
  if (m === 3) return { en: 'Brahmin', or: 'ବ୍ରାହ୍ମଣ' }; // Water: Can, Sco, Pis
  if (m === 0) return { en: 'Kshatriya', or: 'କ୍ଷତ୍ରିୟ' }; // Fire: Ari, Leo, Sag
  if (m === 1) return { en: 'Vaishya', or: 'ବୈଶ୍ୟ' }; // Earth: Tau, Vir, Cap
  return { en: 'Shudra', or: 'ଶୂଦ୍ର' }; // Air: Gem, Lib, Aqu
}

function getVashya(rashi: number, deg: number): { en: string; or: string } {
  if (rashi === 0 || rashi === 1 || (rashi === 8 && deg >= 15) || (rashi === 9 && deg < 15)) {
    return { en: 'Chatushpada', or: 'ଚତୁଷ୍ପଦ' };
  }
  if (rashi === 2 || rashi === 5 || rashi === 6 || (rashi === 8 && deg < 15) || rashi === 10) {
    return { en: 'Manava (Human)', or: 'ନର (ମାନବ)' };
  }
  if (rashi === 3 || rashi === 11 || (rashi === 9 && deg >= 15)) {
    return { en: 'Jalachara (Water)', or: 'ଜଳଚର' };
  }
  if (rashi === 4) return { en: 'Vanchara (Wild)', or: 'ବନଚର' };
  return { en: 'Keeta (Insect)', or: 'କୀଟ' };
}

export async function computeExtendedPanjika(
  input: PanchangaQuery
): Promise<ExtendedPanjikaReport> {
  const swe = await getSwissEph();
  const timeNorm = input.time.length === 5 ? `${input.time}:00` : input.time;
  const localMidnightUtc = localToUtcDate(input.date, '00:00:00', input.tzOffsetHours);
  const selectedUtc = localToUtcDate(input.date, timeNorm, input.tzOffsetHours);

  const toJd = (d: Date) =>
    swe.julday(
      d.getUTCFullYear(),
      d.getUTCMonth() + 1,
      d.getUTCDate(),
      d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600
    );

  const jdStart = toJd(localMidnightUtc);
  const jdSel = toJd(selectedUtc);
  const geopos = [input.lon, input.lat, 0];

  // 1. Sunrise & Sunset: BOTH Upper Limb + Refraction (Drik/IMD) AND Disk Center (no refraction)
  const riseUpper = swe.rise_trans(jdStart, swe.SE_SUN, '', swe.SEFLG_SWIEPH, swe.SE_CALC_RISE, geopos, 1013.25, 25);
  const setUpper = swe.rise_trans(riseUpper?.[0] || jdStart, swe.SE_SUN, '', swe.SEFLG_SWIEPH, swe.SE_CALC_SET, geopos, 1013.25, 25);
  const riseCenter = swe.rise_trans(
    jdStart,
    swe.SE_SUN,
    '',
    swe.SEFLG_SWIEPH,
    swe.SE_CALC_RISE | swe.SE_BIT_DISC_CENTER | swe.SE_BIT_NO_REFRACTION,
    geopos,
    0,
    0
  );
  const setCenter = swe.rise_trans(
    riseCenter?.[0] || jdStart,
    swe.SE_SUN,
    '',
    swe.SEFLG_SWIEPH,
    swe.SE_CALC_SET | swe.SE_BIT_DISC_CENTER | swe.SE_BIT_NO_REFRACTION,
    geopos,
    0,
    0
  );

  const srU = riseUpper && Number.isFinite(riseUpper[0]) ? riseUpper[0] : null;
  const ssU = setUpper && Number.isFinite(setUpper[0]) ? setUpper[0] : null;
  const srC = riseCenter && Number.isFinite(riseCenter[0]) ? riseCenter[0] : null;
  const ssC = setCenter && Number.isFinite(setCenter[0]) ? setCenter[0] : null;

  // Odia Ishtakala (Danda-Pala-Vipala) from local Sunrise (1 day = 60 Dandas; 1 Danda = 24 min = 60 Palas)
  let ishtakalaDanda: number | null = null;
  let ishtakalaPala: number | null = null;
  let ishtakalaVipala: number | null = null;
  if (srU !== null) {
    let diffDays = jdSel - srU;
    if (diffDays < 0) diffDays += 1; // before sunrise => count from previous day's sunrise approx
    const totalDandas = diffDays * 60;
    const d = Math.floor(totalDandas);
    const totalPalas = (totalDandas - d) * 60;
    const p = Math.floor(totalPalas);
    const v = Math.round((totalPalas - p) * 60);
    ishtakalaDanda = d;
    ishtakalaPala = p;
    ishtakalaVipala = v >= 60 ? 59 : v;
  }

  // Configure ayanamsa
  const appliedCustomDeg = input.ayanamsa === 'biraja_custom' ? input.customOffsetDeg : 0;
  let sidMode: number | null = null;
  if (input.ayanamsa === 'lahiri' || input.ayanamsa === 'biraja_custom') sidMode = swe.SE_SIDM_LAHIRI;
  else if (input.ayanamsa === 'raman') sidMode = swe.SE_SIDM_RAMAN;
  else if (input.ayanamsa === 'kp') sidMode = swe.SE_SIDM_KRISHNAMURTI;
  if (sidMode !== null) swe.set_sid_mode(sidMode, 0, 0);

  const getAyan = (jd: number) => {
    if (sidMode === null) return 0;
    const a = swe.get_ayanamsa_ex_ut(jd, swe.SEFLG_SWIEPH);
    return (a !== null && Number.isFinite(a) ? a : 0) + appliedCustomDeg;
  };
  const sunSid = (jd: number) => norm360(swe.calc_ut(jd, swe.SE_SUN, swe.SEFLG_SWIEPH)[0] - getAyan(jd));
  const moonSid = (jd: number) => norm360(swe.calc_ut(jd, swe.SE_MOON, swe.SEFLG_SWIEPH)[0] - getAyan(jd));

  const findCrossing = (
    fn: (jd: number) => number,
    anchor: number,
    target: number,
    dir: 1 | -1
  ): number => {
    const step = 1 / 24;
    let prevJd = anchor;
    let prevD = signedDeltaDeg(target, fn(prevJd));
    for (let i = 0; i < 60; i++) {
      const nextJd = prevJd + dir * step;
      const nextD = signedDeltaDeg(target, fn(nextJd));
      if (
        Math.abs(prevD) < 90 &&
        Math.abs(nextD) < 90 &&
        ((prevD <= 0 && nextD >= 0) || (prevD >= 0 && nextD <= 0))
      ) {
        let lo = Math.min(prevJd, nextJd);
        let hi = Math.max(prevJd, nextJd);
        let loD = signedDeltaDeg(target, fn(lo));
        for (let k = 0; k < 30; k++) {
          const mid = (lo + hi) * 0.5;
          const midD = signedDeltaDeg(target, fn(mid));
          if ((loD <= 0 && midD >= 0) || (loD >= 0 && midD <= 0)) hi = mid;
          else {
            lo = mid;
            loD = midD;
          }
        }
        return (lo + hi) * 0.5;
      }
      prevJd = nextJd;
      prevD = nextD;
    }
    return anchor;
  };

  // 2. Exact Tithi (Moon - Sun) / 12°
  const tithiAngle = (jd: number) => norm360(moonSid(jd) - sunSid(jd));
  const tVal = tithiAngle(jdSel);
  const tIdx = Math.floor(tVal / 12) % 30;
  const tStart = findCrossing(tithiAngle, jdSel, tIdx * 12, -1);
  const tEnd = findCrossing(tithiAngle, jdSel, ((tIdx + 1) % 30) * 12, 1);

  // 3. Exact Nakshatra (Moon / 13°20')
  const nSpan = 360 / 27;
  const nVal = moonSid(jdSel);
  const nIdx = Math.floor(nVal / nSpan) % 27;
  const nStart = findCrossing(moonSid, jdSel, nIdx * nSpan, -1);
  const nEnd = findCrossing(moonSid, jdSel, ((nIdx + 1) % 27) * nSpan, 1);

  // 4. Exact Nitya Yoga (Moon + Sun) / 13°20'
  const yogaAngle = (jd: number) => norm360(moonSid(jd) + sunSid(jd));
  const yVal = yogaAngle(jdSel);
  const yIdx = Math.floor(yVal / nSpan) % 27;
  const yStart = findCrossing(yogaAngle, jdSel, yIdx * nSpan, -1);
  const yEnd = findCrossing(yogaAngle, jdSel, ((yIdx + 1) % 27) * nSpan, 1);

  // 5. Exact Karana (Moon - Sun) / 6°
  const halfIdx = Math.floor(tVal / 6) % 60;
  const kIdx = karanaIndexFromHalfTithi(halfIdx);
  const kStart = findCrossing(tithiAngle, jdSel, halfIdx * 6, -1);
  const kEnd = findCrossing(tithiAngle, jdSel, ((halfIdx + 1) % 60) * 6, 1);

  // 6. Muhurtas from Sunrise–Sunset
  const localMs = (jdSel - UNIX_EPOCH_JD) * MS_PER_DAY + input.tzOffsetHours * 3600000;
  const weekdayIndex = new Date(localMs).getUTCDay();
  const muhurtas: MuhurtaWindow[] = [];
  if (srU !== null && ssU !== null && ssU > srU) {
    const dayPart = (ssU - srU) / 8;
    const addPart = (
      id: MuhurtaWindow['id'],
      labelEn: string,
      labelOr: string,
      part1: number,
      nature: MuhurtaWindow['nature']
    ) => {
      const s = srU + (part1 - 1) * dayPart;
      const e = s + dayPart;
      muhurtas.push({
        id,
        labelEn,
        labelOr,
        startTime: jdToLocal(s, input.tzOffsetHours).time,
        endTime: jdToLocal(e, input.tzOffsetHours).time,
        nature,
      });
    };
    addPart('rahu', 'Rahu Kalam', 'ରାହୁ କାଳ', RAHU_KALAM_PART[weekdayIndex], 'inauspicious');
    addPart('yamaganda', 'Yamaganda', 'ଯମଗଣ୍ଡ', YAMAGANDA_PART[weekdayIndex], 'inauspicious');
    addPart('gulika', 'Gulika Kalam', 'ଗୁଳିକ କାଳ', GULIKA_PART[weekdayIndex], 'inauspicious');

    // Abhijit Muhurta = 8th of 15 daytime Muhurtas (exact solar noon ± 1/30 day duration)
    const muhurtaLen = (ssU - srU) / 15;
    const abhStart = srU + 7 * muhurtaLen;
    const abhEnd = abhStart + muhurtaLen;
    muhurtas.push({
      id: 'abhijit',
      labelEn: 'Abhijit Muhurta',
      labelOr: 'ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ',
      startTime: jdToLocal(abhStart, input.tzOffsetHours).time,
      endTime: jdToLocal(abhEnd, input.tzOffsetHours).time,
      nature: 'auspicious',
    });

    // Brahma Muhurta = 96 minutes to 48 minutes before sunrise
    muhurtas.push({
      id: 'brahma',
      labelEn: 'Brahma Muhurta',
      labelOr: 'ବ୍ରାହ୍ମ ମୁହୂର୍ତ୍ତ',
      startTime: jdToLocal(srU - 96 / 1440, input.tzOffsetHours).time,
      endTime: jdToLocal(srU - 48 / 1440, input.tzOffsetHours).time,
      nature: 'auspicious',
    });
  }

  // Hora lord at birth
  const chaldean: ClassicalGrahaId[] = ['saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'moon'];
  const wdLord = WEEKDAY_NAMES[weekdayIndex].lord;
  const horaOffset = srU !== null ? Math.floor(((jdSel - srU) * 24 + 24) % 24) : 0;
  const horaLordAtBirth = chaldean[(chaldean.indexOf(wdLord) + horaOffset) % 7];

  // 7. Topocentric vs Geocentric Moon comparison using SEFLG_TOPOCTR
  const geoMoonLon = nVal;
  swe.set_topo(input.lon, input.lat, 0);
  const topoRaw = swe.calc_ut(jdSel, swe.SE_MOON, swe.SEFLG_SWIEPH | swe.SEFLG_TOPOCTR);
  const topoMoonLon = norm360(topoRaw[0] - getAyan(jdSel));
  const diffDeg = signedDeltaDeg(geoMoonLon, topoMoonLon);
  const diffArcmin = diffDeg * 60;

  const gNak = Math.floor(geoMoonLon / nSpan) % 27;
  const gPada = Math.floor((geoMoonLon % nSpan) / (nSpan / 4)) + 1;
  const tNak = Math.floor(topoMoonLon / nSpan) % 27;
  const tPada = Math.floor((topoMoonLon % nSpan) / (nSpan / 4)) + 1;
  const dashaYears = [7, 20, 6, 10, 7, 18, 16, 19, 17];
  const nakLordYrs = dashaYears[gNak % 9];
  const dashaBalanceShiftDays = -(diffDeg / nSpan) * nakLordYrs * 365.2425;

  // 8. Avakahada Chakra
  const moonRashi = Math.floor(geoMoonLon / 30) % 12;
  const moonDegInSign = geoMoonLon - moonRashi * 30;
  const varna = getVarna(moonRashi);
  const vashya = getVashya(moonRashi, moonDegInSign);
  const yoni = NAK_YONI[nIdx];
  const ganaKey = NAK_GANA[nIdx];
  const nadiKey = NAK_NADI[nIdx];
  const rajju = NAK_RAJJU[nIdx];
  const payaIdx = nIdx % 4; // simple Paya by nakshatra remainder
  const payas = [
    { en: 'Gold (Swarna)', or: 'ସ୍ୱର୍ଣ୍ଣ ପାଦ' },
    { en: 'Silver (Rajata)', or: 'ରଜତ ପାଦ' },
    { en: 'Copper (Tamra)', or: 'ତାମ୍ର ପାଦ' },
    { en: 'Iron (Loha)', or: 'ଲୌହ ପାଦ' },
  ];
  const tatwas = [
    { en: 'Fire (Agni)', or: 'ଅଗ୍ନି ତତ୍ତ୍ୱ' },
    { en: 'Earth (Prithvi)', or: 'ପୃଥିବୀ ତତ୍ତ୍ୱ' },
    { en: 'Air (Vayu)', or: 'ବାୟୁ ତତ୍ତ୍ୱ' },
    { en: 'Water (Jala)', or: 'ଜଳ ତତ୍ତ୍ୱ' },
  ];

  const avakahada: AvakahadaChakra = {
    varnaEn: varna.en,
    varnaOr: varna.or,
    vashyaEn: vashya.en,
    vashyaOr: vashya.or,
    yoniEn: yoni.en,
    yoniOr: yoni.or,
    ganaEn: ganaKey,
    ganaOr: ganaKey === 'Deva' ? 'ଦେବ ଗଣ' : ganaKey === 'Manushya' ? 'ନର ଗଣ' : 'ରାକ୍ଷସ ଗଣ',
    nadiEn: nadiKey,
    nadiOr: nadiKey === 'Aadi' ? 'ଆଦି ନାଡ଼ୀ' : nadiKey === 'Madhya' ? 'ମଧ୍ୟ ନାଡ଼ୀ' : 'ଅନ୍ତ୍ୟ ନାଡ଼ୀ',
    payaEn: payas[payaIdx].en,
    payaOr: payas[payaIdx].or,
    tatwaEn: tatwas[moonRashi % 4].en,
    tatwaOr: tatwas[moonRashi % 4].or,
    rajjuEn: rajju.en,
    rajjuOr: rajju.or,
    rashiLord: SIGN_LORDS[moonRashi],
    nakshatraLord: NAK_LORDS[nIdx % 9],
  };

  // 9. Traditional Odia Ghataka Chakra
  const gh = GHATAKA_TABLE[moonRashi];
  const ghataka: GhatakaChakra = {
    moonRashiIndex: moonRashi,
    ghatakaMasaEn: gh.masaEn,
    ghatakaMasaOr: gh.masaOr,
    ghatakaTithi: gh.tithi,
    ghatakaVaraEn: gh.varaEn,
    ghatakaVaraOr: gh.varaOr,
    ghatakaNakshatraIndex: gh.nak,
    ghatakaRashiIndex: gh.rashi,
    ghatakaLagnaIndex: gh.lagna,
    ghatakaYogaEn: gh.yogaEn,
    ghatakaYogaOr: gh.yogaOr,
    ghatakaKaranaEn: gh.karanaEn,
    ghatakaKaranaOr: gh.karanaOr,
  };

  return {
    date: input.date,
    time: timeNorm,
    weekdayIndex,
    weekdayEn: WEEKDAY_NAMES[weekdayIndex].en,
    weekdayOr: WEEKDAY_NAMES[weekdayIndex].or,
    sunriseUpper: srU !== null ? jdToLocal(srU, input.tzOffsetHours).time : null,
    sunsetUpper: ssU !== null ? jdToLocal(ssU, input.tzOffsetHours).time : null,
    sunriseCenter: srC !== null ? jdToLocal(srC, input.tzOffsetHours).time : null,
    sunsetCenter: ssC !== null ? jdToLocal(ssC, input.tzOffsetHours).time : null,
    sunriseDiffSec: srU !== null && srC !== null ? Math.round((srC - srU) * 86400) : null,
    ishtakalaDanda,
    ishtakalaPala,
    ishtakalaVipala,
    tithi: {
      index: tIdx,
      nameEn: TITHI_NAMES[tIdx].en,
      nameOr: TITHI_NAMES[tIdx].or,
      paksha: tIdx < 15 ? 'shukla' : 'krishna',
      startDate: jdToLocal(tStart, input.tzOffsetHours).date,
      startTime: jdToLocal(tStart, input.tzOffsetHours).time,
      endDate: jdToLocal(tEnd, input.tzOffsetHours).date,
      endTime: jdToLocal(tEnd, input.tzOffsetHours).time,
    },
    nakshatra: {
      index: nIdx,
      nameEn: '',
      nameOr: '',
      startDate: jdToLocal(nStart, input.tzOffsetHours).date,
      startTime: jdToLocal(nStart, input.tzOffsetHours).time,
      endDate: jdToLocal(nEnd, input.tzOffsetHours).date,
      endTime: jdToLocal(nEnd, input.tzOffsetHours).time,
    },
    yoga: {
      index: yIdx,
      nameEn: NITYA_YOGA_NAMES[yIdx].en,
      nameOr: NITYA_YOGA_NAMES[yIdx].or,
      startDate: jdToLocal(yStart, input.tzOffsetHours).date,
      startTime: jdToLocal(yStart, input.tzOffsetHours).time,
      endDate: jdToLocal(yEnd, input.tzOffsetHours).date,
      endTime: jdToLocal(yEnd, input.tzOffsetHours).time,
    },
    karana: {
      index: kIdx,
      nameEn: KARANA_NAMES_11[kIdx].en,
      nameOr: KARANA_NAMES_11[kIdx].or,
      startDate: jdToLocal(kStart, input.tzOffsetHours).date,
      startTime: jdToLocal(kStart, input.tzOffsetHours).time,
      endDate: jdToLocal(kEnd, input.tzOffsetHours).date,
      endTime: jdToLocal(kEnd, input.tzOffsetHours).time,
    },
    muhurtas,
    horaLordAtBirth,
    avakahada,
    ghataka,
    topoMoon: {
      geoMoonLon,
      topoMoonLon,
      diffArcmin,
      geoNakshatra: gNak,
      geoPada: gPada,
      topoNakshatra: tNak,
      topoPada: tPada,
      nakshatraChanged: gNak !== tNak,
      padaChanged: gPada !== tPada || gNak !== tNak,
      dashaBalanceShiftDays,
    },
  };
}
