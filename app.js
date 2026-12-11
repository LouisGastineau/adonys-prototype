'use strict';

const KEY = 'adonys-local-v1';
const MEASUREMENTS_KEY = 'adonys-measurements-v1';
const ADVISOR_KEY = 'adonys-advisor-v1';
const STUDIO_KEY = 'adonys-studio-v3';
const STUDIO_TOPS = [
  { id: 'polo-noir', name: 'Le Polo — Noir', short: 'Polo Noir', desc: 'Maille piquée · col polo · monogramme brodé', img: 'assets/banque/polo%20noir/polo%204.jpg', color: '#1f2023' },
  { id: 'polo-bordeaux', name: 'Le Polo — Bordeaux', short: 'Polo Bordeaux', desc: 'Teinte signature · maille piquée · monogramme brodé', img: 'assets/banque/polo%20bordeau/polo%206.jpg', color: '#531d29' },
  { id: 'polo-ecru', name: 'Le Polo — Crème', short: 'Polo Crème', desc: 'Maille crème · col polo · monogramme brodé', img: 'assets/banque/polo%20creme/polo%202.jpg', color: '#efe6d6' }
];
const STUDIO_BOTTOMS = [
  { id: 'chino-noir', name: 'Le Chino — Noir', short: 'Chino Noir', desc: 'Gabardine mate · poches biais · coupe sur mesure', img: 'assets/banque/chino%20noir/9.jpg', color: '#222428' },
  { id: 'chino-ecru', name: 'Le Chino — Crème', short: 'Chino Crème', desc: 'Gabardine crème · tombé lumineux · poches biais', img: 'assets/banque/chino%20creme/4.jpg', color: '#e8dfcd' },
  { id: 'chino-marine', name: 'Le Chino — Bleu marine', short: 'Chino Bleu marine', desc: 'Gabardine marine · coupe droite · polyvalent', img: 'assets/banque/chino%20bleu/3.jpg', color: '#2b3c4d' }
];
const PANTS_FITS = ['Ajustée', 'Droite', 'Ample'];
const PANTS_HEMS = ['Court (cheville)', 'Net sur chaussure', 'Classique (léger cassé)'];
const STUDIO_DEFAULTS = {
  stature: 178, neck: 39, shoulders: 45, chest: 98, waist: 84, abdomen: 88, hips: 98,
  back: 45, front: 44, shirt: 70, arm: 63, biceps: 33, wrist: 17.5
};
const STUDIO_PRESETS = [
  { id: 'balanced', title: 'Équilibrée', badge: '1m78', summary: 'Proportions standard · poitrine 98 · taille 84', label: 'Équilibrée (1m78)', asymmetric: false, measures: { stature: 178, neck: 39, shoulders: 45, chest: 98, waist: 84, abdomen: 88, hips: 98, back: 45, front: 44, arm: 63, biceps: 33, wrist: 17.5 }, lower: { inseam: 81, thigh: 57, calf: 37 } },
  { id: 'athletic', title: 'Épaules marquées', badge: '1m82', summary: 'Carrure large · épaules 50 · poitrine 110', label: 'Épaules marquées (1m82)', asymmetric: false, measures: { stature: 182, neck: 41, shoulders: 50, chest: 110, waist: 82, abdomen: 84, hips: 97, back: 46, front: 46, arm: 65, biceps: 39, wrist: 18 }, lower: { inseam: 84, thigh: 60, calf: 39 } },
  { id: 'comfort', title: 'Aisance taille', badge: '1m76', summary: 'Confort buste & ventre · taille 104 · ventre 114', label: 'Aisance taille (1m76)', asymmetric: false, measures: { stature: 176, neck: 43, shoulders: 47, chest: 112, waist: 104, abdomen: 114, hips: 109, back: 45, front: 47, arm: 62, biceps: 37, wrist: 19 }, lower: { inseam: 79, thigh: 64, calf: 41 } },
  { id: 'tall', title: 'Grande stature', badge: '1m95', summary: 'Silhouette élancée · bras 70 · entrejambe 91', label: 'Grande stature (1m95)', asymmetric: false, measures: { stature: 195, neck: 40, shoulders: 48, chest: 102, waist: 86, abdomen: 89, hips: 101, back: 50, front: 49, arm: 70, biceps: 34, wrist: 18.5 }, lower: { inseam: 91, thigh: 59, calf: 38 } },
  { id: 'compact', title: 'Stature compacte', badge: '1m66', summary: 'Gabarit fin & compact · épaules 42 · taille 79', label: 'Stature compacte (1m66)', asymmetric: false, measures: { stature: 166, neck: 37, shoulders: 42, chest: 92, waist: 79, abdomen: 82, hips: 92, back: 41, front: 41, arm: 58, biceps: 31, wrist: 16.5 }, lower: { inseam: 74, thigh: 54, calf: 35 } },
  { id: 'asym', title: 'Asymétrie bras', badge: '1m79 · G/D', summary: 'Longueur séparée · bras G 60 cm / D 65 cm', label: 'Asymétrie bras (G / D)', asymmetric: true, measures: { stature: 179, neck: 39, shoulders: 46, chest: 99, waist: 85, abdomen: 88, hips: 98, back: 45, front: 44, 'arm-left': 60, 'arm-right': 65, 'biceps-left': 32, 'biceps-right': 36, 'wrist-left': 18.5, 'wrist-right': 17 }, lower: { inseam: 81, thigh: 57, calf: 37 } }
];
const STUDIO_GLOBAL_ADJUSTMENTS = [
  {
    id: 'stature',
    label: 'Stature générale',
    hint: 'Ajuste hauteur, dos, longueur de bras et entrejambe',
    readout: () => `${studioMeasureNumber('stature')} cm · entrejambe ${studioMeasureNumber('inseam')} cm`,
    options: [
      { id: 'compact', label: 'Compacte', sub: '~1m66', values: { stature: 166, back: 41, front: 41, arm: 58 }, lower: { inseam: 74 } },
      { id: 'medium', label: 'Moyenne', sub: '~1m78', values: { stature: 178, back: 45, front: 44, arm: 63 }, lower: { inseam: 81 } },
      { id: 'tall', label: 'Grande', sub: '~1m88', values: { stature: 188, back: 48, front: 47, arm: 67 }, lower: { inseam: 87 } },
      { id: 'xtall', label: 'Très grande', sub: '~1m96', values: { stature: 196, back: 50, front: 49, arm: 70 }, lower: { inseam: 92 } }
    ],
    matchId: () => {
      const s = studioMeasureNumber('stature');
      if (s <= 172) return 'compact';
      if (s <= 183) return 'medium';
      if (s <= 192) return 'tall';
      return 'xtall';
    }
  },
  {
    id: 'build',
    label: 'Carrure & épaules',
    hint: 'Ajuste largeur d’épaules, poitrine, cou et bras',
    readout: () => `Épaules ${studioMeasureNumber('shoulders')} cm · poitrine ${studioMeasureNumber('chest')} cm`,
    options: [
      { id: 'narrow', label: 'Fines', sub: '41 / 90 cm', values: { shoulders: 41, chest: 90, biceps: 30, neck: 37 } },
      { id: 'balanced', label: 'Équilibrées', sub: '45 / 98 cm', values: { shoulders: 45, chest: 98, biceps: 33, neck: 39 } },
      { id: 'broad', label: 'Larges', sub: '50 / 112 cm', values: { shoulders: 50, chest: 112, biceps: 39, neck: 41.5 } },
      { id: 'very-broad', label: 'Très larges', sub: '54 / 124 cm', values: { shoulders: 54, chest: 124, biceps: 43, neck: 44 } }
    ],
    matchId: () => {
      const sh = studioMeasureNumber('shoulders'), ch = studioMeasureNumber('chest');
      const score = (sh - 45) * 2 + (ch - 98) * 0.45;
      if (score <= -5) return 'narrow';
      if (score <= 6) return 'balanced';
      if (score <= 18) return 'broad';
      return 'very-broad';
    }
  },
  {
    id: 'midsection',
    label: 'Taille & aisance ventre',
    hint: 'Ajuste tour de taille, ventre et bassin',
    readout: () => `Taille ${studioMeasureNumber('waist')} cm · ventre ${studioMeasureNumber('abdomen')} cm`,
    options: [
      { id: 'slim', label: 'Fine', sub: '76 / 79 cm', values: { waist: 76, abdomen: 79, hips: 92 } },
      { id: 'balanced', label: 'Équilibrée', sub: '84 / 88 cm', values: { waist: 84, abdomen: 88, hips: 98 } },
      { id: 'comfort', label: 'Confort', sub: '98 / 106 cm', values: { waist: 98, abdomen: 106, hips: 107 } },
      { id: 'generous', label: 'Généreuse', sub: '116 / 126 cm', values: { waist: 116, abdomen: 126, hips: 118 } }
    ],
    matchId: () => {
      const mid = Math.max(studioMeasureNumber('waist'), studioMeasureNumber('abdomen'));
      if (mid <= 82) return 'slim';
      if (mid <= 95) return 'balanced';
      if (mid <= 114) return 'comfort';
      return 'generous';
    }
  },
  {
    id: 'legs',
    label: 'Jambes & cuisses',
    hint: 'Ajuste tour de cuisse et tour de mollet',
    readout: () => `Cuisse ${studioMeasureNumber('thigh')} cm · mollet ${studioMeasureNumber('calf')} cm`,
    options: [
      { id: 'slim', label: 'Fines', sub: '52 / 34 cm', lower: { thigh: 52, calf: 34 } },
      { id: 'balanced', label: 'Équilibrées', sub: '57 / 37 cm', lower: { thigh: 57, calf: 37 } },
      { id: 'strong', label: 'Fortes', sub: '65 / 42 cm', lower: { thigh: 65, calf: 42 } }
    ],
    matchId: () => {
      const t = studioMeasureNumber('thigh');
      if (t <= 54) return 'slim';
      if (t <= 60) return 'balanced';
      return 'strong';
    }
  }
];
const STUDIO_MEASURE_GROUPS = [
  {
    name: 'Tours du corps',
    items: [
      ['neck', 'Tour de cou', 'Autour de la base du cou, sans serrer.', 33, 52, 0.5, false],
      ['chest', 'Tour de poitrine', 'Autour de la partie la plus forte de la poitrine ; gardez le ruban horizontal.', 78, 150, 1, false],
      ['waist', 'Tour de taille', 'Au creux naturel de la taille, sans rentrer le ventre.', 64, 150, 1, false],
      ['abdomen', 'Tour de ventre', 'Autour de la partie la plus forte du ventre.', 66, 160, 1, false],
      ['hips', 'Tour de bassin', 'Autour de la partie la plus forte du bassin.', 80, 160, 1, false]
    ]
  },
  {
    name: 'Épaules et longueurs',
    items: [
      ['stature', 'Stature', 'Votre hauteur totale, sans chaussures.', 145, 210, 1, false],
      ['shoulders', 'Largeur d’épaules', 'Entre les extrémités des épaules, dans le dos.', 36, 62, 0.5, false],
      ['back', 'Longueur dos', 'De la base du cou dans le dos jusqu’à la taille naturelle.', 36, 58, 0.5, false]
    ]
  },
  {
    name: 'Bras et poignets',
    asymmetric: true,
    items: [
      ['arm', 'Longueur de bras', 'De l’extrémité de l’épaule au poignet, bras légèrement fléchi.', 48, 80, 0.5, false],
      ['biceps', 'Tour de bras', 'Autour de la partie la plus forte du haut du bras, sans serrer.', 22, 54, 0.5, false],
      ['wrist', 'Tour de poignet', 'Autour du poignet, sans ajouter d’aisance.', 13, 25, 0.5, false]
    ]
  },
  {
    name: 'Jambes',
    items: [
      ['inseam', 'Entrejambe', 'De l’entrejambe jusqu’à la malléole, jambe tendue.', 64, 100, 1, true],
      ['thigh', 'Tour de cuisse', 'Autour de la partie la plus forte de la cuisse, sans serrer.', 42, 84, 1, true],
      ['calf', 'Tour de mollet', 'Autour de la partie la plus forte du mollet.', 28, 54, 0.5, true]
    ]
  }
];
const STUDIO_REFERENCE_PARAMS = {
  stature: 178, shoulders: 45, neck: 39, chest: 98, waist: 84, abdomen: 88, hips: 98,
  back: 45, inseam: 81, thigh: 57, calf: 37,
  asymmetric: false, armLeft: 63, armRight: 63,
  topFit: 'Droite', wearing: 'Hors du pantalon',
  pantsFit: 'Droite', pantsHem: 'Net sur chaussure'
};
const STUDIO_AI = {
  remoteUrl: 'https://adonys-conseiller-ia.adonys-mdsu.workers.dev/studio-generate'
};
const freshStudio = () => ({
  photoZoom: 'full',
  mode: 'both',
  tab: 'garde-robe',
  measureGroup: 0,
  autoGeneratePending: false,
  topId: 'polo-bordeaux',
  bottomId: 'chino-ecru',
  topMaterial: 'Maille piquée coton',
  showGuides: false,
  pants: { fit: 'Droite', hem: 'Net sur chaussure', material: 'Gabardine de coton' },
  lower: { inseam: '', thigh: '', calf: '' }
});
let studioState = freshStudio();
const studioPhotoCache = new Map();
const studioRefDataCache = new Map();
let studioAiHealth = { checked: false, configured: false, provider: '', model: '' };
let photoRenderState = {
  busy: false,
  isAiGenerated: false,
  provider: '',
  model: '',
  renderedParams: null,
  renderedSig: '',
  renderedSrcKey: '',
  imageSrc: '',
  error: '',
  needsConfig: false,
  token: 0
};
try {
  const savedStudio = JSON.parse(sessionStorage.getItem(STUDIO_KEY) || 'null');
  if (savedStudio?.version === 1) {
    const base = freshStudio();
    studioState = {
      ...base,
      ...savedStudio,
      autoGeneratePending: false,
      pants: { ...base.pants, ...(savedStudio.pants || {}) },
      lower: { ...base.lower, ...(savedStudio.lower || {}) }
    };
  }
} catch {}
const ASSISTANT = {
  // Renommez ici dès que vous aurez choisi les prénoms de vos assistants :
  name: 'Votre conseiller',
  role: 'Stylisme, morphologie, matières & maison Adonys',
  // URL du proxy Cloudflare Worker relié au moteur Gemini 2.5 Flash (clé protégée côté serveur)
  apiUrl: 'https://adonys-conseiller-ia.adonys-mdsu.workers.dev/chat',
  personas: {
    homme: { id: 'homme', shortLabel: 'Homme', name: 'Votre conseiller', image: 'assets/assistant/conseiller.png', alt: 'Portrait du conseiller personnel Adonys' },
    femme: { id: 'femme', shortLabel: 'Femme', name: 'Votre conseillère', image: 'assets/assistant/conseillere.png', alt: 'Portrait de la conseillère personnelle Adonys' }
  }
};
const ADVISOR_STARTERS = [
  'J’ai un pantalon bleu marine : comment l’associer ?',
  'Épaules larges ou taille fine : quelle coupe choisir ?',
  'Quelle coupe et quelle couleur de chino pour aller avec un polo crème ?',
  'Comment adapter une pièce pour le confort assis ou une asymétrie ?'
];
const PRICE = 109;
const SHIPPING = 5;
const COLORS = [['Bordeaux', '#561c24'], ['Crème', '#f2ead9'], ['Noir', '#1f1f21']];
const POLO_GALLERY = {
  'Bordeaux': [
    { label: 'Vue principale', src: 'assets/banque/polo%20bordeau/polo%206.jpg', alt: 'Polo sur mesure Le Polo coloris bordeaux, vue principale' },
    { label: 'Détail col', src: 'assets/banque/polo%20bordeau/polo%207.jpg', alt: 'Détail du col, patte de boutonnage et étiquette Adonys du Polo bordeaux' }
  ],
  'Crème': [
    { label: 'Vue principale', src: 'assets/banque/polo%20creme/polo%202.jpg', alt: 'Polo sur mesure Le Polo coloris crème, vue principale' },
    { label: 'Détail col', src: 'assets/banque/polo%20creme/polo%201.jpg', alt: 'Détail du col, patte de boutonnage et étiquette Adonys du Polo crème' }
  ],
  'Noir': [
    { label: 'Vue principale', src: 'assets/banque/polo%20noir/polo%204.jpg', alt: 'Polo sur mesure Le Polo coloris noir, vue principale' },
    { label: 'Détail col', src: 'assets/banque/polo%20noir/polo%203.jpg', alt: 'Détail du col, patte de boutonnage et étiquette Adonys du Polo noir' }
  ]
};
const CHINO_COLORS = [['Crème', '#dfd4be'], ['Bleu marine', '#1b2438'], ['Noir', '#1f1f21']];
const CHINO_GALLERY = {
  'Crème': [
    { label: 'Face', src: 'assets/banque/chino%20creme/4.jpg', alt: 'Pantalon chino sur mesure Le Chino coloris crème, vue de face' },
    { label: 'Dos', src: 'assets/banque/chino%20creme/5.jpg', alt: 'Pantalon chino sur mesure Le Chino coloris crème, vue de dos' },
    { label: 'Détail', src: 'assets/banque/chino%20creme/6.jpg', alt: 'Détail de la taille, poche et étiquette Adonys du Chino crème' }
  ],
  'Bleu marine': [
    { label: 'Face', src: 'assets/banque/chino%20bleu/3.jpg', alt: 'Pantalon chino sur mesure Le Chino coloris bleu marine, vue de face' },
    { label: 'Dos', src: 'assets/banque/chino%20bleu/1.jpg', alt: 'Pantalon chino sur mesure Le Chino coloris bleu marine, vue de dos' },
    { label: 'Détail', src: 'assets/banque/chino%20bleu/2.jpg', alt: 'Détail de la taille, poche et étiquette Adonys du Chino bleu marine' }
  ],
  'Noir': [
    { label: 'Face', src: 'assets/banque/chino%20noir/9.jpg', alt: 'Pantalon chino sur mesure Le Chino coloris noir, vue de face' },
    { label: 'Dos', src: 'assets/banque/chino%20noir/7.jpg', alt: 'Pantalon chino sur mesure Le Chino coloris noir, vue de dos' },
    { label: 'Détail', src: 'assets/banque/chino%20noir/8.jpg', alt: 'Détail de la taille, poche et étiquette Adonys du Chino noir' }
  ]
};
const MATERIALS = [['Maille piquée coton', 'Respirante et structurée, tenue impeccable.', 'cotton'], ['Coton-élasthanne', 'Souple et douce pour bouger librement.', 'blend'], ['Jersey de coton peigné', 'Un toucher lisse et léger, seconde peau.', 'linen'], ['Me faire conseiller', 'Partons de vos besoins de confort.', '']];
const CHINO_MATERIALS = [['Gabardine de coton', 'Une tenue nette et structurée, trois saisons.', 'cotton'], ['Twill coton-élasthanne', 'Un soupçon d’élasticité pour bouger librement.', 'blend'], ['Coton-lin', 'Une toile légère et respirante aux beaux jours.', 'linen'], ['Me faire conseiller', 'Partons de vos besoins de confort.', '']];
const NEEDS = ['Col trop serré', 'Épaules mal ajustées', 'Poitrine trop serrée', 'Tissu qui baille à la taille', 'Manches trop longues ou courtes', 'Longueur de polo inadaptée'];
const CHINO_NEEDS = ['Taille qui serre ou qui baille', 'Cuisses trop étroites', 'Longueur de jambe inadaptée', 'Entrejambe qui tire en marchant', 'Genoux ou mollets trop serrés', 'Hauteur de taille inconfortable'];
const COMFORT = ['Doux au toucher', 'Extensible', 'Léger', 'Facile d’entretien', 'Peu de frottements', 'Opaque'];
const CHINO_COMFORT = ['Doux au toucher', 'Extensible', 'Respirant', 'Tenue impeccable', 'Peu de frottements', 'Infroissable'];
const GROUPS = [
  [['neck', 'Tour de cou', 'Autour de la base du cou, sans serrer.'], ['chest', 'Tour de poitrine', 'Autour de la partie la plus forte de la poitrine ; gardez le ruban horizontal.'], ['waist', 'Tour de taille', 'Au creux naturel de la taille, sans rentrer le ventre.'], ['abdomen', 'Tour de ventre', 'Autour de la partie la plus forte du ventre.'], ['hips', 'Tour de bassin', 'Autour de la partie la plus forte du bassin.']],
  [['stature', 'Stature', 'Votre hauteur totale, sans chaussures.'], ['shoulders', 'Largeur d’épaules', 'Entre les extrémités des épaules, dans le dos ; faites-vous aider.'], ['back', 'Longueur dos jusqu’à la taille', 'De la base du cou dans le dos jusqu’à la taille naturelle.'], ['front', 'Longueur devant jusqu’à la taille', 'Du point haut de l’épaule, à la base du cou, jusqu’à la taille, en passant sur la poitrine.'], ['shirt', 'Longueur souhaitée de polo', 'De la base du cou dans le dos jusqu’au bas souhaité. À confirmer selon la façon de le porter.']],
  [['arm', 'Longueur de bras', 'De l’extrémité de l’épaule au poignet, bras légèrement fléchi.'], ['biceps', 'Tour de bras', 'Autour de la partie la plus forte du haut du bras, sans serrer.'], ['wrist', 'Tour de poignet', 'Autour du poignet, sans ajouter vous-même d’aisance.']]
];
const CHINO_GROUPS = [
  [['waist', 'Tour de taille', 'À l’endroit où vous aimez porter la ceinture, sans serrer.'], ['abdomen', 'Tour de ventre', 'Autour de la partie la plus forte du ventre, utile pour l’aisance assise.'], ['hips', 'Tour de bassin', 'Autour de la partie la plus forte du bassin, pieds joints.']],
  [['stature', 'Stature', 'Votre hauteur totale, sans chaussures.'], ['inseam', 'Longueur d’entrejambe', 'De l’entrejambe jusqu’à la malléole, jambe tendue.'], ['outseam', 'Longueur extérieure de jambe', 'De la taille jusqu’au bas souhaité sur le côté extérieur.'], ['rise', 'Hauteur de fourche', 'De la ceinture devant à la ceinture dos en passant par l’entrejambe.']],
  [['thigh', 'Tour de cuisse', 'Autour de la partie la plus forte de la cuisse, sans serrer.'], ['knee', 'Tour de genou', 'Autour du genou légèrement fléchi.'], ['calf', 'Tour de mollet', 'Autour de la partie la plus forte du mollet.'], ['ankle', 'Ouverture de cheville', 'Tour souhaité au bas du pantalon, au niveau de la cheville.']]
];
const MEASURE_RANGES = {
  neck: [20, 70, 39], chest: [50, 200, 96], waist: [40, 200, 82],
  abdomen: [40, 220, 88], hips: [50, 220, 98], stature: [100, 230, 175],
  shoulders: [20, 80, 45], back: [20, 90, 44], front: [20, 90, 44],
  shirt: [35, 130, 74], arm: [25, 100, 62], biceps: [15, 80, 32], wrist: [8, 40, 17],
  inseam: [55, 110, 80], outseam: [75, 135, 104], rise: [18, 45, 27],
  thigh: [35, 90, 58], knee: [25, 65, 39], calf: [22, 60, 37], ankle: [15, 45, 22]
};
const GROUP_NAMES = ['Tours du corps', 'Épaules et longueurs', 'Bras et poignets'];
const PRODUCTS = {
  polo: {
    id: 'polo',
    route: 'produit',
    eyebrow: 'La première pièce / 01',
    category: 'Polo sur mesure',
    breadcrumb: 'Polos',
    name: 'Le Polo',
    possessive: 'Votre Polo',
    articleLabel: 'polo',
    editLabel: 'Modifier mon polo',
    startCta: 'Personnaliser mon polo',
    verifyCta: 'Vérifier mon polo →',
    price: PRICE,
    image: 'assets/banque/polo%20bordeau/polo%206.jpg',
    imageAlt: 'Polo sur mesure Le Polo coloris bordeaux',
    gallery: POLO_GALLERY,
    tagline: 'Une maille intemporelle.<br>Une coupe à faire vôtre.',
    description: 'Un polo en maille piquée, façonné selon vos proportions. Coupe, col, couleur et matière s’adaptent à votre silhouette.',
    tags: ['Adapté à vos mesures', '3 couleurs proposées', 'Accompagnement possible'],
    customDetails: 'Coupe, port, col polo, couleur et matière, avec prise en compte du confort assis et des asymétries.',
    needsQuestion: 'Qu’est-ce qui ne vous convient généralement pas dans les polos que vous essayez ?',
    needs: NEEDS,
    needsPlaceholder: 'Ex. : plus d’aisance quand je tends les bras, une manche plus courte…',
    fasteningLabel: 'Facilité à enfiler ou à fermer le polo',
    colors: COLORS,
    materials: MATERIALS,
    comfort: COMFORT,
    fabricPlaceholder: 'Ex. : mailles rêches, étiquettes dans le cou…',
    groupNames: GROUP_NAMES,
    asymmetricGroupLabel: 'groupe 3 (Bras et poignets)',
    measureNote: 'Centimètres · mesures du corps, sauf longueur souhaitée de polo.',
    defaults: { fit: 'Droite', wearing: 'Hors du pantalon', collar: 'Col polo', sleeves: 'Longues', color: 'Bordeaux', material: 'Maille piquée coton' }
  },
  chino: {
    id: 'chino',
    route: 'produit-chino',
    eyebrow: 'La deuxième pièce / 02',
    category: 'Pantalon chino sur mesure',
    breadcrumb: 'Pantalons',
    name: 'Le Chino',
    possessive: 'Votre Chino',
    articleLabel: 'chino',
    editLabel: 'Modifier mon chino',
    startCta: 'Personnaliser mon chino',
    verifyCta: 'Vérifier mon chino →',
    price: 69,
    image: 'assets/banque/chino%20creme/4.jpg',
    imageAlt: 'Pantalon chino sur mesure Le Chino coloris crème',
    gallery: CHINO_GALLERY,
    tagline: 'Un tombé juste.<br>Une allure libre au quotidien.',
    description: 'Un pantalon chino en gabardine façonné selon vos proportions. Coupe, hauteur de taille, pinces et bas de jambe s’adaptent à votre silhouette.',
    tags: ['Coupe & longueurs sur mesure', '3 couleurs proposées', 'Confort assis & asymétries'],
    customDetails: 'Coupe de jambe, hauteur de taille, pinces, finition du bas (ourlet ou revers), couleur et matière. Vos préférences de confort et vos asymétries sont prises en compte.',
    needsQuestion: 'Qu’est-ce qui ne vous convient généralement pas dans les pantalons et chinos que vous essayez ?',
    needs: CHINO_NEEDS,
    needsPlaceholder: 'Ex. : plus d’aisance aux cuisses, une jambe légèrement plus courte…',
    fasteningLabel: 'Facilité à enfiler ou à fermer le pantalon',
    colors: CHINO_COLORS,
    materials: CHINO_MATERIALS,
    comfort: CHINO_COMFORT,
    fabricPlaceholder: 'Ex. : toiles trop rigides, coutures épaisses à la taille…',
    groupNames: ['Taille et bassin', 'Longueurs et fourche', 'Volumes de jambe'],
    asymmetricGroupLabel: 'groupe 3 (Volumes de jambe)',
    measureNote: 'Centimètres · vos mesures de taille, bassin et stature sont partagées automatiquement avec le polo.',
    defaults: { fit: 'Droite', rise: 'Moyenne', pleats: 'Sans pinces', hem: 'Ourlet simple', color: 'Crème', material: 'Gabardine de coton' }
  }
};
const PRODUCT_LIST = [PRODUCTS.polo, PRODUCTS.chino];
const productOf = c => PRODUCTS[c?.productId] || PRODUCTS.polo;
const formatCollar = collar => /^col\b/i.test(String(collar || '')) ? String(collar).toLowerCase() : `col ${String(collar || '').toLowerCase()}`;
function rangeProgress(value, min, max) {
  return Math.max(0, Math.min(100, (Number(value) - Number(min)) / (Number(max) - Number(min)) * 100));
}
function storedConfig(c) {
  return { ...c, measures: c.keepMeasurements === true ? c.measures : {}, shareMeasurements: false };
}
function loadRememberedMeasurements() {
  try {
    const remembered = JSON.parse(localStorage.getItem(MEASUREMENTS_KEY) || 'null');
    if (remembered && typeof remembered === 'object' && !Array.isArray(remembered)) return remembered;
  } catch { storageWorks = false; }
  return null;
}
function rememberMeasurements() {
  try {
    if (state.draft.keepMeasurements) localStorage.setItem(MEASUREMENTS_KEY, JSON.stringify(state.draft.measures));
    else localStorage.removeItem(MEASUREMENTS_KEY);
  } catch { announce('Impossible de conserver ou d’effacer les mesures dans ce navigateur.'); }
}
const fresh = (productId = 'polo') => {
  const prod = PRODUCTS[productId] || PRODUCTS.polo;
  return { productId: prod.id, needs: [], needsNote: '', asymmetric: false, seated: false, fastening: false, fit: prod.defaults.fit, wearing: prod.defaults.wearing || '', collar: prod.defaults.collar || '', sleeves: prod.defaults.sleeves || '', rise: prod.defaults.rise || '', pleats: prod.defaults.pleats || '', hem: prod.defaults.hem || '', color: prod.defaults.color, customColor: '', material: prod.defaults.material, comfort: [], fabricNote: '', measures: {}, shareMeasurements: false, keepMeasurements: false, help: false };
};
const freshWithRemembered = (productId = 'polo') => {
  const next = fresh(productId);
  const remembered = loadRememberedMeasurements();
  if (remembered) {
    next.measures = clone(remembered);
    next.keepMeasurements = true;
  }
  return next;
};
let state = { draft: fresh(), cart: [], editingId: null };
let order = null;
let customerDraft = {};
let measureGroup = 0;
let lastConfigRoute = '';
let productViewState = { polo: 'Bordeaux', chino: 'Crème' };
let lightboxState = { open: false, items: [], index: 0, title: '' };
let storageWorks = true;
let advisorState = {
  messages: [],
  busy: false,
  speaking: false,
  persona: 'homme',
  status: 'checking', // 'checking' | 'online' | 'offline'
  error: ''
};
let speakingTimer = null;
try {
  const savedChat = JSON.parse(sessionStorage.getItem(ADVISOR_KEY) || 'null');
  if (savedChat?.version === 1) {
    if (Array.isArray(savedChat.messages)) {
      advisorState.messages = savedChat.messages.filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string').slice(-24);
    }
    if (savedChat.persona === 'femme' || savedChat.persona === 'homme') advisorState.persona = savedChat.persona;
  }
} catch {}
const activePersona = () => ASSISTANT.personas[advisorState.persona] || ASSISTANT.personas.homme;
try {
  const saved = JSON.parse(sessionStorage.getItem(KEY) || 'null');
  if (saved?.version === 1 && Array.isArray(saved.cart)) {
    const savedId = saved.draft?.productId === 'chino' ? 'chino' : 'polo';
    const normalizeConfig = cfg => {
      if (cfg.productId === 'chino' && (cfg.color === 'Beige sable' || cfg.color === 'Écru')) return { ...cfg, color: 'Crème' };
      if (cfg.productId === 'polo') {
        const next = { ...cfg, sleeves: 'Longues' };
        if (!POLO_GALLERY[next.color] && next.color !== 'Autre couleur' && next.color !== 'À définir avec l’atelier') next.color = 'Bordeaux';
        return next;
      }
      return cfg;
    };
    state = { draft: normalizeConfig({ ...fresh(savedId), ...saved.draft, productId: savedId }), cart: saved.cart.filter(x => x && typeof x.id === 'string' && x.config?.measures).map(x => ({ ...x, config: normalizeConfig({ ...fresh(x.config.productId), ...x.config, productId: x.config.productId === 'chino' ? 'chino' : 'polo' }) })), editingId: saved.editingId || null };
    for (const key of ['needs', 'comfort']) if (!Array.isArray(state.draft[key])) state.draft[key] = [];
    if (!state.draft.measures || typeof state.draft.measures !== 'object') state.draft.measures = {};
    if (!state.cart.some(x => x.id === state.editingId)) state.editingId = null;
  }
} catch { storageWorks = false; }
state.draft = storedConfig(state.draft);
state.cart = state.cart.map(item => ({ ...item, config: storedConfig(item.config) }));
if (!state.editingId) {
  const remembered = loadRememberedMeasurements();
  if (remembered) {
    state.draft.measures = remembered;
    state.draft.keepMeasurements = true;
  }
}
const main = document.getElementById('main');
const dialog = document.getElementById('modal');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = n => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const clone = x => JSON.parse(JSON.stringify(x));
const route = () => location.hash.slice(1).split('?')[0] || 'catalogue';
const colorValue = c => {
  const prod = productOf(c);
  return prod.colors.find(x => x[0] === c.color)?.[1] || COLORS.find(x => x[0] === c.color)?.[1] || '#ddc8a4';
};
const colorName = c => c.color === 'Autre couleur' ? c.customColor.trim() || 'Autre couleur à préciser' : c.color;
const cartSubtotal = (items = state.cart) => items.reduce((sum, item) => sum + productOf(item.config).price, 0);

function save() {
  try { sessionStorage.setItem(KEY, JSON.stringify({ version: 1, ...state, draft: storedConfig(state.draft), cart: state.cart.map(item => ({ ...item, config: storedConfig(item.config) })) })); } catch { storageWorks = false; }
  const countEl = document.getElementById('cart-count');
  if (countEl) {
    countEl.textContent = state.cart.length;
    countEl.classList?.toggle('has-items', state.cart.length > 0);
  }
  document.querySelector('.cart-link')?.setAttribute('aria-label', `Mon panier, ${state.cart.length} article${state.cart.length > 1 ? 's' : ''}`);
}
let announceTimer = null;
function announce(message) {
  const el = document.getElementById('announcement');
  if (!el) return;
  if (el.textContent === message && typeof setTimeout === 'function') {
    el.textContent = '';
    clearTimeout(announceTimer);
    announceTimer = setTimeout(() => { el.textContent = message; }, 40);
  } else {
    el.textContent = message;
  }
}
function go(to) { if (route() === to) render(true); else location.hash = to; }
function button(text, action, attrs = '', secondary = false) { return `<button type="button" class="button${secondary ? ' secondary' : ''}" data-action="${action}" ${attrs}>${text}</button>`; }
function link(text, to, secondary = false) { return `<a class="button${secondary ? ' secondary' : ''}" href="#${to}">${text}</a>`; }
function intro(kicker, title, description) { return `<div class="page-intro"><span class="eyebrow">${kicker}</span><h1>${title}</h1><p>${description}</p></div>`; }
function crumb(items) { return `<nav class="breadcrumbs" aria-label="Fil d’Ariane"><ol><li><a href="#catalogue">La collection</a></li>${items.map((x, i) => `<li><span aria-hidden="true">/</span><span${i === items.length - 1 ? ' aria-current="page"' : ''}>${x}</span></li>`).join('')}</ol></nav>`; }
function field(label, key, placeholder = '', type = 'text') { return `<label class="field">${label}<input type="${type}" data-bind="${key}" value="${esc(state.draft[key])}" placeholder="${esc(placeholder)}" maxlength="180"></label>`; }
function textarea(label, key, placeholder) { return `<label class="field">${label} <small>Facultatif</small><textarea data-bind="${key}" rows="3" maxlength="1200" placeholder="${esc(placeholder)}">${esc(state.draft[key])}</textarea></label>`; }
function checkbox(label, key, value, checked, describedBy = '') { return `<label class="check"><input type="checkbox" ${value ? `data-list="${key}" value="${esc(value)}"` : `data-bind="${key}"`} ${checked ? 'checked' : ''} ${describedBy ? `aria-describedby="${describedBy}"` : ''}>${esc(label)}</label>`; }
function choices(label, key, values) { return `<fieldset><legend>${label}</legend><div class="choices">${values.map(x => `<label class="choice"><input type="radio" name="${key}" data-bind="${key}" value="${esc(x)}" ${state.draft[key] === x ? 'checked' : ''}><span>${esc(x)}</span></label>`).join('')}</div></fieldset>`; }
function select(label, key, values) { return `<label class="field">${label}<select data-bind="${key}">${values.map(x => `<option ${state.draft[key] === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`; }

function productMediaFor(c = state.draft, viewIndex = 0) {
  const prod = productOf(c);
  if (prod.gallery) {
    const views = prod.gallery[c?.color] || prod.gallery[prod.defaults.color] || Object.values(prod.gallery)[0];
    if (views?.length) return views[viewIndex] || views[0];
  }
  return { src: prod.image, alt: prod.imageAlt, label: '' };
}
function shirt(c = state.draft, decorative = false, viewIndex = 0) {
  const media = productMediaFor(c, viewIndex);
  return `<img class="shirt-art" src="${media.src}" alt="${decorative ? '' : esc(media.alt)}">`;
}
function adaptiveBadgesHtml(c) {
  const tags = [
    c.asymmetric ? 'Asymétrique G/D' : '',
    c.seated ? 'Confort assis' : '',
    c.fastening ? 'Enfilage facilité' : ''
  ].filter(Boolean);
  return tags.length ? `<div class="preview-adaptive">${tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : '';
}
function adaptiveContextNotice(c, step) {
  const notes = [];
  if (c.seated) {
    notes.push(step === 'coupe'
      ? (c.productId === 'chino' ? 'Confort assis activé : aisance supplémentaire prévue à la taille, aux cuisses et à la fourche.' : 'Confort assis activé : aisance prévue au ventre et bas de polo pensé pour ne pas tirer.')
      : 'Confort assis activé : privilégiez une matière souple ou légèrement extensible.');
  }
  if (c.fastening) {
    notes.push(step === 'coupe'
      ? 'Enfilage facilité activé : options de fermeture simplifiée (boutonnage adapté ou aimants discrets à valider avec l’atelier).'
      : 'Enfilage facilité activé : nous privilégions des tissus souples et agréables à manipuler.');
  }
  return notes.length ? `<div class="notice adaptive-notice"><strong>Adaptation atelier active :</strong> ${notes.join(' ')}</div>` : '';
}
function previewSummaryHtml(c) {
  const prod = productOf(c);
  const swatch = c.color !== 'Autre couleur' && c.color !== 'À définir avec l’atelier'
    ? `<i class="preview-swatch-dot" style="background:${colorValue(c)}" aria-hidden="true"></i>`
    : '';
  if (prod.id === 'chino') {
    return `${esc(c.fit)} · taille ${esc(String(c.rise).toLowerCase())}<br>${swatch}${esc(colorName(c))} · ${esc(c.material)}<br>${esc(c.pleats)} · ${esc(c.hem)}`;
  }
  return `${esc(c.fit)} · ${esc(c.collar)}<br>${swatch}${esc(colorName(c))} · ${esc(c.material)}<br>${esc(c.wearing)}`;
}
function comfortTagsHtml(c) {
  return c.comfort?.length
    ? `<div class="cabine-comfort-tags" aria-label="Priorités de confort">${c.comfort.map(t => `<span>${esc(t)}</span>`).join('')}</div>`
    : '';
}
function preview() {
  const c = state.draft, prod = productOf(c);
  return `<aside class="preview-panel preview-panel--compact-mobile" aria-label="Aperçu de votre ${esc(prod.articleLabel)}"><span class="eyebrow">Votre pièce, en cours</span>${shirt(c)}<h2 class="preview-title">${esc(prod.name)}</h2><div class="preview-tags">${previewSummaryHtml(c)}</div>${adaptiveBadgesHtml(c)}${comfortTagsHtml(c)}<hr><div class="preview-price"><span>Votre ${esc(prod.articleLabel)}</span><span>${eur(prod.price)}</span></div><p class="small">Photo de référence. Vos choix de coupe, tissu et couleur sont enregistrés dans le récapitulatif.</p><a class="advisor-inline-link" href="#cabine" data-action="open-cabine-from-garment" data-source="draft">Simuler sur mon mannequin Studio Photo →</a><a class="advisor-inline-link" href="#conseiller">Demander l’avis de ${esc(ASSISTANT.name.toLowerCase())} →</a></aside>`;
}
function editingBanner() {
  if (!state.editingId) return '';
  const prod = productOf(state.draft);
  return `<div class="editing-banner"><span>Modification de <strong>${esc(prod.name)}</strong> dans votre panier.</span><a href="#recap" class="text-link">Enregistrer au récapitulatif →</a></div>`;
}
function steps(current) { return `<nav class="steps" aria-label="Étapes de personnalisation">${[['besoins', 'Vos besoins'], ['coupe', 'La coupe'], ['tissu', 'Le tissu'], ['mesures', 'Vos mesures'], ['recap', 'Votre pièce']].map(([to, label], i) => `<a href="#${to}" ${current === to ? 'aria-current="step"' : ''}><span>${i + 1}</span>${label}</a>`).join('')}</nav>`; }
function config(current, kicker, title, description, body, previous, next, nextLabel) {
  return `${steps(current)}<div class="container">${editingBanner()}${intro(kicker, title, description)}<div class="config-layout"><div class="form-stack">${body}<div class="form-actions">${link('← Retour', previous, true)}${link(`${nextLabel} <span class="arrow" aria-hidden="true">→</span>`, next)}</div></div><div id="live-preview">${preview()}</div></div></div>`;
}
function catalog() {
  const countLabel = String(PRODUCT_LIST.length).padStart(2, '0');
  const productCards = PRODUCT_LIST.map((prod, idx) => {
    const swatches = prod.gallery
      ? `<span class="editorial-card-swatches" aria-label="${prod.colors.length} couleurs proposées">${prod.colors.map(([name, hex]) => `<i style="background:${hex}" title="${esc(name)}" aria-hidden="true"></i>`).join('')}<span>${prod.colors.map(([name]) => esc(name)).join(' · ')}</span></span>`
      : '';
    return `<article class="editorial-card"><div class="editorial-card-media"><a href="#${prod.route}" class="editorial-card-link" aria-label="Découvrir ${esc(prod.name)} (${esc(prod.category)})">${shirt({ productId: prod.id }, true)}</a>${idx === 0 ? '<span class="editorial-card-badge">Signature</span>' : ''}<button type="button" class="editorial-card-plus" data-action="start" data-product="${prod.id}" aria-label="${esc(prod.startCta)}"><span aria-hidden="true">+</span></button></div><a href="#${prod.route}" class="editorial-card-meta"><span class="editorial-card-top"><h3>${esc(prod.name)}</h3><span class="editorial-card-price">${eur(prod.price)}</span></span><span class="editorial-card-sub">${esc(prod.category)}</span>${swatches}</a></article>`;
  }).join('');
  return `<section class="hero"><div class="hero-copy"><span class="eyebrow">Le vestiaire Adonys</span><h1>Une garde-robe<br><em>à votre mesure.</em></h1><p>Adonys, devenez le vôtre.</p><div class="hero-actions">${link('Découvrir notre collection <span class="arrow" aria-hidden="true">→</span>', 'collection')}<a class="hero-secondary-link" href="#cabine">Essayer les vêtements dans la cabine <span class="arrow" aria-hidden="true">→</span></a></div><div class="hero-note">Collection 01 / Le sur-mesure</div></div><div class="hero-art"><img class="campaign-photo" src="assets/inspirations/inspiration-01-col-officier.jpg" alt="Inspiration de silhouette : chemise col officier bleu clair et pantalon ample anthracite"><div class="art-caption"><span>Éditorial / 01</span><span>Inspiration de style</span></div></div></section>
  <section id="collection" tabindex="-1" class="container section-space"><div class="section-heading collection-heading"><div><span class="eyebrow collection-eyebrow">Collection 01</span><h2>Les essentiels</h2></div><p class="collection-count"><strong>${countLabel}</strong> pièces à découvrir</p></div><div class="collection-catalog editorial-catalog">${productCards}</div><div class="principles principles-row">${[['01', 'Un modèle, votre interprétation.', 'Coupe, détails, tissu et couleur : composez la pièce qui vous ressemble.'], ['02', 'Vos proportions, sans compromis.', 'Préparez vos mesures, y compris les différences gauche/droite et le confort en position assise.'], ['03', 'Un accompagnement si nécessaire.', 'Les points incertains sont identifiés avant fabrication, avec notre conseiller personnel à portée de main.']].map(([n, title, p]) => `<div class="principle"><span aria-hidden="true">${n}</span><div><h3>${title}</h3><p>${p}</p></div></div>`).join('')}</div></section><section class="style-stories container section-space"><div class="section-heading"><div><span class="eyebrow">Les inspirations de la maison</span><h2>Une allure pour chaque silhouette.</h2></div><p>Des silhouettes plurielles, des volumes libres et des associations de couleurs pour imaginer votre vestiaire. Visuels d’inspiration, hors catalogue.</p></div><div class="story-grid story-grid-7"><figure><img loading="lazy" src="assets/banque/2556462e0029f2405a320b053091c358.jpg" alt="Silhouette dans des tons bruns, chemise et cravate sous une veste"><figcaption>01 / Les tons de terre</figcaption></figure><figure><img loading="lazy" style="object-position:center 15%" src="assets/inspirations/inspiration-01-col-officier.jpg" alt="Homme senior en chemise col officier bleu clair et pantalon ample gris anthracite"><figcaption>02 / Le col officier fluide</figcaption></figure><figure><img loading="lazy" style="object-position:center 12%" src="assets/inspirations/inspiration-02-fauteuil-sable.webp" alt="Homme en fauteuil roulant portant un costume rayé beige sable"><figcaption>03 / L’allure sable</figcaption></figure><figure><img loading="lazy" src="assets/banque/52ffc1807edcc178cf5148effaf99c4a.jpg" alt="Détail d’une chemise blanche avec un cardigan bordeaux et un pantalon gris"><figcaption>04 / Le bordeaux en signature</figcaption></figure><figure><img loading="lazy" style="object-position:center 10%" src="assets/inspirations/inspiration-04-blouson-sable.jpg" alt="Homme portant un blouson beige sable, une chemise blanche et un pantalon ample à carreaux"><figcaption>05 / Le tombé architectural</figcaption></figure><figure><img loading="lazy" src="assets/banque/f2e9d7932e76c00dbb83b0a0f375dc83.jpg" alt="Silhouette en maille écrue et pantalon brun"><figcaption>06 / Les nuances naturelles</figcaption></figure><figure><img loading="lazy" style="object-position:center 22%" src="assets/inspirations/inspiration-05-fauteuil-noir.webp" alt="Homme en fauteuil roulant en costume sombre, chemise noire et bottines olive"><figcaption>07 / La ligne contemporaine</figcaption></figure></div></section><section id="la-maison" tabindex="-1" class="editorial-band"><img class="editorial-mark" src="assets/banque/LOGO%20ADONIS%20-%20bordeaux/Logo%20Adonis-24.png" alt=""><div><span class="eyebrow">La maison Adonys</span><h2>Le style se fait sien.</h2></div><p>Ce n’est pas à vous de rentrer dans une taille. Choisissez un modèle : nous partons de vos proportions pour lui donner votre allure.</p></section><section class="cabine-cta-banner"><div class="advisor-cta-inner"><div><span class="eyebrow">Nouveau prototype · Essayage virtuel</span><h2>Essayez nos pièces en Studio Photo sur vos mensurations.</h2><p>Choisissez parmi nos 3 polos maille, nos 3 chinos et leurs 9 combinaisons, puis renseignez vos proportions pour générer votre mannequin d’atelier sans visage.</p></div>${link('Ouvrir la cabine virtuelle <span class="arrow" aria-hidden="true">→</span>', 'cabine')}</div></section><section class="advisor-cta-banner"><div class="advisor-cta-inner"><div><span class="eyebrow">Salon privé · Maison Adonys</span><h2>Besoin d’un regard de styliste ?</h2><p>Associer un pantalon que vous avez déjà chez vous, choisir une coupe adaptée à vos proportions, comparer lin, coton et gabardine ou découvrir nos engagements éthiques : échangez librement avec ${esc(ASSISTANT.name.toLowerCase())}.</p></div>${link('Poser une question <span class="arrow" aria-hidden="true">→</span>', 'conseiller')}</div></section>`;
}
function product(productId = 'polo') {
  const prod = PRODUCTS[productId] || PRODUCTS.polo;
  const other = prod.id === 'polo' ? PRODUCTS.chino : PRODUCTS.polo;
  const hasGallery = Boolean(prod.gallery);
  const activeColor = hasGallery
    ? (prod.gallery[productViewState[prod.id]] ? productViewState[prod.id] : prod.defaults.color)
    : prod.defaults.color;
  const views = hasGallery ? (prod.gallery[activeColor] || []) : [];
  const mediaHtml = hasGallery
    ? `<div class="product-art product-art--grid" role="group" aria-label="Photos du ${esc(prod.name)} (${esc(activeColor)})">${views.map((v, idx) => `<button type="button" class="product-grid-tile" data-action="product-zoom" data-product="${prod.id}" data-index="${idx}" aria-label="Agrandir en plein écran : ${esc(v.label)} — ${esc(activeColor)}"><img class="shirt-art" src="${v.src}" alt="${esc(v.alt)}"></button>`).join('')}</div>`
    : `<div class="product-art"><button type="button" class="product-grid-tile product-grid-tile--single" data-action="product-zoom" data-product="${prod.id}" data-index="0" aria-label="Agrandir en plein écran : ${esc(prod.name)}">${shirt({ productId: prod.id })}</button></div>`;
  const colorPickerHtml = hasGallery
    ? `<div class="product-color-picker"><span class="product-color-label">Couleurs proposées : <strong>${esc(activeColor)}</strong></span><div class="product-color-list" role="group" aria-label="Choisir une couleur pour ${esc(prod.name)}">${prod.colors.map(([name, hex]) => `<button type="button" class="product-color-chip" data-action="product-color" data-product="${prod.id}" data-color="${esc(name)}" aria-pressed="${activeColor === name}"><i style="background:${hex}" aria-hidden="true"></i><span>${esc(name)}</span></button>`).join('')}</div></div>`
    : '';
  const startAttrs = hasGallery ? `data-product="${prod.id}" data-color="${esc(activeColor)}"` : `data-product="${prod.id}"`;
  return `<div class="container">${crumb([prod.breadcrumb, prod.name])}<section class="product-detail">${mediaHtml}<div class="detail-copy"><span class="eyebrow">${esc(prod.eyebrow)}</span><h1>${esc(prod.name)}.</h1><div class="price">${eur(prod.price)} TTC <small>Prix indicatif de démonstration</small></div><p class="description">${esc(prod.description)}</p>${colorPickerHtml}<div class="detail-tags">${prod.tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>${button(`${esc(prod.startCta)} <span class="arrow" aria-hidden="true">→</span>`, 'start', startAttrs)}<a class="advisor-inline-link" href="#cabine" data-action="open-cabine-from-garment" data-source="product" data-product="${prod.id}">Essayer en Cabine Studio Photo à mes mesures →</a><a class="advisor-inline-link" href="#conseiller">Un doute sur la coupe, la matière ou une association ? Parler à ${esc(ASSISTANT.name.toLowerCase())} →</a><p class="subtle-note">Sans création de compte · découvrez aussi <a class="text-link" href="#${other.route}">${esc(other.name)}</a>.</p><details open><summary>Ce que vous pouvez personnaliser</summary><p>${esc(prod.customDetails)}</p></details><details><summary>Mesures, fabrication et livraison</summary><p>Les mesures incertaines sont vérifiées avant fabrication. La livraison de démonstration est de ${eur(SHIPPING)} par commande.</p></details><details><summary>À propos de cette version</summary><p>Ce prototype illustre l’expérience envisagée par la maison Adonys. Aucune commande réelle n’est enregistrée, aucun paiement n’est effectué.</p></details></div></section></div>`;
}
function renderLightbox() {
  let el = document.getElementById('product-lightbox');
  if (!lightboxState.open || !lightboxState.items.length) {
    if (el) el.remove();
    document.body.style.overflow = '';
    return;
  }
  const item = lightboxState.items[lightboxState.index] || lightboxState.items[0];
  const multi = lightboxState.items.length > 1;
  const caption = [item.label, lightboxState.title].filter(Boolean).join(' · ') + (multi ? ` (${lightboxState.index + 1} / ${lightboxState.items.length})` : '');
  if (!el) {
    el = document.createElement('div');
    el.id = 'product-lightbox';
    el.className = 'product-lightbox';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Aperçu plein écran');
    document.body.append(el);
  }
  el.innerHTML = `<button type="button" class="product-lightbox-close" data-action="lightbox-close" aria-label="Fermer l’aperçu plein écran"><span aria-hidden="true">×</span></button>${multi ? '<button type="button" class="product-lightbox-nav prev" data-action="lightbox-step" data-delta="-1" aria-label="Image précédente"><span aria-hidden="true">‹</span></button>' : ''}<img class="product-lightbox-img" src="${item.src}" alt="${esc(item.alt || lightboxState.title)}">${multi ? '<button type="button" class="product-lightbox-nav next" data-action="lightbox-step" data-delta="1" aria-label="Image suivante"><span aria-hidden="true">›</span></button>' : ''}<div class="product-lightbox-caption">${esc(caption)}</div>`;
  document.body.style.overflow = 'hidden';
}
function closeLightbox() {
  if (!lightboxState.open) return;
  lightboxState = { open: false, items: [], index: 0, title: '' };
  renderLightbox();
}
function needsPage() {
  const c = state.draft, prod = productOf(c);
  return config('besoins', '01 / Vos besoins', 'On part de vous.', prod.needsQuestion, `
    <section class="cabine-step-card" aria-labelledby="needs-habits-title">
      <div class="cabine-section-head"><div><span class="eyebrow">Ressenti habituel</span><h2 id="needs-habits-title">Vos difficultés habituelles</h2></div></div>
      <fieldset><legend class="sr-only">Vos difficultés habituelles — plusieurs choix possibles</legend><div class="checks">${prod.needs.map(x => checkbox(x, 'needs', x, c.needs.includes(x))).join('')}</div></fieldset>
      ${textarea('Qu’aimeriez-vous améliorer ?', 'needsNote', prod.needsPlaceholder)}
    </section>
    <section class="cabine-step-card" aria-labelledby="needs-adapt-title">
      <div class="cabine-section-head"><div><span class="eyebrow">Adaptations atelier</span><h2 id="needs-adapt-title">Des points à prévoir</h2></div></div>
      <fieldset><legend class="sr-only">Des points à prévoir</legend><div class="form-stack">${checkbox('Différences entre le côté gauche et le côté droit', 'asymmetric', null, c.asymmetric)}${checkbox('Confort en position assise', 'seated', null, c.seated)}${checkbox(prod.fasteningLabel, 'fastening', null, c.fastening)}</div></fieldset>
      <div class="notice">Décrivez ce que vous ressentez. Vous n’avez pas besoin de nommer ou de classer votre morphologie.</div>
    </section>`, prod.route, 'coupe', 'Choisir ma coupe');
}
function fitPage() {
  const c = state.draft, prod = productOf(c);
  const controls = prod.id === 'chino'
    ? `<section class="cabine-step-card" aria-labelledby="fit-silhouette-title">
        <div class="cabine-section-head"><div><span class="eyebrow">Allure & proportions</span><h2 id="fit-silhouette-title">Coupe et hauteur de taille</h2></div></div>
        ${choices('Votre préférence de coupe', 'fit', ['Fuselée', 'Droite', 'Ample', 'À définir ensemble'])}
        ${choices('Hauteur de taille souhaitée', 'rise', ['Basse', 'Moyenne', 'Haute'])}
      </section>
      <section class="cabine-step-card" aria-labelledby="fit-details-title">
        <div class="cabine-section-head"><div><span class="eyebrow">Finitions atelier</span><h2 id="fit-details-title">Pinces et bas de jambe</h2></div></div>
        ${choices('Pinces devant', 'pleats', ['Sans pinces', '1 pince', '2 pinces'])}
        ${choices('Finition du bas de jambe', 'hem', ['Ourlet simple', 'Revers', 'À définir ensemble'])}
      </section>`
    : `<section class="cabine-step-card" aria-labelledby="fit-silhouette-title">
        <div class="cabine-section-head"><div><span class="eyebrow">Allure & proportions</span><h2 id="fit-silhouette-title">Coupe et port</h2></div></div>
        ${choices('Votre préférence de coupe', 'fit', ['Près du corps', 'Droite', 'Ample', 'À définir ensemble'])}
        ${choices('Vous le portez plutôt…', 'wearing', ['Hors du pantalon', 'Rentré', 'Les deux'])}
      </section>
      <section class="cabine-step-card" aria-labelledby="fit-details-title">
        <div class="cabine-section-head"><div><span class="eyebrow">Finitions atelier</span><h2 id="fit-details-title">Détail du col</h2></div></div>
        ${choices('Col souhaité', 'collar', ['Col polo', 'Col polo ouvert', 'À définir ensemble'])}
      </section>`;
  return config('coupe', '02 / Coupe & détails', 'Une allure qui vous ressemble.', 'Ces choix définissent votre intention. Le patron et l’aisance restent à ajuster à vos mesures.', `${controls}${adaptiveContextNotice(c, 'coupe')}<p class="subtle-note">Le panneau d’aperçu résume vos choix en direct ; la photo reste indicative avant le patronage atelier.</p>`, 'besoins', 'tissu', 'Choisir mon tissu');
}
function fabricPage() {
  const c = state.draft, prod = productOf(c);
  const colorCards = prod.colors.map(([name, hex]) => {
    const photo = prod.gallery?.[name]?.[0];
    const thumbSrc = photo ? photo.src : prod.image;
    return `<label class="garment-card garment-card--radio"><input type="radio" name="color" data-bind="color" value="${esc(name)}" ${c.color === name ? 'checked' : ''}><span class="garment-card-surface"><span class="garment-thumb"><img src="${thumbSrc}" alt=""></span><span class="garment-meta garment-meta--color"><strong><i class="color-dot" style="background:${hex}" aria-hidden="true"></i>${esc(name)}</strong></span></span></label>`;
  }).join('');
  return config('tissu', '03 / Tissu & couleur', 'Le détail fait la différence.', 'Choisissez une couleur, une matière et ce qui compte pour votre confort.', `
    <section class="cabine-step-card" aria-labelledby="fabric-color-title">
      <div class="cabine-section-head"><div><span class="eyebrow">Teinte · ${prod.colors.length} coloris proposés</span><h2 id="fabric-color-title">Votre couleur</h2></div></div>
      <fieldset><legend class="sr-only">Votre couleur</legend><div class="garment-grid color-garment-grid">${colorCards}</div><div class="other-colors choices">${['Autre couleur', 'À définir avec l’atelier'].map(x => `<label class="choice"><input type="radio" name="color" data-bind="color" value="${esc(x)}" ${c.color === x ? 'checked' : ''}><span>${esc(x)}</span></label>`).join('')}</div><div id="custom-color-field" ${c.color !== 'Autre couleur' ? 'hidden' : ''}>${field('Quelle couleur avez-vous en tête ?', 'customColor', 'Ex. : vert sauge, bordeaux…')}</div></fieldset>
    </section>
    <section class="cabine-step-card cabine-fabric-card" aria-labelledby="fabric-material-title">
      <div class="cabine-section-head"><div><span class="eyebrow">Matière & confort</span><h2 id="fabric-material-title">Votre matière et vos priorités</h2></div></div>
      <fieldset><legend>Votre matière <small>Options indicatives, selon les tissus de l’atelier</small></legend><div class="materials">${prod.materials.map(([name, desc, texture]) => `<label class="material-option"><input type="radio" name="material" data-bind="material" value="${esc(name)}" ${c.material === name ? 'checked' : ''}><span>${texture ? `<i class="texture ${texture}" aria-hidden="true"></i>` : ''}${esc(name)}<small>${esc(desc)}</small></span></label>`).join('')}</div></fieldset>
      <fieldset><legend>Vos priorités de confort <small>Plusieurs choix possibles</small></legend><div class="checks">${prod.comfort.map(x => checkbox(x, 'comfort', x, c.comfort.includes(x))).join('')}</div></fieldset>
      ${textarea('Une précision ou une matière à éviter ?', 'fabricNote', prod.fabricPlaceholder)}
    </section>
    ${adaptiveContextNotice(c, 'tissu')}<p class="subtle-note">Teinte, toucher et propriétés à confirmer sur échantillon.</p>`, 'coupe', 'mesures', 'Préparer mes mesures');
}

function groupsFor(config) {
  if (config?.productId === 'chino') {
    const legs = CHINO_GROUPS[2];
    return [CHINO_GROUPS[0], CHINO_GROUPS[1], config.asymmetric ? legs.flatMap(([id, name, guide]) => [[id + '-left', name + ' · gauche', guide], [id + '-right', name + ' · droit', guide]]) : legs];
  }
  const arms = GROUPS[2];
  return [GROUPS[0], GROUPS[1], config.asymmetric ? arms.flatMap(([id, name, guide]) => [[id + '-left', name + ' · gauche', guide], [id + '-right', name + ' · droit', guide]]) : arms];
}
function measureValue(c, id) { return c.measures[id] || { value: '', status: 'pending' }; }
function measureStats(c) { const all = groupsFor(c).flat(); const filled = all.filter(([id]) => { const m = measureValue(c, id); return m.status === 'entered' && Number(m.value) > 0; }).length; return { all, filled, missing: all.length - filled }; }
function measureStatus(m) { return m.status === 'entered' && Number(m.value) > 0 ? `${m.value} cm` : m.status === 'check' ? `${m.value ? m.value + ' cm · ' : ''}à vérifier` : m.status === 'unknown' ? 'Aide demandée' : 'À compléter'; }
function quickSilhouettesCardHtml() {
  const activePresetId = matchingStudioPresetId();
  const activePreset = STUDIO_PRESETS.find(p => p.id === activePresetId);
  return `<section class="cabine-quick-card" aria-labelledby="cabine-silhouettes-title">
      <div class="cabine-section-head">
        <div>
          <span class="eyebrow">Choix express · Silhouettes rapides</span>
          <h2 id="cabine-silhouettes-title">Choisissez le gabarit le plus proche du vôtre</h2>
        </div>
        <div class="cabine-quick-actions">
          <span class="silhouette-active-pill${activePreset ? ' is-active' : ''}" id="cabine-active-silhouette-badge">${activePreset ? `Sélectionnée : ${esc(activePreset.title)}` : 'Silhouette personnalisée'}</span>
          <button type="button" class="text-link" data-action="studio-reset-measures">Réinitialiser</button>
        </div>
      </div>
      <div class="silhouette-grid" role="group" aria-label="Silhouettes rapides">
        ${STUDIO_PRESETS.map(pr => {
          const isSelected = activePresetId === pr.id;
          return `<button type="button" class="silhouette-card" data-action="studio-preset" data-preset="${pr.id}" aria-pressed="${isSelected}">
            <span class="silhouette-card-top"><strong>${esc(pr.title)}</strong><em>${esc(pr.badge)}</em></span>
            <span class="silhouette-card-desc">${esc(pr.summary)}</span>
          </button>`;
        }).join('')}
      </div>
    </section>`;
}
function globalAdjustmentsCardHtml() {
  return `<section class="cabine-quick-card" aria-labelledby="cabine-global-title">
      <div class="cabine-section-head">
        <div>
          <span class="eyebrow">Saisie simplifiée · Ajustements globaux</span>
          <h2 id="cabine-global-title">Ajustez chaque zone en un clic</h2>
        </div>
      </div>
      <p class="cabine-setup-lead">Pas de mètre ruban sous la main ? Cliquez simplement sur votre ressenti par zone : les centimètres se calculent automatiquement.</p>
      <div class="global-adjust-grid">
        ${STUDIO_GLOBAL_ADJUSTMENTS.map(g => {
          const matched = g.matchId();
          return `<div class="global-adjust-card" data-global-group="${g.id}">
            <div class="global-adjust-head">
              <div><strong>${esc(g.label)}</strong><small>${esc(g.hint)}</small></div>
              <span class="global-adjust-readout" data-global-readout="${g.id}">${esc(g.readout())}</span>
            </div>
            <div class="global-pill-row" role="group" aria-label="${esc(g.label)}">
              ${g.options.map(opt => `<button type="button" class="global-pill" data-action="studio-global-adjust" data-group="${g.id}" data-option="${opt.id}" aria-pressed="${matched === opt.id}"><span>${esc(opt.label)}</span><small>${esc(opt.sub)}</small></button>`).join('')}
            </div>
          </div>`;
        }).join('')}
      </div>
    </section>`;
}
function measureAsideMetricsHtml(c = state.draft) {
  const activePresetId = matchingStudioPresetId();
  const activePreset = STUDIO_PRESETS.find(p => p.id === activePresetId);
  const badgeText = activePreset ? `Silhouette : ${activePreset.title}` : 'Proportions personnalisées';
  const rows = c.productId === 'chino'
    ? [
        ['Stature', `${studioMeasureNumber('stature')} cm`],
        ['Taille / Ventre', `${studioMeasureNumber('waist')} / ${studioMeasureNumber('abdomen')} cm`],
        ['Bassin', `${studioMeasureNumber('hips')} cm`],
        ['Entrejambe', `${studioMeasureNumber('inseam')} cm`],
        ['Cuisse', c.asymmetric ? `${studioMeasureNumber('thigh-left')} / ${studioMeasureNumber('thigh-right')} cm` : `${studioMeasureNumber('thigh')} cm`],
        ['Mollet', c.asymmetric ? `${studioMeasureNumber('calf-left')} / ${studioMeasureNumber('calf-right')} cm` : `${studioMeasureNumber('calf')} cm`]
      ]
    : [
        ['Stature', `${studioMeasureNumber('stature')} cm`],
        ['Épaules', `${studioMeasureNumber('shoulders')} cm`],
        ['Poitrine', `${studioMeasureNumber('chest')} cm`],
        ['Taille / Ventre', `${studioMeasureNumber('waist')} / ${studioMeasureNumber('abdomen')} cm`],
        ['Bassin', `${studioMeasureNumber('hips')} cm`],
        ['Bras', c.asymmetric ? `${studioMeasureNumber('arm-left')} / ${studioMeasureNumber('arm-right')} cm` : `${studioMeasureNumber('arm')} cm`]
      ];
  return `<div class="cabine-aside-badge${activePreset ? ' is-preset' : ''}">${esc(badgeText)}</div>
    <dl class="cabine-metrics-dl">${rows.map(([dt, dd]) => `<div><dt>${esc(dt)}</dt><dd>${esc(dd)}</dd></div>`).join('')}</dl>`;
}
function measuresPage() {
  const c = state.draft, prod = productOf(c), groups = groupsFor(c), stats = measureStats(c);
  if (measureGroup >= groups.length) measureGroup = 0;
  const rows = groups[measureGroup].map(([id, name, guide]) => {
    const m = measureValue(c, id), [min, max, initial] = MEASURE_RANGES[id.replace(/-(left|right)$/, '')];
    const entered = m.status === 'entered' && Number(m.value) > 0;
    const value = entered ? Number(m.value) : initial;
    return `<div class="measure-row"><div><h3 id="label-${id}">${name}</h3><p id="guide-${id}">${guide}</p></div><div class="measure-control"><div class="measure-direct"><input id="direct-${id}" type="number" min="1" max="350" step="0.1" inputmode="decimal" data-measure-direct="${id}" value="${entered ? esc(m.value) : ''}" placeholder="—" aria-label="${esc(name)} en centimètres" aria-describedby="guide-${id} err-${id}"><span aria-hidden="true">cm</span></div><span id="err-${id}" class="measure-error" role="alert" hidden>Valeur attendue entre 1 et 350 cm.</span><input id="measure-${id}" class="${entered ? '' : 'is-unset'}" type="range" style="--range-progress:${entered ? rangeProgress(value, Math.min(min, value), Math.max(max, value)) : 0}%" min="${Math.min(min, value)}" max="${Math.max(max, value)}" step="0.5" data-measure="${id}" value="${value}" aria-valuetext="${entered ? esc(m.value) + ' cm' : 'À compléter'}" aria-labelledby="label-${id}" aria-describedby="guide-${id}"><div class="measure-scale" aria-hidden="true"><span data-measure-min="${id}">${Math.min(min, value)} cm</span><span data-measure-max="${id}">${Math.max(max, value)} cm</span></div></div></div>`;
  }).join('');
  const asideSpecific = prod.id === 'chino'
    ? 'Taille, bassin et stature sont communs avec le polo : renseignez-les une fois, ils suivent vos pièces.'
    : 'Bras et poignets : longueur des bras, tours de bras et de poignets.';
  return `${steps('mesures')}<div class="container">${editingBanner()}${intro('04 / Un repère à la fois', 'Préparons vos mesures.', 'Partez d’une silhouette rapide ou d’un ajustement global en un clic, puis affinez au centimètre près. Vous pouvez laisser un point en attente.')}<div class="config-layout"><div class="form-stack">${quickSilhouettesCardHtml()}${globalAdjustmentsCardHtml()}<section class="cabine-guided-measures" aria-labelledby="measure-detailed-title"><div class="cabine-section-head" style="margin-bottom:14px"><div><span class="eyebrow">Affinage précis (facultatif)</span><h2 id="measure-detailed-title" class="measure-group-title" style="margin:6px 0 0">${esc(prod.groupNames[measureGroup])}</h2></div></div><div class="measure-progress"><span id="measure-progress-text">${stats.filled} / ${stats.all.length} mesures renseignées</span><span>Groupe ${measureGroup + 1} sur ${groups.length}</span></div><div class="meter" aria-hidden="true"><span id="measure-meter" style="width:${stats.filled / stats.all.length * 100}%"></span></div><div class="measure-tabs" role="group" aria-label="Groupes de mesures">${prod.groupNames.map((n, i) => `<button type="button" data-action="measure-group" data-index="${i}" aria-pressed="${i === measureGroup}">${i + 1}. ${n}${c.asymmetric && i === 2 ? ' (G/D)' : ''}</button>`).join('')}</div><div class="check-inline">${checkbox('Distinguer le côté gauche et le côté droit', 'asymmetric', null, c.asymmetric, 'asymmetric-hint')}<p id="asymmetric-hint" class="small subtle-note">Active les mesures séparées gauche / droite dans le ${esc(prod.asymmetricGroupLabel)}.</p></div>${rows}<fieldset class="measurement-consent"><legend>Vos mesures, vos choix</legend>${checkbox('Partager mes mesures avec notre IA pour recevoir des conseils', 'shareMeasurements', null, c.shareMeasurements, 'consent-share-desc')}<p id="consent-share-desc">Les valeurs seront transmises lorsque vous envoyez un message au conseiller. Décocher arrête les prochains partages, sans effacer les échanges déjà envoyés.</p>${checkbox('Conserver mes mesures pour plus tard sur ce navigateur uniquement', 'keepMeasurements', null, c.keepMeasurements, 'consent-keep-desc')}<p id="consent-keep-desc">Enregistrement sur ce navigateur uniquement. Décocher supprime la sauvegarde ; sans sauvegarde, les mesures disparaissent au rechargement. Les mesures saisies librement dans le chat sont envoyées avec votre message.</p></fieldset><p class="subtle-note">${esc(prod.measureNote)}<br>Guide préparatoire à valider avec l’atelier avant une utilisation réelle.</p></section><div class="form-actions">${button('← Retour', 'measure-back', '', true)}${button(measureGroup < groups.length - 1 ? 'Groupe suivant →' : prod.verifyCta, 'measure-next')}</div></div><aside class="preview-panel cabine-sticky-aside" aria-label="Repères de mesures et accompagnement"><span class="eyebrow">Vos repères en direct</span><h2 class="preview-title">${esc(prod.possessive)}</h2><div id="measure-aside-metrics">${measureAsideMetricsHtml(c)}</div><hr><span class="eyebrow">À votre rythme</span><h3 class="measure-aside-sub">Une mesure incertaine ?</h3><p>Laissez le champ vide si vous ne connaissez pas encore la mesure. Vous pouvez demander un accompagnement.</p>${button(c.help ? '✓ Accompagnement souhaité' : 'Me faire accompagner', 'help', '', true)}<p>L’équipe confirme ces points avant fabrication. Aucun rendez-vous n’est réservé ici.</p><hr><p>${asideSpecific}</p><a class="advisor-inline-link" href="#cabine" data-action="open-cabine-from-garment" data-source="draft">Simuler sur mon mannequin Studio Photo →</a></aside></div></div>`;
}
function configText(c) {
  const prod = productOf(c);
  if (prod.id === 'chino') {
    return `${c.fit} · taille ${String(c.rise).toLowerCase()} · ${String(c.pleats).toLowerCase()}\n${colorName(c)} · ${c.material}\n${c.hem}`;
  }
  return `${c.fit} · ${formatCollar(c.collar)}\n${colorName(c)} · ${c.material}\n${c.wearing}`;
}
function needsText(c) { return [...c.needs, c.asymmetric && 'Différences gauche / droite', c.seated && 'Confort en position assise', c.fastening && 'Facilité à enfiler ou fermer', c.needsNote].filter(Boolean).join('\n') || 'Aucun besoin particulier renseigné.'; }
function recapPage() {
  const c = state.draft, prod = productOf(c), stats = measureStats(c);
  return `${steps('recap')}<div class="container">${editingBanner()}${intro('05 / Votre pièce', 'Tout est dans les détails.', 'Vérifiez votre configuration avant de l’ajouter au panier.')}<div class="config-layout"><div><section class="summary-section"><div class="summary-heading"><h2>${esc(prod.name)}</h2><a href="#coupe" class="text-link">Modifier la coupe</a></div><p>${esc(configText(c))}</p><a href="#tissu" class="text-link">Modifier couleur et matière</a><p>Confort : ${esc(c.comfort.join(', ') || 'à préciser')}${c.fabricNote ? '\n' + esc(c.fabricNote) : ''}</p></section><section class="summary-section"><div class="summary-heading"><h2>Vos besoins</h2><a class="text-link" href="#besoins">Modifier</a></div><p>${esc(needsText(c))}</p></section><section class="summary-section"><div class="summary-heading"><h2>Vos mesures</h2><a class="text-link" href="#mesures">Revoir</a></div><div class="notice">${stats.missing ? `${stats.missing} mesure(s) à compléter ou à vérifier.` : 'Toutes les mesures sont renseignées, à valider avant fabrication.'} ${c.help ? 'Accompagnement souhaité.' : ''}</div><details><summary>Voir les ${stats.all.length} mesures</summary><table class="measure-summary"><caption class="sr-only">Récapitulatif des mesures</caption><tbody>${stats.all.map(([id, label]) => `<tr><th scope="row">${label}</th><td>${esc(measureStatus(measureValue(c, id)))}</td></tr>`).join('')}</tbody></table></details><p>La fabrication ne démarre qu’après vérification des mesures. Vous pouvez continuer cette simulation avec des points en attente.</p>${button(c.help ? '✓ Accompagnement souhaité' : 'Besoin d’aide pour les mesures', 'help', '', true)}</section><div class="form-actions">${link('← Mes mesures', 'mesures', true)}${button(state.editingId ? 'Enregistrer les modifications' : 'Ajouter au panier →', 'add-cart')}</div></div><aside class="preview-panel">${shirt(c)}<h2 class="preview-title">${esc(prod.possessive)}</h2>${adaptiveBadgesHtml(c)}${comfortTagsHtml(c)}<div class="preview-price"><span>Prix TTC</span><span>${eur(prod.price)}</span></div><p>Personnalisation incluse. Livraison : ${eur(SHIPPING)} par commande.</p><p class="small">Votre configuration et vos mesures restent associées dans le panier.</p></aside></div></div>`;
}
function totals(action, label, submit = false) {
  const total = cartSubtotal();
  const count = state.cart.length;
  return `<aside class="totals"><h2>Votre commande</h2><div class="total-row"><span>${count} pièce${count > 1 ? 's' : ''}</span><span>${eur(total)}</span></div><div class="total-row"><span>Personnalisation</span><span>Incluse</span></div><div class="total-row"><span>Livraison</span><span>${eur(SHIPPING)}</span></div><div class="total-row grand"><span>Total TTC</span><span>${eur(total + SHIPPING)}</span></div>${submit ? `<button type="submit" form="checkout-form" class="button full">${label}</button>` : button(label, action)}<p>Prix indicatifs de démonstration.<br>Aucun débit ni aucune commande réelle.</p></aside>`;
}
function cartPage() {
  if (!state.cart.length) return `<div class="container"><section class="empty-state"><span class="empty-symbol" aria-hidden="true">01</span><h1>Votre première pièce vous attend.</h1><p>Votre panier est vide. Commencez par un modèle,<br>puis faites-le vôtre.</p>${link('Découvrir la collection →', 'catalogue')}</section></div>`;
  return `<div class="container">${intro('Votre sélection', 'Votre panier.', 'Chaque pièce conserve ses propres options et sa propre fiche de mesures.')}<div class="cart-layout"><div>${state.cart.map(item => { const prod = productOf(item.config); return `<article class="cart-item"><div class="product-art">${shirt(item.config)}</div><div><div class="cart-item-header"><h2>${esc(prod.name)}</h2><strong>${eur(prod.price)}</strong></div><p>${esc(configText(item.config))}</p><p>${measureStats(item.config).filled} / ${measureStats(item.config).all.length} mesures renseignées · validation avant fabrication</p><div class="cart-actions"><button class="text-link" data-action="edit-cart" data-id="${esc(item.id)}">${esc(prod.editLabel)}</button><button class="text-link" data-action="remove-cart" data-id="${esc(item.id)}">Retirer</button></div></div></article>`; }).join('')}<div class="cart-continue">${link('Continuer mes achats', 'catalogue', true)}</div></div>${totals('checkout', 'Passer commande →')}</div></div>`;
}
function checkoutField(label, key, autocomplete, type = 'text') { return `<label class="field">${label} <span aria-hidden="true">*</span><input type="${type}" name="${key}" value="${esc(customerDraft[key] || '')}" autocomplete="${autocomplete}" required aria-required="true" maxlength="180" ${key === 'postcode' ? 'pattern="[0-9]{5}" inputmode="numeric" title="Un code postal français à 5 chiffres"' : ''}></label>`; }
function checkoutPage() {
  if (!state.cart.length) return cartPage();
  const total = cartSubtotal() + SHIPPING;
  return `<div class="container">${intro('La dernière étape', 'Bientôt votre évidence.', 'Commande de démonstration, sans compte et sans paiement réel. Les champs marqués * sont requis.')}<div class="cart-layout"><form id="checkout-form" class="form-stack"><section class="checkout-section"><div class="checkout-heading"><h2>01. Vos coordonnées</h2><button type="button" class="text-link" data-action="demo-customer">Utiliser des coordonnées fictives</button></div><div class="form-stack">${checkoutField('Adresse e-mail', 'email', 'email', 'email')}<div class="form-pair">${checkoutField('Prénom', 'firstName', 'given-name')}${checkoutField('Nom', 'lastName', 'family-name')}</div></div></section><section class="checkout-section"><h2>02. Votre livraison</h2><div class="form-stack">${checkoutField('Adresse', 'address', 'street-address')}<div class="form-pair">${checkoutField('Code postal', 'postcode', 'postal-code')}${checkoutField('Ville', 'city', 'address-level2')}</div><label class="field">Pays<select name="country" autocomplete="country-name"><option>France</option></select></label><p class="small">Livraison à domicile : ${eur(SHIPPING)}. Délai à confirmer après validation de vos mesures.</p></div></section><section class="checkout-section"><h2>03. Paiement simulé</h2><div class="mock-card"><span>Carte de démonstration</span><span>•••• 4242</span></div><p class="small" style="margin-top:14px">Ne saisissez aucune véritable donnée bancaire. Ce bouton ne déclenche aucun paiement.</p></section><label class="check"><input type="checkbox" name="demoConsent" required ${customerDraft.demoConsent ? 'checked' : ''}>Je comprends qu’il s’agit d’un test : aucune commande réelle ni aucun paiement.</label><div class="notice">Les mesures manquantes ou incertaines seront signalées dans la confirmation. La fabrication reste à valider.</div><a href="#panier" class="text-link">← Retour au panier</a></form>${totals('', `Simuler la commande — ${eur(total)}`, true)}</div></div>`;
}
function confirmationPage() {
  if (!order) return `<div class="container"><div class="empty-state"><h1>Aucune commande de test.</h1><p>Parcourez la boutique pour essayer une commande.</p>${link('Retour à la collection', 'catalogue')}</div></div>`;
  const missing = order.items.reduce((n, x) => n + measureStats(x.config).missing, 0);
  const pieceWord = order.items.length > 1 ? 'vos pièces' : `votre ${productOf(order.items[0]?.config).articleLabel}`;
  return `<div class="container section-space"><section class="order-banner"><span class="eyebrow" style="color:var(--sand)">Simulation terminée / ${esc(order.id)}</span><h1>Votre vestiaire commence ici.</h1><p>Votre commande de test est confirmée. Aucun débit, aucun e-mail et aucune fabrication n’ont été déclenchés.</p></section><div class="order-layout"><div><h2>Votre sélection</h2>${order.items.map(x => { const prod = productOf(x.config); return `<section class="summary-section"><h3>${esc(prod.name)} — ${eur(prod.price)}</h3><p>${esc(configText(x.config))}</p></section>`; }).join('')}<section class="summary-section"><h3>Total de démonstration : ${eur(order.total)} TTC</h3><p>Livraison : ${esc(order.customer.firstName)} ${esc(order.customer.lastName)}<br>${esc(order.customer.address)}<br>${esc(order.customer.postcode)} ${esc(order.customer.city)}, France</p></section><div style="margin-top:25px">${link('Retour à la boutique →', 'catalogue')}</div></div><div><h2>La suite, dans le service envisagé.</h2><ol class="order-progress"><li>Commande reçue</li><li>Mesures à vérifier${missing ? ` · ${missing} point(s) en attente` : ''}</li><li>Fabrication après validation</li><li>Expédition de ${esc(pieceWord)}</li></ol><div class="notice" style="margin-top:30px">Cette confirmation reste uniquement dans l’onglet courant et disparaît au rechargement. Aucune information n’est envoyée à un atelier.</div></div></div></div>`;
}

function saveAdvisor() {
  try { sessionStorage.setItem(ADVISOR_KEY, JSON.stringify({ version: 1, persona: advisorState.persona, messages: advisorState.messages.slice(-24) })); } catch {}
}
function triggerAdvisorSpeaking() {
  clearTimeout(speakingTimer);
  advisorState.speaking = true;
  updateAdvisorHaloState();
  speakingTimer = setTimeout(() => {
    advisorState.speaking = false;
    updateAdvisorHaloState();
  }, 2800);
}
function updateAdvisorHaloState() {
  for (const el of document.querySelectorAll('.advisor-figure')) {
    el.classList.toggle('is-thinking', advisorState.busy);
    el.classList.toggle('is-speaking', !advisorState.busy && advisorState.speaking);
  }
}
function draftHasActivity() {
  const c = state.draft, base = fresh(c.productId), stats = measureStats(c);
  return c.needs.length > 0 || c.comfort.length > 0 || c.asymmetric || c.seated || c.fastening || c.fit !== base.fit || c.wearing !== base.wearing || c.collar !== base.collar || c.sleeves !== base.sleeves || c.rise !== base.rise || c.pleats !== base.pleats || c.hem !== base.hem || c.color !== base.color || c.material !== base.material || stats.filled > 0 || state.cart.length > 0;
}
function advisorContext() {
  const c = state.draft, prod = productOf(c), stats = measureStats(c);
  return {
    started: draftHasActivity(),
    productId: prod.id,
    piece: `${prod.name} (${prod.category.toLowerCase()})`,
    fit: c.fit,
    wearing: c.wearing,
    collar: c.collar,
    sleeves: c.sleeves,
    rise: c.rise,
    pleats: c.pleats,
    hem: c.hem,
    color: c.color,
    customColor: c.customColor,
    material: c.material,
    needs: c.needs,
    comfort: c.comfort,
    asymmetric: c.asymmetric,
    seated: c.seated,
    fastening: c.fastening,
    ...(c.shareMeasurements === true ? {
      shareMeasurements: true,
      measuresFilled: stats.filled,
      measuresTotal: stats.all.length,
      measurements: stats.all.filter(([id]) => measureValue(c, id).status === 'entered' && Number(measureValue(c, id).value) > 0).map(([id, label]) => ({ label, value: Number(measureValue(c, id).value) }))
    } : {}),
    cartCount: state.cart.length
  };
}
function resolveAdvisorEndpoints() {
  const custom = (ASSISTANT.apiUrl || '').trim();
  if (custom) {
    const clean = custom.replace(/\/+$/, '');
    const chatUrl = /\/(chat|api\/chat)$/.test(clean) ? clean : `${clean}/chat`;
    const healthUrl = chatUrl.replace(/\/(api\/)?chat$/, '/health');
    return { chatUrl, healthUrl, mode: 'remote' };
  }
  const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
  if (isLocal) return { chatUrl: '/api/chat', healthUrl: '/api/health', mode: 'local' };
  return { chatUrl: '', healthUrl: '', mode: 'none' };
}
let healthChecked = false;
async function checkAdvisorHealth() {
  if (healthChecked) return;
  healthChecked = true;
  const ep = resolveAdvisorEndpoints();
  if (!ep.healthUrl) {
    advisorState.status = 'offline';
    if (route() === 'conseiller') updateAdvisorStatusBadge();
    return;
  }
  try {
    const res = await fetch(ep.healthUrl, { method: 'GET' });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.configured) {
      advisorState.status = 'online';
    } else {
      advisorState.status = 'offline';
    }
  } catch {
    advisorState.status = 'offline';
  }
  if (route() === 'conseiller') updateAdvisorStatusBadge();
}
function formatInline(text) {
  return esc(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
}
function formatRichText(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  let html = '', inList = false, para = [];
  const flushPara = () => { if (para.length) { html += `<p>${para.map(formatInline).join('<br>')}</p>`; para = []; } };
  const closeList = () => { if (inList) { html += '</ul>'; inList = false; } };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { flushPara(); closeList(); continue; }
    const bullet = line.match(/^[-•*]\s+(.+)$/);
    if (bullet) {
      flushPara();
      if (!inList) { html += '<ul>'; inList = true; }
      html += `<li>${formatInline(bullet[1])}</li>`;
    } else {
      closeList();
      para.push(line);
    }
  }
  flushPara(); closeList();
  return html || `<p>${esc(text)}</p>`;
}
function offlineStylistFallback(prompt, ctx) {
  const q = prompt.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (q.includes('pantalon') || q.includes('bleu') || q.includes('associer') || q.includes('tenue') || q.includes('porter')) {
    return {
      reply: 'Un pantalon bleu marine est une base formidable — tout se joue sur l’allure que vous voulez lui donner.\n\n- **Allure lumineuse & intemporelle** : une chemise **blanche** ou **bleu clair** (en coton twill ou popeline opaque), avec des derbies marron cognac ou des sneakers en cuir blanc minimalistes.\n- **Allure éditoriale Adonys** : une chemise **beige sable** en coton-lin (très chaleureux face au marine), ou une chemise blanche glissée sous un cardigan bordeaux avec des chaussures en daim chocolat.\n- **Contraste doux & moderne** : une chemise **rose pâle**, particulièrement flatteuse en lumière naturelle ou pour un rendez-vous habillé.\n\nUn seul piège à éviter : une chemise bleu marine d’une teinte presque identique au pantalon, qui donne souvent un effet « faux assorti ». Votre pantalon est-il plutôt chino mat, jean brut ou laine habillée ?',
      reasoning: '1. Besoin réel : construire une silhouette équilibrée autour d’un pantalon bleu déjà dans le vestiaire.\n2. Croisement : roue chromatique (contrastes chauds/froids) + textures + palette L’Essentielle (Blanc, Bleu clair, Beige, Rose pâle).\n3. Vigilance : éviter le ton sur ton marine approximatif.\n4. Relance : préciser la matière du pantalon et l’occasion.',
      domains: ['Stylisme & associations', 'Maison Adonys & éthique'],
      preview: true
    };
  }
  if (q.includes('epaule') || q.includes('morpho') || q.includes('ventre') || q.includes('grand') || q.includes('petit') || q.includes('coupe') || q.includes('flotte')) {
    return {
      reply: 'Avec des épaules marquées et une taille plus fine, le prêt-à-porter vous oblige souvent à choisir entre des boutons qui tirent à la poitrine ou du tissu qui flotte dans le bas du dos — ce n’est pas votre silhouette qui pose problème, c’est le patron standard.\n\nEn atelier, on part toujours d’une **épaule posée au millimètre** et d’une **emmanchure dégagée** pour la liberté de mouvement, puis on ajuste progressivement le tombé vers la taille sans mouler. Chez Adonys, une **coupe Droite** légèrement dessinée (ou **Près du corps** si vous choisissez un coton souple plutôt qu’un lin rigide) évite l’effet parachute tout en gardant un tombé noble.\n\nPortez-vous plutôt vos chemises rentrées dans le pantalon ou à l’extérieur ?',
      reasoning: '1. Besoin réel : résoudre l’écart carrure/taille sans tension ni surplus de tissu.\n2. Croisement : proportions épaules-taille + loi du tissu (coton vs lin) + options L’Essentielle.\n3. Vigilance : ne jamais prendre trop grand pour compenser la carrure.\n4. Relance : préciser le port (rentré ou hors pantalon) pour la longueur idéale.',
      domains: ['Morphologie & proportions', 'Mesures, coupes & retouches'],
      preview: true
    };
  }
  if (q.includes('lin') || q.includes('coton') || q.includes('matiere') || q.includes('chaud') || q.includes('tissu') || q.includes('couture')) {
    return {
      reply: 'Le choix de la matière change autant le confort que la coupe — deux chemises aux mêmes mesures ne tombent pas pareil selon le tissu.\n\n- **Le 100 % Lin** : imbattable contre la chaleur et naturellement thermorégulateur, mais il se froisse avec caractère et demande une **coupe droite ou ample** pour respirer joliment.\n- **Le Coton-lin** : souvent le meilleur équilibre au quotidien — vous gardez la fraîcheur et la texture vivante du lin, avec la douceur et la tenue du coton.\n- **Le Coton (twill ou popeline double retors)** : plus structuré et facile à vivre sur trois saisons, particulièrement doux et opaque en twill.\n\nSi vous privilégiez une pièce nette du matin au soir sans trop repasser, le **coton-lin** ou le **twill de coton** sont vos meilleurs alliés. Pour quelle saison ou quel usage la destinez-vous ?',
      reasoning: '1. Besoin réel : arbitrer entre fraîcheur thermique, toucher et tenue visuelle.\n2. Croisement : propriétés textiles + impact sur l’aisance (le tissu dicte la coupe).\n3. Vigilance : prévenir sur le froissement du lin pur et l’aisance nécessaire.\n4. Relance : clarifier la saison et le degré de formalité.',
      domains: ['Matières & haute couture', 'Mesures, coupes & retouches'],
      preview: true
    };
  }
  if (q.includes('ethique') || q.includes('ecolo') || q.includes('france') || q.includes('europe') || q.includes('maroc') || q.includes('eau') || q.includes('greenwashing')) {
    return {
      reply: 'Chez Adonys, nous préférons la transparence honnête aux promesses irréalistes.\n\nNotre premier levier écologique, c’est **zéro surproduction** : produire à la demande ou sur précommande évite les 20 à 30 % d’invendus de la mode classique, ce qui réduit l’empreinte d’une pièce d’environ **25 % en CO₂ et 29 % en eau** par rapport à la production de masse. Côté origine, plutôt qu’un faux discours « 100 % France à petit prix », nous privilégions des **tissus européens sourcés** et une confection confiée à des ateliers partenaires en **Europe et au Maroc**, en toute clarté.\n\nEnfin, le vêtement le plus durable reste celui que vous portez vraiment pendant des années parce que sa coupe vous va — et côté confidentialité, vos mensurations ne sont jamais partagées avec le conseiller sans votre accord explicite dans l’étape Mesures.',
      reasoning: '1. Besoin réel : vérifier la crédibilité éthique sans discours marketing creux.\n2. Croisement : modèle zéro stock (ACV −25 % CO₂ / −29 % eau) + transparence origine Europe/Maroc + souveraineté données.\n3. Vigilance : assumer l’impossibilité économique du 100 % France à prix accessible.\n4. Angle : concret, chiffré, sincère.',
      domains: ['Maison Adonys & éthique', 'Matières & haute couture'],
      preview: true
    };
  }
  const prod = productOf(state.draft);
  const activeHint = ctx.started ? ` Je vois d’ailleurs que vous explorez actuellement *${prod.name}* en **${colorName(state.draft)} (${ctx.material})**, coupe **${ctx.fit}**.` : '';
  return {
    reply: `Merci pour votre question.${activeHint} Dites-moi ce que vous avez en tête : une pièce de votre placard à associer, une coupe à équilibrer ou une matière à choisir ?`,
    reasoning: 'Mode aperçu hors-ligne : inviter le visiteur à préciser son besoin.',
    domains: ['Stylisme & associations'],
    preview: true
  };
}
function advisorStatusHtml() {
  if (advisorState.status === 'online') {
    return `<span class="status-dot online" aria-hidden="true"></span><span>Conseiller disponible</span>`;
  }
  if (advisorState.status === 'offline') {
    return `<span class="status-dot offline" aria-hidden="true"></span><span>Mode aperçu</span>`;
  }
  return `<span class="status-dot" aria-hidden="true"></span><span>Connexion au salon…</span>`;
}
function updateAdvisorStatusBadge() {
  const badge = document.getElementById('advisor-status-badge');
  if (badge) badge.innerHTML = advisorStatusHtml();
}
function advisorFigureHtml(variant = 'stage') {
  const p = activePersona();
  const stateClass = advisorState.busy ? ' is-thinking' : advisorState.speaking ? ' is-speaking' : '';
  return `<div class="advisor-figure ${variant}${stateClass}"><span class="advisor-halo-outer" aria-hidden="true"></span><span class="advisor-halo-wave" aria-hidden="true"></span><span class="advisor-halo-ring" aria-hidden="true"></span><img class="advisor-portrait" src="${p.image}" alt="${esc(p.alt)}"></div>`;
}
function advisorPersonaSwitchHtml() {
  return `<div class="persona-switch" role="group" aria-label="Choisir votre conseiller">${['homme', 'femme'].map(id => {
    const p = ASSISTANT.personas[id];
    const active = advisorState.persona === id;
    return `<button type="button" class="persona-btn" data-action="advisor-persona" data-persona="${id}" aria-pressed="${active}">${esc(p.shortLabel)}</button>`;
  }).join('')}</div>`;
}
function advisorMessagesHtml() {
  const p = activePersona();
  if (!advisorState.messages.length && !advisorState.busy) {
    return `<div class="advisor-welcome">${advisorFigureHtml('stage')}${advisorPersonaSwitchHtml()}<div class="advisor-welcome-copy"><span class="eyebrow">${esc(p.name)} · Maison Adonys</span><h2>Quelle allure imaginons-nous aujourd’hui ?</h2><p>Une pièce de votre placard, une coupe ou une matière — parlez-moi simplement.</p></div></div>`;
  }
  const items = advisorState.messages.map(m => {
    if (m.role === 'user') {
      return `<article class="msg msg-user"><span class="msg-role">Vous</span><div class="msg-bubble">${formatRichText(m.content)}</div></article>`;
    }
    return `<article class="msg msg-assistant"><span class="msg-role">${esc(p.name)}</span><div class="msg-bubble">${formatRichText(m.content)}</div></article>`;
  }).join('');
  const typing = advisorState.busy
    ? `<article class="msg msg-assistant"><span class="msg-role">${esc(p.name)}</span><div class="msg-bubble"><span class="advisor-typing"><span class="typing-dots" aria-hidden="true"><i></i><i></i><i></i></span>${esc(p.name)} prépare sa réponse…</span></div></article>`
    : '';
  const errorBox = advisorState.error ? `<div class="notice" role="alert">${esc(advisorState.error)}</div>` : '';
  return items + typing + errorBox;
}
function refreshAdvisorFeed() {
  const feed = document.getElementById('advisor-messages');
  if (!feed) return;
  const p = activePersona();
  const hasChat = advisorState.messages.length > 0 || advisorState.busy;
  feed.classList.toggle('is-empty', !hasChat);
  feed.innerHTML = advisorMessagesHtml();
  feed.scrollTop = feed.scrollHeight;
  const topBar = document.getElementById('advisor-chat-bar');
  if (topBar) {
    topBar.hidden = !hasChat;
    const titleEl = topBar.querySelector('.advisor-bar-title');
    if (titleEl) titleEl.textContent = p.name;
    const figHost = topBar.querySelector('.advisor-bar-figure');
    if (figHost) figHost.innerHTML = advisorFigureHtml('bar');
  }
  const sideCard = document.getElementById('advisor-side-persona');
  if (sideCard) {
    sideCard.hidden = !hasChat;
    const sideFigure = sideCard.querySelector('.advisor-side-figure');
    if (sideFigure) sideFigure.innerHTML = advisorFigureHtml('side');
    const sideName = sideCard.querySelector('.advisor-side-name');
    if (sideName) sideName.textContent = p.name;
    const sideSwitch = sideCard.querySelector('.advisor-side-switch');
    if (sideSwitch) sideSwitch.innerHTML = advisorPersonaSwitchHtml();
  }
  const starters = document.getElementById('advisor-starters');
  if (starters) starters.hidden = hasChat;
  const sendBtn = document.getElementById('advisor-send');
  const input = document.getElementById('advisor-input');
  if (sendBtn) sendBtn.disabled = advisorState.busy;
  if (input) {
    input.readOnly = advisorState.busy;
    if (advisorState.busy) input.setAttribute('aria-disabled', 'true');
    else input.removeAttribute('aria-disabled');
  }
  updateAdvisorHaloState();
}
function advisorPage() {
  const c = state.draft, prod = productOf(c), stats = measureStats(c), started = draftHasActivity(), p = activePersona();
  const hasChat = advisorState.messages.length > 0 || advisorState.busy;
  const detailsLine = prod.id === 'chino'
    ? `Taille ${esc(String(c.rise).toLowerCase())} · ${esc(c.pleats)} · ${esc(c.hem)}`
    : `${esc(formatCollar(c.collar))} · ${esc(c.wearing)}`;
  const resumeRoute = lastConfigRoute || 'recap';
  const contextBlock = started
    ? `<div class="advisor-context-pill"><strong>${esc(prod.name)}</strong><br>${esc(c.fit)} · ${esc(colorName(c))} · ${esc(c.material)}<br>${detailsLine}</div><a class="text-link" href="#${resumeRoute}">${lastConfigRoute ? 'Reprendre ma personnalisation →' : 'Voir ma pièce →'}</a>`
    : `<p>Aucune pièce en cours.</p><div class="advisor-quick-links"><a class="text-link" href="#produit">Découvrir Le Polo →</a><a class="text-link" href="#produit-chino">Découvrir Le Chino →</a></div>`;
  const privacyNote = c.shareMeasurements
    ? `Partage actif : ${stats.filled} mesure${stats.filled > 1 ? 's' : ''} transmise${stats.filled > 1 ? 's' : ''} au prochain message.`
    : 'Style uniquement · vos mesures ne sont pas partagées.';
  const composerPrivacy = c.shareMeasurements
    ? `Partage mesures actif (${stats.filled}/${stats.all.length}) · modifiable dans Mesures`
    : 'Confidentialité : mesures non transmises par défaut';

  return `<section class="advisor-hero"><div class="advisor-hero-inner"><div><span class="eyebrow">Salon privé · Maison Adonys</span><h1>Parlons de votre allure.</h1></div><div class="advisor-status" id="advisor-status-badge" role="status" aria-live="polite">${advisorStatusHtml()}</div></div></section>
  <div class="advisor-stage"><div class="advisor-layout"><section class="advisor-chat" aria-label="Conversation avec ${esc(p.name)}"><div class="advisor-chat-bar" id="advisor-chat-bar" ${hasChat ? '' : 'hidden'}><span class="advisor-bar-spacer" aria-hidden="true"></span><div class="advisor-bar-center"><div class="advisor-bar-figure">${advisorFigureHtml('bar')}</div><strong class="advisor-bar-title">${esc(p.name)}</strong></div><button type="button" class="text-link" data-action="advisor-clear">Nouvel échange</button></div><div class="advisor-messages${hasChat ? '' : ' is-empty'}" id="advisor-messages" role="log" aria-label="Historique de la conversation">${advisorMessagesHtml()}</div><div class="advisor-starters" id="advisor-starters" ${hasChat ? 'hidden' : ''}>${ADVISOR_STARTERS.map(q => `<button type="button" class="starter-chip" data-action="advisor-prompt" data-prompt="${esc(q)}">${esc(q)}</button>`).join('')}</div><form id="advisor-form" class="advisor-composer"><label class="sr-only" for="advisor-input">Votre question au conseiller</label><textarea id="advisor-input" name="prompt" rows="2" maxlength="1600" aria-describedby="advisor-composer-hint" placeholder="Décrivez une pièce, une occasion ou une question de coupe…" ${advisorState.busy ? 'readonly aria-disabled="true"' : ''}></textarea><button type="submit" id="advisor-send" class="button" ${advisorState.busy ? 'disabled' : ''}>Envoyer →</button><div id="advisor-composer-hint" class="advisor-hint"><span>Entrée pour envoyer · Maj+Entrée pour une ligne</span><span>${esc(composerPrivacy)}</span></div></form></section><aside class="advisor-aside" aria-label="Repères"><div class="aside-card paper aside-persona-card" id="advisor-side-persona" ${hasChat ? '' : 'hidden'}><div class="advisor-side-figure">${advisorFigureHtml('side')}</div><strong class="advisor-side-name">${esc(p.name)}</strong><div class="advisor-side-switch">${advisorPersonaSwitchHtml()}</div></div><div class="aside-card"><span class="eyebrow">Votre pièce</span>${contextBlock}<p class="small aside-note${c.shareMeasurements ? ' is-shared' : ''}">${esc(privacyNote)}</p></div><div class="aside-card paper"><span class="eyebrow">Savoir-faire</span><div class="aside-tags"><span>Garde-robe</span><span>Morphologie</span><span>Matières</span><span>Mesures</span><span>Éthique</span></div></div></aside></div></div>`;
}
async function sendAdvisorMessage(rawText) {
  const text = String(rawText || '').trim();
  if (!text || advisorState.busy) return;
  advisorState.error = '';
  advisorState.messages.push({ role: 'user', content: text });
  advisorState.busy = true;
  saveAdvisor();
  refreshAdvisorFeed();
  announce('Question envoyée au conseiller.');

  const ep = resolveAdvisorEndpoints();
  const ctx = advisorContext();
  const history = advisorState.messages.map(({ role, content }) => ({ role, content })).slice(-12);

  if (!ep.chatUrl) {
    await new Promise(r => setTimeout(r, 420));
    const fallback = offlineStylistFallback(text, ctx);
    advisorState.messages.push({ role: 'assistant', content: fallback.reply, reasoning: fallback.reasoning, domains: fallback.domains, preview: true });
    advisorState.status = 'offline';
    advisorState.busy = false;
    saveAdvisor();
    refreshAdvisorFeed();
    updateAdvisorStatusBadge();
    return;
  }

  try {
    const p = activePersona();
    const res = await fetch(ep.chatUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history, context: ctx, assistantName: p.name, persona: p.id })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 503) {
        const fallback = offlineStylistFallback(text, ctx);
        advisorState.messages.push({ role: 'assistant', content: fallback.reply, reasoning: fallback.reasoning, domains: fallback.domains, preview: true });
        advisorState.status = 'offline';
      } else {
        advisorState.error = data.error || 'Le conseiller est momentanément indisponible. Réessayez dans un instant.';
      }
    } else {
      advisorState.status = 'online';
      advisorState.messages.push({
        role: 'assistant',
        content: data.reply,
        domains: Array.isArray(data.domains) ? data.domains : [],
        preview: false
      });
    }
  } catch {
    const fallback = offlineStylistFallback(text, ctx);
    advisorState.messages.push({ role: 'assistant', content: fallback.reply, reasoning: fallback.reasoning, domains: fallback.domains, preview: true });
    advisorState.status = 'offline';
  } finally {
    advisorState.busy = false;
    saveAdvisor();
    refreshAdvisorFeed();
    updateAdvisorStatusBadge();
    if (!advisorState.error) triggerAdvisorSpeaking();
    const input = document.getElementById('advisor-input');
    if (input && (!document.activeElement || document.activeElement === document.body)) input.focus({ preventScroll: true });
    const lastMsg = advisorState.messages[advisorState.messages.length - 1];
    if (advisorState.error) announce(advisorState.error);
    else if (lastMsg?.role === 'assistant') announce(`${activePersona().name} a répondu : ${lastMsg.content.replace(/[*_#`]/g, '').slice(0, 180)}`);
    else announce('Réponse du conseiller reçue.');
  }
}

function setMobileMenu(open) {
  const nav = document.getElementById('primary-nav');
  const toggle = document.getElementById('mobile-menu-toggle');
  if (!nav || !toggle) return;
  nav.classList?.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Fermer le menu de navigation' : 'Ouvrir le menu de navigation');
  toggle.textContent = open ? 'Fermer' : 'Menu';
}

function saveStudio() {
  const lower = state.draft.keepMeasurements === true ? studioState.lower : { inseam: '', thigh: '', calf: '' };
  try { sessionStorage.setItem(STUDIO_KEY, JSON.stringify({ version: 1, ...studioState, lower })); } catch {}
}
function selectedTop() { return STUDIO_TOPS.find(t => t.id === studioState.topId) || STUDIO_TOPS[1]; }
function selectedBottom() { return STUDIO_BOTTOMS.find(b => b.id === studioState.bottomId) || STUDIO_BOTTOMS[1]; }
const LOWER_MEASURE_IDS = ['inseam', 'thigh', 'calf'];
function studioMeasureNumber(id) {
  if (LOWER_MEASURE_IDS.includes(id)) {
    if (Number(studioState.lower[id]) > 0) return Number(studioState.lower[id]);
    const dm = state.draft.measures[id];
    if (dm && dm.status === 'entered' && Number(dm.value) > 0) return Number(dm.value);
    if (id === 'thigh' || id === 'calf') {
      const ml = state.draft.measures[`${id}-left`], mr = state.draft.measures[`${id}-right`];
      const hasL = ml && ml.status === 'entered' && Number(ml.value) > 0;
      const hasR = mr && mr.status === 'entered' && Number(mr.value) > 0;
      if (hasL && hasR) return Math.round(((Number(ml.value) + Number(mr.value)) / 2) * 2) / 2;
      if (hasL) return Number(ml.value);
      if (hasR) return Number(mr.value);
    }
    if (id === 'inseam') return Math.round(studioMeasureNumber('stature') * 0.455);
    if (id === 'thigh') return Math.round(studioMeasureNumber('hips') * 0.585);
    if (id === 'calf') return Math.round(studioMeasureNumber('thigh') * 0.65);
  }
  const m = state.draft.measures[id];
  if (m && m.status === 'entered' && Number(m.value) > 0) return Number(m.value);
  if (id === 'arm-left' || id === 'arm-right') return studioMeasureNumber('arm');
  if (id === 'biceps-left' || id === 'biceps-right') return studioMeasureNumber('biceps');
  if (id === 'wrist-left' || id === 'wrist-right') return studioMeasureNumber('wrist');
  if (id === 'thigh-left' || id === 'thigh-right') return studioMeasureNumber('thigh');
  if (id === 'calf-left' || id === 'calf-right') return studioMeasureNumber('calf');
  return STUDIO_DEFAULTS[id] || 0;
}
function syncGarmentToStudio(source, productId) {
  const poloColorMap = { 'Noir': 'polo-noir', 'Bordeaux': 'polo-bordeaux', 'Crème': 'polo-ecru' };
  const chinoColorMap = { 'Noir': 'chino-noir', 'Crème': 'chino-ecru', 'Bleu marine': 'chino-marine' };
  const chinoFitMap = { 'Fuselée': 'Ajustée', 'Droite': 'Droite', 'Ample': 'Ample' };
  const targetId = source === 'product' ? (PRODUCTS[productId]?.id || 'polo') : (state.draft.productId === 'chino' ? 'chino' : 'polo');
  if (targetId === 'polo' && studioState.mode === 'bottom') studioState.mode = 'both';
  if (targetId === 'chino' && studioState.mode === 'top') studioState.mode = 'both';
  if (source === 'product') {
    const prod = PRODUCTS[targetId] || PRODUCTS.polo;
    const activeColor = prod.gallery?.[productViewState[prod.id]] ? productViewState[prod.id] : prod.defaults.color;
    if (prod.id === 'polo') {
      if (poloColorMap[activeColor]) studioState.topId = poloColorMap[activeColor];
      if (state.draft.productId === 'polo' && MATERIALS.some(([n]) => n === state.draft.material)) {
        studioState.topMaterial = state.draft.material;
      }
    } else if (prod.id === 'chino') {
      if (chinoColorMap[activeColor]) studioState.bottomId = chinoColorMap[activeColor];
      if (state.draft.productId === 'chino') {
        if (CHINO_MATERIALS.some(([n]) => n === state.draft.material)) studioState.pants.material = state.draft.material;
        if (chinoFitMap[state.draft.fit]) studioState.pants.fit = chinoFitMap[state.draft.fit];
      }
    }
  } else {
    const c = state.draft;
    if (c.productId === 'polo') {
      if (poloColorMap[c.color]) studioState.topId = poloColorMap[c.color];
      if (MATERIALS.some(([n]) => n === c.material)) studioState.topMaterial = c.material;
    } else if (c.productId === 'chino') {
      if (chinoColorMap[c.color]) studioState.bottomId = chinoColorMap[c.color];
      if (CHINO_MATERIALS.some(([n]) => n === c.material)) studioState.pants.material = c.material;
      if (chinoFitMap[c.fit]) studioState.pants.fit = chinoFitMap[c.fit];
    }
  }
  saveStudio(); save();
}
function cabineTipText() {
  const c = state.draft, mode = studioState.mode, top = selectedTop(), bot = selectedBottom();
  if (c.asymmetric && mode !== 'bottom') {
    const al = studioMeasureNumber('arm-left'), ar = studioMeasureNumber('arm-right');
    if (Math.abs(al - ar) >= 0.5) {
      return `Asymétrie active : bras gauche ${al} cm / bras droit ${ar} cm — les deux manches s’ajustent indépendamment sur le mannequin.`;
    }
  }
  if (mode === 'both' && top.id === 'polo-bordeaux' && bot.id === 'chino-ecru') {
    return 'Accord signature Adonys : la profondeur du polo bordeaux associée à la lumière du chino écru à pinces structure la silhouette.';
  }
  if (mode === 'both' && top.id === 'polo-noir' && bot.id === 'chino-noir') {
    return 'Allure monochrome : le contraste de matière entre la maille fine du polo et le sergé mat du chino évite un rendu trop uniforme.';
  }
  if (mode === 'both' && top.id === 'polo-ecru' && bot.id === 'chino-marine') {
    return 'Classique intemporel : l’écru lumineux adoucit le bleu marine et met en valeur la ligne d’épaules.';
  }
  if (studioMeasureNumber('abdomen') - studioMeasureNumber('waist') >= 8 && mode !== 'bottom') {
    return 'Confort abdominal : une coupe Droite avec un tombé net au-dessus du bord-côte lisse la silhouette sans serrer.';
  }
  if (mode === 'bottom') {
    return `${bot.name} (${studioState.pants.fit.toLowerCase()}) : ajustez l’entrejambe, la cuisse et le cassé du bas de jambe puis régénérez l’image.`;
  }
  return 'Modifiez une pièce ou vos mensurations dans le panneau latéral, puis cliquez sur « Régénérer l’image (IA) » pour actualiser le mannequin.';
}
function matchingStudioPresetId() {
  const curAsym = Boolean(state.draft.asymmetric);
  for (const pr of STUDIO_PRESETS) {
    if (Boolean(pr.asymmetric) !== curAsym) continue;
    let ok = true;
    for (const [k, v] of Object.entries(pr.measures)) {
      if (k === 'front') continue;
      if (Math.abs(studioMeasureNumber(k) - Number(v)) > 0.5) { ok = false; break; }
    }
    if (!ok) continue;
    for (const [k, v] of Object.entries(pr.lower)) {
      if (Math.abs(studioMeasureNumber(k) - Number(v)) > 0.5) { ok = false; break; }
    }
    if (ok) return pr.id;
  }
  return '';
}
function studioMeasureItemsForGroup(groupIdx) {
  const grp = STUDIO_MEASURE_GROUPS[groupIdx] || STUDIO_MEASURE_GROUPS[0];
  if (grp.asymmetric && state.draft.asymmetric) {
    return grp.items.flatMap(([id, name, guide, min, max, step, isLower]) => [
      [`${id}-left`, `${name} · gauche`, guide, min, max, step, isLower],
      [`${id}-right`, `${name} · droit`, guide, min, max, step, isLower]
    ]);
  }
  return grp.items;
}
function studioMeasureStats() {
  const all = STUDIO_MEASURE_GROUPS.flatMap((_, idx) => studioMeasureItemsForGroup(idx));
  const filled = all.filter(([id, , , , , , isLower]) => {
    if (isLower) {
      if (Number(studioState.lower[id]) > 0) return true;
      const m = state.draft.measures[id];
      if (m && m.status === 'entered' && Number(m.value) > 0) return true;
      const ml = state.draft.measures[`${id}-left`], mr = state.draft.measures[`${id}-right`];
      return Boolean((ml?.status === 'entered' && Number(ml.value) > 0) || (mr?.status === 'entered' && Number(mr.value) > 0));
    }
    const m = state.draft.measures[id];
    return Boolean(m && m.status === 'entered' && Number(m.value) > 0);
  }).length;
  return { total: all.length, filled };
}
function applyStudioGlobalAdjustment(groupId, optionId) {
  const grp = STUDIO_GLOBAL_ADJUSTMENTS.find(g => g.id === groupId);
  const opt = grp?.options.find(o => o.id === optionId);
  if (!opt) return null;
  const roundHalf = n => Math.round(n * 2) / 2;
  if (opt.values) {
    for (const [k, v] of Object.entries(opt.values)) {
      if (state.draft.asymmetric && (k === 'arm' || k === 'biceps')) {
        const oldL = studioMeasureNumber(`${k}-left`), oldR = studioMeasureNumber(`${k}-right`);
        const halfDiff = (oldR - oldL) / 2;
        state.draft.measures[`${k}-left`] = { value: String(roundHalf(v - halfDiff)), status: 'entered' };
        state.draft.measures[`${k}-right`] = { value: String(roundHalf(v + halfDiff)), status: 'entered' };
      } else {
        state.draft.measures[k] = { value: String(v), status: 'entered' };
      }
    }
  }
  if (opt.lower) {
    for (const [k, v] of Object.entries(opt.lower)) {
      const oldL = (state.draft.asymmetric && (k === 'thigh' || k === 'calf')) ? studioMeasureNumber(`${k}-left`) : 0;
      const oldR = (state.draft.asymmetric && (k === 'thigh' || k === 'calf')) ? studioMeasureNumber(`${k}-right`) : 0;
      studioState.lower[k] = String(v);
      state.draft.measures[k] = { value: String(v), status: 'entered' };
      if (state.draft.asymmetric && (k === 'thigh' || k === 'calf')) {
        const halfDiff = (oldR - oldL) / 2;
        state.draft.measures[`${k}-left`] = { value: String(roundHalf(v - halfDiff)), status: 'entered' };
        state.draft.measures[`${k}-right`] = { value: String(roundHalf(v + halfDiff)), status: 'entered' };
      }
    }
  }
  if (state.draft.keepMeasurements) rememberMeasurements();
  save(); saveStudio();
  return { group: grp, option: opt };
}
function studioSliderRow(id, label, min, max, step = 1, isLower = false) {
  const val = studioMeasureNumber(id);
  const entered = isLower
    ? Boolean(Number(studioState.lower[id]) > 0 || (state.draft.measures[id]?.status === 'entered' && Number(state.draft.measures[id]?.value) > 0))
    : (state.draft.measures[id]?.status === 'entered' && Number(state.draft.measures[id]?.value) > 0);
  const attr = isLower ? `data-studio-lower="${id}"` : `data-studio-measure="${id}"`;
  const sMin = Math.min(min, val), sMax = Math.max(max, val);
  return `<div class="cabine-slider-row"><div class="cabine-slider-head"><label for="sl-${id}">${esc(label)}${entered ? ' <span class="cabine-badge-dot" title="Mesure personnalisée">●</span>' : ''}</label><output id="out-${id}" for="sl-${id}">${val} cm</output></div><input id="sl-${id}" type="range" min="${sMin}" max="${sMax}" step="${step}" value="${val}" ${attr}></div>`;
}
function studioGuidedMeasureRow([id, name, guide, min, max, step, isLower]) {
  const val = studioMeasureNumber(id);
  const sMin = Math.min(min, val), sMax = Math.max(max, val);
  const sliderAttr = isLower ? `data-studio-lower="${id}"` : `data-studio-measure="${id}"`;
  const directAttr = isLower ? `data-studio-lower-direct="${id}"` : `data-studio-measure-direct="${id}"`;
  return `<div class="measure-row"><div><h3 id="st-label-${id}">${esc(name)}</h3><p id="st-guide-${id}">${esc(guide)}</p></div><div class="measure-control"><div class="measure-direct"><input id="st-direct-${id}" type="number" min="1" max="230" step="${step}" inputmode="decimal" ${directAttr} value="${val}" aria-label="${esc(name)} en centimètres" aria-describedby="st-guide-${id}"><span aria-hidden="true">cm</span></div><input id="st-slider-${id}" type="range" style="--range-progress:${rangeProgress(val, sMin, sMax)}%" min="${sMin}" max="${sMax}" step="${step}" ${sliderAttr} value="${val}" aria-valuetext="${val} cm" aria-labelledby="st-label-${id}" aria-describedby="st-guide-${id}"><div class="measure-scale" aria-hidden="true"><span data-studio-min="${id}">${sMin} cm</span><span data-studio-max="${id}">${sMax} cm</span></div></div></div>`;
}
function cabineSteps(current) {
  const items = [
    ['cabine', 'Choix des vêtements'],
    ['cabine-mesures', 'Vos mensurations'],
    ['cabine-studio', 'Studio Photo']
  ];
  return `<nav class="steps steps--cabine" aria-label="Étapes de la cabine d’essayage">${items.map(([to, label], i) => {
    const isCurrent = current === to;
    if (to === 'cabine-studio' && current === 'cabine-mesures') {
      return `<a href="#cabine-studio" data-action="studio-generate-launch" ${isCurrent ? 'aria-current="step"' : ''}><span>${i + 1}</span>${label}</a>`;
    }
    return `<a href="#${to}" ${isCurrent ? 'aria-current="step"' : ''}><span>${i + 1}</span>${label}</a>`;
  }).join('')}</nav>`;
}
function studioTopMaterial() {
  if (studioState.topMaterial && MATERIALS.some(([n]) => n === studioState.topMaterial)) return studioState.topMaterial;
  if (MATERIALS.some(([n]) => n === state.draft.material)) return state.draft.material;
  return MATERIALS[0][0];
}
function studioBottomMaterial() {
  if (studioState.pants?.material && CHINO_MATERIALS.some(([n]) => n === studioState.pants.material)) return studioState.pants.material;
  if (CHINO_MATERIALS.some(([n]) => n === state.draft.material)) return state.draft.material;
  return CHINO_MATERIALS[0][0];
}
function cabineSelectedGarmentsHtml(compact = false) {
  const mode = studioState.mode, top = selectedTop(), bot = selectedBottom(), c = state.draft;
  const parts = [];
  if (mode !== 'bottom') {
    const topFit = normalizeStudioFit(c.fit);
    const wearing = normalizeStudioWearing(c.wearing) === 'Rentrée' ? 'Rentré' : 'Hors du pantalon';
    parts.push(`<div class="cabine-aside-item${compact ? ' is-compact' : ''}"><img src="${top.img}" alt="${esc(top.name)}"><div><small>Haut</small><strong>${esc(top.short)}</strong><span>Coupe ${esc(topFit === 'Près du corps' ? 'ajustée' : topFit.toLowerCase())}${mode === 'both' ? ` · ${esc(wearing.toLowerCase())}` : ''} · ${esc(studioTopMaterial())}</span></div></div>`);
  }
  if (mode !== 'top') {
    parts.push(`<div class="cabine-aside-item${compact ? ' is-compact' : ''}"><img src="${bot.img}" alt="${esc(bot.name)}"><div><small>Bas</small><strong>${esc(bot.short)}</strong><span>Coupe ${esc((studioState.pants.fit || 'Droite').toLowerCase())} · ${esc(studioState.pants.hem === 'Court (cheville)' ? 'ourlet court' : studioState.pants.hem === 'Classique (léger cassé)' ? 'léger cassé' : 'tombé net')} · ${esc(studioBottomMaterial())}</span></div></div>`);
  }
  const comfortTags = c.comfort?.length
    ? `<div class="cabine-comfort-tags" aria-label="Priorités de confort">${c.comfort.map(t => `<span>${esc(t)}</span>`).join('')}</div>`
    : '';
  return `<div class="cabine-aside-garments">${parts.join('')}</div>${comfortTags}`;
}
function refreshCabineGarmentsAside() {
  const host = document.getElementById('cabine-garments-aside-summary');
  if (host) host.innerHTML = cabineSelectedGarmentsHtml();
}
function cabineGarmentsPage() {
  const c = state.draft, mode = studioState.mode, top = selectedTop(), bot = selectedBottom();
  const showTop = mode === 'both' || mode === 'top';
  const showBottom = mode === 'both' || mode === 'bottom';
  const isTucked = normalizeStudioWearing(c.wearing) === 'Rentrée';
  const topMat = studioTopMaterial();
  const botMat = studioBottomMaterial();
  const comfortList = mode === 'bottom' ? CHINO_COMFORT : COMFORT;

  return `${cabineSteps('cabine')}<div class="container">${intro('01 / Vestiaire d’essayage', 'Choisissez vos vêtements à essayer.', 'Sélectionnez un haut seul (3 polos maille), un bas seul (3 chinos), ou composez l’une des 9 combinaisons Haut + Bas avant de renseigner vos mensurations.')}<div class="config-layout"><div class="form-stack">
    <section class="cabine-step-card" aria-label="Type d’essayage">
      <div class="cabine-section-head">
        <div><span class="eyebrow">Composition de la tenue</span><h2>Que souhaitez-vous essayer ?</h2></div>
      </div>
      <div class="cabine-mode-bar setup-modes" role="group" aria-label="Type d’essayage">
        <button type="button" data-action="studio-mode" data-mode="both" aria-pressed="${mode === 'both'}">Haut + Bas (9)</button>
        <button type="button" data-action="studio-mode" data-mode="top" aria-pressed="${mode === 'top'}">Haut seul (3)</button>
        <button type="button" data-action="studio-mode" data-mode="bottom" aria-pressed="${mode === 'bottom'}">Bas seul (3)</button>
      </div>
    </section>

    ${showTop ? `<section class="cabine-step-card" aria-labelledby="cabine-tops-title">
      <div class="cabine-section-head"><div><span class="eyebrow">3 Hauts · Polos maille manches longues</span><h2 id="cabine-tops-title">${esc(top.short)}</h2></div></div>
      <div class="garment-grid">${STUDIO_TOPS.map(item => `<button type="button" class="garment-card" data-action="studio-select-top" data-id="${item.id}" aria-pressed="${studioState.topId === item.id}"><div class="garment-thumb"><img src="${item.img}" alt="${esc(item.name)}"></div><div class="garment-meta"><strong>${esc(item.short)}</strong><span>${esc(item.desc)}</span></div></button>`).join('')}</div>
      <div class="cabine-pair">
        <div class="cabine-group"><label class="cabine-label">Coupe du haut</label><div class="cabine-pills">${['Près du corps', 'Droite', 'Ample'].map(v => `<button type="button" class="pill-btn" data-action="studio-shirt" data-key="fit" data-value="${esc(v)}" aria-pressed="${normalizeStudioFit(c.fit) === v}">${esc(v === 'Près du corps' ? 'Ajustée' : v)}</button>`).join('')}</div></div>
        <div class="cabine-group"><label class="cabine-label">Port</label><div class="cabine-pills">${[['Hors du pantalon', 'Hors du pantalon', !isTucked], ['Rentrée', 'Rentré', isTucked]].map(([val, lbl, active]) => `<button type="button" class="pill-btn" data-action="studio-shirt" data-key="wearing" data-value="${esc(val)}" aria-pressed="${active}">${esc(lbl)}</button>`).join('')}</div></div>
      </div>
    </section>` : ''}

    ${showBottom ? `<section class="cabine-step-card" aria-labelledby="cabine-bottoms-title">
      <div class="cabine-section-head"><div><span class="eyebrow">3 Bas · Pantalons Chinos</span><h2 id="cabine-bottoms-title">${esc(bot.short)}</h2></div></div>
      <div class="garment-grid">${STUDIO_BOTTOMS.map(item => `<button type="button" class="garment-card" data-action="studio-select-bottom" data-id="${item.id}" aria-pressed="${studioState.bottomId === item.id}"><div class="garment-thumb"><img src="${item.img}" alt="${esc(item.name)}"></div><div class="garment-meta"><strong>${esc(item.short)}</strong><span>${esc(item.desc)}</span></div></button>`).join('')}</div>
      <div class="cabine-pair">
        <div class="cabine-group"><label class="cabine-label">Coupe du bas</label><div class="cabine-pills">${PANTS_FITS.map(v => `<button type="button" class="pill-btn" data-action="studio-pants" data-key="fit" data-value="${esc(v)}" aria-pressed="${studioState.pants.fit === v}">${esc(v)}</button>`).join('')}</div></div>
        <div class="cabine-group"><label class="cabine-label">Longueur / Cassé</label><div class="cabine-pills">${PANTS_HEMS.map(v => `<button type="button" class="pill-btn" data-action="studio-pants" data-key="hem" data-value="${esc(v)}" aria-pressed="${studioState.pants.hem === v}">${esc(v === 'Court (cheville)' ? 'Court' : v === 'Net sur chaussure' ? 'Net' : 'Classique')}</button>`).join('')}</div></div>
      </div>
    </section>` : ''}

    <section class="cabine-step-card cabine-fabric-card" aria-label="Matière et priorités de confort">
      ${showTop ? `<fieldset><legend>${showBottom ? 'Votre matière · Haut (Polo)' : 'Votre matière'} <small>Options indicatives, selon les tissus de l’atelier</small></legend><div class="materials">${MATERIALS.map(([name, desc, texture]) => `<label class="material-option"><input type="radio" name="studio-top-material" data-studio-top-material value="${esc(name)}" ${topMat === name ? 'checked' : ''}><span>${texture ? `<i class="texture ${texture}" aria-hidden="true"></i>` : ''}${esc(name)}<small>${esc(desc)}</small></span></label>`).join('')}</div></fieldset>` : ''}
      ${showBottom ? `<fieldset><legend>${showTop ? 'Votre matière · Bas (Chino)' : 'Votre matière'} <small>Options indicatives, selon les tissus de l’atelier</small></legend><div class="materials">${CHINO_MATERIALS.map(([name, desc, texture]) => `<label class="material-option"><input type="radio" name="studio-bottom-material" data-studio-bottom-material value="${esc(name)}" ${botMat === name ? 'checked' : ''}><span>${texture ? `<i class="texture ${texture}" aria-hidden="true"></i>` : ''}${esc(name)}<small>${esc(desc)}</small></span></label>`).join('')}</div></fieldset>` : ''}
      <fieldset><legend>Vos priorités de confort <small>Plusieurs choix possibles</small></legend><div class="checks">${comfortList.map(x => checkbox(x, 'comfort', x, c.comfort.includes(x))).join('')}</div></fieldset>
    </section>

    <div class="form-actions">
      ${link('← Retour à la collection', 'catalogue', true)}
      <button type="button" class="button cabine-launch-btn" data-action="studio-validate-garments">Valider mes vêtements & saisir mes mensurations <span class="arrow" aria-hidden="true">→</span></button>
    </div>
  </div>
  <aside class="preview-panel cabine-sticky-aside" aria-label="Récapitulatif de votre sélection">
    <span class="eyebrow">Votre tenue à essayer</span>
    <h2 class="preview-title">${mode === 'both' ? 'Ensemble Haut + Bas' : mode === 'top' ? 'Haut seul' : 'Bas seul'}</h2>
    <div id="cabine-garments-aside-summary">${cabineSelectedGarmentsHtml()}</div>
    <hr>
    <p>Étape suivante : choisissez une silhouette rapide, ajustez globalement vos proportions ou affinez vos mesures en centimètres.</p>
    <button type="button" class="button full" data-action="studio-validate-garments">Passer aux mensurations <span class="arrow" aria-hidden="true">→</span></button>
  </aside></div></div>`;
}
function cabineMeasuresAsideMetricsHtml() {
  const activePresetId = matchingStudioPresetId();
  const activePreset = STUDIO_PRESETS.find(p => p.id === activePresetId);
  const badgeText = activePreset ? `Silhouette : ${activePreset.title}` : 'Proportions personnalisées';
  return `<div class="cabine-aside-badge${activePreset ? ' is-preset' : ''}">${esc(badgeText)}</div>
    <dl class="cabine-metrics-dl">
      <div><dt>Stature</dt><dd>${studioMeasureNumber('stature')} cm</dd></div>
      <div><dt>Épaules</dt><dd>${studioMeasureNumber('shoulders')} cm</dd></div>
      <div><dt>Poitrine</dt><dd>${studioMeasureNumber('chest')} cm</dd></div>
      <div><dt>Taille / Ventre</dt><dd>${studioMeasureNumber('waist')} / ${studioMeasureNumber('abdomen')} cm</dd></div>
      <div><dt>Bassin</dt><dd>${studioMeasureNumber('hips')} cm</dd></div>
      <div><dt>Entrejambe</dt><dd>${studioMeasureNumber('inseam')} cm</dd></div>
    </dl>`;
}
function cabineMeasuresPage() {
  const c = state.draft;
  const grpIdx = Math.max(0, Math.min(STUDIO_MEASURE_GROUPS.length - 1, Number(studioState.measureGroup) || 0));
  studioState.measureGroup = grpIdx;
  const stats = studioMeasureStats();
  const grp = STUDIO_MEASURE_GROUPS[grpIdx];
  const rows = studioMeasureItemsForGroup(grpIdx).map(studioGuidedMeasureRow).join('');

  return `${cabineSteps('cabine-mesures')}<div class="container">${intro('02 / Un repère à la fois', 'Préparons vos mensurations.', 'Partez d’une silhouette rapide ou d’un ajustement global en un clic — ou affinez chaque repère au centimètre près avant de générer votre essayage Studio Photo.')}<div class="config-layout"><div class="form-stack">
    ${quickSilhouettesCardHtml()}
    ${globalAdjustmentsCardHtml()}

    <section class="cabine-guided-measures" aria-labelledby="cabine-detailed-title">
      <div class="cabine-section-head" style="margin-bottom:14px">
        <div>
          <span class="eyebrow">Affinage précis (facultatif)</span>
          <h2 id="cabine-detailed-title" class="measure-group-title" style="margin:6px 0 0">${esc(grp.name)}</h2>
        </div>
      </div>
      <div class="measure-progress">
        <span id="studio-measure-progress-text">${stats.filled} / ${stats.total} mesures personnalisées</span>
        <span>Groupe ${grpIdx + 1} sur ${STUDIO_MEASURE_GROUPS.length}</span>
      </div>
      <div class="meter" aria-hidden="true"><span id="studio-measure-meter" style="width:${Math.round(stats.filled / Math.max(1, stats.total) * 100)}%"></span></div>
      <div class="measure-tabs" role="group" aria-label="Groupes de mesures cabine">
        ${STUDIO_MEASURE_GROUPS.map((g, i) => `<button type="button" data-action="studio-measure-group" data-index="${i}" aria-pressed="${i === grpIdx}">${i + 1}. ${esc(g.name)}${c.asymmetric && g.asymmetric ? ' (G/D)' : ''}</button>`).join('')}
      </div>
      <div class="check-inline">
        <label class="check"><input type="checkbox" data-studio-asymmetric ${c.asymmetric ? 'checked' : ''}>Distinguer le côté gauche et le côté droit</label>
        <p class="small subtle-note">Active les mesures séparées gauche / droite dans le groupe 3 (Bras et poignets).</p>
      </div>
      ${rows}
      <div class="notice" style="margin-top:20px">Confidentialité : seules vos dimensions anonymes en centimètres sont utilisées pour générer votre mannequin d’atelier sans visage au clic sur « Générer ».</div>
    </section>

    <div class="form-actions">
      ${link('← Retour aux vêtements', 'cabine', true)}
      <button type="button" class="button cabine-launch-btn" data-action="studio-generate-launch">Générer mon essayage Studio Photo <span class="arrow" aria-hidden="true">→</span></button>
    </div>
  </div>
  <aside class="preview-panel cabine-sticky-aside" aria-label="Récapitulatif de votre essayage">
    <span class="eyebrow">À votre rythme</span>
    <h2 class="preview-title">Prêt à visualiser ?</h2>
    ${cabineSelectedGarmentsHtml(true)}
    <a href="#cabine" class="text-link">Modifier les vêtements choisis</a>
    <hr>
    <div id="cabine-measures-aside-metrics">${cabineMeasuresAsideMetricsHtml()}</div>
    <button type="button" class="button full" data-action="studio-generate-launch">Générer le Studio Photo <span class="arrow" aria-hidden="true">→</span></button>
    <p>L’image Studio Photo sera générée automatiquement avec vos mensurations à jour dès l’ouverture.</p>
  </aside></div></div>`;
}
function refreshCabineMeasuresHighlights() {
  const activePresetId = matchingStudioPresetId();
  const activePreset = STUDIO_PRESETS.find(p => p.id === activePresetId);
  main.querySelectorAll?.('[data-action="studio-preset"]')?.forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.dataset.preset === activePresetId));
  });
  const badge = document.getElementById('cabine-active-silhouette-badge');
  if (badge) {
    badge.textContent = activePreset ? `Sélectionnée : ${activePreset.title}` : 'Silhouette personnalisée';
    badge.classList?.toggle('is-active', Boolean(activePreset));
  }
  for (const g of STUDIO_GLOBAL_ADJUSTMENTS) {
    const matched = g.matchId();
    main.querySelectorAll?.(`[data-action="studio-global-adjust"][data-group="${g.id}"]`)?.forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.option === matched));
    });
    const rd = main.querySelector?.(`[data-global-readout="${g.id}"]`);
    if (rd) rd.textContent = g.readout();
  }
  const aside = document.getElementById('cabine-measures-aside-metrics');
  if (aside) aside.innerHTML = cabineMeasuresAsideMetricsHtml();
  const garmentAside = document.getElementById('measure-aside-metrics');
  if (garmentAside) garmentAside.innerHTML = measureAsideMetricsHtml();
  const stats = studioMeasureStats();
  const pt = document.getElementById('studio-measure-progress-text');
  if (pt) pt.textContent = `${stats.filled} / ${stats.total} mesures personnalisées`;
  const mt = document.getElementById('studio-measure-meter');
  if (mt) mt.style.width = `${Math.round(stats.filled / Math.max(1, stats.total) * 100)}%`;
}
function studioPhotoSrc(mode, topId, bottomId) {
  if (mode === 'top') return `assets/cabine/studio/top-${topId}.jpg`;
  if (mode === 'bottom') return `assets/cabine/studio/bottom-${bottomId}.jpg`;
  return `assets/cabine/studio/combo-${topId}-${bottomId}.jpg`;
}
function normalizeStudioFit(fit) {
  return ['Près du corps', 'Droite', 'Ample'].includes(fit) ? fit : 'Droite';
}
function normalizeStudioWearing(wearing) {
  return (wearing === 'Rentrée' || wearing === 'Rentré') ? 'Rentrée' : 'Hors du pantalon';
}
function currentPhotoParams() {
  return {
    stature: studioMeasureNumber('stature'),
    shoulders: studioMeasureNumber('shoulders'),
    neck: studioMeasureNumber('neck'),
    chest: studioMeasureNumber('chest'),
    waist: studioMeasureNumber('waist'),
    abdomen: studioMeasureNumber('abdomen'),
    hips: studioMeasureNumber('hips'),
    back: studioMeasureNumber('back'),
    inseam: studioMeasureNumber('inseam'),
    thigh: studioMeasureNumber('thigh'),
    calf: studioMeasureNumber('calf'),
    asymmetric: Boolean(state.draft.asymmetric),
    armLeft: studioMeasureNumber(state.draft.asymmetric ? 'arm-left' : 'arm'),
    armRight: studioMeasureNumber(state.draft.asymmetric ? 'arm-right' : 'arm'),
    topFit: normalizeStudioFit(state.draft.fit),
    wearing: normalizeStudioWearing(state.draft.wearing),
    pantsFit: studioState.pants.fit || 'Droite',
    pantsHem: studioState.pants.hem || 'Net sur chaussure'
  };
}
function relevantParamsForMode(p, mode = studioState.mode) {
  if (mode === 'top') {
    return {
      stature: p.stature, shoulders: p.shoulders, neck: p.neck, chest: p.chest,
      waist: p.waist, abdomen: p.abdomen, hips: p.hips, back: p.back,
      asymmetric: p.asymmetric, armLeft: p.armLeft, armRight: p.armRight,
      topFit: p.topFit
    };
  }
  if (mode === 'bottom') {
    return {
      stature: p.stature, waist: p.waist, abdomen: p.abdomen, hips: p.hips,
      inseam: p.inseam, thigh: p.thigh, calf: p.calf,
      pantsFit: p.pantsFit, pantsHem: p.pantsHem
    };
  }
  return p;
}
function photoParamsSig(p, mode = studioState.mode) {
  return JSON.stringify(relevantParamsForMode(p, mode));
}
function currentRenderedParams() {
  const srcKey = `${studioState.mode}|${studioState.topId}|${studioState.bottomId}`;
  return (photoRenderState.renderedParams && photoRenderState.renderedSrcKey === srcKey)
    ? photoRenderState.renderedParams
    : STUDIO_REFERENCE_PARAMS;
}
function isPhotoStale() {
  return photoParamsSig(currentRenderedParams()) !== photoParamsSig(currentPhotoParams());
}
function photoStaleDiffs() {
  const prev = currentRenderedParams();
  const cur = currentPhotoParams();
  const mode = studioState.mode;
  const checks = [
    ['stature', 'Stature', ' cm', true],
    ['shoulders', 'Épaules', ' cm', mode !== 'bottom'],
    ['chest', 'Poitrine', ' cm', mode !== 'bottom'],
    ['waist', 'Taille', ' cm', true],
    ['abdomen', 'Ventre', ' cm', true],
    ['hips', 'Bassin', ' cm', true],
    ['back', 'Dos', ' cm', mode !== 'bottom'],
    ['inseam', 'Entrejambe', ' cm', mode !== 'top'],
    ['thigh', 'Cuisse', ' cm', mode !== 'top'],
    ['calf', 'Mollet', ' cm', mode !== 'top'],
    ['armLeft', 'Bras G', ' cm', mode !== 'bottom'],
    ['armRight', 'Bras D', ' cm', mode !== 'bottom'],
    ['topFit', 'Coupe haut', '', mode !== 'bottom'],
    ['wearing', 'Port', '', mode === 'both'],
    ['pantsFit', 'Coupe bas', '', mode !== 'top'],
    ['pantsHem', 'Ourlet', '', mode !== 'top']
  ];
  const diffs = [];
  for (const [k, label, unit, active] of checks) {
    if (!active) continue;
    if (prev[k] !== cur[k]) diffs.push(`${label} ${prev[k]} → ${cur[k]}${unit}`);
  }
  return diffs;
}
function studioPhotoStaleBannerHtml() {
  const stale = isPhotoStale();
  if (!stale || photoRenderState.busy) return '';
  const diffs = photoStaleDiffs();
  const detail = diffs.length
    ? `${diffs.slice(0, 3).join(' · ')}${diffs.length > 3 ? ` (+${diffs.length - 3})` : ''}`
    : 'Vos mensurations diffèrent de l’image affichée.';
  const originLabel = photoRenderState.isAiGenerated
    ? 'le mannequin généré précédemment ne correspond plus à ces mesures'
    : `l’image affichée est le mannequin de référence (${STUDIO_REFERENCE_PARAMS.stature} cm)`;
  return `<div class="photo-stale-banner" role="status">
    <div class="photo-stale-copy">
      <strong>Image non à jour par rapport à vos mensurations</strong>
      <span>${esc(detail)} — ${esc(originLabel)}.</span>
    </div>
    <button type="button" class="button photo-regen-btn" data-action="studio-regenerate-photo" ${photoRenderState.busy ? 'disabled' : ''}>${photoRenderState.busy ? 'Génération IA…' : 'Régénérer l’image (IA) ↻'}</button>
  </div>`;
}
function studioPhotoErrorHtml() {
  if (!photoRenderState.error && !photoRenderState.needsConfig) return '';
  if (photoRenderState.needsConfig) {
    return `<div class="photo-api-notice" role="alert">
      <div class="photo-api-notice-copy">
        <strong>Service de génération d’image momentanément indisponible</strong>
        <span>Le serveur Studio Photo IA n’est pas encore activé sur cet environnement.</span>
      </div>
      <button type="button" class="button secondary photo-regen-btn" data-action="studio-regenerate-photo">Réessayer</button>
    </div>`;
  }
  return `<div class="photo-api-notice is-error" role="alert">
    <div class="photo-api-notice-copy">
      <strong>Impossible de générer la nouvelle image</strong>
      <span>${esc(photoRenderState.error)}</span>
    </div>
    <button type="button" class="button secondary photo-regen-btn" data-action="studio-regenerate-photo" ${photoRenderState.busy ? 'disabled' : ''}>Réessayer</button>
  </div>`;
}
function studioPhotoGuidesHtml() {
  const mode = studioState.mode;
  const p = currentRenderedParams();
  const armLabel = p.asymmetric ? `Bras G ${p.armLeft} / D ${p.armRight} cm` : `Bras ${p.armLeft} cm`;
  return `<div class="photo-guides-layer" id="photo-guides-layer" ${studioState.showGuides ? '' : 'hidden'}>
    <div class="photo-guide-pin" style="--y:21%"><span>Épaules · ${p.shoulders} cm</span><i></i></div>
    <div class="photo-guide-pin right" style="--y:30%"><i></i><span>Poitrine · ${p.chest} cm</span></div>
    <div class="photo-guide-pin" style="--y:40%"><span>Taille · ${p.waist} cm</span><i></i></div>
    <div class="photo-guide-pin right" style="--y:46%"><i></i><span>${armLabel}</span></div>
    <div class="photo-guide-pin" style="--y:51%"><span>Bassin · ${p.hips} cm</span><i></i></div>
    ${mode !== 'top' ? `<div class="photo-guide-pin right" style="--y:69%"><i></i><span>Entrejambe · ${p.inseam} cm</span></div>` : ''}
    <div class="photo-ruler" aria-hidden="true"><span>${p.stature} cm</span></div>
  </div>`;
}
function refreshPhotoStaleUI() {
  const stale = isPhotoStale();
  const bannerHost = document.getElementById('studio-stale-host');
  if (bannerHost) bannerHost.innerHTML = studioPhotoStaleBannerHtml();
  const errorHost = document.getElementById('studio-error-host');
  if (errorHost) errorHost.innerHTML = studioPhotoErrorHtml();
  const stageWrap = document.getElementById('cabine-photo-stage');
  if (stageWrap) stageWrap.classList.toggle('is-stale', stale && !photoRenderState.busy);
  const statusPill = document.getElementById('studio-photo-status-pill');
  if (statusPill) {
    statusPill.className = `photo-sync-pill ${photoRenderState.busy ? 'is-busy' : stale ? 'is-stale' : 'is-fresh'}`;
    statusPill.textContent = photoRenderState.busy
      ? 'Génération IA en cours…'
      : stale
        ? 'Image non à jour'
        : photoRenderState.isAiGenerated
          ? 'Rendu IA à jour'
          : 'Rendu à jour (178 cm)';
  }
  const overlay = document.getElementById('studio-photo-busy');
  if (overlay) overlay.hidden = !photoRenderState.busy;
  const panelBtnWrap = document.getElementById('panel-regen-wrap');
  if (panelBtnWrap) {
    panelBtnWrap.hidden = !stale;
    const btn = panelBtnWrap.querySelector('button');
    if (btn) {
      btn.disabled = photoRenderState.busy;
      btn.textContent = photoRenderState.busy ? 'Génération IA en cours…' : 'Régénérer un nouveau mannequin (IA) ↻';
    }
  }
  const tabMesures = main.querySelector('[data-action="studio-tab"][data-tab="mensurations"]');
  if (tabMesures) tabMesures.classList.toggle('has-stale-dot', stale);
  const figure = document.getElementById('studio-photo-figure');
  if (figure) figure.dataset.zoom = studioState.photoZoom || 'full';
  const guidesHost = document.getElementById('studio-photo-guides-host');
  if (guidesHost) guidesHost.innerHTML = studioPhotoGuidesHtml();
  const fitPill = document.getElementById('studio-photo-fit-pill');
  if (fitPill) {
    const mode = studioState.mode;
    const rp = currentRenderedParams();
    const parts = [];
    if (mode !== 'bottom') parts.push(`${selectedTop().short} · coupe ${rp.topFit === 'Près du corps' ? 'ajustée' : rp.topFit.toLowerCase()}`);
    if (mode !== 'top') parts.push(`${selectedBottom().short} · coupe ${rp.pantsFit.toLowerCase()}`);
    const tag = photoRenderState.isAiGenerated ? `gabarit ${rp.stature} cm · IA` : `référence ${rp.stature} cm`;
    fitPill.textContent = `${parts.join(' + ')} · ${tag}`;
  }
}
function resolveStudioEndpoints() {
  const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
  const list = [];
  if (isLocal) {
    list.push({ generateUrl: '/api/studio-generate', healthUrl: '/api/studio-health', isLocal: true });
  }
  if (STUDIO_AI.remoteUrl) {
    const clean = STUDIO_AI.remoteUrl.replace(/\/+$/, '');
    list.push({
      generateUrl: clean,
      healthUrl: clean.replace(/\/studio-generate$/, '/studio-health'),
      isLocal: false
    });
  }
  return list;
}
async function checkStudioAiHealth() {
  if (studioAiHealth.checked) return;
  studioAiHealth.checked = true;
  const endpoints = resolveStudioEndpoints();
  for (const ep of endpoints) {
    try {
      const res = await fetch(ep.healthUrl, { method: 'GET' });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.configured) {
        studioAiHealth = { checked: true, configured: true, provider: data.provider || 'API IA', model: data.model || '' };
        refreshCabineHud();
        return;
      }
    } catch {}
  }
  refreshCabineHud();
}
async function loadGarmentReferenceImage(assetPath) {
  if (studioRefDataCache.has(assetPath)) return studioRefDataCache.get(assetPath);
  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('LOAD_REF_FAILED'));
    el.src = assetPath;
  });
  studioRefDataCache.set(assetPath, img);
  return img;
}
function renderProportionConditioningGuide(img, params, mode = studioState.mode) {
  // Pré-sculpte silencieusement le gabarit de guidage envoyé à FLUX.2 (jamais affiché brut) :
  // tête ovale et chaussures conservées intactes, morphologie (buste/ventre/hanches/jambes/stature)
  // ET coupes (haut Ajustée/Droite/Ample, pantalon Ajustée/Droite/Ample et ourlet Court/Net/Classique)
  // calibrés pour que FLUX.2 re-synthétise un tombé réellement distinct.
  const W = 384, H = 512;
  const srcC = document.createElement('canvas');
  srcC.width = W; srcC.height = H;
  const sctx = srcC.getContext('2d');
  sctx.fillStyle = '#e5dacb';
  sctx.fillRect(0, 0, W, H);
  sctx.drawImage(img, 0, 0, W, H);
  const src = sctx.getImageData(0, 0, W, H).data;

  const p = params || STUDIO_REFERENCE_PARAMS;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const gauss = (y, mu, sig) => Math.exp(-0.5 * ((y - mu) / sig) ** 2);
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  const rSh = clamp((Number(p.shoulders) || 45) / 45, 0.78, 1.52);
  const rCh = clamp((Number(p.chest) || 98) / 98, 0.76, 1.72);
  const rMid = clamp(Math.max((Number(p.waist) || 84) / 84, (Number(p.abdomen) || 88) / 88), 0.74, 1.85);
  const rHip = clamp((Number(p.hips) || 98) / 98, 0.76, 1.66);
  const rThigh = clamp((Number(p.thigh) || 57) / 57, 0.76, 1.60);
  const rCalf = clamp((Number(p.calf) || 37) / 37, 0.80, 1.44);
  const rHeight = clamp((Number(p.stature) || 178) / 178, 0.80, 1.045);

  const topFit = p.topFit || 'Droite';
  const pantsFit = p.pantsFit || 'Droite';
  const pantsHem = p.pantsHem || 'Net sur chaussure';
  const hasFitChange = (mode !== 'bottom' && topFit !== 'Droite')
    || (mode !== 'top' && (pantsFit !== 'Droite' || pantsHem !== 'Net sur chaussure'));

  const isNearRef = !hasFitChange
    && Math.abs(rSh - 1) < 0.02 && Math.abs(rCh - 1) < 0.02 && Math.abs(rMid - 1) < 0.02
    && Math.abs(rHip - 1) < 0.02 && Math.abs(rThigh - 1) < 0.02 && Math.abs(rHeight - 1) < 0.015;
  if (isNearRef) {
    return srcC.toDataURL('image/jpeg', 0.88).split(',')[1] || '';
  }

  const boost = (r, gain) => 1 + (r - 1) * gain;
  const topEase = mode === 'bottom' ? 0 : (topFit === 'Ample' ? 0.11 : topFit === 'Près du corps' ? -0.075 : 0);
  const dSh = boost(rSh, 1.22) - 1 + topEase * 0.45;
  const dCh = boost(rCh, 1.32) - 1 + topEase;
  const dMid = boost(rMid, 1.44) - 1 + topEase * 0.9;
  const dHip = boost(rHip, 1.28) - 1 + (mode !== 'top' && pantsFit === 'Ample' ? 0.09 : mode !== 'top' && pantsFit === 'Ajustée' ? -0.05 : 0);
  const dThigh = boost(rThigh, 1.22) - 1;
  const dCalf = boost(rCalf, 1.10) - 1;

  const scaleXAt = sy => {
    if (sy < 0.19) return 1.0;
    const smoothFade = smoothstep(0.19, 0.245, sy);
    const shoeFade = 1 - smoothstep(0.915, 0.955, sy);
    const wSh = gauss(sy, 0.25, 0.055);
    const wCh = gauss(sy, 0.34, 0.075);
    const wMid = gauss(sy, 0.46, 0.088);
    const wHip = gauss(sy, 0.57, 0.075);
    const wTh = gauss(sy, 0.69, 0.085);
    const wCa = gauss(sy, 0.84, 0.07);
    const wSum = wSh + wCh + wMid + wHip + wTh + wCa + 0.08;
    const delta = (wSh * dSh + wCh * dCh + wMid * dMid + wHip * dHip + wTh * dThigh + wCa * dCalf) / wSum;
    return clamp(1 + smoothFade * shoeFade * delta, 0.72, 1.82);
  };

  // Profil de coupe par jambe (Ajustée / Droite / Ample) + bas de jambe (Court / Net / Classique)
  const legCutScaleAt = sy => {
    if (mode === 'top' || sy < 0.54 || sy > 0.95) return 1.0;
    const entry = smoothstep(0.55, 0.64, sy);
    const exit = 1 - smoothstep(0.915, 0.95, sy);
    const env = entry * exit;
    if (env <= 0) return 1.0;
    const down = smoothstep(0.60, 0.89, sy); // 0 en haut de cuisse -> 1 au bas de jambe
    let target = 1.0;
    if (pantsFit === 'Ample') {
      target = 1.24 + 0.24 * down; // 1.24 cuisse -> 1.48 genou/mollet/bas de jambe très ample
    } else if (pantsFit === 'Ajustée') {
      target = 0.87 - 0.16 * down; // 0.87 cuisse -> 0.71 fuseau/cheville très ajustée
    }
    if (pantsHem === 'Court (cheville)' && sy > 0.83) {
      target *= 1 - 0.08 * smoothstep(0.83, 0.91, sy);
    } else if (pantsHem === 'Classique (léger cassé)' && sy > 0.84) {
      target *= 1 + 0.10 * smoothstep(0.84, 0.92, sy);
    }
    return 1 + env * (target - 1);
  };

  const hemShiftAt = sy => {
    if (mode === 'top' || pantsHem === 'Net sur chaussure') return 0;
    const w = gauss(sy, 0.885, 0.036) * (1 - smoothstep(0.925, 0.95, sy));
    if (pantsHem === 'Court (cheville)') return 0.022 * w; // remonte légèrement l'ourlet au-dessus du mocassin
    if (pantsHem === 'Classique (léger cassé)') return -0.018 * w; // descend légèrement l'ourlet sur la chaussure
    return 0;
  };

  const dstC = document.createElement('canvas');
  dstC.width = W; dstC.height = H;
  const dctx = dstC.getContext('2d');
  const dstImg = dctx.createImageData(W, H);
  const dst = dstImg.data;
  const footY = 0.955;
  const cx = W * 0.5;
  const legOffset = W * 0.068;

  for (let y = 0; y < H; y++) {
    const ny = y / (H - 1);
    const syNormRaw = footY - (footY - ny) / rHeight;
    const syBase = clamp(syNormRaw, 0, 1);
    const syNorm = clamp(syBase + hemShiftAt(syBase), 0, 1);
    const sxScale = syNormRaw < 0 ? 1.0 : scaleXAt(syNorm);
    const legScale = syNormRaw < 0 ? 1.0 : legCutScaleAt(syNorm);
    const sy = syNorm * (H - 1);
    const y0 = Math.floor(sy), y1 = Math.min(H - 1, y0 + 1), fy = sy - y0;

    for (let x = 0; x < W; x++) {
      let sx = cx + (x - cx) / sxScale;
      if (Math.abs(legScale - 1) > 0.004) {
        // Centre de jambe lissé (C∞) : élargit ou affine chaque jambe autour de son axe propre
        const legC = cx + Math.tanh((sx - cx) / (W * 0.02)) * legOffset;
        sx = legC + (sx - legC) / legScale;
      }
      const di = (y * W + x) * 4;
      const sxClamped = clamp(sx, 1, W - 2);
      const x0 = Math.floor(sxClamped), x1 = Math.min(W - 1, x0 + 1), fx = sxClamped - x0;
      const i00 = (y0 * W + x0) * 4, i10 = (y0 * W + x1) * 4;
      const i01 = (y1 * W + x0) * 4, i11 = (y1 * W + x1) * 4;
      for (let ch = 0; ch < 3; ch++) {
        const top = src[i00 + ch] * (1 - fx) + src[i10 + ch] * fx;
        const bot = src[i01 + ch] * (1 - fx) + src[i11 + ch] * fx;
        dst[di + ch] = Math.round(top * (1 - fy) + bot * fy);
      }
      dst[di + 3] = 255;
    }
  }
  dctx.putImageData(dstImg, 0, 0);
  return dstC.toDataURL('image/jpeg', 0.88).split(',')[1] || '';
}
async function buildRemoteReferenceImages(mode, topId, bottomId, params) {
  // Envoie le gabarit de guidage proportionné (mensurations + coupe haut/bas + ourlet) pour que FLUX.2 re-synthétise le bon volume et la bonne coupe.
  const baseSrc = studioPhotoSrc(mode, topId, bottomId);
  const img = await loadGarmentReferenceImage(baseSrc);
  const data = renderProportionConditioningGuide(img, params, mode);
  return data ? [{ role: 'base', mimeType: 'image/jpeg', data }] : [];
}
function cacheStudioPhoto(cacheKey, entry) {
  if (studioPhotoCache.size >= 12) {
    const oldest = studioPhotoCache.keys().next().value;
    if (oldest) studioPhotoCache.delete(oldest);
  }
  studioPhotoCache.set(cacheKey, entry);
}
async function generateStudioPhotoAi() {
  if (photoRenderState.busy) return;
  const mode = studioState.mode, topId = studioState.topId, bottomId = studioState.bottomId;
  const srcKey = `${mode}|${topId}|${bottomId}`;
  const targetParams = currentPhotoParams();
  const targetSig = photoParamsSig(targetParams, mode);
  const cacheKey = `${srcKey}|${targetSig}`;

  if (studioPhotoCache.has(cacheKey)) {
    const hit = studioPhotoCache.get(cacheKey);
    photoRenderState.renderedParams = targetParams;
    photoRenderState.renderedSig = targetSig;
    photoRenderState.renderedSrcKey = srcKey;
    photoRenderState.imageSrc = hit.image;
    photoRenderState.isAiGenerated = true;
    photoRenderState.provider = hit.provider;
    photoRenderState.model = hit.model;
    photoRenderState.error = '';
    photoRenderState.needsConfig = false;
    const img = document.getElementById('studio-photo-img');
    if (img) img.src = hit.image;
    refreshPhotoStaleUI();
    refreshCabineHud();
    return;
  }

  const token = ++photoRenderState.token;
  photoRenderState.busy = true;
  photoRenderState.error = '';
  photoRenderState.needsConfig = false;
  refreshPhotoStaleUI();

  const endpoints = resolveStudioEndpoints();
  let lastError = 'Impossible de joindre l’API de génération d’image.';
  let allUnconfigured = endpoints.length > 0;
  let remoteRefs = null;

  try {
    for (const ep of endpoints) {
      if (!remoteRefs) remoteRefs = await buildRemoteReferenceImages(mode, topId, bottomId, targetParams);
      const payload = { mode, topId, bottomId, params: targetParams, referenceImages: remoteRefs };
      let res;
      try {
        res = await fetch(ep.generateUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } catch {
        allUnconfigured = false;
        continue;
      }
      const data = await res.json().catch(() => null);
      if (res.ok && data?.image) {
        if (token !== photoRenderState.token || route() !== 'cabine-studio') return;
        cacheStudioPhoto(cacheKey, { image: data.image, provider: data.provider || 'API IA', model: data.model || '' });
        photoRenderState.renderedParams = targetParams;
        photoRenderState.renderedSig = targetSig;
        photoRenderState.renderedSrcKey = srcKey;
        photoRenderState.imageSrc = data.image;
        photoRenderState.isAiGenerated = true;
        photoRenderState.provider = data.provider || 'API IA';
        photoRenderState.model = data.model || '';
        photoRenderState.error = '';
        photoRenderState.needsConfig = false;
        studioAiHealth = { checked: true, configured: true, provider: photoRenderState.provider, model: photoRenderState.model };
        const img = document.getElementById('studio-photo-img');
        if (img) img.src = data.image;
        announce('Nouvelle image Studio Photo générée à vos mensurations.');
        return;
      }
      if (res.status === 503 && data?.code === 'API_NOT_CONFIGURED') {
        lastError = data.error || lastError;
        continue;
      }
      allUnconfigured = false;
      lastError = data?.error || `Erreur serveur (${res.status}).`;
      if (res.status === 401 || res.status === 429 || res.status === 400) break;
    }

    if (token === photoRenderState.token) {
      photoRenderState.needsConfig = allUnconfigured;
      photoRenderState.error = allUnconfigured ? '' : lastError;
    }
  } catch {
    if (token === photoRenderState.token) {
      photoRenderState.needsConfig = false;
      photoRenderState.error = 'Erreur réseau lors de la génération d’image.';
    }
  } finally {
    if (token === photoRenderState.token) {
      photoRenderState.busy = false;
      refreshPhotoStaleUI();
      refreshCabineHud();
    }
  }
}
function updatePhotoStudioStage({ garmentChanged = false } = {}) {
  const mode = studioState.mode, topId = studioState.topId, bottomId = studioState.bottomId;
  const srcKey = `${mode}|${topId}|${bottomId}`;
  const curParams = currentPhotoParams();
  const curSig = photoParamsSig(curParams, mode);
  const cacheKey = `${srcKey}|${curSig}`;
  const img = document.getElementById('studio-photo-img');

  if (studioPhotoCache.has(cacheKey)) {
    const hit = studioPhotoCache.get(cacheKey);
    photoRenderState.renderedParams = curParams;
    photoRenderState.renderedSig = curSig;
    photoRenderState.renderedSrcKey = srcKey;
    photoRenderState.imageSrc = hit.image;
    photoRenderState.isAiGenerated = true;
    photoRenderState.provider = hit.provider;
    photoRenderState.model = hit.model;
    photoRenderState.error = '';
    photoRenderState.needsConfig = false;
    if (img) img.src = hit.image;
    refreshPhotoStaleUI();
    refreshCabineHud();
    return;
  }

  if (garmentChanged || !photoRenderState.renderedSrcKey || photoRenderState.renderedSrcKey !== srcKey) {
    const baseSrc = studioPhotoSrc(mode, topId, bottomId);
    photoRenderState.renderedParams = { ...STUDIO_REFERENCE_PARAMS };
    photoRenderState.renderedSig = photoParamsSig(STUDIO_REFERENCE_PARAMS, mode);
    photoRenderState.renderedSrcKey = srcKey;
    photoRenderState.imageSrc = baseSrc;
    photoRenderState.isAiGenerated = false;
    photoRenderState.provider = '';
    photoRenderState.model = '';
    photoRenderState.error = '';
    photoRenderState.needsConfig = false;
    if (img) img.src = baseSrc;
  }

  refreshPhotoStaleUI();
  refreshCabineHud();
}
function cabinePanelContent() {
  const c = state.draft, p = studioState.pants, mode = studioState.mode;
  const showTop = mode === 'both' || mode === 'top';
  const showBottom = mode === 'both' || mode === 'bottom';
  const isTucked = normalizeStudioWearing(c.wearing) === 'Rentrée';

  if (studioState.tab === 'mensurations') {
    const activePresetId = matchingStudioPresetId();
    const armSliders = c.asymmetric
      ? `${studioSliderRow('arm-left', 'Longueur bras · gauche', 48, 80, 0.5)}${studioSliderRow('arm-right', 'Longueur bras · droit', 48, 80, 0.5)}${studioSliderRow('biceps-left', 'Tour de bras · gauche', 22, 54, 0.5)}${studioSliderRow('biceps-right', 'Tour de bras · droit', 22, 54, 0.5)}${studioSliderRow('wrist-left', 'Tour de poignet · gauche', 13, 25, 0.5)}${studioSliderRow('wrist-right', 'Tour de poignet · droit', 13, 25, 0.5)}`
      : `${studioSliderRow('arm', 'Longueur de bras', 48, 80, 0.5)}${studioSliderRow('biceps', 'Tour de bras (biceps)', 22, 54, 0.5)}${studioSliderRow('wrist', 'Tour de poignet', 13, 25, 0.5)}`;

    return `<div class="panel-regen-wrap" id="panel-regen-wrap" ${isPhotoStale() ? '' : 'hidden'}>
      <p>L’image Studio Photo affichée ne correspond plus à ces mensurations.</p>
      <button type="button" class="button full" data-action="studio-regenerate-photo" ${photoRenderState.busy ? 'disabled' : ''}>${photoRenderState.busy ? 'Génération IA en cours…' : 'Régénérer un nouveau mannequin (IA) ↻'}</button>
    </div>
    <div class="cabine-section">
      <div class="cabine-section-head"><span class="eyebrow">Silhouettes rapides</span><button type="button" class="text-link" data-action="studio-reset-measures">Réinitialiser</button></div>
      <div class="cabine-presets">${STUDIO_PRESETS.map(pr => `<button type="button" class="preset-chip" data-action="studio-preset" data-preset="${pr.id}" aria-pressed="${activePresetId === pr.id}">${esc(pr.label)}</button>`).join('')}</div>
    </div>
    <div class="cabine-section">
      <span class="eyebrow">Ajustements globaux</span>
      ${STUDIO_GLOBAL_ADJUSTMENTS.slice(0, 3).map(g => {
        const matched = g.matchId();
        return `<div class="cabine-group"><label class="cabine-label">${esc(g.label)}</label><div class="cabine-pills">${g.options.map(opt => `<button type="button" class="pill-btn" data-action="studio-global-adjust" data-group="${g.id}" data-option="${opt.id}" aria-pressed="${matched === opt.id}">${esc(opt.label)}</button>`).join('')}</div></div>`;
      }).join('')}
    </div>
    <div class="cabine-section">
      <span class="eyebrow">Buste & proportions</span>
      ${studioSliderRow('stature', 'Stature', 145, 210, 1)}
      ${studioSliderRow('shoulders', 'Largeur d’épaules', 36, 62, 0.5)}
      ${studioSliderRow('neck', 'Tour de cou', 33, 52, 0.5)}
      ${studioSliderRow('chest', 'Tour de poitrine', 78, 150, 1)}
      ${studioSliderRow('waist', 'Tour de taille', 64, 150, 1)}
      ${studioSliderRow('abdomen', 'Tour de ventre', 66, 160, 1)}
      ${studioSliderRow('hips', 'Tour de bassin', 80, 160, 1)}
      ${studioSliderRow('back', 'Longueur dos', 36, 58, 0.5)}
    </div>
    <div class="cabine-section">
      <span class="eyebrow">Bras & poignets</span>
      <label class="check" style="margin-bottom:8px"><input type="checkbox" data-studio-asymmetric ${c.asymmetric ? 'checked' : ''}>Distinguer côté gauche et côté droit</label>
      ${armSliders}
    </div>
    <div class="cabine-section">
      <span class="eyebrow">Jambes</span>
      ${studioSliderRow('inseam', 'Entrejambe', 64, 100, 1, true)}
      ${studioSliderRow('thigh', 'Tour de cuisse', 42, 84, 1, true)}
      ${studioSliderRow('calf', 'Tour de mollet', 28, 54, 0.5, true)}
    </div>`;
  }

  const topBlock = showTop ? `<div class="cabine-section">
    <div class="cabine-section-head"><span class="eyebrow">Haut · 3 Polos maille</span><span class="small">${esc(selectedTop().short)}</span></div>
    <div class="garment-grid compact">${STUDIO_TOPS.map(item => `<button type="button" class="garment-card compact" data-action="studio-select-top" data-id="${item.id}" aria-pressed="${studioState.topId === item.id}"><div class="garment-thumb"><img src="${item.img}" alt="${esc(item.name)}"></div><strong>${esc(item.short.replace('Polo ', ''))}</strong></button>`).join('')}</div>
    <div class="cabine-group"><label class="cabine-label">Coupe</label><div class="cabine-pills">${['Près du corps', 'Droite', 'Ample'].map(v => `<button type="button" class="pill-btn" data-action="studio-shirt" data-key="fit" data-value="${esc(v)}" aria-pressed="${normalizeStudioFit(c.fit) === v}">${esc(v === 'Près du corps' ? 'Ajustée' : v)}</button>`).join('')}</div></div>
    <div class="cabine-group"><label class="cabine-label">Port</label><div class="cabine-pills">${[['Hors du pantalon', 'Hors du pantalon', !isTucked], ['Rentrée', 'Rentré', isTucked]].map(([val, lbl, active]) => `<button type="button" class="pill-btn" data-action="studio-shirt" data-key="wearing" data-value="${esc(val)}" aria-pressed="${active}">${esc(lbl)}</button>`).join('')}</div></div>
  </div>` : '';

  const bottomBlock = showBottom ? `<div class="cabine-section">
    <div class="cabine-section-head"><span class="eyebrow">Bas · 3 Chinos</span><span class="small">${esc(selectedBottom().short)}</span></div>
    <div class="garment-grid compact">${STUDIO_BOTTOMS.map(item => `<button type="button" class="garment-card compact" data-action="studio-select-bottom" data-id="${item.id}" aria-pressed="${studioState.bottomId === item.id}"><div class="garment-thumb"><img src="${item.img}" alt="${esc(item.name)}"></div><strong>${esc(item.short.replace('Chino ', ''))}</strong></button>`).join('')}</div>
    <div class="cabine-group"><label class="cabine-label">Coupe</label><div class="cabine-pills">${PANTS_FITS.map(v => `<button type="button" class="pill-btn" data-action="studio-pants" data-key="fit" data-value="${esc(v)}" aria-pressed="${p.fit === v}">${esc(v)}</button>`).join('')}</div></div>
    <div class="cabine-group"><label class="cabine-label">Longueur / Cassé</label><div class="cabine-pills">${PANTS_HEMS.map(v => `<button type="button" class="pill-btn" data-action="studio-pants" data-key="hem" data-value="${esc(v)}" aria-pressed="${p.hem === v}">${esc(v === 'Court (cheville)' ? 'Court' : v === 'Net sur chaussure' ? 'Net' : 'Classique')}</button>`).join('')}</div></div>
  </div>` : '';

  return `${topBlock}${bottomBlock}`;
}
function cabineStudioPage() {
  const mode = studioState.mode;
  const zoom = studioState.photoZoom || 'full';
  const stale = isPhotoStale();
  const srcKey = `${mode}|${studioState.topId}|${studioState.bottomId}`;
  const photoSrc = (photoRenderState.imageSrc && photoRenderState.renderedSrcKey === srcKey)
    ? photoRenderState.imageSrc
    : studioPhotoSrc(mode, studioState.topId, studioState.bottomId);
  const rp = currentRenderedParams();
  const fitParts = [];
  if (mode !== 'bottom') fitParts.push(`${selectedTop().short} · coupe ${rp.topFit === 'Près du corps' ? 'ajustée' : rp.topFit.toLowerCase()}`);
  if (mode !== 'top') fitParts.push(`${selectedBottom().short} · coupe ${rp.pantsFit.toLowerCase()}`);

  return `${cabineSteps('cabine-studio')}
  <section class="cabine-hero"><div class="cabine-hero-inner"><div><span class="eyebrow">03 / Studio Photo · Essayage virtuel</span><h1>Votre essayage Studio Photo.</h1></div><p class="cabine-hero-sub">Mannequin d’atelier sans visage généré à la demande selon vos mensurations exactes et les vêtements sélectionnés.</p></div></section>
  <div class="cabine-stage">
    <div class="cabine-layout">
    <section class="cabine-viewport-card" aria-label="Rendu Studio Photo photoréaliste">
      <div class="cabine-toolbar">
        <div class="cabine-back-links">
          <a class="tool-toggle" href="#cabine">← Vêtements</a>
          <a class="tool-toggle" href="#cabine-mesures">← Mensurations</a>
        </div>
        <div class="cabine-mode-bar" role="group" aria-label="Pièces affichées">
          <button type="button" data-action="studio-mode" data-mode="both" aria-pressed="${mode === 'both'}">Haut + Bas</button>
          <button type="button" data-action="studio-mode" data-mode="top" aria-pressed="${mode === 'top'}">Haut seul</button>
          <button type="button" data-action="studio-mode" data-mode="bottom" aria-pressed="${mode === 'bottom'}">Bas seul</button>
        </div>
        <div class="cabine-toggles">
          <button type="button" class="tool-toggle" data-action="studio-guides" aria-pressed="${studioState.showGuides}">Repères mesures</button>
        </div>
      </div>
      <div id="studio-stale-host">${studioPhotoStaleBannerHtml()}</div>
      <div id="studio-error-host">${studioPhotoErrorHtml()}</div>
      <div class="cabine-photo-stage${stale && !photoRenderState.busy ? ' is-stale' : ''}" id="cabine-photo-stage">
        <span class="photo-sync-pill ${photoRenderState.busy ? 'is-busy' : stale ? 'is-stale' : 'is-fresh'}" id="studio-photo-status-pill">${photoRenderState.busy ? 'Génération IA en cours…' : stale ? 'Image non à jour' : photoRenderState.isAiGenerated ? 'Rendu IA à jour' : 'Rendu à jour (178 cm)'}</span>
        <div class="studio-photo-frame" id="studio-photo-figure" data-zoom="${esc(zoom)}">
          <img id="studio-photo-img" src="${photoSrc}" alt="Essayage studio ADONYS : ${esc(fitParts.join(' et '))}">
          <div id="studio-photo-guides-host">${studioPhotoGuidesHtml()}</div>
        </div>
        <div class="photo-busy-overlay" id="studio-photo-busy" ${photoRenderState.busy ? '' : 'hidden'}>
          <div class="photo-busy-card"><span class="typing-dots" aria-hidden="true"><i></i><i></i><i></i></span><strong>Génération IA de votre mannequin sur mesure…</strong><span>Création d’une photo studio adaptée à vos mensurations exactes (5 à 15 s)</span></div>
        </div>
        <div class="studio-photo-caption" id="studio-photo-fit-pill">${esc(fitParts.join(' + '))} · ${photoRenderState.isAiGenerated ? `gabarit ${rp.stature} cm · IA` : `référence ${rp.stature} cm`}</div>
      </div>
      <div class="cabine-camera-bar" role="group" aria-label="Cadrage studio">
        <button type="button" data-action="studio-photo-zoom" data-zoom="full" aria-pressed="${zoom === 'full'}">Silhouette complète</button>
        <button type="button" data-action="studio-photo-zoom" data-zoom="top" aria-pressed="${zoom === 'top'}">Zoom Haut (Maille & Col)</button>
        <button type="button" data-action="studio-photo-zoom" data-zoom="bottom" aria-pressed="${zoom === 'bottom'}">Zoom Bas (Chino & Tombé)</button>
      </div>
      <div class="cabine-footnote">
        <span id="cabine-model-badge">Studio Photo IA à la demande (Cloudflare Workers AI · FLUX.2)</span>
        <span id="cabine-metrics-summary">${studioMeasureNumber('stature')} cm · Épaules ${studioMeasureNumber('shoulders')} cm · Poitrine ${studioMeasureNumber('chest')} cm · Taille ${studioMeasureNumber('waist')} cm</span>
      </div>
    </section>
    <aside class="cabine-panel" aria-label="Réglages de l’essayage">
      <div class="cabine-tabs" role="tablist">
        <button type="button" role="tab" data-action="studio-tab" data-tab="garde-robe" aria-selected="${studioState.tab === 'garde-robe'}">Garde-robe</button>
        <button type="button" role="tab" data-action="studio-tab" data-tab="mensurations" aria-selected="${studioState.tab === 'mensurations'}" class="${stale ? 'has-stale-dot' : ''}">Mesures</button>
      </div>
      <div class="cabine-panel-body" id="cabine-panel-body">${cabinePanelContent()}</div>
      <div class="cabine-tip" id="cabine-tip">${esc(cabineTipText())}</div>
      <div class="cabine-panel-footer">
        <a class="button full" href="#recap">Voir le récapitulatif de ma pièce →</a>
        <div class="cabine-footer-links">
          <a class="text-link" href="#cabine-mesures">Modifier mes mensurations</a>
          <a class="text-link" href="#conseiller">Demander l’avis du conseiller</a>
        </div>
      </div>
    </aside>
  </div></div>`;
}
function refreshCabineHud() {
  const tip = document.getElementById('cabine-tip');
  if (tip) tip.textContent = cabineTipText();
  const sum = document.getElementById('cabine-metrics-summary');
  if (sum) sum.textContent = `${studioMeasureNumber('stature')} cm · Épaules ${studioMeasureNumber('shoulders')} cm · Poitrine ${studioMeasureNumber('chest')} cm · Taille ${studioMeasureNumber('waist')} cm`;
  const badge = document.getElementById('cabine-model-badge');
  if (badge) {
    badge.textContent = photoRenderState.isAiGenerated && photoRenderState.provider
      ? `Généré à la demande par ${photoRenderState.provider}${photoRenderState.model ? ` (${photoRenderState.model})` : ''}`
      : studioAiHealth.configured
        ? `Studio Photo IA prêt : ${studioAiHealth.provider} · génère un nouveau mannequin à vos mensurations`
        : 'Studio Photo IA à la demande (Cloudflare Workers AI · FLUX.2) · aucune déformation d’image';
  }
  for (const autoId of LOWER_MEASURE_IDS) {
    if (!studioState.lower[autoId] && !(state.draft.measures[autoId]?.status === 'entered' && Number(state.draft.measures[autoId]?.value) > 0)) {
      const val = studioMeasureNumber(autoId);
      const out = document.getElementById('out-' + autoId);
      const sl = document.getElementById('sl-' + autoId);
      if (out) out.textContent = `${val} cm`;
      if (sl) sl.value = String(val);
    }
  }
}
function refreshCabinePanel() {
  const host = document.getElementById('cabine-panel-body');
  if (host) host.innerHTML = cabinePanelContent();
  refreshCabineHud();
}
function syncPhotoStudio(opts = {}) {
  if (route() === 'cabine-studio') updatePhotoStudioStage(opts);
  refreshCabineHud();
}

const pages = { catalogue: catalog, produit: () => product('polo'), 'produit-chino': () => product('chino'), besoins: needsPage, coupe: fitPage, tissu: fabricPage, mesures: measuresPage, recap: recapPage, panier: cartPage, commande: checkoutPage, confirmation: confirmationPage, conseiller: advisorPage, cabine: cabineGarmentsPage, 'cabine-mesures': cabineMeasuresPage, 'cabine-studio': cabineStudioPage };
function render(focus = false) {
  let requested = route();
  if (requested === 'cabine' && location.hash.includes('etape=mesures')) requested = 'cabine-mesures';
  if (requested === 'cabine' && location.hash.includes('etape=studio')) requested = 'cabine-studio';
  const current = pages[requested] ? requested : 'catalogue';
  if (['besoins', 'coupe', 'tissu', 'mesures', 'recap'].includes(current)) lastConfigRoute = current;
  main.innerHTML = (pages[current] || catalog)();
  const campaignPoster = main.querySelector('.campaign-photo');
  if (campaignPoster && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const campaignVideo = document.createElement('video');
    campaignVideo.className = campaignPoster.className;
    campaignVideo.autoplay = true;
    campaignVideo.muted = true;
    campaignVideo.loop = true;
    campaignVideo.playsInline = true;
    campaignVideo.preload = 'metadata';
    campaignVideo.poster = campaignPoster.getAttribute('src');
    campaignVideo.setAttribute('aria-hidden', 'true');
    campaignVideo.src = 'assets/banque/Video Project 1.mp4';
    campaignPoster.replaceWith(campaignVideo);
    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'hero-video-toggle';
    toggleBtn.dataset.action = 'toggle-hero-video';
    toggleBtn.setAttribute('aria-pressed', 'false');
    toggleBtn.setAttribute('aria-label', 'Mettre en pause la vidéo éditoriale');
    toggleBtn.title = 'Mettre en pause la vidéo';
    toggleBtn.innerHTML = '<svg viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="2" y="1.5" width="2.6" height="9" rx=".6"/><rect x="7.4" y="1.5" width="2.6" height="9" rx=".6"/></svg>';
    campaignVideo.parentElement?.append(toggleBtn);
  }
  main.classList.remove('fade-in'); void main.offsetWidth; main.classList.add('fade-in');
  const prod = productOf(state.draft);
  document.title = `adonys — ${{ catalogue: 'Devenez le vôtre.', produit: 'Le Polo', 'produit-chino': 'Le Chino', besoins: 'Vos besoins', coupe: 'Votre coupe', tissu: 'Tissu & couleur', mesures: 'Vos mesures', recap: prod.possessive, panier: 'Votre panier', commande: 'Votre commande', confirmation: 'Confirmation de test', conseiller: ASSISTANT.name, cabine: 'Cabine — Choix des vêtements', 'cabine-mesures': 'Cabine — Vos mensurations', 'cabine-studio': 'Cabine — Studio Photo' }[current] || 'La collection'}`;
  const nav = document.getElementById('nav-catalogue');
  const navMaison = document.getElementById('nav-maison');
  if (requested === 'la-maison') {
    nav?.removeAttribute('aria-current');
    navMaison?.setAttribute('aria-current', 'page');
  } else {
    navMaison?.removeAttribute('aria-current');
    if (['catalogue', 'produit', 'produit-chino'].includes(current)) nav?.setAttribute('aria-current', 'page');
    else nav?.removeAttribute('aria-current');
  }
  const navCabine = document.getElementById('nav-cabine');
  const navCabineMobile = document.getElementById('nav-cabine-mobile');
  const isCabineRoute = current === 'cabine' || current === 'cabine-mesures' || current === 'cabine-studio';
  if (isCabineRoute) {
    navCabine?.setAttribute('aria-current', 'page');
    navCabineMobile?.setAttribute('aria-current', 'page');
    if (current === 'cabine-studio') {
      updatePhotoStudioStage();
      checkStudioAiHealth();
      if (studioState.autoGeneratePending) {
        studioState.autoGeneratePending = false;
        saveStudio();
        if (isPhotoStale()) generateStudioPhotoAi();
      }
    }
  } else {
    navCabine?.removeAttribute('aria-current');
    navCabineMobile?.removeAttribute('aria-current');
  }
  const navAdvisor = document.getElementById('nav-conseiller');
  const navAdvisorMobile = document.getElementById('nav-conseiller-mobile');
  if (current === 'conseiller') {
    navAdvisor?.setAttribute('aria-current', 'page');
    navAdvisorMobile?.setAttribute('aria-current', 'page');
    checkAdvisorHealth();
    const feed = document.getElementById('advisor-messages');
    if (feed) feed.scrollTop = feed.scrollHeight;
  } else {
    navAdvisor?.removeAttribute('aria-current');
    navAdvisorMobile?.removeAttribute('aria-current');
  }
  setMobileMenu(false);
  save();
  if (focus) {
    window.scrollTo(0, 0);
    const heading = main.querySelector('h1');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    } else {
      main.focus({ preventScroll: true });
    }
    announce(document.title);
  }
}
function showModal(html) {
  document.getElementById('modal-content').innerHTML = html;
  if (!dialog.open) dialog.showModal();
  const title = document.getElementById('modal-title');
  if (title) {
    title.setAttribute('tabindex', '-1');
    title.focus({ preventScroll: true });
  }
}
function previewUpdate() { const target = document.getElementById('live-preview'); if (target) target.innerHTML = preview(); }
function updateMeasureCount() { const s = measureStats(state.draft); const text = document.getElementById('measure-progress-text'); if (text) text.textContent = `${s.filled} / ${s.all.length} mesures renseignées`; const meter = document.getElementById('measure-meter'); if (meter) meter.style.width = `${s.filled / s.all.length * 100}%`; }
function updateInput(e) {
  const el = e.target;
  if (el.closest('#checkout-form') && el.name) { customerDraft[el.name] = el.type === 'checkbox' ? el.checked : el.value; return; }
  if (el.dataset?.studioMeasure || el.dataset?.studioMeasureDirect) {
    const id = el.dataset.studioMeasure || el.dataset.studioMeasureDirect;
    const raw = el.value;
    const num = Number(raw);
    if (raw === '' || !Number.isFinite(num) || num < 1 || num > 230) return;
    state.draft.measures[id] = { value: raw, status: 'entered' };
    const out = document.getElementById('out-' + id);
    if (out) out.textContent = `${raw} cm`;
    const slider = document.getElementById('st-slider-' + id);
    const direct = document.getElementById('st-direct-' + id);
    if (direct && el.dataset.studioMeasure) direct.value = raw;
    if (slider) {
      const sMin = Math.min(Number(slider.min), num), sMax = Math.max(Number(slider.max), num);
      slider.min = String(sMin);
      slider.max = String(sMax);
      slider.value = String(num);
      slider.style?.setProperty('--range-progress', `${rangeProgress(num, sMin, sMax)}%`);
      slider.setAttribute?.('aria-valuetext', `${raw} cm`);
      const lo = main.querySelector(`[data-studio-min="${id}"]`);
      const hi = main.querySelector(`[data-studio-max="${id}"]`);
      if (lo) lo.textContent = `${sMin} cm`;
      if (hi) hi.textContent = `${sMax} cm`;
    }
    if (state.draft.keepMeasurements) rememberMeasurements();
    save();
    if (route() === 'cabine-mesures') refreshCabineMeasuresHighlights();
    else { refreshCabineMeasuresHighlights(); syncPhotoStudio(); }
    return;
  }
  if (el.dataset?.studioLower || el.dataset?.studioLowerDirect) {
    const id = el.dataset.studioLower || el.dataset.studioLowerDirect;
    const raw = el.value;
    const num = Number(raw);
    if (raw === '' || !Number.isFinite(num) || num < 1 || num > 230) return;
    const isAsymLeg = state.draft.asymmetric && (id === 'thigh' || id === 'calf');
    const oldL = isAsymLeg ? studioMeasureNumber(`${id}-left`) : 0;
    const oldR = isAsymLeg ? studioMeasureNumber(`${id}-right`) : 0;
    studioState.lower[id] = raw;
    state.draft.measures[id] = { value: raw, status: 'entered' };
    if (isAsymLeg) {
      const roundHalf = n => Math.round(n * 2) / 2;
      const halfDiff = (oldR - oldL) / 2;
      state.draft.measures[`${id}-left`] = { value: String(roundHalf(num - halfDiff)), status: 'entered' };
      state.draft.measures[`${id}-right`] = { value: String(roundHalf(num + halfDiff)), status: 'entered' };
    }
    const out = document.getElementById('out-' + id);
    if (out) out.textContent = `${raw} cm`;
    const slider = document.getElementById('st-slider-' + id);
    const direct = document.getElementById('st-direct-' + id);
    if (direct && el.dataset.studioLower) direct.value = raw;
    if (slider) {
      const sMin = Math.min(Number(slider.min), num), sMax = Math.max(Number(slider.max), num);
      slider.min = String(sMin);
      slider.max = String(sMax);
      slider.value = String(num);
      slider.style?.setProperty('--range-progress', `${rangeProgress(num, sMin, sMax)}%`);
      slider.setAttribute?.('aria-valuetext', `${raw} cm`);
      const lo = main.querySelector(`[data-studio-min="${id}"]`);
      const hi = main.querySelector(`[data-studio-max="${id}"]`);
      if (lo) lo.textContent = `${sMin} cm`;
      if (hi) hi.textContent = `${sMax} cm`;
    }
    if (state.draft.keepMeasurements) rememberMeasurements();
    save(); saveStudio();
    if (route() === 'cabine-mesures') refreshCabineMeasuresHighlights();
    else { refreshCabineMeasuresHighlights(); syncPhotoStudio(); }
    return;
  }
  if (typeof el.hasAttribute === 'function' && el.hasAttribute('data-studio-top-material')) {
    studioState.topMaterial = el.value;
    if (state.draft.productId !== 'chino') state.draft.material = el.value;
    saveStudio(); save();
    refreshCabineGarmentsAside();
    return;
  }
  if (typeof el.hasAttribute === 'function' && el.hasAttribute('data-studio-bottom-material')) {
    studioState.pants.material = el.value;
    if (state.draft.productId === 'chino') state.draft.material = el.value;
    saveStudio(); save();
    refreshCabineGarmentsAside();
    return;
  }
  if (typeof el.hasAttribute === 'function' && el.hasAttribute('data-studio-asymmetric')) {
    state.draft.asymmetric = el.checked;
    if (!el.checked) {
      for (const baseId of ['thigh', 'calf']) {
        const dm = state.draft.measures[baseId];
        if (dm?.status === 'entered' && Number(dm.value) > 0) studioState.lower[baseId] = String(dm.value);
        else if (Number(studioState.lower[baseId]) > 0) state.draft.measures[baseId] = { value: String(studioState.lower[baseId]), status: 'entered' };
      }
      if (state.draft.keepMeasurements) rememberMeasurements();
      saveStudio();
    }
    save();
    if (route() === 'cabine-mesures') {
      render(false);
      main.querySelector('input[data-studio-asymmetric]')?.focus({ preventScroll: true });
    } else {
      refreshCabinePanel(); syncPhotoStudio();
    }
    return;
  }
  if (el.dataset.bind) {
    state.draft[el.dataset.bind] = el.type === 'checkbox' ? el.checked : el.value;
    if (el.dataset.bind === 'color') { const field = document.getElementById('custom-color-field'); if (field) field.hidden = el.value !== 'Autre couleur'; }
    if (el.dataset.bind === 'keepMeasurements') {
      if (!el.checked) state.cart.forEach(item => { item.config.keepMeasurements = false; });
      rememberMeasurements();
      saveStudio();
    }
    if (el.dataset.bind === 'asymmetric' && !el.checked) {
      for (const baseId of ['thigh', 'calf']) {
        const dm = state.draft.measures[baseId];
        if (dm?.status === 'entered' && Number(dm.value) > 0) studioState.lower[baseId] = String(dm.value);
        else if (Number(studioState.lower[baseId]) > 0) state.draft.measures[baseId] = { value: String(studioState.lower[baseId]), status: 'entered' };
      }
      if (state.draft.keepMeasurements) rememberMeasurements();
      saveStudio();
    }
    save(); previewUpdate();
    if (el.dataset.bind === 'asymmetric' && route() === 'mesures') {
      render(false);
      main.querySelector('input[data-bind="asymmetric"]')?.focus({ preventScroll: true });
    }
  } else if (el.dataset.list) {
    const list = state.draft[el.dataset.list];
    state.draft[el.dataset.list] = el.checked ? [...new Set([...list, el.value])] : list.filter(x => x !== el.value);
    save();
    if (route() === 'cabine') refreshCabineGarmentsAside();
    else if (['besoins', 'coupe', 'tissu'].includes(route())) previewUpdate();
  } else if (el.dataset.measure || el.dataset.measureDirect) {
    const id = el.dataset.measure || el.dataset.measureDirect;
    const rawVal = el.value;
    const valid = rawVal !== '' && el.validity.valid && Number(rawVal) >= 1 && Number(rawVal) <= 350;
    const m = { value: valid ? rawVal : '', status: valid ? 'entered' : 'pending' };
    state.draft.measures[id] = m;
    const baseId = id.replace(/-(left|right)$/, '');
    if (LOWER_MEASURE_IDS.includes(baseId)) {
      if (id === baseId) {
        studioState.lower[baseId] = valid ? rawVal : '';
      } else {
        const ml = state.draft.measures[`${baseId}-left`], mr = state.draft.measures[`${baseId}-right`];
        const hasL = ml?.status === 'entered' && Number(ml.value) > 0;
        const hasR = mr?.status === 'entered' && Number(mr.value) > 0;
        if (hasL && hasR) studioState.lower[baseId] = String(Math.round(((Number(ml.value) + Number(mr.value)) / 2) * 2) / 2);
        else if (hasL) studioState.lower[baseId] = String(ml.value);
        else if (hasR) studioState.lower[baseId] = String(mr.value);
        else studioState.lower[baseId] = '';
      }
      saveStudio();
    }
    const slider = main.querySelector(`[data-measure="${id}"]`);
    const direct = main.querySelector(`[data-measure-direct="${id}"]`);
    const errEl = main.querySelector(`#err-${id}`);
    if (errEl) errEl.hidden = rawVal === '' || valid;
    if (direct && el.dataset.measure) direct.value = m.value;
    if (slider) {
      const [min, max, initial] = MEASURE_RANGES[baseId];
      const value = valid ? Number(m.value) : initial;
      slider.min = Math.min(min, value);
      slider.max = Math.max(max, value);
      slider.value = value;
      slider.style.setProperty('--range-progress', `${valid ? rangeProgress(value, slider.min, slider.max) : 0}%`);
      slider.classList?.toggle('is-unset', !valid);
      slider.setAttribute('aria-valuetext', valid ? m.value + ' cm' : 'À compléter');
      const lower = main.querySelector(`[data-measure-min="${id}"]`);
      const upper = main.querySelector(`[data-measure-max="${id}"]`);
      if (lower) lower.textContent = slider.min + ' cm';
      if (upper) upper.textContent = slider.max + ' cm';
    }
    if (state.draft.keepMeasurements) rememberMeasurements();
    save(); updateMeasureCount();
    if (route() === 'mesures') refreshCabineMeasuresHighlights();
  }
}
document.addEventListener('input', updateInput);
// Select controls are handled on change to support native select behavior consistently.
document.addEventListener('change', e => {
  if (e.target.tagName === 'SELECT') updateInput(e);
});
document.addEventListener('click', e => {
  const anchorLink = e.target.closest('a[href="#collection"], a[href="#la-maison"]');
  if (anchorLink) {
    setMobileMenu(false);
    const targetId = anchorLink.getAttribute('href').slice(1);
    if (location.hash === '#' + targetId) {
      e.preventDefault();
      const targetEl = document.getElementById(targetId);
      targetEl?.scrollIntoView();
      targetEl?.focus({ preventScroll: true });
      return;
    }
  }
  if (e.target.closest('#primary-nav a')) setMobileMenu(false);
  else if (!e.target.closest('#primary-nav') && !e.target.closest('#mobile-menu-toggle')) setMobileMenu(false);
  if (e.target.id === 'product-lightbox') { closeLightbox(); return; }
  const el = e.target.closest('[data-action]'); if (!el) return;
  const action = el.dataset.action;
  if (action === 'toggle-mobile-menu') {
    const isOpen = el.getAttribute('aria-expanded') === 'true';
    setMobileMenu(!isOpen);
    if (!isOpen) document.querySelector('#primary-nav a')?.focus({ preventScroll: true });
  }
  if (action === 'toggle-hero-video') {
    const vid = main.querySelector('.hero-art video');
    if (vid) {
      if (vid.paused) {
        vid.play?.();
        el.setAttribute('aria-pressed', 'false');
        el.setAttribute('aria-label', 'Mettre en pause la vidéo éditoriale');
        el.title = 'Mettre en pause la vidéo';
        el.innerHTML = '<svg viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="2" y="1.5" width="2.6" height="9" rx=".6"/><rect x="7.4" y="1.5" width="2.6" height="9" rx=".6"/></svg>';
      } else {
        vid.pause();
        el.setAttribute('aria-pressed', 'true');
        el.setAttribute('aria-label', 'Lire la vidéo éditoriale');
        el.title = 'Lire la vidéo';
        el.innerHTML = '<svg viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M3 1.7 10.2 6 3 10.3Z"/></svg>';
      }
    }
  }
  if (action === 'about') showModal('<span class="eyebrow">L’atelier des possibles</span><h2 id="modal-title">Bienvenue chez adonys.</h2><p>Ce prototype permet d’essayer le parcours envisagé par la maison Adonys : polo Le Polo, pantalon Le Chino, prise de mesures inclusive et conseiller personnel.</p><p>Les prix sont indicatifs. Il n’y a ni paiement, ni commande réelle. Vos mesures ne sont envoyées au conseiller IA que si vous cochez explicitement l’option de partage dans l’étape Mesures.</p><p>Le logo, les couleurs et les polices (Monea Alegante et Century Gothic) reflètent la charte de la maison.</p>');
  if (action === 'close-modal') dialog.close();
  if (action === 'reset') showModal('<h2 id="modal-title">Repartir de zéro ?</h2><p>Le panier et la configuration de cet onglet seront effacés.</p><div class="modal-actions">' + button('Effacer la session', 'confirm-reset') + '</div>');
  if (action === 'confirm-reset') { state = { draft: fresh(), cart: [], editingId: null }; studioState = freshStudio(); studioPhotoCache.clear(); photoRenderState = { busy: false, isAiGenerated: false, provider: '', model: '', renderedParams: null, renderedSig: '', renderedSrcKey: '', imageSrc: '', error: '', needsConfig: false, token: photoRenderState.token + 1 }; order = null; customerDraft = {}; measureGroup = 0; lastConfigRoute = ''; rememberMeasurements(); advisorState.messages = []; advisorState.error = ''; saveAdvisor(); saveStudio(); save(); dialog.close(); go('catalogue'); announce('Session effacée.'); }
  if (action === 'open-cabine-from-garment') {
    e.preventDefault();
    syncGarmentToStudio(el.dataset.source || 'draft', el.dataset.product);
    go('cabine');
    announce('Ouverture de la cabine d’essayage avec votre pièce.');
  }
  if (action === 'studio-validate-garments') {
    saveStudio(); save();
    go('cabine-mesures');
    announce('Vêtements validés. Passez à vos mensurations.');
  }
  if (action === 'studio-generate-launch') {
    e.preventDefault();
    studioState.autoGeneratePending = true;
    photoRenderState.error = '';
    photoRenderState.needsConfig = false;
    saveStudio(); save();
    go('cabine-studio');
    announce('Ouverture du Studio Photo à vos mensurations.');
  }
  if (action === 'studio-measure-group') {
    const idx = Number(el.dataset.index);
    if (Number.isFinite(idx) && idx >= 0 && idx < STUDIO_MEASURE_GROUPS.length) {
      studioState.measureGroup = idx;
      saveStudio();
      render(false);
      main.querySelector(`[data-action="studio-measure-group"][data-index="${idx}"]`)?.focus({ preventScroll: true });
    }
  }
  if (action === 'studio-global-adjust') {
    const applied = applyStudioGlobalAdjustment(el.dataset.group, el.dataset.option);
    if (applied) {
      if (route() === 'cabine-mesures' || route() === 'mesures') {
        render(false);
        main.querySelector(`[data-action="studio-global-adjust"][data-group="${applied.group.id}"][data-option="${applied.option.id}"]`)?.focus({ preventScroll: true });
      } else {
        refreshCabinePanel(); syncPhotoStudio();
      }
      announce(`${applied.group.label} : ${applied.option.label}.`);
    }
  }
  if (action === 'studio-photo-zoom') {
    const nextZoom = el.dataset.zoom || 'full';
    studioState.photoZoom = nextZoom;
    saveStudio();
    main.querySelectorAll('[data-action="studio-photo-zoom"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.zoom === nextZoom)));
    updatePhotoStudioStage();
  }
  if (action === 'studio-regenerate-photo') {
    generateStudioPhotoAi();
  }
  if (action === 'studio-select-top') {
    const id = el.dataset.id;
    if (id) {
      studioState.topId = id;
      saveStudio();
      if (route() === 'cabine-studio') { refreshCabinePanel(); syncPhotoStudio({ garmentChanged: true }); }
      else render(false);
    }
  }
  if (action === 'studio-select-bottom') {
    const id = el.dataset.id;
    if (id) {
      studioState.bottomId = id;
      saveStudio();
      if (route() === 'cabine-studio') { refreshCabinePanel(); syncPhotoStudio({ garmentChanged: true }); }
      else render(false);
    }
  }
  if (action === 'studio-mode') {
    const nextMode = el.dataset.mode || 'both';
    studioState.mode = nextMode;
    saveStudio();
    if (route() === 'cabine-studio') {
      main.querySelectorAll('[data-action="studio-mode"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === nextMode)));
      refreshCabinePanel(); syncPhotoStudio({ garmentChanged: true });
    } else {
      render(false);
    }
    announce(`Affichage : ${nextMode === 'top' ? 'haut seul' : nextMode === 'bottom' ? 'bas seul' : 'haut et bas'}.`);
  }
  if (action === 'studio-tab') {
    const nextTab = el.dataset.tab || 'garde-robe';
    studioState.tab = nextTab;
    saveStudio();
    main.querySelectorAll('[data-action="studio-tab"]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === nextTab)));
    refreshCabinePanel();
  }
  if (action === 'studio-guides') {
    studioState.showGuides = !studioState.showGuides;
    el.setAttribute('aria-pressed', String(studioState.showGuides));
    saveStudio(); syncPhotoStudio();
  }
  if (action === 'studio-shirt') {
    const k = el.dataset.key, v = el.dataset.value;
    if (k && v) {
      state.draft[k] = v;
      save();
      if (route() === 'cabine-studio') { refreshCabinePanel(); syncPhotoStudio(); }
      else render(false);
    }
  }
  if (action === 'studio-pants') {
    const k = el.dataset.key, v = el.dataset.value;
    if (k && v) {
      studioState.pants[k] = v;
      saveStudio();
      if (route() === 'cabine-studio') { refreshCabinePanel(); syncPhotoStudio(); }
      else render(false);
    }
  }
  if (action === 'studio-preset') {
    const preset = STUDIO_PRESETS.find(p => p.id === el.dataset.preset);
    if (preset) {
      state.draft.asymmetric = Boolean(preset.asymmetric);
      state.draft.measures = {};
      for (const [k, v] of Object.entries(preset.measures)) {
        state.draft.measures[k] = { value: String(v), status: 'entered' };
      }
      studioState.lower = { inseam: String(preset.lower.inseam), thigh: String(preset.lower.thigh), calf: String(preset.lower.calf) };
      for (const [k, v] of Object.entries(preset.lower)) {
        const valStr = String(v);
        state.draft.measures[k] = { value: valStr, status: 'entered' };
        if (state.draft.asymmetric && (k === 'thigh' || k === 'calf')) {
          state.draft.measures[`${k}-left`] = { value: valStr, status: 'entered' };
          state.draft.measures[`${k}-right`] = { value: valStr, status: 'entered' };
        }
      }
      if (state.draft.keepMeasurements) rememberMeasurements();
      save(); saveStudio();
      if (route() === 'cabine-studio') { refreshCabinePanel(); syncPhotoStudio(); }
      else {
        render(false);
        main.querySelector(`[data-action="studio-preset"][data-preset="${preset.id}"]`)?.focus({ preventScroll: true });
      }
      announce(`Silhouette sélectionnée : ${preset.label}.`);
    }
  }
  if (action === 'studio-reset-measures') {
    state.draft.measures = {};
    state.draft.asymmetric = false;
    studioState.lower = { inseam: '', thigh: '', calf: '' };
    if (state.draft.keepMeasurements) rememberMeasurements();
    save(); saveStudio();
    if (route() === 'cabine-studio') { refreshCabinePanel(); syncPhotoStudio(); }
    else {
      render(false);
      main.querySelector('[data-action="studio-reset-measures"]')?.focus({ preventScroll: true });
    }
    announce('Mensurations réinitialisées aux valeurs par défaut.');
  }
  if (action === 'advisor-clear') { advisorState.messages = []; advisorState.error = ''; advisorState.speaking = false; saveAdvisor(); refreshAdvisorFeed(); announce('Nouvelle conversation prête.'); }
  if (action === 'advisor-prompt') { sendAdvisorMessage(el.dataset.prompt || ''); }
  if (action === 'advisor-persona') {
    const next = el.dataset.persona === 'femme' ? 'femme' : 'homme';
    if (advisorState.persona !== next) {
      advisorState.persona = next;
      saveAdvisor();
      refreshAdvisorFeed();
      main.querySelector(`.persona-btn[data-persona="${next}"]`)?.focus({ preventScroll: true });
      announce(`${activePersona().name} sélectionné.`);
    }
  }
  if (action === 'product-color') {
    const targetProduct = el.dataset.product === 'chino' ? 'chino' : 'polo';
    const nextColor = el.dataset.color;
    const prod = PRODUCTS[targetProduct];
    if (nextColor && prod?.gallery?.[nextColor]) {
      productViewState[targetProduct] = nextColor;
      render(false);
      main.querySelector(`[data-action="product-color"][data-product="${targetProduct}"][data-color="${nextColor}"]`)?.focus({ preventScroll: true });
      announce(`Coloris ${nextColor} affiché.`);
    }
  }
  if (action === 'product-zoom') {
    const prod = PRODUCTS[el.dataset.product] || PRODUCTS.polo;
    const idx = Math.max(0, Number(el.dataset.index) || 0);
    if (prod.gallery) {
      const color = prod.gallery[productViewState[prod.id]] ? productViewState[prod.id] : prod.defaults.color;
      const items = prod.gallery[color] || [];
      lightboxState = { open: true, items, index: items[idx] ? idx : 0, title: color };
    } else {
      lightboxState = { open: true, items: [{ src: prod.image, alt: prod.imageAlt, label: '' }], index: 0, title: prod.name };
    }
    renderLightbox();
    document.querySelector('#product-lightbox .product-lightbox-close')?.focus({ preventScroll: true });
  }
  if (action === 'lightbox-close') {
    closeLightbox();
  }
  if (action === 'lightbox-step') {
    const delta = Number(el.dataset.delta) || 0;
    const len = lightboxState.items.length;
    if (lightboxState.open && len > 1 && delta) {
      lightboxState.index = (lightboxState.index + delta + len) % len;
      renderLightbox();
      document.querySelector(`#product-lightbox [data-action="lightbox-step"][data-delta="${delta}"]`)?.focus({ preventScroll: true });
    }
  }
  if (action === 'start') {
    const targetProduct = el.dataset.product === 'chino' ? 'chino' : 'polo';
    const pickedColor = el.dataset.color || '';
    if (state.editingId || state.draft.productId !== targetProduct) {
      const carryMeasures = clone(state.draft.measures);
      const keep = state.draft.keepMeasurements;
      const share = state.draft.shareMeasurements;
      state.draft = fresh(targetProduct);
      state.draft.measures = carryMeasures;
      state.draft.keepMeasurements = keep;
      state.draft.shareMeasurements = share;
      state.editingId = null;
    }
    if (pickedColor && PRODUCTS[targetProduct]?.colors.some(([name]) => name === pickedColor)) {
      state.draft.color = pickedColor;
    }
    measureGroup = 0; save(); go('besoins');
  }
  if (action === 'measure-group') { measureGroup = Number(el.dataset.index); render(false); const active = main.querySelector(`[data-action="measure-group"][data-index="${measureGroup}"]`); active?.focus({ preventScroll: true }); }
  if (action === 'measure-next' || action === 'measure-back') {
    const invalid = main.querySelector('input[type="number"]:invalid');
    if (action === 'measure-next' && invalid) {
      const id = invalid.dataset.measureDirect;
      const errEl = id ? main.querySelector(`#err-${id}`) : null;
      if (errEl) errEl.hidden = false;
      invalid.focus();
      return invalid.reportValidity();
    }
    const totalGroups = groupsFor(state.draft).length;
    if (action === 'measure-next') { if (measureGroup < totalGroups - 1) { measureGroup++; render(true); } else go('recap'); }
    else if (measureGroup > 0) { measureGroup--; render(true); } else go('tissu');
  }
  if (action === 'help') {
    const prod = productOf(state.draft);
    state.draft.help = true; save(); render(false);
    showModal('<span class="eyebrow">Une mesure à la fois</span><h2 id="modal-title">Vous pouvez être accompagné.</h2><p>Votre souhait d’accompagnement est ajouté à votre ' + esc(prod.articleLabel) + '. Complétez ce que vous connaissez et laissez simplement les autres champs vides.</p><p>Dans le service envisagé, l’équipe confirme ces points avant fabrication. Aucun rendez-vous n’est réservé dans ce prototype.</p><p><a class="text-link" href="#conseiller" data-action="close-modal">Poser une question sur les mesures à ' + esc(ASSISTANT.name.toLowerCase()) + ' →</a></p>');
  }
  if (action === 'add-cart') {
    const id = state.editingId;
    const prod = productOf(state.draft);
    const item = { id: id || uid(), config: clone(state.draft) };
    const index = state.cart.findIndex(x => x.id === id);
    if (index >= 0) state.cart[index] = item; else state.cart.push(item);
    state.editingId = null; state.draft = freshWithRemembered('polo'); lastConfigRoute = ''; save(); go('panier');
    announce(index >= 0 ? `Votre ${prod.articleLabel} a été mise à jour.` : `${prod.name} a été ajouté au panier.`);
  }
  if (action === 'edit-cart') { const item = state.cart.find(x => x.id === el.dataset.id); if (item) { state.draft = clone(item.config); state.editingId = item.id; save(); go('recap'); } }
  if (action === 'remove-cart') {
    state.cart = state.cart.filter(x => x.id !== el.dataset.id);
    if (state.editingId === el.dataset.id) state.editingId = null;
    save(); render(false);
    const nextFocus = main.querySelector('[data-action="remove-cart"], .empty-state a');
    (nextFocus || main).focus({ preventScroll: true });
    announce('Pièce retirée du panier.');
  }
  if (action === 'checkout' && state.cart.length) go('commande');
  if (action === 'demo-customer') { customerDraft = { email: 'camille@example.com', firstName: 'Camille', lastName: 'Exemple', address: '10 rue Exemple', postcode: '49000', city: 'Angers', country: 'France', demoConsent: false }; const form = document.getElementById('checkout-form'); for (const [k, v] of Object.entries(customerDraft)) { if (form.elements[k] && k !== 'demoConsent') form.elements[k].value = v; } announce('Coordonnées fictives remplies.'); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (lightboxState.open) {
      closeLightbox();
      return;
    }
    const toggle = document.getElementById('mobile-menu-toggle');
    if (toggle?.getAttribute('aria-expanded') === 'true') {
      setMobileMenu(false);
      toggle.focus({ preventScroll: true });
    }
  }
  if (lightboxState.open && lightboxState.items.length > 1 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    e.preventDefault();
    const delta = e.key === 'ArrowRight' ? 1 : -1;
    lightboxState.index = (lightboxState.index + delta + lightboxState.items.length) % lightboxState.items.length;
    renderLightbox();
    return;
  }
  if (e.target?.id === 'advisor-input' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    const form = document.getElementById('advisor-form');
    form?.requestSubmit();
  }
});
document.addEventListener('submit', e => {
  if (e.target.id === 'advisor-form') {
    e.preventDefault();
    const input = document.getElementById('advisor-input');
    const text = input?.value || '';
    if (input) input.value = '';
    sendAdvisorMessage(text);
    return;
  }
  if (e.target.id !== 'checkout-form') return;
  e.preventDefault();
  if (!state.cart.length || !e.target.reportValidity()) return;
  const data = Object.fromEntries(new FormData(e.target));
  order = { id: 'DEMO-' + Date.now().toString().slice(-6), items: clone(state.cart), customer: data, total: cartSubtotal() + SHIPPING };
  state.cart = []; state.editingId = null; state.draft = freshWithRemembered('polo'); customerDraft = {}; lastConfigRoute = ''; save(); go('confirmation');
});
dialog.addEventListener('click', e => { if (e.target === dialog) { const r = dialog.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close(); } });
window.addEventListener('hashchange', () => {
  closeLightbox();
  const anchor = location.hash.slice(1);
  if (anchor === 'collection' || anchor === 'la-maison') {
    render(false);
    const targetEl = document.getElementById(anchor);
    targetEl?.scrollIntoView();
    targetEl?.focus({ preventScroll: true });
  } else render(true);
});
render();
