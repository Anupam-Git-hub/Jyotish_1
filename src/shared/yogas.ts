/**
 * Pure whole-sign Parashari Vedic Yoga & Dosha analyzer.
 * Zero browser-only or Node-only imports; runs deterministically on any ChartResponse.
 */
import {
  norm360,
  type BodyId,
  type BodyPosition,
  type ChartResponse,
  type NodeDisplayMode,
  type NodeKind,
} from './astronomy.ts';

export type ClassicalGrahaId =
  | 'sun'
  | 'moon'
  | 'mercury'
  | 'venus'
  | 'mars'
  | 'jupiter'
  | 'saturn';

export type YogaCategory =
  | 'major'
  | 'mahapurusha'
  | 'wealth'
  | 'luminary'
  | 'dosha';

export type YogaPolarity = 'auspicious' | 'mixed' | 'challenging';

export type YogaStatus = 'present' | 'partial' | 'cancelled' | 'absent';

export type MangalikaNetStatus = 'none' | 'cancelled' | 'partial' | 'active';

export type MangalikaCancellationId =
  | 'own_sign'
  | 'exalted'
  | 'house2_gem_vir'
  | 'house4_ari_sco'
  | 'house7_can_cap'
  | 'house8_sag_pis'
  | 'house12_tau_lib'
  | 'jupiter_conjunct'
  | 'jupiter_aspect'
  | 'leo_aquarius';

export interface MangalikaRefCheck {
  reference: 'lagna' | 'moon' | 'venus';
  marsHouse: number;
  marsRashiIndex: number;
  isDoshaHouse: boolean;
  cancellations: MangalikaCancellationId[];
  effectiveStatus: MangalikaNetStatus;
}

export interface MangalikaReport {
  netStatus: MangalikaNetStatus;
  fromLagna: MangalikaRefCheck;
  fromMoon: MangalikaRefCheck;
  fromVenus: MangalikaRefCheck;
  allCancellations: MangalikaCancellationId[];
  marsRashiIndex: number;
  jupiterAspectsMars: boolean;
  jupiterConjunctMars: boolean;
}

export interface YogaEvidenceText {
  or: string;
  en: string;
}

export interface YogaEvaluation {
  id: string;
  category: YogaCategory;
  polarity: YogaPolarity;
  status: YogaStatus;
  triggerBodies: BodyId[];
  evidence?: YogaEvidenceText;
  cancellation?: YogaEvidenceText;
  subLabel?: YogaEvidenceText;
  nodeKindUsed?: NodeKind;
}

export interface YogaAnalysisReport {
  nodeKindUsed: NodeKind;
  yogas: YogaEvaluation[];
  mangalika: MangalikaReport;
  counts: {
    total: number;
    presentAuspicious: number;
    partialAuspicious: number;
    mahapurushaPresent: number;
    activeDoshas: number;
    cancelledDoshas: number;
    totalPresentLike: number;
  };
}

/** Rashi index (0=Mesha .. 11=Meena) -> Classical sign lord */
export const SIGN_LORDS: ReadonlyArray<ClassicalGrahaId> = [
  'mars',    // 0 Mesha
  'venus',   // 1 Vrisha
  'mercury', // 2 Mithuna
  'moon',    // 3 Karkata
  'sun',     // 4 Simha
  'mercury', // 5 Kanya
  'venus',   // 6 Tula
  'mars',    // 7 Vrischika
  'jupiter', // 8 Dhanu
  'saturn',  // 9 Makara
  'saturn',  // 10 Kumbha
  'jupiter', // 11 Meena
];

export const EXALTATION_SIGN: Record<ClassicalGrahaId, number> = {
  sun: 0,     // Mesha
  moon: 1,    // Vrisha
  mars: 9,    // Makara
  mercury: 5, // Kanya
  jupiter: 3, // Karkata
  venus: 11,  // Meena
  saturn: 6,  // Tula
};

export const DEBILITATION_SIGN: Record<ClassicalGrahaId, number> = {
  sun: 6,
  moon: 7,
  mars: 3,
  mercury: 11,
  jupiter: 9,
  venus: 5,
  saturn: 0,
};

/** Own signs per classical graha */
export const OWN_SIGNS: Record<ClassicalGrahaId, ReadonlyArray<number>> = {
  sun: [4],
  moon: [3],
  mars: [0, 7],
  mercury: [2, 5],
  jupiter: [8, 11],
  venus: [1, 6],
  saturn: [9, 10],
};

/** Naisargika Mitra (natural friends) of Jupiter for Saraswati Yoga dignity check */
const JUPITER_FRIENDLY_SIGNS = new Set<number>([
  0, 7, // Mars (friend)
  3,    // Moon (friend)
  4,    // Sun (friend)
  8, 11, // Own signs
]);

const KENDRA_HOUSES = new Set([1, 4, 7, 10]);
const TRIKONA_HOUSES = new Set([1, 5, 9]);
const DUSTHANA_HOUSES = new Set([6, 8, 12]);
const WEALTH_HOUSES = new Set([1, 2, 5, 9, 11]);
const MANGALIKA_HOUSES = new Set([1, 2, 4, 7, 8, 12]);
const SARASWATI_HOUSES = new Set([1, 2, 4, 5, 7, 9, 10]);

const CLASSICAL_IDS: ReadonlyArray<ClassicalGrahaId> = [
  'sun',
  'moon',
  'mars',
  'mercury',
  'jupiter',
  'venus',
  'saturn',
];

const FLANK_ELIGIBLE_IDS: ReadonlyArray<ClassicalGrahaId> = [
  'mars',
  'mercury',
  'jupiter',
  'venus',
  'saturn',
];

const BODY_NAMES_OR: Record<BodyId, string> = {
  lagna: 'ଲଗ୍ନ',
  sun: 'ରବି',
  moon: 'ଚନ୍ଦ୍ର',
  mercury: 'ବୁଧ',
  venus: 'ଶୁକ୍ର',
  mars: 'ମଙ୍ଗଳ',
  jupiter: 'ଗୁରୁ',
  saturn: 'ଶନି',
  rahu_mean: 'ରାହୁ (ମଧ୍ୟମ)',
  ketu_mean: 'କେତୁ (ମଧ୍ୟମ)',
  rahu_true: 'ରାହୁ (ସ୍ପଷ୍ଟ)',
  ketu_true: 'କେତୁ (ସ୍ପଷ୍ଟ)',
};

const BODY_NAMES_EN: Record<BodyId, string> = {
  lagna: 'Lagna',
  sun: 'Sun',
  moon: 'Moon',
  mercury: 'Mercury',
  venus: 'Venus',
  mars: 'Mars',
  jupiter: 'Jupiter',
  saturn: 'Saturn',
  rahu_mean: 'Rahu (Mean)',
  ketu_mean: 'Ketu (Mean)',
  rahu_true: 'Rahu (True)',
  ketu_true: 'Ketu (True)',
};

const RASHI_NAMES_OR = [
  'ମେଷ', 'ବୃଷ', 'ମିଥୁନ', 'କର୍କଟ', 'ସିଂହ', 'କନ୍ୟା',
  'ତୁଳା', 'ବୃଶ୍ଚିକ', 'ଧନୁ', 'ମକର', 'କୁମ୍ଭ', 'ମୀନ',
];

const RASHI_NAMES_EN = [
  'Mesha (Aries)', 'Vrisha (Taurus)', 'Mithuna (Gemini)', 'Karkata (Cancer)',
  'Simha (Leo)', 'Kanya (Virgo)', 'Tula (Libra)', 'Vrischika (Scorpio)',
  'Dhanu (Sagittarius)', 'Makara (Capricorn)', 'Kumbha (Aquarius)', 'Meena (Pisces)',
];

function houseFrom(refRashi: number, targetRashi: number): number {
  return ((targetRashi - refRashi + 12) % 12) + 1;
}

function houseLord(lagnaRashi: number, houseNum: number): ClassicalGrahaId {
  const signIdx = (lagnaRashi + houseNum - 1) % 12;
  return SIGN_LORDS[signIdx];
}

function ownedHouses(lagnaRashi: number, graha: ClassicalGrahaId): number[] {
  const res: number[] = [];
  for (let h = 1; h <= 12; h++) {
    if (houseLord(lagnaRashi, h) === graha) res.push(h);
  }
  return res;
}

function isOwnSign(graha: ClassicalGrahaId, rashiIndex: number): boolean {
  return OWN_SIGNS[graha].includes(rashiIndex);
}

function isExalted(graha: ClassicalGrahaId, rashiIndex: number): boolean {
  return EXALTATION_SIGN[graha] === rashiIndex;
}

function grahaAspectsHouse(
  fromGraha: ClassicalGrahaId,
  fromRashi: number,
  targetRashi: number
): boolean {
  const dist = houseFrom(fromRashi, targetRashi);
  if (dist === 7) return true;
  if (fromGraha === 'mars' && (dist === 4 || dist === 8)) return true;
  if (fromGraha === 'jupiter' && (dist === 5 || dist === 9)) return true;
  if (fromGraha === 'saturn' && (dist === 3 || dist === 10)) return true;
  return false;
}

function mutualAspect(
  aId: ClassicalGrahaId,
  aRashi: number,
  bId: ClassicalGrahaId,
  bRashi: number
): boolean {
  return grahaAspectsHouse(aId, aRashi, bRashi) && grahaAspectsHouse(bId, bRashi, aRashi);
}

function hasParivartana(
  aId: ClassicalGrahaId,
  aRashi: number,
  bId: ClassicalGrahaId,
  bRashi: number
): boolean {
  return (
    aId !== bId &&
    aRashi !== bRashi &&
    SIGN_LORDS[aRashi] === bId &&
    SIGN_LORDS[bRashi] === aId
  );
}

function listBodyNames(ids: BodyId[], lang: 'or' | 'en'): string {
  const map = lang === 'or' ? BODY_NAMES_OR : BODY_NAMES_EN;
  return Array.from(new Set(ids)).map((id) => map[id]).join(', ');
}

function uniqueBodies(ids: BodyId[]): BodyId[] {
  return Array.from(new Set(ids));
}

function evaluateMangalika(
  map: Record<ClassicalGrahaId, BodyPosition>,
  lagnaRashi: number
): MangalikaReport {
  const mars = map.mars;
  const moon = map.moon;
  const venus = map.venus;
  const jupiter = map.jupiter;

  const jupiterConjunctMars = jupiter.rashiIndex === mars.rashiIndex;
  const jupiterAspectsMars = grahaAspectsHouse('jupiter', jupiter.rashiIndex, mars.rashiIndex);

  const checkRef = (reference: 'lagna' | 'moon' | 'venus', refRashi: number): MangalikaRefCheck => {
    const marsHouse = houseFrom(refRashi, mars.rashiIndex);
    const isDoshaHouse = MANGALIKA_HOUSES.has(marsHouse);
    const cancellations: MangalikaCancellationId[] = [];

    if (isDoshaHouse) {
      if (isOwnSign('mars', mars.rashiIndex)) cancellations.push('own_sign');
      if (isExalted('mars', mars.rashiIndex)) cancellations.push('exalted');
      if (marsHouse === 2 && (mars.rashiIndex === 2 || mars.rashiIndex === 5)) {
        cancellations.push('house2_gem_vir');
      }
      if (marsHouse === 4 && (mars.rashiIndex === 0 || mars.rashiIndex === 7)) {
        cancellations.push('house4_ari_sco');
      }
      if (marsHouse === 7 && (mars.rashiIndex === 3 || mars.rashiIndex === 9)) {
        cancellations.push('house7_can_cap');
      }
      if (marsHouse === 8 && (mars.rashiIndex === 8 || mars.rashiIndex === 11)) {
        cancellations.push('house8_sag_pis');
      }
      if (marsHouse === 12 && (mars.rashiIndex === 1 || mars.rashiIndex === 6)) {
        cancellations.push('house12_tau_lib');
      }
      if (jupiterConjunctMars) cancellations.push('jupiter_conjunct');
      if (jupiterAspectsMars) cancellations.push('jupiter_aspect');
      if (mars.rashiIndex === 4 || mars.rashiIndex === 10) cancellations.push('leo_aquarius');
    }

    let effectiveStatus: MangalikaNetStatus = 'none';
    if (isDoshaHouse) {
      const hasStrongCancellation = cancellations.some((c) => c !== 'leo_aquarius');
      effectiveStatus = hasStrongCancellation
        ? 'cancelled'
        : cancellations.length > 0
          ? 'partial'
          : 'active';
    }

    return {
      reference,
      marsHouse,
      marsRashiIndex: mars.rashiIndex,
      isDoshaHouse,
      cancellations,
      effectiveStatus,
    };
  };

  const fromLagna = checkRef('lagna', lagnaRashi);
  const fromMoon = checkRef('moon', moon.rashiIndex);
  const fromVenus = checkRef('venus', venus.rashiIndex);

  const allCancellations = Array.from(
    new Set([
      ...fromLagna.cancellations,
      ...fromMoon.cancellations,
      ...fromVenus.cancellations,
    ])
  );

  let netStatus: MangalikaNetStatus = 'none';
  const activeCount = [fromLagna, fromMoon, fromVenus].filter(
    (c) => c.effectiveStatus === 'active'
  ).length;
  const anyDosha = fromLagna.isDoshaHouse || fromMoon.isDoshaHouse || fromVenus.isDoshaHouse;

  if (!anyDosha) {
    netStatus = 'none';
  } else if (fromLagna.effectiveStatus === 'active' || activeCount >= 2) {
    netStatus = 'active';
  } else if (
    fromLagna.effectiveStatus === 'partial' ||
    fromMoon.effectiveStatus === 'active' ||
    fromVenus.effectiveStatus === 'active' ||
    fromMoon.effectiveStatus === 'partial' ||
    fromVenus.effectiveStatus === 'partial'
  ) {
    netStatus = 'partial';
  } else {
    netStatus = 'cancelled';
  }

  return {
    netStatus,
    fromLagna,
    fromMoon,
    fromVenus,
    allCancellations,
    marsRashiIndex: mars.rashiIndex,
    jupiterAspectsMars,
    jupiterConjunctMars,
  };
}

/**
 * Evaluates all 31 classical Vedic yogas & doshas from whole-sign positions.
 * Synchronizes node-dependent yogas with the user's selected node mode.
 */
export function evaluateVedicYogas(
  chart: ChartResponse,
  nodeMode: NodeDisplayMode
): YogaAnalysisReport {
  const nodeKindUsed: NodeKind = nodeMode === 'true' ? 'true' : 'mean';
  const lagnaRashi = chart.lagna.rashiIndex;

  const g = {} as Record<ClassicalGrahaId, BodyPosition>;
  for (const b of chart.bodies) {
    if (CLASSICAL_IDS.includes(b.id as ClassicalGrahaId)) {
      g[b.id as ClassicalGrahaId] = b;
    }
  }

  const rahu = chart.nodes
    ? nodeKindUsed === 'true'
      ? chart.nodes.true.rahu
      : chart.nodes.mean.rahu
    : null;
  const ketu = chart.nodes
    ? nodeKindUsed === 'true'
      ? chart.nodes.true.ketu
      : chart.nodes.mean.ketu
    : null;

  const yogas: YogaEvaluation[] = [];

  // -------------------------------------------------------------------------
  // A. MAJOR YOGAS & FORMATION RULES (6)
  // -------------------------------------------------------------------------

  // 1. Gajakesari Yoga: Jupiter in Kendra (1,4,7,10) from Moon
  const jupFromMoon = houseFrom(g.moon.rashiIndex, g.jupiter.rashiIndex);
  if (KENDRA_HOUSES.has(jupFromMoon)) {
    yogas.push({
      id: 'gajakesari',
      category: 'major',
      polarity: 'auspicious',
      status: 'present',
      triggerBodies: ['moon', 'jupiter'],
      evidence: {
        or: `ଚନ୍ଦ୍ର (${RASHI_NAMES_OR[g.moon.rashiIndex]}) ଠାରୁ ଗୁରୁ ${jupFromMoon}ମ ଭାବରେ (${RASHI_NAMES_OR[g.jupiter.rashiIndex]})`,
        en: `Jupiter in ${jupFromMoon}th from Moon (${RASHI_NAMES_EN[g.moon.rashiIndex]} → ${RASHI_NAMES_EN[g.jupiter.rashiIndex]})`,
      },
    });
  } else {
    yogas.push({
      id: 'gajakesari',
      category: 'major',
      polarity: 'auspicious',
      status: 'absent',
      triggerBodies: ['moon', 'jupiter'],
      evidence: {
        or: `ଚନ୍ଦ୍ର ଠାରୁ ଗୁରୁ ${jupFromMoon}ମ ଭାବରେ (କେନ୍ଦ୍ର ୧/୪/୭/୧୦ ନୁହେଁ)`,
        en: `Jupiter is in ${jupFromMoon}th from Moon (not Kendra 1/4/7/10)`,
      },
    });
  }

  // 2. Adhi Yoga: Natural benefics (Jupiter, Venus, Mercury) in 6, 7, 8 from Moon
  const adhiBenefics: ClassicalGrahaId[] = ['jupiter', 'venus', 'mercury'];
  const adhiMatches = adhiBenefics.filter((id) => {
    const h = houseFrom(g.moon.rashiIndex, g[id].rashiIndex);
    return h === 6 || h === 7 || h === 8;
  });
  yogas.push({
    id: 'adhi',
    category: 'major',
    polarity: 'auspicious',
    status:
      adhiMatches.length === 3
        ? 'present'
        : adhiMatches.length === 2
          ? 'partial'
          : 'absent',
    triggerBodies: uniqueBodies(['moon', ...adhiMatches]),
    evidence:
      adhiMatches.length > 0
        ? {
            or: `ଚନ୍ଦ୍ର ଠାରୁ ୬/୭/୮ ଭାବରେ: ${adhiMatches
              .map((id) => `${BODY_NAMES_OR[id]} (${houseFrom(g.moon.rashiIndex, g[id].rashiIndex)}ମ)`)
              .join(', ')}`,
            en: `In 6/7/8 from Moon: ${adhiMatches
              .map((id) => `${BODY_NAMES_EN[id]} (${houseFrom(g.moon.rashiIndex, g[id].rashiIndex)}th)`)
              .join(', ')}`,
          }
        : {
            or: 'ଚନ୍ଦ୍ର ଠାରୁ ୬/୭/୮ ଭାବରେ କୌଣସି ଶୁଭଗ୍ରହ (ଗୁରୁ, ଶୁକ୍ର, ବୁଧ) ନାହାଁନ୍ତି',
            en: 'No natural benefics (Jupiter, Venus, Mercury) in 6/7/8 from Moon',
          },
  });

  // 3. Dharma-Karmadhipati Raja Yoga (9th & 10th lords)
  const lord9 = houseLord(lagnaRashi, 9);
  const lord10 = houseLord(lagnaRashi, 10);
  const dkSame = lord9 === lord10;
  const dkConjunct = g[lord9].rashiIndex === g[lord10].rashiIndex;
  const dkExchange = hasParivartana(lord9, g[lord9].rashiIndex, lord10, g[lord10].rashiIndex);
  const dkAspect = mutualAspect(lord9, g[lord9].rashiIndex, lord10, g[lord10].rashiIndex);
  if (dkSame) {
    yogas.push({
      id: 'dharma_karma',
      category: 'major',
      polarity: 'auspicious',
      status: 'present',
      triggerBodies: [lord9, 'lagna'],
      subLabel: { or: 'ଯୋଗକାରକ', en: 'Yogakaraka' },
      evidence: {
        or: `୯ମ ଓ ୧୦ମ ଅଧିପତି ଏକା ଗ୍ରହ ${BODY_NAMES_OR[lord9]} (${g[lord9].houseFromLagna}ମ ଭାବ)`,
        en: `${BODY_NAMES_EN[lord9]} rules both 9th & 10th (placed in ${g[lord9].houseFromLagna}th house)`,
      },
    });
  } else if (dkConjunct || dkExchange || dkAspect) {
    const modeOr = dkConjunct ? 'ଯୁତି' : dkExchange ? 'ରାଶି ପରିବର୍ତ୍ତନ' : 'ପରସ୍ପର ଦୃଷ୍ଟି';
    const modeEn = dkConjunct ? 'conjunction' : dkExchange ? 'sign exchange' : 'mutual aspect';
    yogas.push({
      id: 'dharma_karma',
      category: 'major',
      polarity: 'auspicious',
      status: 'present',
      triggerBodies: uniqueBodies([lord9, lord10]),
      evidence: {
        or: `୯ମ ପତି ${BODY_NAMES_OR[lord9]} ଓ ୧୦ମ ପତି ${BODY_NAMES_OR[lord10]} ଙ୍କ ${modeOr}`,
        en: `9th lord ${BODY_NAMES_EN[lord9]} & 10th lord ${BODY_NAMES_EN[lord10]} in ${modeEn}`,
      },
    });
  } else {
    yogas.push({
      id: 'dharma_karma',
      category: 'major',
      polarity: 'auspicious',
      status: 'absent',
      triggerBodies: uniqueBodies([lord9, lord10]),
      evidence: {
        or: `୯ମ ପତି ${BODY_NAMES_OR[lord9]} (${g[lord9].houseFromLagna}ମ) ଓ ୧୦ମ ପତି ${BODY_NAMES_OR[lord10]} (${g[lord10].houseFromLagna}ମ) ମଧ୍ୟରେ ସମ୍ପର୍କ ନାହିଁ`,
        en: `9th lord ${BODY_NAMES_EN[lord9]} (${g[lord9].houseFromLagna}th) & 10th lord ${BODY_NAMES_EN[lord10]} (${g[lord10].houseFromLagna}th) unlinked`,
      },
    });
  }

  // 4. Kendra-Trikona Raja Yoga (distinct Kendra & Trikona lords linked)
  const ktLinksOr: string[] = [];
  const ktLinksEn: string[] = [];
  const ktBodies: BodyId[] = [];
  for (let i = 0; i < CLASSICAL_IDS.length; i++) {
    for (let j = i + 1; j < CLASSICAL_IDS.length; j++) {
      const a = CLASSICAL_IDS[i];
      const b = CLASSICAL_IDS[j];
      const aOwned = ownedHouses(lagnaRashi, a);
      const bOwned = ownedHouses(lagnaRashi, b);
      const aK = aOwned.some((h) => KENDRA_HOUSES.has(h));
      const aT = aOwned.some((h) => TRIKONA_HOUSES.has(h));
      const bK = bOwned.some((h) => KENDRA_HOUSES.has(h));
      const bT = bOwned.some((h) => TRIKONA_HOUSES.has(h));
      if (!((aK && bT) || (aT && bK))) continue;
      const conj = g[a].rashiIndex === g[b].rashiIndex;
      const exch = hasParivartana(a, g[a].rashiIndex, b, g[b].rashiIndex);
      if (conj || exch) {
        ktLinksOr.push(`${BODY_NAMES_OR[a]}–${BODY_NAMES_OR[b]} (${conj ? 'ଯୁତି' : 'ପରିବର୍ତ୍ତନ'})`);
        ktLinksEn.push(`${BODY_NAMES_EN[a]}–${BODY_NAMES_EN[b]} (${conj ? 'conj.' : 'exch.'})`);
        ktBodies.push(a, b);
      }
    }
  }
  yogas.push({
    id: 'kendra_trikona',
    category: 'major',
    polarity: 'auspicious',
    status: ktLinksEn.length > 0 ? 'present' : 'absent',
    triggerBodies: uniqueBodies(ktBodies),
    evidence:
      ktLinksEn.length > 0
        ? {
            or: ktLinksOr.slice(0, 3).join('; '),
            en: ktLinksEn.slice(0, 3).join('; '),
          }
        : {
            or: 'କୌଣସି କେନ୍ଦ୍ର ଓ ତ୍ରିକୋଣ ଅଧିପତିଙ୍କର ଯୁତି ବା ପରିବର୍ତ୍ତନ ନାହିଁ',
            en: 'No conjunction or sign exchange between distinct Kendra & Trikona lords',
          },
  });

  // 5. Vipareeta Raja Yoga (Harsha / Sarala / Vimala)
  const vryNamesOr: string[] = [];
  const vryNamesEn: string[] = [];
  const vryBodies: BodyId[] = [];
  const dusthanaChecks: Array<{ h: number; or: string; en: string }> = [
    { h: 6, or: 'ହର୍ଷ (୬ଷ୍ଠ ପତି)', en: 'Harsha (6th lord)' },
    { h: 8, or: 'ସରଳା (୮ମ ପତି)', en: 'Sarala (8th lord)' },
    { h: 12, or: 'ବିମଳା (୧୨ଶ ପତି)', en: 'Vimala (12th lord)' },
  ];
  for (const dc of dusthanaChecks) {
    const ld = houseLord(lagnaRashi, dc.h);
    const posH = g[ld].houseFromLagna;
    if (DUSTHANA_HOUSES.has(posH)) {
      vryNamesOr.push(`${dc.or} ${BODY_NAMES_OR[ld]} ${posH}ମ ଭାବରେ`);
      vryNamesEn.push(`${dc.en} ${BODY_NAMES_EN[ld]} in ${posH}th`);
      vryBodies.push(ld);
    }
  }
  yogas.push({
    id: 'vipareeta_raja',
    category: 'major',
    polarity: 'auspicious',
    status: vryNamesEn.length > 0 ? 'present' : 'absent',
    triggerBodies: uniqueBodies(vryBodies),
    evidence:
      vryNamesEn.length > 0
        ? { or: vryNamesOr.join('; '), en: vryNamesEn.join('; ') }
        : {
            or: '୬ଷ୍ଠ, ୮ମ ବା ୧୨ଶ ଅଧିପତି ଦୁଃସ୍ଥାନରେ (୬/୮/୧୨) ନାହାଁନ୍ତି',
            en: '6th, 8th, and 12th lords are not placed in dusthana houses (6/8/12)',
          },
  });

  // 6. Parivartana Yoga (Maha / Khala / Dainya)
  const pariOr: string[] = [];
  const pariEn: string[] = [];
  const pariBodies: BodyId[] = [];
  let hasMaha = false;
  let hasDainya = false;
  for (let i = 0; i < CLASSICAL_IDS.length; i++) {
    for (let j = i + 1; j < CLASSICAL_IDS.length; j++) {
      const a = CLASSICAL_IDS[i];
      const b = CLASSICAL_IDS[j];
      if (hasParivartana(a, g[a].rashiIndex, b, g[b].rashiIndex)) {
        const ha = g[a].houseFromLagna;
        const hb = g[b].houseFromLagna;
        const isDainya = DUSTHANA_HOUSES.has(ha) || DUSTHANA_HOUSES.has(hb);
        const isKhala = !isDainya && (ha === 3 || hb === 3);
        const kindOr = isDainya ? 'ଦୈନ୍ୟ' : isKhala ? 'ଖଳ' : 'ମହା';
        const kindEn = isDainya ? 'Dainya' : isKhala ? 'Khala' : 'Maha';
        if (isDainya) hasDainya = true;
        else if (!isKhala) hasMaha = true;
        pariOr.push(`${kindOr}: ${BODY_NAMES_OR[a]} (${ha}ମ) ⇄ ${BODY_NAMES_OR[b]} (${hb}ମ)`);
        pariEn.push(`${kindEn}: ${BODY_NAMES_EN[a]} (${ha}th) ⇄ ${BODY_NAMES_EN[b]} (${hb}th)`);
        pariBodies.push(a, b);
      }
    }
  }
  yogas.push({
    id: 'parivartana',
    category: 'major',
    polarity: hasMaha ? 'auspicious' : hasDainya ? 'mixed' : 'auspicious',
    status: pariEn.length > 0 ? 'present' : 'absent',
    triggerBodies: uniqueBodies(pariBodies),
    evidence:
      pariEn.length > 0
        ? { or: pariOr.join('; '), en: pariEn.join('; ') }
        : {
            or: 'କୌଣସି ଦୁଇ ଗ୍ରହ ମଧ୍ୟରେ ପରସ୍ପର ରାଶି ପରିବର୍ତ୍ତନ ନାହିଁ',
            en: 'No two classical planets occupy each other’s ruled signs',
          },
  });

  // -------------------------------------------------------------------------
  // B. PANCHA MAHAPURUSHA YOGAS (5)
  // -------------------------------------------------------------------------
  const mahapurushaSpecs: Array<{ id: string; graha: ClassicalGrahaId }> = [
    { id: 'ruchaka', graha: 'mars' },
    { id: 'bhadra', graha: 'mercury' },
    { id: 'hamsa', graha: 'jupiter' },
    { id: 'malavya', graha: 'venus' },
    { id: 'shasha', graha: 'saturn' },
  ];
  for (const mp of mahapurushaSpecs) {
    const body = g[mp.graha];
    const inKendra = KENDRA_HOUSES.has(body.houseFromLagna);
    const exalted = isExalted(mp.graha, body.rashiIndex);
    const own = isOwnSign(mp.graha, body.rashiIndex);
    const dignityOk = exalted || own;
    const isFormed = inKendra && dignityOk;
    yogas.push({
      id: mp.id,
      category: 'mahapurusha',
      polarity: 'auspicious',
      status: isFormed ? 'present' : 'absent',
      triggerBodies: isFormed ? [mp.graha, 'lagna'] : [mp.graha],
      evidence: isFormed
        ? {
            or: `${BODY_NAMES_OR[mp.graha]} ${exalted ? 'ଉଚ୍ଚସ୍ଥ' : 'ସ୍ୱଗୃହୀ'} (${RASHI_NAMES_OR[body.rashiIndex]}) ଓ କେନ୍ଦ୍ର ${body.houseFromLagna}ମ ଭାବରେ`,
            en: `${BODY_NAMES_EN[mp.graha]} ${exalted ? 'exalted' : 'own sign'} in ${RASHI_NAMES_EN[body.rashiIndex]}, Kendra ${body.houseFromLagna}th house`,
          }
        : {
            or: `${BODY_NAMES_OR[mp.graha]} ${body.houseFromLagna}ମ ଭାବରେ (${RASHI_NAMES_OR[body.rashiIndex]}) — ${!inKendra ? 'କେନ୍ଦ୍ର ନୁହେଁ' : 'ସ୍ୱଗୃହ/ଉଚ୍ଚ ନୁହେଁ'}`,
            en: `${BODY_NAMES_EN[mp.graha]} in ${body.houseFromLagna}th (${RASHI_NAMES_EN[body.rashiIndex]}) — ${!inKendra ? 'not Kendra' : 'not own/exalted'}`,
          },
    });
  }

  // -------------------------------------------------------------------------
  // C. WEALTH & INTELLECT YOGAS (6)
  // -------------------------------------------------------------------------

  // 12. Budhaditya Yoga (Sun + Mercury same sign)
  const budhaFormed = g.sun.rashiIndex === g.mercury.rashiIndex;
  yogas.push({
    id: 'budhaditya',
    category: 'wealth',
    polarity: 'auspicious',
    status: budhaFormed ? 'present' : 'absent',
    triggerBodies: ['sun', 'mercury'],
    evidence: budhaFormed
      ? {
          or: `ରବି ଓ ବୁଧ ଏକା ରାଶି ${RASHI_NAMES_OR[g.sun.rashiIndex]} (${g.sun.houseFromLagna}ମ ଭାବ) ରେ ଯୁତ`,
          en: `Sun & Mercury conjunct in ${RASHI_NAMES_EN[g.sun.rashiIndex]} (${g.sun.houseFromLagna}th house)`,
        }
      : {
          or: `ରବି (${RASHI_NAMES_OR[g.sun.rashiIndex]}) ଓ ବୁଧ (${RASHI_NAMES_OR[g.mercury.rashiIndex]}) ଭିନ୍ନ ରାଶିରେ`,
          en: `Sun (${RASHI_NAMES_EN[g.sun.rashiIndex]}) & Mercury (${RASHI_NAMES_EN[g.mercury.rashiIndex]}) in different signs`,
        },
  });

  // 13. Chandra-Mangala Yoga (Moon + Mars conjunct; partial on mutual 7th aspect)
  const cmConj = g.moon.rashiIndex === g.mars.rashiIndex;
  const cmAspect = !cmConj && houseFrom(g.moon.rashiIndex, g.mars.rashiIndex) === 7;
  yogas.push({
    id: 'chandra_mangala',
    category: 'wealth',
    polarity: 'auspicious',
    status: cmConj ? 'present' : cmAspect ? 'partial' : 'absent',
    triggerBodies: ['moon', 'mars'],
    evidence: cmConj
      ? {
          or: `ଚନ୍ଦ୍ର ଓ ମଙ୍ଗଳ ଏକା ରାଶି ${RASHI_NAMES_OR[g.moon.rashiIndex]} (${g.moon.houseFromLagna}ମ ଭାବ) ରେ ଯୁତ`,
          en: `Moon & Mars conjunct in ${RASHI_NAMES_EN[g.moon.rashiIndex]} (${g.moon.houseFromLagna}th house)`,
        }
      : cmAspect
        ? {
            or: `ଚନ୍ଦ୍ର (${g.moon.houseFromLagna}ମ) ଓ ମଙ୍ଗଳ (${g.mars.houseFromLagna}ମ) ସପ୍ତମ ସମଦୃଷ୍ଟିରେ`,
            en: `Moon (${g.moon.houseFromLagna}th) & Mars (${g.mars.houseFromLagna}th) in mutual 7th aspect`,
          }
        : {
            or: `ଚନ୍ଦ୍ର (${g.moon.houseFromLagna}ମ) ଓ ମଙ୍ଗଳ (${g.mars.houseFromLagna}ମ) ଯୁତ ବା ସପ୍ତମ ଦୃଷ୍ଟିରେ ନାହାଁନ୍ତି`,
            en: `Moon (${g.moon.houseFromLagna}th) & Mars (${g.mars.houseFromLagna}th) neither conjunct nor opposing`,
          },
  });

  // 14. Lakshmi Yoga (9th lord in own/exalted sign in Kendra/Trikona + Lagna lord strong)
  const lagnaLord = houseLord(lagnaRashi, 1);
  const l9Strong =
    (isOwnSign(lord9, g[lord9].rashiIndex) || isExalted(lord9, g[lord9].rashiIndex)) &&
    (KENDRA_HOUSES.has(g[lord9].houseFromLagna) || TRIKONA_HOUSES.has(g[lord9].houseFromLagna));
  const l1Strong =
    isOwnSign(lagnaLord, g[lagnaLord].rashiIndex) ||
    isExalted(lagnaLord, g[lagnaLord].rashiIndex) ||
    KENDRA_HOUSES.has(g[lagnaLord].houseFromLagna) ||
    TRIKONA_HOUSES.has(g[lagnaLord].houseFromLagna);
  yogas.push({
    id: 'lakshmi',
    category: 'wealth',
    polarity: 'auspicious',
    status: l9Strong && l1Strong ? 'present' : l9Strong ? 'partial' : 'absent',
    triggerBodies: uniqueBodies([lagnaLord, lord9, 'lagna']),
    evidence: {
      or: `ଲଗ୍ନପତି ${BODY_NAMES_OR[lagnaLord]} (${g[lagnaLord].houseFromLagna}ମ), ୯ମ ପତି ${BODY_NAMES_OR[lord9]} (${RASHI_NAMES_OR[g[lord9].rashiIndex]}, ${g[lord9].houseFromLagna}ମ)`,
      en: `Lagna lord ${BODY_NAMES_EN[lagnaLord]} (${g[lagnaLord].houseFromLagna}th), 9th lord ${BODY_NAMES_EN[lord9]} (${RASHI_NAMES_EN[g[lord9].rashiIndex]}, ${g[lord9].houseFromLagna}th)`,
    },
  });

  // 15. Classic Dhana Yoga (lords of 1, 2, 5, 9, 11 linked)
  const dhanaOr: string[] = [];
  const dhanaEn: string[] = [];
  const dhanaBodies: BodyId[] = [];
  const seenPairs = new Set<string>();
  const wealthHousesArr = [2, 5, 9, 11, 1];
  for (let i = 0; i < wealthHousesArr.length; i++) {
    for (let j = i + 1; j < wealthHousesArr.length; j++) {
      const ha = wealthHousesArr[i];
      const hb = wealthHousesArr[j];
      const la = houseLord(lagnaRashi, ha);
      const lb = houseLord(lagnaRashi, hb);
      if (la === lb) continue;
      const key = [la, lb].sort().join('_');
      if (seenPairs.has(key)) continue;
      const conj = g[la].rashiIndex === g[lb].rashiIndex;
      const exch = hasParivartana(la, g[la].rashiIndex, lb, g[lb].rashiIndex);
      const asp = mutualAspect(la, g[la].rashiIndex, lb, g[lb].rashiIndex);
      if (conj || exch || asp) {
        seenPairs.add(key);
        const relOr = conj ? 'ଯୁତି' : exch ? 'ପରିବର୍ତ୍ତନ' : 'ଦୃଷ୍ଟି';
        const relEn = conj ? 'conj.' : exch ? 'exch.' : 'aspect';
        // Check strictly at least one of 2/11/5/9
        if (WEALTH_HOUSES.has(ha) && WEALTH_HOUSES.has(hb)) {
          dhanaOr.push(`${ha}ମ–${hb}ମ ପତି (${BODY_NAMES_OR[la]}–${BODY_NAMES_OR[lb]}, ${relOr})`);
          dhanaEn.push(`${ha}th–${hb}th lords (${BODY_NAMES_EN[la]}–${BODY_NAMES_EN[lb]}, ${relEn})`);
          dhanaBodies.push(la, lb);
        }
      }
    }
  }
  yogas.push({
    id: 'dhana',
    category: 'wealth',
    polarity: 'auspicious',
    status: dhanaEn.length > 0 ? 'present' : 'absent',
    triggerBodies: uniqueBodies(dhanaBodies),
    evidence:
      dhanaEn.length > 0
        ? { or: dhanaOr.slice(0, 3).join('; '), en: dhanaEn.slice(0, 3).join('; ') }
        : {
            or: 'ଧନ ଭାବ (୧, ୨, ୫, ୯, ୧୧) ର ଅଧିପତିଙ୍କ ମଧ୍ୟରେ ଯୁତି, ପରିବର୍ତ୍ତନ ବା ପରସ୍ପର ଦୃଷ୍ଟି ନାହିଁ',
            en: 'No conjunction, exchange, or mutual aspect among distinct 1/2/5/9/11 lords',
          },
  });

  // 16. Guru-Mangala Yoga (Jupiter + Mars conjunct; partial on mutual aspect)
  const gmConj = g.jupiter.rashiIndex === g.mars.rashiIndex;
  const gmAspect = !gmConj && mutualAspect('jupiter', g.jupiter.rashiIndex, 'mars', g.mars.rashiIndex);
  yogas.push({
    id: 'guru_mangala',
    category: 'wealth',
    polarity: 'auspicious',
    status: gmConj ? 'present' : gmAspect ? 'partial' : 'absent',
    triggerBodies: ['jupiter', 'mars'],
    evidence: gmConj
      ? {
          or: `ଗୁରୁ ଓ ମଙ୍ଗଳ ${RASHI_NAMES_OR[g.jupiter.rashiIndex]} (${g.jupiter.houseFromLagna}ମ ଭାବ) ରେ ଯୁତ`,
          en: `Jupiter & Mars conjunct in ${RASHI_NAMES_EN[g.jupiter.rashiIndex]} (${g.jupiter.houseFromLagna}th house)`,
        }
      : gmAspect
        ? {
            or: `ଗୁରୁ (${g.jupiter.houseFromLagna}ମ) ଓ ମଙ୍ଗଳ (${g.mars.houseFromLagna}ମ) ପରସ୍ପର ଦୃଷ୍ଟିରେ`,
            en: `Jupiter (${g.jupiter.houseFromLagna}th) & Mars (${g.mars.houseFromLagna}th) in mutual aspect`,
          }
        : {
            or: `ଗୁରୁ (${g.jupiter.houseFromLagna}ମ) ଓ ମଙ୍ଗଳ (${g.mars.houseFromLagna}ମ) ଯୁତ ବା ପରସ୍ପର ଦୃଷ୍ଟିରେ ନାହାଁନ୍ତି`,
            en: `Jupiter (${g.jupiter.houseFromLagna}th) & Mars (${g.mars.houseFromLagna}th) unlinked`,
          },
  });

  // 17. Saraswati Yoga (Jupiter, Venus, Mercury in 1/2/4/5/7/9/10 & Jupiter strong)
  const sarasPosOk =
    SARASWATI_HOUSES.has(g.jupiter.houseFromLagna) &&
    SARASWATI_HOUSES.has(g.venus.houseFromLagna) &&
    SARASWATI_HOUSES.has(g.mercury.houseFromLagna);
  const jupDignityOk =
    isExalted('jupiter', g.jupiter.rashiIndex) ||
    JUPITER_FRIENDLY_SIGNS.has(g.jupiter.rashiIndex);
  yogas.push({
    id: 'saraswati',
    category: 'wealth',
    polarity: 'auspicious',
    status: sarasPosOk && jupDignityOk ? 'present' : sarasPosOk ? 'partial' : 'absent',
    triggerBodies: ['jupiter', 'venus', 'mercury'],
    evidence: {
      or: `ଗୁରୁ ${g.jupiter.houseFromLagna}ମ (${RASHI_NAMES_OR[g.jupiter.rashiIndex]}), ଶୁକ୍ର ${g.venus.houseFromLagna}ମ, ବୁଧ ${g.mercury.houseFromLagna}ମ${!jupDignityOk ? ' — ଗୁରୁ ମିତ୍ର/ସ୍ୱ/ଉଚ୍ଚ ନୁହଁନ୍ତି' : ''}`,
      en: `Jupiter ${g.jupiter.houseFromLagna}th (${RASHI_NAMES_EN[g.jupiter.rashiIndex]}), Venus ${g.venus.houseFromLagna}th, Mercury ${g.mercury.houseFromLagna}th${!jupDignityOk ? ' — Jupiter not in own/exalted/friendly sign' : ''}`,
    },
  });

  // -------------------------------------------------------------------------
  // D. LUNAR & SOLAR YOGAS (6)
  // -------------------------------------------------------------------------
  const in2FromMoon = FLANK_ELIGIBLE_IDS.filter(
    (id) => houseFrom(g.moon.rashiIndex, g[id].rashiIndex) === 2
  );
  const in12FromMoon = FLANK_ELIGIBLE_IDS.filter(
    (id) => houseFrom(g.moon.rashiIndex, g[id].rashiIndex) === 12
  );
  const in2FromSun = FLANK_ELIGIBLE_IDS.filter(
    (id) => houseFrom(g.sun.rashiIndex, g[id].rashiIndex) === 2
  );
  const in12FromSun = FLANK_ELIGIBLE_IDS.filter(
    (id) => houseFrom(g.sun.rashiIndex, g[id].rashiIndex) === 12
  );

  // 18. Sunapha
  yogas.push({
    id: 'sunapha',
    category: 'luminary',
    polarity: 'auspicious',
    status: in2FromMoon.length > 0 ? 'present' : 'absent',
    triggerBodies: uniqueBodies(['moon', ...in2FromMoon]),
    evidence:
      in2FromMoon.length > 0
        ? {
            or: `ଚନ୍ଦ୍ର ଠାରୁ ୨ୟ ଭାବରେ: ${listBodyNames(in2FromMoon, 'or')}`,
            en: `2nd from Moon: ${listBodyNames(in2FromMoon, 'en')}`,
          }
        : {
            or: 'ଚନ୍ଦ୍ର ଠାରୁ ୨ୟ ଭାବ ଖାଲି (ରବି/ରାହୁ/କେତୁ ବ୍ୟତୀତ)',
            en: '2nd from Moon empty (excluding Sun/Rahu/Ketu)',
          },
  });

  // 19. Anapha
  yogas.push({
    id: 'anapha',
    category: 'luminary',
    polarity: 'auspicious',
    status: in12FromMoon.length > 0 ? 'present' : 'absent',
    triggerBodies: uniqueBodies(['moon', ...in12FromMoon]),
    evidence:
      in12FromMoon.length > 0
        ? {
            or: `ଚନ୍ଦ୍ର ଠାରୁ ୧୨ଶ ଭାବରେ: ${listBodyNames(in12FromMoon, 'or')}`,
            en: `12th from Moon: ${listBodyNames(in12FromMoon, 'en')}`,
          }
        : {
            or: 'ଚନ୍ଦ୍ର ଠାରୁ ୧୨ଶ ଭାବ ଖାଲି (ରବି/ରାହୁ/କେତୁ ବ୍ୟତୀତ)',
            en: '12th from Moon empty (excluding Sun/Rahu/Ketu)',
          },
  });

  // 20. Durudhara
  const durudharaOk = in2FromMoon.length > 0 && in12FromMoon.length > 0;
  yogas.push({
    id: 'durudhara',
    category: 'luminary',
    polarity: 'auspicious',
    status: durudharaOk ? 'present' : 'absent',
    triggerBodies: uniqueBodies(['moon', ...in2FromMoon, ...in12FromMoon]),
    evidence: durudharaOk
      ? {
          or: `୨ୟ: ${listBodyNames(in2FromMoon, 'or')} · ୧୨ଶ: ${listBodyNames(in12FromMoon, 'or')}`,
          en: `2nd: ${listBodyNames(in2FromMoon, 'en')} · 12th: ${listBodyNames(in12FromMoon, 'en')}`,
        }
      : {
          or: 'ଚନ୍ଦ୍ରଙ୍କ ଉଭୟ ୨ୟ ଓ ୧୨ଶ ଭାବରେ ଗ୍ରହ ନାହାଁନ୍ତି',
          en: 'Both 2nd and 12th from Moon are not occupied together',
        },
  });

  // 21. Vesi
  yogas.push({
    id: 'vesi',
    category: 'luminary',
    polarity: 'auspicious',
    status: in2FromSun.length > 0 ? 'present' : 'absent',
    triggerBodies: uniqueBodies(['sun', ...in2FromSun]),
    evidence:
      in2FromSun.length > 0
        ? {
            or: `ରବି ଠାରୁ ୨ୟ ଭାବରେ: ${listBodyNames(in2FromSun, 'or')}`,
            en: `2nd from Sun: ${listBodyNames(in2FromSun, 'en')}`,
          }
        : {
            or: 'ରବି ଠାରୁ ୨ୟ ଭାବ ଖାଲି (ଚନ୍ଦ୍ର/ରାହୁ/କେତୁ ବ୍ୟତୀତ)',
            en: '2nd from Sun empty (excluding Moon/Rahu/Ketu)',
          },
  });

  // 22. Voshi
  yogas.push({
    id: 'voshi',
    category: 'luminary',
    polarity: 'auspicious',
    status: in12FromSun.length > 0 ? 'present' : 'absent',
    triggerBodies: uniqueBodies(['sun', ...in12FromSun]),
    evidence:
      in12FromSun.length > 0
        ? {
            or: `ରବି ଠାରୁ ୧୨ଶ ଭାବରେ: ${listBodyNames(in12FromSun, 'or')}`,
            en: `12th from Sun: ${listBodyNames(in12FromSun, 'en')}`,
          }
        : {
            or: 'ରବି ଠାରୁ ୧୨ଶ ଭାବ ଖାଲି (ଚନ୍ଦ୍ର/ରାହୁ/କେତୁ ବ୍ୟତୀତ)',
            en: '12th from Sun empty (excluding Moon/Rahu/Ketu)',
          },
  });

  // 23. Ubhayachari
  const ubhayaOk = in2FromSun.length > 0 && in12FromSun.length > 0;
  yogas.push({
    id: 'ubhayachari',
    category: 'luminary',
    polarity: 'auspicious',
    status: ubhayaOk ? 'present' : 'absent',
    triggerBodies: uniqueBodies(['sun', ...in2FromSun, ...in12FromSun]),
    evidence: ubhayaOk
      ? {
          or: `୨ୟ: ${listBodyNames(in2FromSun, 'or')} · ୧୨ଶ: ${listBodyNames(in12FromSun, 'or')}`,
          en: `2nd: ${listBodyNames(in2FromSun, 'en')} · 12th: ${listBodyNames(in12FromSun, 'en')}`,
        }
      : {
          or: 'ରବିଙ୍କ ଉଭୟ ୨ୟ ଓ ୧୨ଶ ଭାବରେ ଗ୍ରହ ନାହାଁନ୍ତି',
          en: 'Both 2nd and 12th from Sun are not occupied together',
        },
  });

  // -------------------------------------------------------------------------
  // E. CHALLENGING YOGAS (DOSHAS / ARISHTA) & MANGALIKA DOSHA (8)
  // -------------------------------------------------------------------------

  // 24. Mangalika / Kuja Dosha (dedicated report + row record)
  const mangalika = evaluateMangalika(g, lagnaRashi);
  const mangalikaTriggers: BodyId[] = ['mars', 'lagna'];
  if (mangalika.fromMoon.isDoshaHouse) mangalikaTriggers.push('moon');
  if (mangalika.fromVenus.isDoshaHouse) mangalikaTriggers.push('venus');
  if (mangalika.jupiterConjunctMars || mangalika.jupiterAspectsMars) {
    mangalikaTriggers.push('jupiter');
  }
  yogas.push({
    id: 'mangalika',
    category: 'dosha',
    polarity: 'challenging',
    status:
      mangalika.netStatus === 'active'
        ? 'present'
        : mangalika.netStatus === 'partial'
          ? 'partial'
          : mangalika.netStatus === 'cancelled'
            ? 'cancelled'
            : 'absent',
    triggerBodies: uniqueBodies(mangalikaTriggers),
    evidence: {
      or: `ଲଗ୍ନରୁ ${mangalika.fromLagna.marsHouse}ମ · ଚନ୍ଦ୍ରରୁ ${mangalika.fromMoon.marsHouse}ମ · ଶୁକ୍ରରୁ ${mangalika.fromVenus.marsHouse}ମ (${RASHI_NAMES_OR[g.mars.rashiIndex]})`,
      en: `From Lagna: ${mangalika.fromLagna.marsHouse}th · Moon: ${mangalika.fromMoon.marsHouse}th · Venus: ${mangalika.fromVenus.marsHouse}th (${RASHI_NAMES_EN[g.mars.rashiIndex]})`,
    },
  });

  // 25. Kemadruma Yoga (+ Bhanga check)
  const kemRaw = in2FromMoon.length === 0 && in12FromMoon.length === 0;
  const kendraFromLagna = CLASSICAL_IDS.filter(
    (id) => id !== 'moon' && KENDRA_HOUSES.has(g[id].houseFromLagna)
  );
  const kendraFromMoon = CLASSICAL_IDS.filter(
    (id) => id !== 'moon' && KENDRA_HOUSES.has(houseFrom(g.moon.rashiIndex, g[id].rashiIndex))
  );
  const kemBhanga = kemRaw && (kendraFromLagna.length > 0 || kendraFromMoon.length > 0);
  yogas.push({
    id: 'kemadruma',
    category: 'dosha',
    polarity: 'challenging',
    status: kemRaw ? (kemBhanga ? 'cancelled' : 'present') : 'absent',
    triggerBodies: uniqueBodies(['moon', ...(kemBhanga ? [...kendraFromLagna, ...kendraFromMoon] : [])]),
    evidence: kemRaw
      ? {
          or: 'ଚନ୍ଦ୍ରଙ୍କ ୨ୟ ଓ ୧୨ଶ ଭାବ ଖାଲି (ରବି/ରାହୁ/କେତୁ ବ୍ୟତୀତ)',
          en: 'Both 2nd and 12th from Moon empty (excluding Sun/Rahu/Ketu)',
        }
      : {
          or: `ଚନ୍ଦ୍ରଙ୍କ ପାର୍ଶ୍ୱରେ ଗ୍ରହ ଅଛନ୍ତି (୨ୟ: ${in2FromMoon.length}, ୧୨ଶ: ${in12FromMoon.length})`,
          en: `Flanked by planets (2nd: ${in2FromMoon.length}, 12th: ${in12FromMoon.length})`,
        },
    cancellation: kemBhanga
      ? {
          or: `କେମଦ୍ରୁମ ଭଙ୍ଗ: ଲଗ୍ନ/ଚନ୍ଦ୍ର କେନ୍ଦ୍ରରେ ${listBodyNames(
            uniqueBodies([...kendraFromLagna, ...kendraFromMoon]).slice(0, 3),
            'or'
          )}`,
          en: `Kemadruma Bhanga: ${listBodyNames(
            uniqueBodies([...kendraFromLagna, ...kendraFromMoon]).slice(0, 3),
            'en'
          )} in Kendra from Lagna/Moon`,
        }
      : undefined,
  });

  // 26. Guru-Chandal Yoga (Jupiter conjunct active Rahu; partial with Ketu)
  const gcRahu = rahu !== null && g.jupiter.rashiIndex === rahu.rashiIndex;
  const gcKetu = !gcRahu && ketu !== null && g.jupiter.rashiIndex === ketu.rashiIndex;
  yogas.push({
    id: 'guru_chandal',
    category: 'dosha',
    polarity: 'challenging',
    status: gcRahu ? 'present' : gcKetu ? 'partial' : 'absent',
    nodeKindUsed,
    triggerBodies:
      gcRahu && rahu
        ? ['jupiter', rahu.id]
        : gcKetu && ketu
          ? ['jupiter', ketu.id]
          : rahu
            ? ['jupiter', rahu.id]
            : ['jupiter'],
    evidence:
      gcRahu && rahu
        ? {
            or: `ଗୁରୁ ଓ ${BODY_NAMES_OR[rahu.id]} ${RASHI_NAMES_OR[g.jupiter.rashiIndex]} (${g.jupiter.houseFromLagna}ମ ଭାବ) ରେ ଯୁତ`,
            en: `Jupiter & ${BODY_NAMES_EN[rahu.id]} conjunct in ${RASHI_NAMES_EN[g.jupiter.rashiIndex]} (${g.jupiter.houseFromLagna}th house)`,
          }
        : gcKetu && ketu
          ? {
              or: `ଗୁରୁ ଓ ${BODY_NAMES_OR[ketu.id]} ${RASHI_NAMES_OR[g.jupiter.rashiIndex]} (${g.jupiter.houseFromLagna}ମ ଭାବ) ରେ ଯୁତ`,
              en: `Jupiter & ${BODY_NAMES_EN[ketu.id]} conjunct in ${RASHI_NAMES_EN[g.jupiter.rashiIndex]} (${g.jupiter.houseFromLagna}th house)`,
            }
          : {
              or: `ଗୁରୁ (${RASHI_NAMES_OR[g.jupiter.rashiIndex]}) ରାହୁ/କେତୁ ଙ୍କ ସହ ଯୁତ ନୁହଁନ୍ତି`,
              en: `Jupiter (${RASHI_NAMES_EN[g.jupiter.rashiIndex]}) is not conjunct Rahu or Ketu`,
            },
  });

  // 27. Grahan Yoga (Sun or Moon conjunct active Rahu or Ketu)
  const grahanHitsOr: string[] = [];
  const grahanHitsEn: string[] = [];
  const grahanBodies: BodyId[] = [];
  if (rahu && ketu) {
    for (const lum of ['sun', 'moon'] as const) {
      if (g[lum].rashiIndex === rahu.rashiIndex) {
        grahanHitsOr.push(`${BODY_NAMES_OR[lum]}–${BODY_NAMES_OR[rahu.id]} (${g[lum].houseFromLagna}ମ)`);
        grahanHitsEn.push(`${BODY_NAMES_EN[lum]}–${BODY_NAMES_EN[rahu.id]} (${g[lum].houseFromLagna}th)`);
        grahanBodies.push(lum, rahu.id);
      } else if (g[lum].rashiIndex === ketu.rashiIndex) {
        grahanHitsOr.push(`${BODY_NAMES_OR[lum]}–${BODY_NAMES_OR[ketu.id]} (${g[lum].houseFromLagna}ମ)`);
        grahanHitsEn.push(`${BODY_NAMES_EN[lum]}–${BODY_NAMES_EN[ketu.id]} (${g[lum].houseFromLagna}th)`);
        grahanBodies.push(lum, ketu.id);
      }
    }
  }
  yogas.push({
    id: 'grahan',
    category: 'dosha',
    polarity: 'challenging',
    status: grahanHitsEn.length > 0 ? 'present' : 'absent',
    nodeKindUsed,
    triggerBodies: uniqueBodies(grahanBodies.length > 0 ? grahanBodies : ['sun', 'moon']),
    evidence:
      grahanHitsEn.length > 0
        ? { or: grahanHitsOr.join('; '), en: grahanHitsEn.join('; ') }
        : {
            or: 'ରବି ବା ଚନ୍ଦ୍ର ରାହୁ/କେତୁ ଙ୍କ ସହ ଏକା ରାଶିରେ ନାହାଁନ୍ତି',
            en: 'Neither Sun nor Moon is conjunct Rahu or Ketu',
          },
  });

  // 28. Vish Yoga (Saturn conjunct Moon)
  const vishFormed = g.saturn.rashiIndex === g.moon.rashiIndex;
  yogas.push({
    id: 'vish',
    category: 'dosha',
    polarity: 'challenging',
    status: vishFormed ? 'present' : 'absent',
    triggerBodies: ['saturn', 'moon'],
    evidence: vishFormed
      ? {
          or: `ଶନି ଓ ଚନ୍ଦ୍ର ${RASHI_NAMES_OR[g.moon.rashiIndex]} (${g.moon.houseFromLagna}ମ ଭାବ) ରେ ଯୁତ`,
          en: `Saturn & Moon conjunct in ${RASHI_NAMES_EN[g.moon.rashiIndex]} (${g.moon.houseFromLagna}th house)`,
        }
      : {
          or: `ଶନି (${RASHI_NAMES_OR[g.saturn.rashiIndex]}) ଓ ଚନ୍ଦ୍ର (${RASHI_NAMES_OR[g.moon.rashiIndex]}) ଭିନ୍ନ ରାଶିରେ`,
          en: `Saturn (${RASHI_NAMES_EN[g.saturn.rashiIndex]}) & Moon (${RASHI_NAMES_EN[g.moon.rashiIndex]}) in different signs`,
        },
  });

  // 29. Shakat Yoga (Moon in 6, 8, or 12 from Jupiter; cancelled if Moon in Kendra from Lagna)
  const moonFromJup = houseFrom(g.jupiter.rashiIndex, g.moon.rashiIndex);
  const shakatRaw = DUSTHANA_HOUSES.has(moonFromJup);
  const shakatCancelled = shakatRaw && KENDRA_HOUSES.has(g.moon.houseFromLagna);
  yogas.push({
    id: 'shakat',
    category: 'dosha',
    polarity: 'challenging',
    status: shakatRaw ? (shakatCancelled ? 'cancelled' : 'present') : 'absent',
    triggerBodies: shakatCancelled ? ['jupiter', 'moon', 'lagna'] : ['jupiter', 'moon'],
    evidence: {
      or: `ଗୁରୁ ଠାରୁ ଚନ୍ଦ୍ର ${moonFromJup}ମ ଭାବରେ (ଲଗ୍ନରୁ ${g.moon.houseFromLagna}ମ)`,
      en: `Moon is in ${moonFromJup}th from Jupiter (${g.moon.houseFromLagna}th from Lagna)`,
    },
    cancellation: shakatCancelled
      ? {
          or: `ଶକଟ ଭଙ୍ଗ: ଚନ୍ଦ୍ର ଲଗ୍ନରୁ କେନ୍ଦ୍ର (${g.moon.houseFromLagna}ମ ଭାବ) ରେ ଅଛନ୍ତି`,
          en: `Cancelled: Moon occupies a Kendra from Lagna (${g.moon.houseFromLagna}th house)`,
        }
      : undefined,
  });

  // 30. Angarak Yoga (Mars conjunct active Rahu or Ketu)
  const angRahu = rahu !== null && g.mars.rashiIndex === rahu.rashiIndex;
  const angKetu = !angRahu && ketu !== null && g.mars.rashiIndex === ketu.rashiIndex;
  yogas.push({
    id: 'angarak',
    category: 'dosha',
    polarity: 'challenging',
    status: angRahu ? 'present' : angKetu ? 'partial' : 'absent',
    nodeKindUsed,
    triggerBodies:
      angRahu && rahu
        ? ['mars', rahu.id]
        : angKetu && ketu
          ? ['mars', ketu.id]
          : rahu
            ? ['mars', rahu.id]
            : ['mars'],
    evidence:
      angRahu && rahu
        ? {
            or: `ମଙ୍ଗଳ ଓ ${BODY_NAMES_OR[rahu.id]} ${RASHI_NAMES_OR[g.mars.rashiIndex]} (${g.mars.houseFromLagna}ମ ଭାବ) ରେ ଯୁତ`,
            en: `Mars & ${BODY_NAMES_EN[rahu.id]} conjunct in ${RASHI_NAMES_EN[g.mars.rashiIndex]} (${g.mars.houseFromLagna}th house)`,
          }
        : angKetu && ketu
          ? {
              or: `ମଙ୍ଗଳ ଓ ${BODY_NAMES_OR[ketu.id]} ${RASHI_NAMES_OR[g.mars.rashiIndex]} (${g.mars.houseFromLagna}ମ ଭାବ) ରେ ଯୁତ`,
              en: `Mars & ${BODY_NAMES_EN[ketu.id]} conjunct in ${RASHI_NAMES_EN[g.mars.rashiIndex]} (${g.mars.houseFromLagna}th house)`,
            }
          : {
              or: `ମଙ୍ଗଳ (${RASHI_NAMES_OR[g.mars.rashiIndex]}) ରାହୁ/କେତୁ ଙ୍କ ସହ ଯୁତ ନୁହଁନ୍ତି`,
              en: `Mars (${RASHI_NAMES_EN[g.mars.rashiIndex]}) is not conjunct Rahu or Ketu`,
            },
  });

  // 31. Kaal Sarp Yoga (all 7 classical grahas hemmed on one side of active Rahu-Ketu axis)
  let ksStatus: YogaStatus = 'absent';
  let ksEvidence: YogaEvidenceText = {
    or: 'ରାହୁ-କେତୁ ଅକ୍ଷର ଉଭୟ ପାର୍ଶ୍ୱରେ ଗ୍ରହମାନେ ରହିଛନ୍ତି',
    en: 'Classical planets occupy both sides of the Rahu–Ketu axis',
  };
  let ksBodies: BodyId[] = rahu && ketu ? [rahu.id, ketu.id] : [];
  if (rahu && ketu) {
    const rLon = rahu.siderealLon;
    // Measure forward arc from Rahu to Ketu (~180°)
    const arcRahuToKetu = CLASSICAL_IDS.filter((id) => {
      const d = norm360(g[id].siderealLon - rLon);
      return d > 0 && d < 180;
    });
    const arcKetuToRahu = CLASSICAL_IDS.filter((id) => {
      const d = norm360(g[id].siderealLon - rLon);
      return d >= 180 || d === 0;
    });
    const allOneSide = arcRahuToKetu.length === 7 || arcKetuToRahu.length === 7;
    const partialOneSide = arcRahuToKetu.length === 6 || arcKetuToRahu.length === 6;

    if (allOneSide) {
      ksStatus = 'present';
      ksBodies = uniqueBodies([rahu.id, ketu.id, ...CLASSICAL_IDS]);
      ksEvidence =
        arcRahuToKetu.length === 7
          ? {
              or: `ସମସ୍ତ ୭ଟି ଗ୍ରହ ରାହୁ ଠାରୁ କେତୁ ମଧ୍ୟରେ (${RASHI_NAMES_OR[rahu.rashiIndex]}–${RASHI_NAMES_OR[ketu.rashiIndex]})`,
              en: `All 7 planets hemmed from Rahu to Ketu (${RASHI_NAMES_EN[rahu.rashiIndex]}–${RASHI_NAMES_EN[ketu.rashiIndex]})`,
            }
          : {
              or: `ସମସ୍ତ ୭ଟି ଗ୍ରହ କେତୁ ଠାରୁ ରାହୁ ମଧ୍ୟରେ (${RASHI_NAMES_OR[ketu.rashiIndex]}–${RASHI_NAMES_OR[rahu.rashiIndex]})`,
              en: `All 7 planets hemmed from Ketu to Rahu (${RASHI_NAMES_EN[ketu.rashiIndex]}–${RASHI_NAMES_EN[rahu.rashiIndex]})`,
            };
    } else if (partialOneSide) {
      const outlier = arcRahuToKetu.length === 1 ? arcRahuToKetu[0] : arcKetuToRahu[0];
      ksStatus = 'partial';
      ksBodies = uniqueBodies([rahu.id, ketu.id, outlier]);
      ksEvidence = {
        or: `୬ଟି ଗ୍ରହ ଏକ ପାର୍ଶ୍ୱରେ; କେବଳ ${BODY_NAMES_OR[outlier]} ବିପରୀତ ପାର୍ଶ୍ୱରେ`,
        en: `6 of 7 planets on one side; ${BODY_NAMES_EN[outlier]} breaks the full Yoga`,
      };
    } else {
      ksEvidence = {
        or: `ରାହୁ→କେତୁ ପାର୍ଶ୍ୱରେ ${arcRahuToKetu.length}ଟି · କେତୁ→ରାହୁ ପାର୍ଶ୍ୱରେ ${arcKetuToRahu.length}ଟି ଗ୍ରହ`,
        en: `${arcRahuToKetu.length} planets in Rahu→Ketu arc · ${arcKetuToRahu.length} in Ketu→Rahu arc`,
      };
    }
  }
  yogas.push({
    id: 'kaal_sarp',
    category: 'dosha',
    polarity: 'challenging',
    status: ksStatus,
    nodeKindUsed,
    triggerBodies: ksBodies,
    evidence: ksEvidence,
  });

  // Compute summary metrics
  const presentAuspicious = yogas.filter(
    (y) => y.polarity !== 'challenging' && y.status === 'present'
  ).length;
  const partialAuspicious = yogas.filter(
    (y) => y.polarity !== 'challenging' && y.status === 'partial'
  ).length;
  const mahapurushaPresent = yogas.filter(
    (y) => y.category === 'mahapurusha' && y.status === 'present'
  ).length;
  const activeDoshas = yogas.filter(
    (y) => y.category === 'dosha' && (y.status === 'present' || y.status === 'partial')
  ).length;
  const cancelledDoshas = yogas.filter(
    (y) => y.category === 'dosha' && y.status === 'cancelled'
  ).length;
  const totalPresentLike = yogas.filter((y) => y.status !== 'absent').length;

  return {
    nodeKindUsed,
    yogas,
    mangalika,
    counts: {
      total: yogas.length,
      presentAuspicious,
      partialAuspicious,
      mahapurushaPresent,
      activeDoshas,
      cancelledDoshas,
      totalPresentLike,
    },
  };
}
