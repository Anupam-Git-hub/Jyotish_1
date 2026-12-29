/**
 * Exact Ashtakoota (36 Guna) & Dashakoota Compatibility Matching Engine
 * with classical Nadi, Bhakoot, and Gana Dosha cancellations +
 * Dual-chart Mangalika comparison reusing `evaluateVedicYogas`.
 */

import type { ChartResponse } from './astronomy.ts';
import { NAK_GANA, NAK_NADI, NAK_RAJJU, NAK_YONI } from './extendedPanchanga.ts';
import { evaluateVedicYogas, SIGN_LORDS, type ClassicalGrahaId, type MangalikaReport } from './yogas.ts';

export interface KootaScore {
  id: 'varna' | 'vashya' | 'tara' | 'yoni' | 'maitri' | 'gana' | 'bhakoot' | 'nadi';
  nameEn: string;
  nameOr: string;
  brideVal: string;
  groomVal: string;
  score: number;
  maxScore: number;
  dosha: boolean;
  cancelled: boolean;
  noteEn: string;
  noteOr: string;
}

export interface ExtraKootaCheck {
  id: 'rajju' | 'vedha' | 'mahendra' | 'streeDeergha';
  nameEn: string;
  nameOr: string;
  favorable: boolean;
  detailEn: string;
  detailOr: string;
}

export interface MatchingReport {
  totalScore: number;
  maxScore: number;
  verdict: 'excellent' | 'good' | 'average' | 'caution';
  kootas: KootaScore[];
  extras: ExtraKootaCheck[];
  brideMangalika: MangalikaReport;
  groomMangalika: MangalikaReport;
  mangalikaCompatible: boolean;
  mangalikaNoteEn: string;
  mangalikaNoteOr: string;
}

// Varna rank: 0=Shudra, 1=Vaishya, 2=Kshatriya, 3=Brahmin
function varnaRank(rashi: number): { rank: number; en: string; or: string } {
  const m = rashi % 4;
  if (m === 3) return { rank: 3, en: 'Brahmin', or: 'ବ୍ରାହ୍ମଣ' };
  if (m === 0) return { rank: 2, en: 'Kshatriya', or: 'କ୍ଷତ୍ରିୟ' };
  if (m === 1) return { rank: 1, en: 'Vaishya', or: 'ବୈଶ୍ୟ' };
  return { rank: 0, en: 'Shudra', or: 'ଶୂଦ୍ର' };
}

// Vashya group: 0=Chatushpada, 1=Manava, 2=Jalachara, 3=Vanchara, 4=Keeta
function vashyaGroup(rashi: number, deg: number): number {
  if (rashi === 0 || rashi === 1 || (rashi === 8 && deg >= 15) || (rashi === 9 && deg < 15)) return 0;
  if (rashi === 2 || rashi === 5 || rashi === 6 || (rashi === 8 && deg < 15) || rashi === 10) return 1;
  if (rashi === 3 || rashi === 11 || (rashi === 9 && deg >= 15)) return 2;
  if (rashi === 4) return 3;
  return 4;
}

const VASHYA_NAMES = [
  { en: 'Chatushpada', or: 'ଚତୁଷ୍ପଦ' },
  { en: 'Manava', or: 'ନର' },
  { en: 'Jalachara', or: 'ଜଳଚର' },
  { en: 'Vanchara', or: 'ବନଚର' },
  { en: 'Keeta', or: 'କୀଟ' },
];

// Classical 5x5 Vashya score matrix (0..2)
const VASHYA_MATRIX: ReadonlyArray<ReadonlyArray<number>> = [
  [2, 1, 1, 0, 1],
  [1, 2, 1, 0, 1],
  [1, 1, 2, 1, 1],
  [0, 0, 1, 2, 0],
  [1, 1, 1, 0, 2],
];

// Yoni enmity pairs (score = 0): Horse-Buffalo(0-8), Elephant-Lion(1-13), Sheep-Monkey(2-11),
// Serpent-Mongoose(3-12), Dog-Deer(4-10), Cat-Rat(5-6), Cow-Tiger(7-9)
const YONI_ENEMIES: ReadonlyArray<[number, number]> = [
  [0, 8], [1, 13], [2, 11], [3, 12], [4, 10], [5, 6], [7, 9],
];

function yoniScore(a: number, b: number): number {
  if (a === b) return 4;
  for (const [x, y] of YONI_ENEMIES) {
    if ((a === x && b === y) || (a === y && b === x)) return 0;
  }
  // Friendly/neutral classical split
  if (Math.abs(a - b) % 2 === 1) return 2;
  return 3;
}

// Natural friendship for Graha Maitri
const NAT_FRIENDS: Record<ClassicalGrahaId, ReadonlyArray<ClassicalGrahaId>> = {
  sun: ['moon', 'mars', 'jupiter'],
  moon: ['sun', 'mercury'],
  mars: ['sun', 'moon', 'jupiter'],
  mercury: ['sun', 'venus'],
  jupiter: ['sun', 'moon', 'mars'],
  venus: ['mercury', 'saturn'],
  saturn: ['mercury', 'venus'],
};
const NAT_ENEMIES: Record<ClassicalGrahaId, ReadonlyArray<ClassicalGrahaId>> = {
  sun: ['venus', 'saturn'],
  moon: [],
  mars: ['mercury'],
  mercury: ['moon'],
  jupiter: ['mercury', 'venus'],
  venus: ['sun', 'moon'],
  saturn: ['sun', 'moon', 'mars'],
};

function maitriRel(a: ClassicalGrahaId, b: ClassicalGrahaId): number {
  if (a === b) return 1;
  if (NAT_FRIENDS[a].includes(b)) return 1;
  if (NAT_ENEMIES[a].includes(b)) return -1;
  return 0;
}

function grahaMaitriScore(a: ClassicalGrahaId, b: ClassicalGrahaId): number {
  if (a === b) return 5;
  const r1 = maitriRel(a, b);
  const r2 = maitriRel(b, a);
  if (r1 === 1 && r2 === 1) return 5;
  if ((r1 === 1 && r2 === 0) || (r1 === 0 && r2 === 1)) return 4;
  if (r1 === 0 && r2 === 0) return 3;
  if ((r1 === 1 && r2 === -1) || (r1 === -1 && r2 === 1)) return 1;
  if ((r1 === 0 && r2 === -1) || (r1 === -1 && r2 === 0)) return 0.5;
  return 0;
}

// Classical Nakshatra Vedha pairs (0-indexed)
const NAK_VEDHA_PAIRS: ReadonlyArray<[number, number]> = [
  [0, 17], [1, 16], [2, 15], [3, 14], [4, 22], [5, 21],
  [6, 20], [7, 19], [8, 18], [9, 26], [10, 25], [11, 24], [12, 23],
];

export function computeKundaliMatch(
  brideChart: ChartResponse,
  groomChart: ChartResponse
): MatchingReport {
  const bMoon = brideChart.bodies.find((b) => b.id === 'moon')!;
  const gMoon = groomChart.bodies.find((b) => b.id === 'moon')!;
  const bR = bMoon.rashiIndex;
  const gR = gMoon.rashiIndex;
  const bN = bMoon.nakshatraIndex;
  const gN = gMoon.nakshatraIndex;
  const bP = bMoon.pada;
  const gP = gMoon.pada;

  const bLord = SIGN_LORDS[bR];
  const gLord = SIGN_LORDS[gR];

  // 1. Varna (1)
  const bV = varnaRank(bR);
  const gV = varnaRank(gR);
  const varnaPts = gV.rank >= bV.rank ? 1 : 0;

  // 2. Vashya (2)
  const bVg = vashyaGroup(bR, bMoon.degInSign);
  const gVg = vashyaGroup(gR, gMoon.degInSign);
  const vashyaPts = VASHYA_MATRIX[gVg][bVg];

  // 3. Tara (3) — auspicious if remainder mod 9 is NOT 3, 5, 7
  const t1 = ((gN - bN + 27) % 27) % 9 + 1;
  const t2 = ((bN - gN + 27) % 27) % 9 + 1;
  const t1Ok = ![3, 5, 7].includes(t1);
  const t2Ok = ![3, 5, 7].includes(t2);
  const taraPts = t1Ok && t2Ok ? 3 : t1Ok || t2Ok ? 1.5 : 0;

  // 4. Yoni (4)
  const bYo = NAK_YONI[bN];
  const gYo = NAK_YONI[gN];
  const yoniPts = yoniScore(bYo.animal, gYo.animal);

  // 5. Graha Maitri (5)
  const maitriPts = grahaMaitriScore(bLord, gLord);

  // 6. Gana (6)
  const bGa = NAK_GANA[bN];
  const gGa = NAK_GANA[gN];
  let ganaPts = 0;
  if (bGa === gGa) ganaPts = 6;
  else if (
    (gGa === 'Deva' && bGa === 'Manushya') ||
    (gGa === 'Manushya' && bGa === 'Deva')
  ) {
    ganaPts = gGa === 'Deva' ? 6 : 5;
  } else if (gGa === 'Rakshasa' && bGa === 'Deva') ganaPts = 1;
  else ganaPts = 0;
  const ganaDosha = ganaPts === 0;
  const ganaCancelled = ganaDosha && maitriPts >= 4;

  // 7. Bhakoot (7) — favorable pairs: 1/1, 1/7, 3/11, 4/10; dosha: 2/12, 5/9, 6/8
  const rDist = ((gR - bR + 12) % 12) + 1; // 1..12
  const isBhakootDosha = [2, 12, 5, 9, 6, 8].includes(rDist);
  const bhakootPts = isBhakootDosha ? 0 : 7;
  // Classical Bhakoot cancellation: same sign lord or mutually friendly sign lords (maitriPts >= 4)
  const bhakootCancelled = isBhakootDosha && (bLord === gLord || maitriPts >= 4);

  // 8. Nadi (8) — same Nadi = 0 (Dosha), unless different Rashi/Nakshatra/Pada cancellation
  const bNa = NAK_NADI[bN];
  const gNa = NAK_NADI[gN];
  const nadiDosha = bNa === gNa;
  const nadiPts = nadiDosha ? 0 : 8;
  const nadiCancelled =
    nadiDosha && ((bR === gR && bN !== gN) || (bN === gN && bR !== gR) || (bN === gN && bP !== gP));

  const kootas: KootaScore[] = [
    {
      id: 'varna', nameEn: 'Varna', nameOr: 'ବର୍ଣ୍ଣ',
      brideVal: bV.en, groomVal: gV.en, score: varnaPts, maxScore: 1,
      dosha: false, cancelled: false,
      noteEn: varnaPts === 1 ? 'Compatible temperament.' : 'Reversed traditional rank (minor).',
      noteOr: varnaPts === 1 ? 'ଉତ୍ତମ ସାମଞ୍ଜସ୍ୟ।' : 'ସାଧାରଣ ଅନ୍ତର (ଗୌଣ)।',
    },
    {
      id: 'vashya', nameEn: 'Vashya', nameOr: 'ବଶ୍ୟ',
      brideVal: VASHYA_NAMES[bVg].en, groomVal: VASHYA_NAMES[gVg].en, score: vashyaPts, maxScore: 2,
      dosha: false, cancelled: false,
      noteEn: vashyaPts === 2 ? 'Strong mutual harmony.' : vashyaPts === 1 ? 'Moderate harmony.' : 'Differing temperament.',
      noteOr: vashyaPts === 2 ? 'ଉତ୍ତମ ଆକର୍ଷଣ।' : vashyaPts === 1 ? 'ମଧ୍ୟମ ସାମଞ୍ଜସ୍ୟ।' : 'ଭିନ୍ନ ପ୍ରକୃତି।',
    },
    {
      id: 'tara', nameEn: 'Tara', nameOr: 'ତାରା',
      brideVal: `T${t1}`, groomVal: `T${t2}`, score: taraPts, maxScore: 3,
      dosha: taraPts === 0, cancelled: false,
      noteEn: taraPts === 3 ? 'Both Tara counts auspicious.' : taraPts === 1.5 ? 'One Tara favorable.' : 'Challenging Tara pair.',
      noteOr: taraPts === 3 ? 'ଉଭୟ ତାରା ଶୁଭ।' : taraPts === 1.5 ? 'ଗୋଟିଏ ତାରା ଶୁଭ।' : 'ତାରା ଦୋଷ।',
    },
    {
      id: 'yoni', nameEn: 'Yoni', nameOr: 'ଯୋନି',
      brideVal: bYo.en, groomVal: gYo.en, score: yoniPts, maxScore: 4,
      dosha: yoniPts === 0, cancelled: false,
      noteEn: yoniPts === 4 ? 'Same Yoni — strong bond.' : yoniPts === 0 ? 'Inimical Yoni pair.' : 'Compatible Yoni.',
      noteOr: yoniPts === 4 ? 'ସମାନ ଯୋନି — ଶୁଭ।' : yoniPts === 0 ? 'ଶତ୍ରୁ ଯୋନି।' : 'ମଧ୍ୟମ/ଶୁଭ ଯୋନି।',
    },
    {
      id: 'maitri', nameEn: 'Graha Maitri', nameOr: 'ଗ୍ରହ ମୈତ୍ରୀ',
      brideVal: bLord, groomVal: gLord, score: maitriPts, maxScore: 5,
      dosha: maitriPts === 0, cancelled: false,
      noteEn: maitriPts >= 4 ? 'Friendly Rashi lords.' : maitriPts === 3 ? 'Neutral lords.' : 'Contrasting Rashi lords.',
      noteOr: maitriPts >= 4 ? 'ରାଶି ଅଧିପତି ମିତ୍ର।' : maitriPts === 3 ? 'ସମ ସମ୍ପର୍କ।' : 'ଶତ୍ରୁ ସମ୍ପର୍କ।',
    },
    {
      id: 'gana', nameEn: 'Gana', nameOr: 'ଗଣ',
      brideVal: bGa, groomVal: gGa, score: ganaPts, maxScore: 6,
      dosha: ganaDosha, cancelled: ganaCancelled,
      noteEn: !ganaDosha ? 'Gana harmonious.' : ganaCancelled ? 'Gana Dosha cancelled by Graha Maitri.' : 'Gana Dosha present.',
      noteOr: !ganaDosha ? 'ଗଣ ଶୁଭ।' : ganaCancelled ? 'ଗ୍ରହ ମୈତ୍ରୀ ହେତୁ ଗଣ ଦୋଷ ଖଣ୍ଡନ।' : 'ଗଣ ଦୋଷ ଅଛି।',
    },
    {
      id: 'bhakoot', nameEn: 'Bhakoot', nameOr: 'ଭକୂଟ',
      brideVal: `${rDist}/${((14 - rDist) % 12) || 12}`, groomVal: `${((14 - rDist) % 12) || 12}/${rDist}`,
      score: bhakootPts, maxScore: 7,
      dosha: isBhakootDosha, cancelled: bhakootCancelled,
      noteEn: !isBhakootDosha ? 'Auspicious sign axis.' : bhakootCancelled ? 'Bhakoot cancelled by friendly/same Rashi lord.' : 'Bhakoot Dosha (2/12, 5/9, or 6/8).',
      noteOr: !isBhakootDosha ? 'ଶୁଭ ରାଶି ସମ୍ପର୍କ।' : bhakootCancelled ? 'ମିତ୍ର/ସମାନ ରାଶିପତି ହେତୁ ଭକୂଟ ଖଣ୍ଡନ।' : 'ଭକୂଟ ଦୋଷ (୨/୧୨, ୫/୯ ବା ୬/୮)।',
    },
    {
      id: 'nadi', nameEn: 'Nadi', nameOr: 'ନାଡ଼ୀ',
      brideVal: bNa, groomVal: gNa, score: nadiPts, maxScore: 8,
      dosha: nadiDosha, cancelled: nadiCancelled,
      noteEn: !nadiDosha ? 'Different Nadi — highly auspicious.' : nadiCancelled ? 'Nadi Dosha mitigated (different Nakshatra/Rashi/Pada).' : 'Same Nadi Dosha.',
      noteOr: !nadiDosha ? 'ଭିନ୍ନ ନାଡ଼ୀ — ଅତ୍ୟନ୍ତ ଶୁଭ।' : nadiCancelled ? 'ଭିନ୍ନ ନକ୍ଷତ୍ର/ରାଶି/ପାଦ ହେତୁ ନାଡ଼ୀ ଦୋଷ ପରିହାର।' : 'ସମାନ ନାଡ଼ୀ ଦୋଷ।',
    },
  ];

  // Dashakoota highlights
  const bRajju = NAK_RAJJU[bN].en;
  const gRajju = NAK_RAJJU[gN].en;
  const sameRajju = bRajju === gRajju;
  const isVedha = NAK_VEDHA_PAIRS.some(([a, b]) => (bN === a && gN === b) || (bN === b && gN === a));
  const distBtoG = ((gN - bN + 27) % 27) + 1; // 1..27
  const mahendraOk = [4, 7, 10, 13, 16, 19, 22, 25].includes(distBtoG);
  const streeDeerghaOk = distBtoG >= 13;

  const extras: ExtraKootaCheck[] = [
    {
      id: 'rajju', nameEn: 'Rajju', nameOr: 'ରଜ୍ଜୁ', favorable: !sameRajju,
      detailEn: sameRajju ? `Same Rajju (${bRajju})` : `${bRajju} / ${gRajju}`,
      detailOr: sameRajju ? 'ସମାନ ରଜ୍ଜୁ' : 'ଭିନ୍ନ ରଜ୍ଜୁ — ଶୁଭ',
    },
    {
      id: 'vedha', nameEn: 'Vedha', nameOr: 'ବେଧ', favorable: !isVedha,
      detailEn: isVedha ? 'Incompatible Vedha Nakshatra pair' : 'No Nakshatra Vedha',
      detailOr: isVedha ? 'ନକ୍ଷତ୍ର ବେଧ ଅଛି' : 'ବେଧ ନାହିଁ — ଶୁଭ',
    },
    {
      id: 'mahendra', nameEn: 'Mahendra', nameOr: 'ମହେନ୍ଦ୍ର', favorable: mahendraOk,
      detailEn: mahendraOk ? `Count ${distBtoG} — supportive` : `Count ${distBtoG} — neutral`,
      detailOr: mahendraOk ? `ଗଣନା ${distBtoG} — ଶୁଭ` : `ଗଣନା ${distBtoG} — ସାଧାରଣ`,
    },
    {
      id: 'streeDeergha', nameEn: 'Stree Deergha', nameOr: 'ସ୍ତ୍ରୀ ଦୀର୍ଘ', favorable: streeDeerghaOk,
      detailEn: streeDeerghaOk ? `Distance ${distBtoG} ≥ 13 — favorable` : `Distance ${distBtoG} < 13`,
      detailOr: streeDeerghaOk ? `ଦୂରତା ${distBtoG} ≥ ୧୩ — ଶୁଭ` : `ଦୂରତା ${distBtoG} < ୧୩`,
    },
  ];

  // Reuse existing 3-point Mangalika Dosha engine!
  const brideMangalika = evaluateVedicYogas(brideChart, 'true').mangalika;
  const groomMangalika = evaluateVedicYogas(groomChart, 'true').mangalika;
  const bActive = brideMangalika.netStatus === 'active' || brideMangalika.netStatus === 'partial';
  const gActive = groomMangalika.netStatus === 'active' || groomMangalika.netStatus === 'partial';
  const mangalikaCompatible = bActive === gActive;

  const totalScore = kootas.reduce((acc, k) => acc + k.score, 0);
  const verdict: MatchingReport['verdict'] =
    totalScore >= 28 ? 'excellent' : totalScore >= 22 ? 'good' : totalScore >= 18 ? 'average' : 'caution';

  return {
    totalScore,
    maxScore: 36,
    verdict,
    kootas,
    extras,
    brideMangalika,
    groomMangalika,
    mangalikaCompatible,
    mangalikaNoteEn: mangalikaCompatible
      ? bActive
        ? 'Both charts carry Mangalika Dosha — mutually cancelled (Samadosha).'
        : 'Neither chart carries active Mangalika Dosha — harmonious.'
      : 'One chart has active Mangalika Dosha while the other does not — review cancellations carefully.',
    mangalikaNoteOr: mangalikaCompatible
      ? bActive
        ? 'ଉଭୟ କୁଣ୍ଡଳୀରେ ମାଙ୍ଗଳିକ ଦୋଷ — ପରସ୍ପର ଖଣ୍ଡନ (ସମଦୋଷ)।'
        : 'ଉଭୟ କୁଣ୍ଡଳୀ ମାଙ୍ଗଳିକ ଦୋଷମୁକ୍ତ — ଶୁଭ।'
      : 'ଗୋଟିଏ କୁଣ୍ଡଳୀରେ ସକ୍ରିୟ ମାଙ୍ଗଳିକ ଦୋଷ ଅଛି, ଅନ୍ୟଟିରେ ନାହିଁ — ପରିହାର ବିଚାର କରନ୍ତୁ।',
  };
}
