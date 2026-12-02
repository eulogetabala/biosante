/**
 * Catalogue des examens et plan tarifaire du laboratoire.
 *
 * Source : « PLAN tarifaire du laboratoire Groupe BIO-Santé Diagnostic ».
 * C'est la seule liste d'examens du site : le formulaire de rendez-vous, la
 * page /examens et l'aperçu de la page services la lisent toutes ici. Un tarif
 * se change donc à un seul endroit.
 *
 * Coquilles du document corrigées à la saisie (à faire valider par le labo) :
 * - Fer sérique « 7.5000 » → 7 500 ; Ferritine « 15.00 » → 15 000 ;
 *   GERH « 2.00 » → 2 000 (même prix que la GERF).
 * - « Prélèvement de George » → gorge ; « utéral » → urétral.
 * - La ligne « Gaz du sang — 55.00 » n'est pas reprise : elle fait doublon avec
 *   « Gaz du sang complet » et « classique », et son prix est illisible.
 *
 * Ce fichier n'a pas de directive client : la validation serveur s'en sert pour
 * n'accepter que des examens connus.
 */

export type PoleId = 'hematologie' | 'biochimie' | 'immuno' | 'microbio' | 'hormono' | 'toxico' | 'bilans'

export type Pole = {
  id: PoleId
  name: string
  /** Titre du service correspondant dans `lib/site.ts`, pour pré-remplir le formulaire. */
  service: string | null
  text: string
}

export const poles: Pole[] = [
  {
    id: 'bilans',
    name: 'Bilans',
    service: null,
    text: 'Des ensembles d’analyses regroupées, à un tarif forfaitaire.',
  },
  {
    id: 'hematologie',
    name: 'Hématologie',
    service: 'Hématologie',
    text: 'Le sang, ses cellules, sa coagulation.',
  },
  {
    id: 'biochimie',
    name: 'Biochimie & Biologie moléculaire',
    service: 'Biochimie & Biologie moléculaire',
    text: 'Métabolisme, organes, marqueurs et charges virales.',
  },
  {
    id: 'immuno',
    name: 'Immuno-sérologie',
    service: 'Immuno-sérologie',
    text: 'Dépistages, hépatites, sérologies infectieuses.',
  },
  {
    id: 'microbio',
    name: 'Microbiologie',
    service: 'Microbiologie',
    text: 'Cultures, antibiogrammes, parasitologie, paludisme.',
  },
  {
    id: 'hormono',
    name: 'Hormonologie',
    service: 'Hormonologie',
    text: 'Thyroïde, fertilité, grossesse et surrénales.',
  },
  {
    id: 'toxico',
    name: 'Toxicologie',
    service: 'Toxicologie',
    text: 'Recherche de drogues et de substances toxiques.',
  },
]

export type Exam = {
  id: string
  name: string
  /** Sigles et autres noms, affichés en petit et pris en compte par la recherche. */
  aka?: string
  /** Prix en francs CFA. */
  price: number
  pole: PoleId
  /** Composition, pour les bilans. */
  includes?: string[]
}

const e = (id: string, pole: PoleId, name: string, price: number, aka?: string): Exam => ({
  id,
  pole,
  name,
  price,
  ...(aka ? { aka } : {}),
})

export const exams: Exam[] = [
  /* Bilans ---------------------------------------------------------- */
  {
    id: 'bilan-prenatal',
    pole: 'bilans',
    name: 'Bilan prénatal',
    price: 50000,
    includes: [
      'NFS',
      'Goutte épaisse (GERH)',
      'Groupe sanguin & Rhésus',
      'Glycémie',
      'Créatinine',
      'Toxoplasmose',
      'Rubéole',
      'Bandelette urinaire',
      'Prélèvement vaginal',
      'ECBU + antibiogramme',
      'Électrophorèse de l’hémoglobine',
      'BW / syphilis',
      'Ag HBs',
      'SRV',
    ],
  },
  {
    id: 'bilan-prenuptial',
    pole: 'bilans',
    name: 'Bilan prénuptial',
    price: 80000,
    includes: [
      'Groupe sanguin & Rhésus',
      'Électrophorèse de l’hémoglobine',
      'SRV',
      'Ac anti-VHC',
      'Ag HBs',
    ],
  },
  {
    id: 'bilan-hepatique',
    pole: 'bilans',
    name: 'Bilan hépatique',
    price: 45000,
    includes: [
      'Ag HBs',
      'Ac anti-VHC',
      'Bilirubine totale et directe',
      'ASAT (GOT)',
      'ALAT (GPT)',
      'Gamma GT',
      'PAL',
      'Albumine',
      'TP',
    ],
  },
  {
    id: 'bilan-renal',
    pole: 'bilans',
    name: 'Bilan rénal',
    price: 30000,
    includes: ['NFS', 'Créatinine', 'Urée', 'Ionogramme', 'Bandelette urinaire', 'Acide urique'],
  },
  {
    id: 'bilan-lipidique',
    pole: 'bilans',
    name: 'Bilan lipidique',
    price: 21000,
    includes: ['Cholestérol total', 'Cholestérol HDL', 'Cholestérol LDL', 'Triglycérides'],
  },

  /* Hématologie ----------------------------------------------------- */
  e('nfs', 'hematologie', 'Numération formule sanguine', 4500, 'NFS · Hémogramme'),
  e('reticulocytes', 'hematologie', 'Numération + taux de réticulocytes', 9000),
  e('vs', 'hematologie', 'Vitesse de sédimentation', 2500, 'VS'),
  e('groupage', 'hematologie', 'Groupage sanguin', 5000, 'Groupe ABO · Rhésus · GSRH'),
  e('electrophorese-hb', 'hematologie', 'Électrophorèse de l’hémoglobine', 12000, 'Drépanocytose'),
  e('tp-inr', 'hematologie', 'TP / INR', 7000, 'Taux de prothrombine'),
  e('tca', 'hematologie', 'TCA', 7000, 'Temps de céphaline activée'),
  e('tp-tca', 'hematologie', 'TP / TCA', 12500),
  e('d-dimeres', 'hematologie', 'D-dimères', 15000),
  e('fibrinogene', 'hematologie', 'Fibrinogène', 17500),
  e('facteur-v', 'hematologie', 'Facteur V', 15000),
  e('facteur-x', 'hematologie', 'Facteur X', 15000),
  e('coombs-direct', 'hematologie', 'Test de Coombs direct', 15000),
  e('coombs-indirect', 'hematologie', 'Test de Coombs indirect', 15000, 'RAI'),

  /* Biochimie & biologie moléculaire -------------------------------- */
  e('glycemie', 'biochimie', 'Glycémie', 4500),
  e('hba1c', 'biochimie', 'Hémoglobine glyquée', 14000, 'HbA1c'),
  e('creatininemie', 'biochimie', 'Créatininémie', 4500, 'Créatinine'),
  e('creatinine-urinaire', 'biochimie', 'Créatinine urinaire', 5000),
  e('uree', 'biochimie', 'Azotémie', 5000, 'Urée'),
  e('acide-urique', 'biochimie', 'Acide urique', 5000, 'Uricémie'),
  e('ionogramme', 'biochimie', 'Ionogramme', 9000, 'Na · K · Cl'),
  e('chlorure', 'biochimie', 'Chlorure', 5000),
  e('calcium', 'biochimie', 'Calcium', 5000, 'Calcémie'),
  e('magnesemie', 'biochimie', 'Magnésémie', 5000, 'Magnésium'),
  e('phosphoremie', 'biochimie', 'Phosphorémie', 7000, 'Phosphore'),
  e('cholesterol-total', 'biochimie', 'Cholestérol total', 5000, 'CT'),
  e('cholesterol-hdl', 'biochimie', 'Cholestérol HDL', 6000),
  e('cholesterol-ldl', 'biochimie', 'Cholestérol LDL', 6000),
  e('triglycerides', 'biochimie', 'Triglycérides', 6000, 'TG'),
  e('transaminases', 'biochimie', 'Transaminases ASAT / ALAT', 7000, 'GOT · GPT'),
  e('ggt', 'biochimie', 'Gamma GT', 7000, 'GGT'),
  e('pal', 'biochimie', 'Phosphatases alcalines', 7000, 'PAL'),
  e('bilirubine-td', 'biochimie', 'Bilirubine totale et directe', 7000),
  e('bilirubine-indirecte', 'biochimie', 'Bilirubine indirecte', 3500),
  e('albuminemie', 'biochimie', 'Albuminémie', 7000, 'Albumine'),
  e('protidemie', 'biochimie', 'Protéines totales', 6000, 'Protidémie'),
  e('amylasemie', 'biochimie', 'Amylasémie', 10000, 'Amylase'),
  e('lipasemie', 'biochimie', 'Lipasémie', 15000, 'Lipase'),
  e('ldh', 'biochimie', 'Lactate déshydrogénase', 15000, 'LDH'),
  e('crp', 'biochimie', 'Protéine C réactive', 7000, 'CRP'),
  e('pct', 'biochimie', 'Procalcitonine', 10000, 'PCT'),
  e('ck-mb', 'biochimie', 'CK-MB', 15000),
  e('troponine', 'biochimie', 'Troponine', 15000),
  e('nt-probnp', 'biochimie', 'NT-proBNP', 17500),
  e('fer-serique', 'biochimie', 'Fer sérique', 7500, 'Sidérémie'),
  e('ferritine', 'biochimie', 'Ferritine', 15000),
  e('transferrine', 'biochimie', 'Transferrine', 17500),
  e('vitamine-d', 'biochimie', 'Vitamine D', 17500),
  e('vitamine-b9', 'biochimie', 'Vitamine B9', 17500, 'Folates'),
  e('vitamine-b12', 'biochimie', 'Vitamine B12', 17500),
  e('gaz-sang-complet', 'biochimie', 'Gaz du sang complet', 50000),
  e('gaz-sang-classique', 'biochimie', 'Gaz du sang classique', 30000, 'pH · PaO2 · PaCO2 · SaO2 · HCO3-'),
  e('bandelette-urinaire', 'biochimie', 'Bandelette urinaire', 5000, 'BU'),
  e('albuminurie-qualitative', 'biochimie', 'Albuminurie qualitative', 2500),
  e('albuminurie-quantitative', 'biochimie', 'Albuminurie quantitative', 7000),
  e('microalbuminurie-24h', 'biochimie', 'Micro-albuminurie de 24 h', 7500),
  e('proteinurie-24h', 'biochimie', 'Protéinurie de 24 h', 5000),
  e('psa-total', 'biochimie', 'PSA total', 15000, 'Antigène spécifique de la prostate'),
  e('psa-libre', 'biochimie', 'PSA libre', 15000, 'Antigène spécifique de la prostate'),
  e('afp', 'biochimie', 'Alpha-fœtoprotéine', 17500, 'AFP'),
  e('ca-125', 'biochimie', 'CA 125', 17500, 'Marqueur tumoral'),
  e('ca-19-9', 'biochimie', 'CA 19-9', 17500, 'Marqueur tumoral'),
  e('ca-15-3', 'biochimie', 'CA 15-3', 17500, 'Marqueur tumoral'),
  e('cv-vih', 'biochimie', 'Charge virale VIH', 75000),
  e('cv-vhb', 'biochimie', 'Charge virale hépatite B', 80000, 'VHB'),
  e('cv-vhc', 'biochimie', 'Charge virale hépatite C', 100000, 'VHC'),

  /* Immuno-sérologie ------------------------------------------------ */
  e('srv', 'immuno', 'Sérologie rétrovirale (test rapide)', 10000, 'SRV · VIH · RID'),
  e('vih-elisa', 'immuno', 'VIH ELISA', 15000),
  e('ag-hbs', 'immuno', 'Ag HBs', 10000, 'Hépatite virale B'),
  e('ac-anti-hbs', 'immuno', 'Ac anti-HBs', 15000),
  e('ac-anti-hbc', 'immuno', 'Ac anti-HBc', 15000),
  e('ac-anti-hbe', 'immuno', 'Ac anti-HBe', 15000),
  e('ac-anti-vhc', 'immuno', 'Ac anti-VHC', 10000, 'Hépatite virale C'),
  e('ac-anti-vhd', 'immuno', 'Ac anti-VHD', 15000, 'Hépatite virale D'),
  e('syphilis', 'immuno', 'BW ou TPHA / VDRL', 7500, 'Syphilis'),
  e('widal', 'immuno', 'Sérodiagnostic de Widal', 5000, 'SDWF · Typhoïde'),
  e('chlamydia', 'immuno', 'Chlamydia trachomatis', 14000),
  e('rubeole', 'immuno', 'Rubéole', 7500),
  e('h-pylori-sang', 'immuno', 'Helicobacter pylori dans le sang', 15000),
  e('h-pylori-selles', 'immuno', 'Helicobacter pylori dans les selles', 15000),
  e('aslo', 'immuno', 'ASLO', 7500, 'Antistreptolysine O'),
  e('arthri-test', 'immuno', 'Arthri-Test', 7500),
  e('facteurs-rhumatoides', 'immuno', 'Facteurs rhumatoïdes', 7500),
  e('waaler-rose', 'immuno', 'Waaler-Rose', 7500),
  e('ige', 'immuno', 'IgE totales', 12500, 'Allergie'),

  /* Microbiologie --------------------------------------------------- */
  e('tdr-palu', 'microbio', 'Test de dépistage rapide du paludisme', 1500, 'TDR paludisme'),
  e('gerh', 'microbio', 'Goutte épaisse — hématozoaires', 2000, 'GERH · Paludisme'),
  e('gerf', 'microbio', 'Goutte épaisse — filaires', 2000, 'GERF'),
  e('ecbu-atb', 'microbio', 'ECBU + antibiogramme', 8000, 'Examen cytobactériologique des urines'),
  e('ecb-simple', 'microbio', 'Examen cytobactériologique simple', 5000),
  e('compte-addis', 'microbio', 'Compte d’Addis', 7000, 'HLM'),
  e('eps', 'microbio', 'Examen parasitologique des selles', 5000, 'KAOP'),
  e('coproculture', 'microbio', 'Coproculture', 8500),
  e('hemocultures', 'microbio', 'Hémocultures', 15000),
  e('pv-atb', 'microbio', 'Prélèvement vaginal + antibiogramme', 8000, 'PV'),
  e('pv-simple', 'microbio', 'Prélèvement vaginal simple', 5000, 'PV'),
  e('pu-atb', 'microbio', 'Prélèvement urétral + antibiogramme', 8500),
  e('gorge-atb', 'microbio', 'Prélèvement de gorge + antibiogramme', 8500),
  e('glaire-cervicale', 'microbio', 'Glaire cervicale', 10000),
  e('pyoculture', 'microbio', 'Pyoculture', 8000, 'Pus'),
  e('spermogramme', 'microbio', 'Spermogramme et spermocytogramme', 15000),
  e('spermoculture', 'microbio', 'Spermoculture', 8500),
  e('liquide-ascite', 'microbio', 'Liquide d’ascite', 15000, 'Cyto · bactério · culture'),
  e('liquide-pleural', 'microbio', 'Liquide pleural', 15000, 'Cyto · bactério · culture'),
  e('liquide-peritoneal', 'microbio', 'Liquide péritonéal', 15000, 'Cyto · bactério · culture'),
  e('liquide-articulaire', 'microbio', 'Liquide articulaire', 15000, 'Cyto · bactério · culture'),

  /* Hormonologie ---------------------------------------------------- */
  e('tsh', 'hormono', 'TSH', 15000, 'Hormone thyréostimulante'),
  e('t4', 'hormono', 'T4', 15000, 'Thyroxine'),
  e('t4l', 'hormono', 'T4 libre', 15000, 'FT4 · T4L'),
  e('t3', 'hormono', 'T3', 15000, 'Tri-iodothyronine'),
  e('t3l', 'hormono', 'T3 libre', 15000, 'FT3 · T3L'),
  e('bhcg-plasma', 'hormono', 'Bêta-HCG plasmatique', 12500, 'Test de grossesse sanguin'),
  e('bhcg-urine', 'hormono', 'Bêta-HCG urinaire', 5000, 'Test de grossesse urinaire'),
  e('fsh', 'hormono', 'FSH', 17500, 'Hormone folliculo-stimulante'),
  e('lh', 'hormono', 'LH', 17500, 'Hormone lutéinisante'),
  e('oestradiol', 'hormono', 'Œstradiol', 17500),
  e('progesterone', 'hormono', 'Progestérone', 17500),
  e('prolactine', 'hormono', 'Prolactine', 15000, 'PRL'),
  e('amh', 'hormono', 'AMH', 17500, 'Hormone anti-müllérienne'),
  e('testosterone', 'hormono', 'Testostérone', 15000),
  e('cortisol', 'hormono', 'Cortisolémie', 17500, 'Cortisol'),
  e('pth', 'hormono', 'Parathormone', 17500, 'PTH'),
  e('peptide-c', 'hormono', 'Peptide C', 25000),

  /* Toxicologie ----------------------------------------------------- */
  e('drogues', 'toxico', 'Recherche de drogues et toxiques', 25000, 'Dépistage toxicologique'),
]

/** Les examens les plus demandés, proposés avant toute recherche (page /examens et formulaire). */
export const frequentExamIds = [
  'nfs',
  'glycemie',
  'tdr-palu',
  'gerh',
  'widal',
  'ecbu-atb',
  'ag-hbs',
  'srv',
  'bhcg-plasma',
  'crp',
  'bilan-prenatal',
  'bilan-lipidique',
]

export const examById = new Map(exams.map((exam) => [exam.id, exam]))
const examByName = new Map(exams.map((exam) => [exam.name, exam]))

export function examsOfPole(pole: PoleId): Exam[] {
  return exams.filter((exam) => exam.pole === pole)
}

const priceFormatter = new Intl.NumberFormat('fr-FR')

/** 15000 → « 15 000 FCFA ». */
export function formatPrice(value: number): string {
  return `${priceFormatter.format(value)} FCFA`
}

/** Minuscules sans accents, pour une recherche tolérante (« ecbu », « oestradiol »…). */
export function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/œ/g, 'oe')
    .toLowerCase()
}

export function matchesQuery(exam: Exam, query: string): boolean {
  const q = normalize(query.trim())
  if (!q) return true
  const haystack = normalize(`${exam.name} ${exam.aka ?? ''} ${exam.includes?.join(' ') ?? ''}`)
  return q.split(/\s+/).every((word) => haystack.includes(word))
}

/** Séparateur du champ caché `exams` du formulaire. */
export const EXAM_SEPARATOR = ' ; '

/**
 * Relit le champ `exams` envoyé par le formulaire et n'en garde que les examens
 * du catalogue : un texte libre glissé dans ce champ ne doit pas se retrouver
 * dans l'administration ni dans le message WhatsApp.
 */
export function parseExamNames(value: string): Exam[] {
  const seen = new Set<string>()
  const result: Exam[] = []
  for (const part of value.split(EXAM_SEPARATOR.trim())) {
    const exam = examByName.get(part.trim())
    if (exam && !seen.has(exam.id)) {
      seen.add(exam.id)
      result.push(exam)
    }
  }
  return result
}
