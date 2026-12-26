import type { Language } from './i18n.ts';
import type {
  MangalikaCancellationId,
  MangalikaNetStatus,
  YogaCategory,
  YogaStatus,
} from './yogas.ts';

export interface YogaCopyEntry {
  name: string;
  rule: string;
  effect: string;
}

export const YOGA_SECTION_UI: Record<
  Language,
  {
    title: string;
    subtitle: string;
    summaryPresent: string;
    summaryMahapurusha: string;
    summaryActiveDosha: string;
    summaryMangalika: string;
    filterAll: string;
    filterPresent: string;
    categoryAll: string;
    colYoga: string;
    colStatus: string;
    colRule: string;
    colEvidence: string;
    colEffect: string;
    emptyFiltered: string;
    showAllBtn: string;
    highlightHint: string;
    activeHighlightLabel: string;
    jumpToChart: string;
    clearHighlight: string;
    nodeMeanNote: string;
    nodeTrueNote: string;
    mangalikaHeading: string;
    mangalikaSubheading: string;
    mangalikaFromLagna: string;
    mangalikaFromMoon: string;
    mangalikaFromVenus: string;
    mangalikaHouseWord: string;
    mangalikaPariharaTitle: string;
    mangalikaNoParihara: string;
    mangalikaRuleNote: string;
    categories: Record<YogaCategory, { title: string; short: string; desc: string }>;
    statuses: Record<YogaStatus, string>;
    mangalikaStatuses: Record<MangalikaNetStatus, string>;
    cancellations: Record<MangalikaCancellationId, string>;
  }
> = {
  or: {
    title: 'ଯୋଗ ଓ ଦୋଷ ବିଶ୍ଳେଷଣ',
    subtitle:
      'ପାରାଶରୀ ପୂର୍ଣ୍ଣ-ରାଶି (Whole-Sign) ନିୟମ ଅନୁସାରେ ପ୍ରମୁଖ ରାଜଯୋଗ, ପଞ୍ଚ ମହାପୁରୁଷ ଯୋଗ, ଧନ/ବୁଦ୍ଧି ଯୋଗ, ଚନ୍ଦ୍ର/ସୂର୍ଯ୍ୟ ଯୋଗ, ଅରିଷ୍ଟ ଓ ମାଙ୍ଗଳିକ ଦୋଷ ବିଚାର।',
    summaryPresent: 'ଶୁଭ ଯୋଗ ଉପସ୍ଥିତ',
    summaryMahapurusha: 'ପଞ୍ଚ ମହାପୁରୁଷ',
    summaryActiveDosha: 'ସକ୍ରିୟ/ଆଂଶିକ ଦୋଷ',
    summaryMangalika: 'ମାଙ୍ଗଳିକ ଦୋଷ',
    filterAll: 'ସମସ୍ତ ଯୋଗ',
    filterPresent: 'କେବଳ ଉପସ୍ଥିତ',
    categoryAll: 'ସମସ୍ତ ଶ୍ରେଣୀ',
    colYoga: 'ଯୋଗର ନାମ',
    colStatus: 'ସ୍ଥିତି',
    colRule: 'ଗଠନ ନିୟମ',
    colEvidence: 'କୁଣ୍ଡଳୀରେ ସ୍ଥିତି / ଗ୍ରହ',
    colEffect: 'ସଂକ୍ଷିପ୍ତ ଫଳ',
    emptyFiltered: 'ଏହି ଶ୍ରେଣୀରେ ବର୍ତ୍ତମାନର କୁଣ୍ଡଳୀରେ କୌଣସି ଯୋଗ ଗଠିତ ହୋଇନାହିଁ।',
    showAllBtn: 'ସମସ୍ତ ଯୋଗ ଦେଖନ୍ତୁ',
    highlightHint: 'ଗ୍ରହମାନଙ୍କୁ ଚକ୍ରରେ ଚିହ୍ନଟ କରିବାକୁ ଯେକୌଣସି ଯୋଗ ଉପରେ କ୍ଲିକ୍ କରନ୍ତୁ।',
    activeHighlightLabel: 'ଚକ୍ରରେ ଚିହ୍ନିତ ଯୋଗ',
    jumpToChart: 'ଚକ୍ର ଦେଖନ୍ତୁ',
    clearHighlight: 'ଚିହ୍ନ ହଟାନ୍ତୁ',
    nodeMeanNote: 'ମଧ୍ୟମ ରାହୁ/କେତୁ ଅନୁସାରେ ଗଣିତ',
    nodeTrueNote: 'ସ୍ପଷ୍ଟ ରାହୁ/କେତୁ ଅନୁସାରେ ଗଣିତ',
    mangalikaHeading: 'ମାଙ୍ଗଳିକ (କୁଜ) ଦୋଷ ବିଚାର',
    mangalikaSubheading: 'ଲଗ୍ନ, ଚନ୍ଦ୍ର ଓ ଶୁକ୍ରଙ୍କ ଠାରୁ ୧, ୨, ୪, ୭, ୮, ୧୨ଶ ଭାବରେ ମଙ୍ଗଳଙ୍କ ସ୍ଥିତି ଓ ଶାସ୍ତ୍ରୀୟ ପରିହାର',
    mangalikaFromLagna: 'ଲଗ୍ନରୁ',
    mangalikaFromMoon: 'ଚନ୍ଦ୍ରରୁ',
    mangalikaFromVenus: 'ଶୁକ୍ରରୁ',
    mangalikaHouseWord: 'ଭାବ',
    mangalikaPariharaTitle: 'ଲାଗୁଥିବା ପରିହାର (ଖଣ୍ଡନ) ନିୟମ:',
    mangalikaNoParihara: 'କୌଣସି ପ୍ରମୁଖ ପରିହାର ନିୟମ ଲାଗୁ ହୋଇନାହିଁ।',
    mangalikaRuleNote: 'ମଙ୍ଗଳ ଦୋଷ ଭାବ: ୧ମ, ୨ୟ, ୪ର୍ଥ, ୭ମ, ୮ମ, ୧୨ଶ (ପାରମ୍ପରିକ ପୂର୍ଣ୍ଣ-ରାଶି ବିଚାର)',
    categories: {
      major: {
        title: 'କ. ପ୍ରମୁଖ ଯୋଗ ଓ ଗଠନ ନିୟମ',
        short: 'ପ୍ରମୁଖ ଯୋଗ',
        desc: 'ଗଜକେଶରୀ, ଅଧି, ଧର୍ମ-କର୍ମାଧିପତି, କେନ୍ଦ୍ର-ତ୍ରିକୋଣ, ବିପରୀତ ରାଜଯୋଗ ଓ ପରିବର୍ତ୍ତନ ଯୋଗ।',
      },
      mahapurusha: {
        title: 'ଖ. ପଞ୍ଚ ମହାପୁରୁଷ ଯୋଗ',
        short: 'ମହାପୁରୁଷ',
        desc: 'ମଙ୍ଗଳ, ବୁଧ, ଗୁରୁ, ଶୁକ୍ର ବା ଶନି ସ୍ୱଗୃହ ବା ଉଚ୍ଚ ରାଶିରେ ରହି ଲଗ୍ନରୁ କେନ୍ଦ୍ର (୧/୪/୭/୧୦) ରେ ଥିଲେ।',
      },
      wealth: {
        title: 'ଗ. ଧନ ଓ ବୁଦ୍ଧି ଯୋଗ (ଯୁତି ଯୋଗ)',
        short: 'ଧନ ଓ ବୁଦ୍ଧି',
        desc: 'ବୁଧାଦିତ୍ୟ, ଚନ୍ଦ୍ର-ମଙ୍ଗଳ, ଲକ୍ଷ୍ମୀ, ଧନ, ଗୁରୁ-ମଙ୍ଗଳ ଓ ସରସ୍ୱତୀ ଯୋଗ।',
      },
      luminary: {
        title: 'ଘ. ଚନ୍ଦ୍ର ଓ ସୂର୍ଯ୍ୟ ଯୋଗ',
        short: 'ଚନ୍ଦ୍ର/ସୂର୍ଯ୍ୟ',
        desc: 'ଚନ୍ଦ୍ର ବା ରବିଙ୍କ ୨ୟ ଓ ୧୨ଶ ଭାବରେ ଗ୍ରହ ସ୍ଥିତିରୁ ସୃଷ୍ଟି ହେଉଥିବା ଶୁଭ ଯୋଗ।',
      },
      dosha: {
        title: 'ଙ. ଅରିଷ୍ଟ ଯୋଗ, ଦୋଷ ଓ ମାଙ୍ଗଳିକ ଦୋଷ',
        short: 'ଦୋଷ ଓ ମାଙ୍ଗଳିକ',
        desc: 'ମାଙ୍ଗଳିକ ଦୋଷ, କେମଦ୍ରୁମ (ଭଙ୍ଗ ସହ), ଗୁରୁ-ଚଣ୍ଡାଳ, ଗ୍ରହଣ, ବିଷ, ଶକଟ, ଅଙ୍ଗାରକ ଓ କାଳସର୍ପ।',
      },
    },
    statuses: {
      present: 'ଉପସ୍ଥିତ',
      partial: 'ଆଂଶିକ',
      cancelled: 'ଖଣ୍ଡିତ (ପରିହାର)',
      absent: 'ନାହିଁ',
    },
    mangalikaStatuses: {
      none: 'ଦୋଷ ନାହିଁ',
      cancelled: 'ପରିହାର (ଖଣ୍ଡିତ)',
      partial: 'ଆଂଶିକ / ହ୍ରାସ',
      active: 'ସକ୍ରିୟ ଦୋଷ',
    },
    cancellations: {
      own_sign: 'ମଙ୍ଗଳ ସ୍ୱଗୃହୀ (ମେଷ/ବୃଶ୍ଚିକ) — ଦୋଷ ଶାନ୍ତ',
      exalted: 'ମଙ୍ଗଳ ଉଚ୍ଚସ୍ଥ (ମକର) — ଦୋଷ ଶାନ୍ତ',
      house2_gem_vir: '୨ୟ ଭାବରେ ମଙ୍ଗଳ ମିଥୁନ ବା କନ୍ୟା ରାଶିରେ — ପରିହାର',
      house4_ari_sco: '୪ର୍ଥ ଭାବରେ ମଙ୍ଗଳ ମେଷ ବା ବୃଶ୍ଚିକ ରାଶିରେ — ପରିହାର',
      house7_can_cap: '୭ମ ଭାବରେ ମଙ୍ଗଳ କର୍କଟ ବା ମକର ରାଶିରେ — ପରିହାର',
      house8_sag_pis: '୮ମ ଭାବରେ ମଙ୍ଗଳ ଧନୁ ବା ମୀନ ରାଶିରେ — ପରିହାର',
      house12_tau_lib: '୧୨ଶ ଭାବରେ ମଙ୍ଗଳ ବୃଷ ବା ତୁଳା ରାଶିରେ — ପରିହାର',
      jupiter_conjunct: 'ମଙ୍ଗଳ ବୃହସ୍ପତି (ଗୁରୁ) ଙ୍କ ସହ ଯୁତ — ଦୋଷ ଭଙ୍ଗ',
      jupiter_aspect: 'ମଙ୍ଗଳ ଉପରେ ବୃହସ୍ପତି (ଗୁରୁ) ଙ୍କ ଶୁଭ ଦୃଷ୍ଟି — ଦୋଷ ଭଙ୍ଗ',
      leo_aquarius: 'ମଙ୍ଗଳ ସିଂହ ବା କୁମ୍ଭ ରାଶିରେ — ଦୋଷର ତୀବ୍ରତା ହ୍ରାସ',
    },
  },
  en: {
    title: 'Yoga & Dosha Analysis',
    subtitle:
      'Classical Parashari whole-sign rules covering Major Yogas, Pancha Mahapurusha, Wealth & Intellect, Lunar & Solar Yogas, Arishta Doshas, and Mangalika Dosha.',
    summaryPresent: 'Present Yogas',
    summaryMahapurusha: 'Mahapurusha',
    summaryActiveDosha: 'Active / Partial Doshas',
    summaryMangalika: 'Mangalika Dosha',
    filterAll: 'All Yogas',
    filterPresent: 'Present Only',
    categoryAll: 'All Categories',
    colYoga: 'Yoga',
    colStatus: 'Status',
    colRule: 'Formation Rule',
    colEvidence: 'Chart Trigger / Planets',
    colEffect: 'Brief Effect',
    emptyFiltered: 'No yogas in this category are formed in the current chart.',
    showAllBtn: 'Show all yogas',
    highlightHint: 'Click any yoga to highlight its forming planets on the chart above.',
    activeHighlightLabel: 'Highlighted on chart',
    jumpToChart: 'View on chart',
    clearHighlight: 'Clear',
    nodeMeanNote: 'Evaluated using Mean Rahu/Ketu',
    nodeTrueNote: 'Evaluated using True Rahu/Ketu',
    mangalikaHeading: 'Mangalika (Kuja) Dosha Assessment',
    mangalikaSubheading:
      'Mars placement in houses 1, 2, 4, 7, 8, and 12 from Lagna, Moon, and Venus with classical Parihara cancellations',
    mangalikaFromLagna: 'From Lagna',
    mangalikaFromMoon: 'From Moon',
    mangalikaFromVenus: 'From Venus',
    mangalikaHouseWord: 'House',
    mangalikaPariharaTitle: 'Applied Cancellations (Parihara):',
    mangalikaNoParihara: 'No classical cancellation condition applies to this placement.',
    mangalikaRuleNote: 'Checked houses: 1, 2, 4, 7, 8, 12 (traditional whole-sign Parashari rule)',
    categories: {
      major: {
        title: 'A. Major Yogas & Their Formation Rules',
        short: 'Major Yogas',
        desc: 'Gajakesari, Adhi, Dharma-Karmadhipati, Kendra-Trikona Raja, Vipareeta Raja, and Parivartana Yogas.',
      },
      mahapurusha: {
        title: 'B. Pancha Mahapurusha Yogas ("Five Great Person" Yogas)',
        short: 'Mahapurusha',
        desc: 'Mars, Mercury, Jupiter, Venus, or Saturn in own/exalted sign within a Kendra (1, 4, 7, 10) from Lagna.',
      },
      wealth: {
        title: 'C. Wealth & Intellect Yogas (Dhana & Conjunction Yogas)',
        short: 'Wealth & Intellect',
        desc: 'Budhaditya, Chandra-Mangala, Lakshmi, Classic Dhana, Guru-Mangala, and Saraswati Yogas.',
      },
      luminary: {
        title: 'D. Lunar & Solar Yogas (Based on Moon / Sun Positions)',
        short: 'Lunar & Solar',
        desc: 'Sunapha, Anapha, Durudhara, Vesi, Voshi, and Ubhayachari based on planets flanking Moon or Sun.',
      },
      dosha: {
        title: 'E. Challenging Yogas (Doshas / Arishta) & Mangalika Dosha',
        short: 'Doshas & Mangalika',
        desc: 'Mangalika Dosha, Kemadruma (+Bhanga), Guru-Chandal, Grahan, Vish, Shakat, Angarak, and Kaal Sarp.',
      },
    },
    statuses: {
      present: 'Present',
      partial: 'Partial',
      cancelled: 'Cancelled',
      absent: 'Not formed',
    },
    mangalikaStatuses: {
      none: 'Not Present',
      cancelled: 'Cancelled (Parihara)',
      partial: 'Partial / Mitigated',
      active: 'Active Dosha',
    },
    cancellations: {
      own_sign: 'Mars in own sign (Aries/Scorpio) cancels dosha',
      exalted: 'Mars exalted in Capricorn cancels dosha',
      house2_gem_vir: 'Mars in 2nd house in Gemini or Virgo cancels dosha',
      house4_ari_sco: 'Mars in 4th house in Aries or Scorpio cancels dosha',
      house7_can_cap: 'Mars in 7th house in Cancer or Capricorn cancels dosha',
      house8_sag_pis: 'Mars in 8th house in Sagittarius or Pisces cancels dosha',
      house12_tau_lib: 'Mars in 12th house in Taurus or Libra cancels dosha',
      jupiter_conjunct: 'Jupiter conjunct Mars cancels dosha',
      jupiter_aspect: 'Benefic aspect of Jupiter onto Mars cancels dosha',
      leo_aquarius: 'Mars in Leo or Aquarius softens dosha intensity',
    },
  },
};

export const YOGA_COPY: Record<string, Record<Language, YogaCopyEntry>> = {
  // A. Major Yogas
  gajakesari: {
    or: {
      name: 'ଗଜକେଶରୀ ଯୋଗ',
      rule: 'ଚନ୍ଦ୍ର ଠାରୁ ବୃହସ୍ପତି (ଗୁରୁ) କେନ୍ଦ୍ର (୧, ୪, ୭, ୧୦) ଭାବରେ ରହିଲେ।',
      effect: 'ଜ୍ଞାନ, ସମ୍ମାନ, ସୁଖ୍ୟାତି, ନେତୃତ୍ୱ ଓ ଦୀର୍ଘସ୍ଥାୟୀ ସମୃଦ୍ଧି ପ୍ରଦାନ କରେ।',
    },
    en: {
      name: 'Gajakesari Yoga',
      rule: 'Jupiter placed in a Kendra (1st, 4th, 7th, or 10th) from the Moon.',
      effect: 'Bestows wisdom, reputation, moral influence, and enduring prosperity.',
    },
  },
  adhi: {
    or: {
      name: 'ଅଧି ଯୋଗ',
      rule: 'ଚନ୍ଦ୍ର ଠାରୁ ୬ଷ୍ଠ, ୭ମ ଓ ୮ମ ଭାବରେ ନୈସର୍ଗିକ ଶୁଭଗ୍ରହ (ଗୁରୁ, ଶୁକ୍ର, ବୁଧ) ରହିଲେ।',
      effect: 'ଉଚ୍ଚ ପଦବୀ, ନେତୃତ୍ୱ, ଆର୍ଥିକ ସ୍ଥିରତା ଓ ବିରୋଧୀଙ୍କ ଉପରେ ବିଜୟ ଦିଏ।',
    },
    en: {
      name: 'Adhi Yoga',
      rule: 'Natural benefics (Jupiter, Venus, Mercury) occupying 6th, 7th, and/or 8th from Moon.',
      effect: 'Supports authority, administrative rise, comfort, and resilience against rivals.',
    },
  },
  dharma_karma: {
    or: {
      name: 'ଧର୍ମ-କର୍ମାଧିପତି ରାଜଯୋଗ',
      rule: '୯ମ (ଧର୍ମ) ଓ ୧୦ମ (କର୍ମ) ଅଧିପତିଙ୍କର ଯୁତି, ରାଶି ପରିବର୍ତ୍ତନ ବା ପରସ୍ପର ଦୃଷ୍ଟି।',
      effect: 'ଧର୍ମପରାୟଣତା ସହ କର୍ମକ୍ଷେତ୍ରରେ ଉଚ୍ଚ ସଫଳତା, ସମ୍ମାନ ଓ ଭାଗ୍ୟୋଦୟ ଦିଏ।',
    },
    en: {
      name: 'Dharma-Karmadhipati Raja Yoga',
      rule: 'Conjunction, sign exchange, or mutual aspect between the 9th and 10th lords (or single Yogakaraka).',
      effect: 'Combines fortune with career eminence, public honor, and purposeful leadership.',
    },
  },
  kendra_trikona: {
    or: {
      name: 'କେନ୍ଦ୍ର-ତ୍ରିକୋଣ ରାଜଯୋଗ',
      rule: 'କେନ୍ଦ୍ର (୧, ୪, ୭, ୧୦) ଓ ତ୍ରିକୋଣ (୧, ୫, ୯) ଅଧିପତିଙ୍କ ଯୁତି ବା ପରିବର୍ତ୍ତନ।',
      effect: 'ପଦମର୍ଯ୍ୟାଦା, ସୁଯୋଗ, ପ୍ରଭାବ ଓ ସାମଗ୍ରିକ ଉନ୍ନତିର କାରକ।',
    },
    en: {
      name: 'Kendra-Trikona Raja Yoga',
      rule: 'Conjunction or sign exchange between a Kendra lord (1/4/7/10) and a Trikona lord (1/5/9).',
      effect: 'Grants rise in status, fortunate breaks, and strong support in their Dashas.',
    },
  },
  vipareeta_raja: {
    or: {
      name: 'ବିପରୀତ ରାଜଯୋଗ (ହର୍ଷ / ସରଳା / ବିମଳା)',
      rule: '୬ଷ୍ଠ, ୮ମ ବା ୧୨ଶ ଅଧିପତି ଅନ୍ୟ କୌଣସି ଦୁଃସ୍ଥାନ (୬, ୮, ୧୨) ରେ ଅବସ୍ଥିତ ହେଲେ।',
      effect: 'ସଂଘର୍ଷ, ବାଧା ବା କଠିନ ପରିସ୍ଥିତି ପରେ ଅପ୍ରତ୍ୟାଶିତ ଉତ୍ଥାନ ଓ ସଫଳତା ମିଳେ।',
    },
    en: {
      name: 'Vipareeta Raja Yoga (Harsha / Sarala / Vimala)',
      rule: 'Lord of the 6th, 8th, or 12th house placed in any dusthana (6th, 8th, or 12th).',
      effect: 'Turns adversity and obstacles into sudden recovery, independence, and gains.',
    },
  },
  parivartana: {
    or: {
      name: 'ପରିବର୍ତ୍ତନ ଯୋଗ (ମହା / ଖଳ / ଦୈନ୍ୟ)',
      rule: 'ଯେ କୌଣସି ଦୁଇଟି ଗ୍ରହ ପରସ୍ପରର ସ୍ୱଗୃହ (ରାଶି) ରେ ଅବସ୍ଥିତ ହେଲେ।',
      effect: 'ଉଭୟ ଭାବ ମଧ୍ୟରେ ଗଭୀର ସମ୍ପର୍କ ସୃଷ୍ଟି କରି ମହାଯୋଗରେ ବଡ଼ ଫଳପ୍ରଦ ହୁଏ।',
    },
    en: {
      name: 'Parivartana Yoga (Maha / Khala / Dainya)',
      rule: 'Mutual sign exchange between any two of the seven classical planets.',
      effect: 'Binds both houses strongly; auspicious in Maha form, karmic/testing in Dainya form.',
    },
  },

  // B. Pancha Mahapurusha
  ruchaka: {
    or: {
      name: 'ରୁଚକ ମହାପୁରୁଷ ଯୋଗ',
      rule: 'ମଙ୍ଗଳ ସ୍ୱଗୃହ (ମେଷ/ବୃଶ୍ଚିକ) ବା ଉଚ୍ଚ (ମକର) ରେ ରହି କେନ୍ଦ୍ରରେ ଥିଲେ।',
      effect: 'ଅସାଧାରଣ ସାହସ, ପରାକ୍ରମ, ଶାରୀରିକ ଶକ୍ତି ଓ ଦୃଢ଼ ନେତୃତ୍ୱ ପ୍ରଦାନ କରେ।',
    },
    en: {
      name: 'Ruchaka Yoga',
      rule: 'Mars in own sign (Aries/Scorpio) or exalted (Capricorn) in a Kendra (1/4/7/10).',
      effect: 'Grants courage, vitality, decisive leadership, and competitive strength.',
    },
  },
  bhadra: {
    or: {
      name: 'ଭଦ୍ର ମହାପୁରୁଷ ଯୋଗ',
      rule: 'ବୁଧ ସ୍ୱଗୃହ (ମିଥୁନ/କନ୍ୟା) ବା ଉଚ୍ଚ (କନ୍ୟା) ରେ ରହି କେନ୍ଦ୍ରରେ ଥିଲେ।',
      effect: 'ତୀକ୍ଷ୍ଣ ବୁଦ୍ଧି, ବାକ୍‌ପଟୁତା, ବାଣିଜ୍ୟ ଦକ୍ଷତା ଓ ବିଦ୍ୟାର୍ଜନରେ ଉତ୍କର୍ଷ।',
    },
    en: {
      name: 'Bhadra Yoga',
      rule: 'Mercury in own sign (Gemini/Virgo) or exalted (Virgo) in a Kendra (1/4/7/10).',
      effect: 'Bestows sharp intellect, eloquence, analytical skill, and commercial success.',
    },
  },
  hamsa: {
    or: {
      name: 'ହଂସ ମହାପୁରୁଷ ଯୋଗ',
      rule: 'ଗୁରୁ ସ୍ୱଗୃହ (ଧନୁ/ମୀନ) ବା ଉଚ୍ଚ (କର୍କଟ) ରେ ରହି କେନ୍ଦ୍ରରେ ଥିଲେ।',
      effect: 'ଧର୍ମ, ସଦ୍‌ଗୁଣ, ଗଭୀର ଜ୍ଞାନ, ଗୁରୁତ୍ୱପୂର୍ଣ୍ଣ ସମ୍ମାନ ଓ ଆଧ୍ୟାତ୍ମିକ ପ୍ରବୃତ୍ତି।',
    },
    en: {
      name: 'Hamsa Yoga',
      rule: 'Jupiter in own sign (Sagittarius/Pisces) or exalted (Cancer) in a Kendra (1/4/7/10).',
      effect: 'Confers wisdom, righteousness, goodwill, scholarly stature, and inner peace.',
    },
  },
  malavya: {
    or: {
      name: 'ମାଳବ୍ୟ ମହାପୁରୁଷ ଯୋଗ',
      rule: 'ଶୁକ୍ର ସ୍ୱଗୃହ (ବୃଷ/ତୁଳା) ବା ଉଚ୍ଚ (ମୀନ) ରେ ରହି କେନ୍ଦ୍ରରେ ଥିଲେ।',
      effect: 'ସୌନ୍ଦର୍ଯ୍ୟ, କଳାପ୍ରିୟତା, ଭୋଗ-ବିଳାସ, ଯାନବାହନ ଓ ବୈବାହିକ ସୁଖ।',
    },
    en: {
      name: 'Malavya Yoga',
      rule: 'Venus in own sign (Taurus/Libra) or exalted (Pisces) in a Kendra (1/4/7/10).',
      effect: 'Favors artistry, refinement, material comfort, grace, and harmonious partnerships.',
    },
  },
  shasha: {
    or: {
      name: 'ଶଶ ମହାପୁରୁଷ ଯୋଗ',
      rule: 'ଶନି ସ୍ୱଗୃହ (ମକର/କୁମ୍ଭ) ବା ଉଚ୍ଚ (ତୁଳା) ରେ ରହି କେନ୍ଦ୍ରରେ ଥିଲେ।',
      effect: 'କଠୋର ଶୃଙ୍ଖଳା, ଧୈର୍ଯ୍ୟ, ସଂଗଠନ ଶକ୍ତି ଓ ବଡ଼ ଜନ-ପ୍ରତିଷ୍ଠା ପ୍ରଦାନ କରେ।',
    },
    en: {
      name: 'Shasha Yoga',
      rule: 'Saturn in own sign (Capricorn/Aquarius) or exalted (Libra) in a Kendra (1/4/7/10).',
      effect: 'Builds endurance, discipline, authority over organizations, and lasting status.',
    },
  },

  // C. Wealth & Intellect
  budhaditya: {
    or: {
      name: 'ବୁଧାଦିତ୍ୟ ଯୋଗ',
      rule: 'ରବି (ସୂର୍ଯ୍ୟ) ଓ ବୁଧ ଏକା ରାଶିରେ ଯୁତ ହେଲେ।',
      effect: 'ତୀକ୍ଷ୍ଣ ମେଧା, ପ୍ରଶାସନିକ ଦକ୍ଷତା, ଶିକ୍ଷା ଓ ସୃଜନାତ୍ମକ ଖ୍ୟାତି।',
    },
    en: {
      name: 'Budhaditya Yoga',
      rule: 'Sun and Mercury conjunct in the same sign.',
      effect: 'Enhances intelligence, clarity of expression, learning, and professional skill.',
    },
  },
  chandra_mangala: {
    or: {
      name: 'ଚନ୍ଦ୍ର-ମଙ୍ଗଳ ଯୋଗ',
      rule: 'ଚନ୍ଦ୍ର ଓ ମଙ୍ଗଳ ଏକା ରାଶିରେ ଯୁତ (ବା ସପ୍ତମ ସମଦୃଷ୍ଟିରେ ଆଂଶିକ)।',
      effect: 'ଆର୍ଥିକ ଉଦ୍ୟମ, ସାହସୀ ନିଷ୍ପତ୍ତି ଓ ବ୍ୟବସାୟରୁ ଧନାର୍ଜନ କ୍ଷମତା।',
    },
    en: {
      name: 'Chandra-Mangala Yoga',
      rule: 'Moon and Mars conjunct in the same sign (partial on mutual 7th aspect).',
      effect: 'Drives enterprise, bold initiative, and capacity for material wealth building.',
    },
  },
  lakshmi: {
    or: {
      name: 'ଲକ୍ଷ୍ମୀ ଯୋଗ',
      rule: 'ଲଗ୍ନପତି ବଳବାନ୍ ଥାଇ ୯ମ ଅଧିପତି ସ୍ୱ/ଉଚ୍ଚ ରାଶିରେ କେନ୍ଦ୍ର ବା ତ୍ରିକୋଣରେ ରହିଲେ।',
      effect: 'ଐଶ୍ୱର୍ଯ୍ୟ, ଉଚ୍ଚ ସମ୍ମାନ, ଧନ-ସମ୍ପଦ ଓ ଦାନଶୀଳ ପ୍ରକୃତି।',
    },
    en: {
      name: 'Lakshmi Yoga',
      rule: 'Lagna lord strong and 9th lord in own or exalted sign inside a Kendra or Trikona.',
      effect: 'Indicates prosperity, grace, generosity, and noble standing.',
    },
  },
  dhana: {
    or: {
      name: 'ଧନ ଯୋଗ (ଶାସ୍ତ୍ରୀୟ)',
      rule: '୧ମ, ୨ୟ, ୫ମ, ୯ମ ଓ ୧୧ଶ ଭାବର ଅଧିପତିମାନଙ୍କ ମଧ୍ୟରେ ଯୁତି, ପରିବର୍ତ୍ତନ ବା ଦୃଷ୍ଟି।',
      effect: 'ସମ୍ପଦ ସଞ୍ଚୟ, ଆୟ ବୃଦ୍ଧି ଓ ଆର୍ଥିକ ସଫଳତାର ପ୍ରବଳ ସୂଚକ।',
    },
    en: {
      name: 'Classic Dhana Yoga',
      rule: 'Conjunction, sign exchange, or mutual aspect linking distinct lords of 1, 2, 5, 9, and 11.',
      effect: 'Strengthens earning power, asset accumulation, and financial stability.',
    },
  },
  guru_mangala: {
    or: {
      name: 'ଗୁରୁ-ମଙ୍ଗଳ ଯୋଗ',
      rule: 'ବୃହସ୍ପତି (ଗୁରୁ) ଓ ମଙ୍ଗଳ ଯୁତ (ବା ପରସ୍ପର ଦୃଷ୍ଟିରେ ଆଂଶିକ)।',
      effect: 'ସତ୍‌କର୍ମ, ଉଚ୍ଚ ଉତ୍ସାହ, ଆଇନ/ଶିକ୍ଷା/ପ୍ରକୌଶଳ କ୍ଷେତ୍ରରେ ନେତୃତ୍ୱ।',
    },
    en: {
      name: 'Guru-Mangala Yoga',
      rule: 'Jupiter and Mars conjunct in the same sign (partial on mutual aspect).',
      effect: 'Merges righteous judgment with energy—strong for leadership, law, and action.',
    },
  },
  saraswati: {
    or: {
      name: 'ସରସ୍ୱତୀ ଯୋଗ',
      rule: 'ଗୁରୁ, ଶୁକ୍ର ଓ ବୁଧ କେନ୍ଦ୍ର, ତ୍ରିକୋଣ ବା ୨ୟ ଭାବରେ ଏବଂ ଗୁରୁ ସ୍ୱ/ଉଚ୍ଚ/ମିତ୍ର ରାଶିରେ ରହିଲେ।',
      effect: 'ବିଦ୍ୟା, ସାହିତ୍ୟ, କଳା, ସଂଗୀତ, ବାକ୍‌ଶକ୍ତି ଓ ବୌଦ୍ଧିକ ଯଶ।',
    },
    en: {
      name: 'Saraswati Yoga',
      rule: 'Jupiter, Venus, and Mercury in houses 1/2/4/5/7/9/10 with Jupiter in own/exalted/friendly sign.',
      effect: 'Blesses scholarship, eloquence, artistic mastery, and intellectual acclaim.',
    },
  },

  // D. Lunar & Solar
  sunapha: {
    or: {
      name: 'ସୁନଫା ଯୋଗ',
      rule: 'ଚନ୍ଦ୍ର ଠାରୁ ୨ୟ ଭାବରେ (ରବି/ରାହୁ/କେତୁ ବ୍ୟତୀତ) କୌଣସି ଗ୍ରହ ରହିଲେ।',
      effect: 'ସ୍ୱୟଂ ପରିଶ୍ରମରେ ଧନାର୍ଜନ, ସ୍ୱାଧୀନ ବୁଦ୍ଧି ଓ ସମ୍ମାନଜନକ ଜୀବନ।',
    },
    en: {
      name: 'Sunapha Yoga',
      rule: 'Any planet (excluding Sun, Rahu, Ketu) in the 2nd house from the Moon.',
      effect: 'Supports self-made wealth, resourcefulness, and respected judgment.',
    },
  },
  anapha: {
    or: {
      name: 'ଅନଫା ଯୋଗ',
      rule: 'ଚନ୍ଦ୍ର ଠାରୁ ୧୨ଶ ଭାବରେ (ରବି/ରାହୁ/କେତୁ ବ୍ୟତୀତ) କୌଣସି ଗ୍ରହ ରହିଲେ।',
      effect: 'ସୁସ୍ଥତା, ଆକର୍ଷକ ବ୍ୟକ୍ତିତ୍ୱ, ଧୈର୍ଯ୍ୟ ଓ ସୁଖ-ସୌକର୍ଯ୍ୟ।',
    },
    en: {
      name: 'Anapha Yoga',
      rule: 'Any planet (excluding Sun, Rahu, Ketu) in the 12th house from the Moon.',
      effect: 'Promotes poise, dignity, personal comfort, and reflective maturity.',
    },
  },
  durudhara: {
    or: {
      name: 'ଦୁରୁଧରା ଯୋଗ',
      rule: 'ଚନ୍ଦ୍ରଙ୍କ ଉଭୟ ୨ୟ ଓ ୧୨ଶ ଭାବରେ (ରବି/ରାହୁ/କେତୁ ବ୍ୟତୀତ) ଗ୍ରହ ରହିଲେ।',
      effect: 'ସନ୍ତୁଳିତ ମନୋଭାବ, ସମୃଦ୍ଧି, ସହାୟତା ଓ ଉଚ୍ଚ ସାମାଜିକ ସ୍ଥିତି।',
    },
    en: {
      name: 'Durudhara Yoga',
      rule: 'Planets (excluding Sun, Rahu, Ketu) in both 2nd and 12th houses from the Moon.',
      effect: 'Provides emotional balance, generosity, support, and enduring comfort.',
    },
  },
  vesi: {
    or: {
      name: 'ବେଶୀ ଯୋଗ',
      rule: 'ରବି ଠାରୁ ୨ୟ ଭାବରେ (ଚନ୍ଦ୍ର/ରାହୁ/କେତୁ ବ୍ୟତୀତ) କୌଣସି ଗ୍ରହ ରହିଲେ।',
      effect: 'ସତ୍ୟବାଦିତା, ସ୍ଥିରତା, ଶୃଙ୍ଖଳିତ କର୍ମ ଓ ଦୃଢ଼ ମନୋବଳ।',
    },
    en: {
      name: 'Vesi Yoga',
      rule: 'Any planet (excluding Moon, Rahu, Ketu) in the 2nd house from the Sun.',
      effect: 'Gives balanced speech, steadiness, practicality, and earned credibility.',
    },
  },
  voshi: {
    or: {
      name: 'ବୋଶୀ ଯୋଗ',
      rule: 'ରବି ଠାରୁ ୧୨ଶ ଭାବରେ (ଚନ୍ଦ୍ର/ରାହୁ/କେତୁ ବ୍ୟତୀତ) କୌଣସି ଗ୍ରହ ରହିଲେ।',
      effect: 'କୌଶଳ, ବିନମ୍ରତା, ସ୍ମରଣଶକ୍ତି ଓ ସାମର୍ଥ୍ୟ।',
    },
    en: {
      name: 'Voshi Yoga',
      rule: 'Any planet (excluding Moon, Rahu, Ketu) in the 12th house from the Sun.',
      effect: 'Enhances craftsmanship, memory, tact, and strategic focus.',
    },
  },
  ubhayachari: {
    or: {
      name: 'ଉଭୟଚାରୀ ଯୋଗ',
      rule: 'ରବିଙ୍କ ଉଭୟ ୨ୟ ଓ ୧୨ଶ ଭାବରେ (ଚନ୍ଦ୍ର/ରାହୁ/କେତୁ ବ୍ୟତୀତ) ଗ୍ରହ ରହିଲେ।',
      effect: 'ବହୁମୁଖୀ ପ୍ରତିଭା, ସୁସନ୍ତୁଳିତ ଜୀବନଶୈଳୀ ଓ ଲୋକପ୍ରିୟତା।',
    },
    en: {
      name: 'Ubhayachari Yoga',
      rule: 'Planets (excluding Moon, Rahu, Ketu) in both 2nd and 12th houses from the Sun.',
      effect: 'Bestows versatility, poise, well-rounded capability, and royal bearing.',
    },
  },

  // E. Challenging Yogas & Mangalika
  mangalika: {
    or: {
      name: 'ମାଙ୍ଗଳିକ (କୁଜ) ଦୋଷ',
      rule: 'ଲଗ୍ନ, ଚନ୍ଦ୍ର ବା ଶୁକ୍ରଙ୍କ ଠାରୁ ୧, ୨, ୪, ୭, ୮ ବା ୧୨ଶ ଭାବରେ ମଙ୍ଗଳ ରହିଲେ (ପରିହାର ସହ)।',
      effect: 'ବିବାହ ଓ ଦାମ୍ପତ୍ୟ ଜୀବନରେ ଉତ୍ତେଜନା/ମତଭେଦ ସୂଚାଏ; ପରିହାର ଥିଲେ ଦୋଷ ଶାନ୍ତ ହୁଏ।',
    },
    en: {
      name: 'Mangalika (Kuja) Dosha',
      rule: 'Mars in houses 1, 2, 4, 7, 8, or 12 from Lagna, Moon, or Venus (checked with Parihara rules).',
      effect: 'Can bring intensity or delays in marriage; mitigated or nullified when Parihara applies.',
    },
  },
  kemadruma: {
    or: {
      name: 'କେମଦ୍ରୁମ ଯୋଗ (ଭଙ୍ଗ ବିଚାର ସହ)',
      rule: 'ଚନ୍ଦ୍ରଙ୍କ ୨ୟ ଓ ୧୨ଶ ଭାବ ଖାଲି ଥିଲେ (ରବି/ରାହୁ/କେତୁ ବ୍ୟତୀତ); କେନ୍ଦ୍ରରେ ଗ୍ରହ ଥିଲେ ଭଙ୍ଗ ହୁଏ।',
      effect: 'ଏକଲାପଣ ବା ମାନସିକ ଅସ୍ଥିରତା ଦିଏ; କେମଦ୍ରୁମ ଭଙ୍ଗ ଥିଲେ କୁଫଳ ପ୍ରାୟତଃ ନଷ୍ଟ ହୁଏ।',
    },
    en: {
      name: 'Kemadruma Yoga (with Bhanga check)',
      rule: 'No planet (excluding Sun/Rahu/Ketu) in 2nd or 12th from Moon; cancelled if planets occupy Kendras from Lagna/Moon.',
      effect: 'May bring periods of isolation or fluctuation; Bhanga largely neutralizes hardship.',
    },
  },
  guru_chandal: {
    or: {
      name: 'ଗୁରୁ-ଚଣ୍ଡାଳ ଯୋଗ',
      rule: 'ବୃହସ୍ପତି (ଗୁରୁ) ରାହୁଙ୍କ ସହ (ବା ଆଂଶିକ ଭାବେ କେତୁଙ୍କ ସହ) ଏକା ରାଶିରେ ଯୁତ ହେଲେ।',
      effect: 'ପାରମ୍ପରିକ ଚିନ୍ତାରୁ ଭିନ୍ନ ଦୃଷ୍ଟିକୋଣ, ନିଷ୍ପତ୍ତିରେ ଦ୍ୱନ୍ଦ୍ୱ ବା ଅପ୍ରଚଳିତ ଶିକ୍ଷାପ୍ରବୃତ୍ତି।',
    },
    en: {
      name: 'Guru-Chandal Yoga',
      rule: 'Jupiter conjunct Rahu (partial check with Ketu) in the same sign.',
      effect: 'Blends wisdom with unconventional impulses; calls for grounded judgment.',
    },
  },
  grahan: {
    or: {
      name: 'ଗ୍ରହଣ ଯୋଗ (ସୂର୍ଯ୍ୟ / ଚନ୍ଦ୍ର)',
      rule: 'ରବି ବା ଚନ୍ଦ୍ର ରାହୁ ଅଥବା କେତୁଙ୍କ ସହ ଏକା ରାଶିରେ ଯୁତ ହେଲେ।',
      effect: 'ଆତ୍ମବିଶ୍ୱାସ, ମାନସିକ ଶାନ୍ତି ବା ପିତା/ମାତା ସମ୍ପର୍କରେ ଅସ୍ଥିରତା; ସଚେତନତାରେ ସୁଧାର ହୁଏ।',
    },
    en: {
      name: 'Grahan Yoga (Solar / Lunar)',
      rule: 'Sun or Moon conjunct active Rahu or Ketu in the same sign.',
      effect: 'Intensifies emotional or ego themes; benefits from steady mindfulness and discipline.',
    },
  },
  vish: {
    or: {
      name: 'ବିଷ ଯୋଗ (ଶନି-ଚନ୍ଦ୍ର)',
      rule: 'ଶନି ଓ ଚନ୍ଦ୍ର ଏକା ରାଶିରେ ଯୁତ ହେଲେ।',
      effect: 'ମାନସିକ ଚାପ, ବିଳମ୍ବିତ ଫଳ ବା ଗଭୀର ଚିନ୍ତାଶୀଳତା; ଶୃଙ୍ଖଳା ଓ ଧୈର୍ଯ୍ୟରେ ଉନ୍ନତି।',
    },
    en: {
      name: 'Vish Yoga (Saturn–Moon)',
      rule: 'Saturn and Moon conjunct in the same sign.',
      effect: 'Creates seriousness, emotional restraint, or heavy responsibility; rewards patience.',
    },
  },
  shakat: {
    or: {
      name: 'ଶକଟ ଯୋଗ',
      rule: 'ଗୁରୁ ଠାରୁ ଚନ୍ଦ୍ର ୬ଷ୍ଠ, ୮ମ ବା ୧୨ଶ ଭାବରେ (ଚନ୍ଦ୍ର ଲଗ୍ନରୁ କେନ୍ଦ୍ରରେ ଥିଲେ ଭଙ୍ଗ ହୁଏ)।',
      effect: 'ଜୀବନରେ ଉତଥାନ-ପତନ ସୂଚାଏ; ଭଙ୍ଗ ଥିଲେ ସ୍ଥିରତା ଫେରିଆସେ।',
    },
    en: {
      name: 'Shakat Yoga',
      rule: 'Moon in 6th, 8th, or 12th from Jupiter (cancelled when Moon occupies a Kendra from Lagna).',
      effect: 'Indicates cyclic ups and downs in fortune; cancellation restores stability.',
    },
  },
  angarak: {
    or: {
      name: 'ଅଙ୍ଗାରକ ଯୋଗ (ମଙ୍ଗଳ-ରାହୁ/କେତୁ)',
      rule: 'ମଙ୍ଗଳ ରାହୁ (ବା ଆଂଶିକ ଭାବେ କେତୁ) ଙ୍କ ସହ ଏକା ରାଶିରେ ଯୁତ ହେଲେ।',
      effect: 'ପ୍ରବଳ ଉର୍ଜ୍ଜା, କ୍ରୋଧ ବା ତରବରିଆ ନିଷ୍ପତ୍ତିର ଆଶଙ୍କା; ସଠିକ ଦିଗରେ ବଡ଼ ଶକ୍ତି ଦିଏ।',
    },
    en: {
      name: 'Angarak Yoga',
      rule: 'Mars conjunct active Rahu (partial check with Ketu) in the same sign.',
      effect: 'Amplifies drive and volatility; needs calm channeling to avoid impulsive conflicts.',
    },
  },
  kaal_sarp: {
    or: {
      name: 'କାଳସର୍ପ ଯୋଗ ବିଚାର',
      rule: 'ସମସ୍ତ ୭ଟି ଗ୍ରହ ରାହୁ-କେତୁ ଅକ୍ଷର ଗୋଟିଏ ପାର୍ଶ୍ୱରେ ଅବରୋଧିତ ହେଲେ।',
      effect: 'ଜୀବନରେ ଅପ୍ରତ୍ୟାଶିତ ପରିବର୍ତ୍ତନ ଓ ତୀବ୍ର ସଂଘର୍ଷ ପରେ ବଡ଼ ଉତ୍ଥାନର ସୂଚକ।',
    },
    en: {
      name: 'Kaal Sarp Yoga Check',
      rule: 'All 7 classical planets hemmed strictly on one side of the Rahu–Ketu axis.',
      effect: 'Intensifies karmic focus, swings, and late breakthroughs when fully formed.',
    },
  },
};
