/**
 * Proxy Serverless Cloudflare Worker — Conseiller Personnel ADONYS (Google Gemini 2.5 Flash)
 *
 * Sécurité & RGPD :
 *  - Clé API Gemini stockée uniquement en secret Cloudflare (`wrangler secret put GEMINI_API_KEY`)
 *  - Clé transmise via en-tête `x-goog-api-key` (jamais dans l'URL)
 *  - CORS verrouillé sur le domaine GitHub Pages (et localhost pour les tests)
 *  - Rate-limiting par IP en mémoire d'isolat
 *  - Filtrage strict RGPD : aucune donnée nominative ni mensuration chiffrée n'est transmise
 *  - Cascade de résilience : gemini-2.5-flash → gemini-3.1-flash-lite → gemini-3-flash-preview
 */

import { KNOWLEDGE_MODULES } from './knowledge-bundle.js';

const DEFAULT_MODEL = 'gemini-2.5-flash';
const FALLBACK_MODELS = ['gemini-2.5-flash', 'gemini-3.1-flash-lite', 'gemini-3-flash-preview'];
const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_CF_IMAGE_MODEL = '@cf/black-forest-labs/flux-2-klein-4b';
const HOLISTIC_CHAR_LIMIT = 120000;
const MAX_HISTORY_MESSAGES = 14;
const MAX_MESSAGE_CHARS = 1600;
const MAX_BODY_BYTES = 24 * 1024;
const MAX_STUDIO_BODY_BYTES = 1200 * 1024;
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_REQUESTS = 25;
const STUDIO_RATE_WINDOW_MS = 10 * 60 * 1000;
const STUDIO_RATE_MAX_REQUESTS = 12;

const GARMENT_TOPS = {
  'polo-noir': 'deep charcoal-black textured cotton piqué long-sleeve polo shirt with structured folded polo collar, 2-button placket, subtle tonal black embroidered double-S monogram crest on the left chest, buttoned barrel cuffs, and clean straight-cut polo hem',
  'polo-bordeaux': 'deep burgundy oxblood-wine (#561c24) textured cotton piqué long-sleeve polo shirt with structured folded polo collar, 2-button placket, subtle tonal burgundy embroidered double-S monogram crest on the left chest, buttoned barrel cuffs, and clean straight-cut polo hem',
  'polo-ecru': 'warm cream-ivory textured cotton piqué long-sleeve polo shirt with structured folded polo collar, 2-button placket, subtle tonal cream embroidered double-S monogram crest on the left chest, buttoned barrel cuffs, and clean straight-cut polo hem'
};
const GARMENT_BOTTOMS = {
  'chino-noir': 'matte charcoal-black tailored cotton twill chino trousers worn smoothly down both legs',
  'chino-ecru': 'warm cream-ecru light-sand tailored cotton twill pleated chino trousers worn smoothly down both legs',
  'chino-marine': 'deep slate navy-blue tailored cotton twill chino trousers worn smoothly down both legs'
};

const DEFAULT_ALLOWED_ORIGINS = [
  'https://louisgastineau.github.io',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174'
];

const DOMAIN_META = {
  morphologie: {
    label: 'Morphologie & proportions',
    file: '01-morphologies-et-proportions.md',
    keywords: [
      'morpho', 'silhouette', 'épaule', 'epaule', 'ventre', 'taille', 'grand', 'petit',
      'mince', 'fin', 'fort', 'rond', 'carrure', 'torse', 'pectoraux', 'bassin', 'hanche',
      'bras', 'manche', 'cou', 'visage', 'asymétri', 'asymetri', 'gauche', 'droite',
      'assis', 'mobilit', 'flotte', 'serre', 'baille', 'allonger', 'affiner', 'tasse', 'proportion'
    ]
  },
  stylisme: {
    label: 'Stylisme & associations',
    file: '02-stylisme-couleurs-et-associations.md',
    keywords: [
      'pantalon', 'jean', 'chino', 'veste', 'blazer', 'costume', 'cardigan', 'pull', 'maille',
      'chaussure', 'mocassin', 'sneaker', 'ceinture', 'cravate', 'couleur', 'bleu', 'marine',
      'beige', 'sable', 'blanc', 'écru', 'ecru', 'gris', 'noir', 'marron', 'camel', 'bordeaux',
      'rose', 'vert', 'olive', 'kaki', 'associer', 'assortir', 'marier', 'accorder', 'porter',
      'tenue', 'style', 'look', 'allure', 'mariage', 'cérémonie', 'ceremonie', 'bureau',
      'entretien', 'soirée', 'soiree', 'casual', 'chic', 'teint', 'peau', 'cheveux', 'placard', 'chez moi'
    ]
  },
  matieres: {
    label: 'Matières & haute couture',
    file: '03-matieres-tissus-et-haute-couture.md',
    keywords: [
      'matière', 'matiere', 'tissu', 'coton', 'lin', 'laine', 'flanelle', 'popeline', 'twill',
      'sergé', 'serge', 'oxford', 'chambray', 'gabardine', 'denim', 'polyester', 'synthétique',
      'élasthanne', 'extensible', 'grammage', 'retors', 'couture', 'bouton', 'nacre', 'entoil',
      'col', 'officier', 'italien', 'doux', 'frottement', 'chaud', 'été', 'ete', 'hiver',
      'respirant', 'transpir', 'froisse', 'opaque', 'transparent', 'repass', 'haute couture', 'tailleur'
    ]
  },
  mesures: {
    label: 'Mesures, coupes & retouches',
    file: '04-mesures-coupes-et-retouches.md',
    keywords: [
      'mesure', 'mètre', 'metre', 'ruban', 'centimètre', 'cm', 'coupe', 'aisance', 'près du corps',
      'pres du corps', 'droite', 'ample', 'rentré', 'rentree', 'hors du pantalon', 'ourlet',
      'retouche', 'longueur', 'entrejambe', 'poignet', 'montre', 'biceps', 'emmanchure',
      'vérifier', 'verifier', 'seul', 'comment mesurer', 'prendre mes mesures'
    ]
  },
  adonys: {
    label: 'Maison Adonys & éthique',
    file: '05-maison-adonys-catalogue-et-ethique.md',
    keywords: [
      'adonys', 'essentielle', 'marque', 'maison', 'éthique', 'ethique', 'écolo', 'ecolo',
      'durable', 'carbone', 'eau', 'co2', 'fabriqué', 'fabrique', 'origine', 'france', 'europe',
      'maroc', 'portugal', 'atelier', 'stock', 'précommande', 'precommande', 'surproduction',
      'prix', 'euro', '€', 'livraison', 'délai', 'delai', 'rgpd', 'donnée', 'donnee', 'privé',
      'lavage', 'laver', 'entretien', 'sèche-linge', 'prototype', 'commander', 'pantalon 2d'
    ]
  }
};

const ipBuckets = new Map();
const studioIpBuckets = new Map();

function isRateLimited(ip, buckets = ipBuckets, windowMs = RATE_WINDOW_MS, maxReq = RATE_MAX_REQUESTS) {
  const now = Date.now();
  const timestamps = (buckets.get(ip) || []).filter(t => now - t < windowMs);
  if (timestamps.length >= maxReq) {
    buckets.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  buckets.set(ip, timestamps);
  if (buckets.size > 500) {
    for (const [key, list] of buckets.entries()) {
      if (!list.length || now - list[list.length - 1] > windowMs) buckets.delete(key);
    }
  }
  return false;
}

function getAllowedOrigins(env) {
  if (!env?.ALLOWED_ORIGINS) return DEFAULT_ALLOWED_ORIGINS;
  return env.ALLOWED_ORIGINS.split(',').map(s => s.trim()).filter(Boolean);
}

function corsHeaders(origin, allowed) {
  const headers = {
    'Vary': 'Origin',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store'
  };
  if (origin && (allowed.includes(origin) || allowed.includes('*'))) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

function jsonResponse(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers }
  });
}

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function sanitizeDraftContext(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const cleanStr = (v, max = 80) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const cleanList = (arr, maxItems = 8) =>
    Array.isArray(arr) ? arr.filter(x => typeof x === 'string').map(x => x.trim().slice(0, 60)).filter(Boolean).slice(0, maxItems) : [];
  const productId = raw.productId === 'chino' ? 'chino' : 'chemise';
  const defaultPiece = productId === 'chino' ? 'Le Chino (pantalon chino personnalisable)' : 'L’Essentielle (chemise personnalisable)';

  return {
    productId,
    piece: cleanStr(raw.piece, 80) || defaultPiece,
    fit: cleanStr(raw.fit, 40),
    wearing: cleanStr(raw.wearing, 40),
    collar: cleanStr(raw.collar, 40),
    sleeves: cleanStr(raw.sleeves, 30),
    rise: cleanStr(raw.rise, 40),
    pleats: cleanStr(raw.pleats, 40),
    hem: cleanStr(raw.hem, 40),
    color: cleanStr(raw.color, 40),
    customColor: cleanStr(raw.customColor, 60),
    material: cleanStr(raw.material, 40),
    needs: cleanList(raw.needs, 8),
    comfort: cleanList(raw.comfort, 8),
    asymmetric: Boolean(raw.asymmetric),
    seated: Boolean(raw.seated),
    fastening: Boolean(raw.fastening),
    measurements: raw.shareMeasurements === true && Array.isArray(raw.measurements)
      ? raw.measurements.slice(0, 30).filter(m => m && typeof m.label === 'string' && Number.isFinite(m.value) && m.value > 0 && m.value <= 350).map(m => ({ label: cleanStr(m.label, 80), value: m.value })) : [],
    measuresFilled: raw.shareMeasurements === true && Number.isFinite(Number(raw.measuresFilled)) ? Math.max(0, Math.min(30, Number(raw.measuresFilled))) : 0,
    measuresTotal: raw.shareMeasurements === true && Number.isFinite(Number(raw.measuresTotal)) ? Math.max(0, Math.min(30, Number(raw.measuresTotal))) : 0,
    cartCount: Number.isFinite(Number(raw.cartCount)) ? Math.max(0, Math.min(20, Number(raw.cartCount))) : 0,
    started: Boolean(raw.started)
  };
}

function formatSessionContext(ctx) {
  if (!ctx || !ctx.started) {
    return 'Contexte boutique en cours : le visiteur parcourt actuellement la maison Adonys sans avoir encore personnalisé de pièce.';
  }
  const color = ctx.color === 'Autre couleur' && ctx.customColor ? `${ctx.color} (${ctx.customColor})` : ctx.color;
  const flags = [
    ctx.asymmetric ? 'distinction gauche/droite activée' : '',
    ctx.seated ? 'priorité confort en position assise' : '',
    ctx.fastening ? 'facilité d’enfilage/fermeture souhaitée' : ''
  ].filter(Boolean);
  const configSummary = ctx.productId === 'chino'
    ? `coupe ${ctx.fit || 'non précisée'}, hauteur de taille ${ctx.rise || 'non précisée'}, pinces ${ctx.pleats || 'non précisées'}, bas de jambe ${ctx.hem || 'non précisé'}, couleur ${color || 'non précisée'}, matière ${ctx.material || 'non précisée'}`
    : `coupe ${ctx.fit || 'non précisée'}, port ${ctx.wearing || 'non précisé'}, col ${ctx.collar || 'non précisé'}, manches ${ctx.sleeves || 'non précisées'}, couleur ${color || 'non précisée'}, matière ${ctx.material || 'non précisée'}`;

  return [
    'Contexte boutique en cours (anonyme, session locale du visiteur) :',
    `- Pièce en cours : ${ctx.piece}`,
    `- Configuration actuelle : ${configSummary}.`,
    ctx.needs.length ? `- Difficultés habituelles signalées : ${ctx.needs.join(', ')}.` : '',
    ctx.comfort.length ? `- Priorités de confort : ${ctx.comfort.join(', ')}.` : '',
    flags.length ? `- Points particuliers cochés : ${flags.join(', ')}.` : '',
    ctx.measuresTotal ? `- Avancement mesures : ${ctx.measuresFilled}/${ctx.measuresTotal} renseignées.` : '',
    ctx.measurements.length ? `- Mesures partagées volontairement (cm, à valider avec l’atelier) : ${ctx.measurements.map(m => `${m.label} : ${m.value}`).join(', ')}.` : '',
    ctx.cartCount ? `- Panier : ${ctx.cartCount} pièce(s) configurée(s).` : '',
    'Utilise ce contexte uniquement quand cela éclaire naturellement la question du visiteur, sans lui réciter sa fiche.'
  ].filter(Boolean).join('\n');
}

function analyzeDomains(messages, ctx) {
  const haystack = normalizeText(messages.slice(-4).map(m => m.content).join(' '));
  const scores = {};
  for (const [id, meta] of Object.entries(DOMAIN_META)) {
    let score = 0;
    for (const kw of meta.keywords) {
      if (haystack.includes(normalizeText(kw))) score += 1;
    }
    if (ctx?.started) {
      if (id === 'morphologie' && (ctx.needs.length || ctx.asymmetric || ctx.seated)) score += 0.5;
      if (id === 'matieres' && ctx.comfort.length) score += 0.5;
    }
    scores[id] = score;
  }
  const ranked = Object.entries(scores)
    .sort((a, b) => b[1] - a[1])
    .filter(([, s]) => s > 0)
    .map(([id]) => id);
  const activeIds = ranked.length ? ranked.slice(0, 3) : ['stylisme', 'adonys'];
  return { activeIds, activeLabels: activeIds.map(id => DOMAIN_META[id].label) };
}

function buildSystemPrompt(activeIds, assistantName, persona = 'homme') {
  const posture = KNOWLEDGE_MODULES['06-cerveau-styliste-et-posture.md'] || '';
  const allEntries = Object.entries(KNOWLEDGE_MODULES)
    .filter(([file]) => file !== '06-cerveau-styliste-et-posture.md')
    .sort(([a], [b]) => a.localeCompare(b));

  const totalChars = allEntries.reduce((sum, [, text]) => sum + text.length, 0);
  let selectedEntries;
  let mode;

  if (totalChars <= HOLISTIC_CHAR_LIMIT) {
    selectedEntries = allEntries;
    mode = 'holistic';
  } else {
    const activeFiles = new Set([
      '05-maison-adonys-catalogue-et-ethique.md',
      ...activeIds.map(id => DOMAIN_META[id]?.file).filter(Boolean)
    ]);
    selectedEntries = allEntries.filter(([file]) => activeFiles.has(file));
    mode = 'routed';
  }

  const identityLine = persona === 'femme'
    ? `Tu es « ${assistantName} », la conseillère personnelle virtuelle de la maison ADONYS (accorde tes phrases au féminin quand tu parles de toi, ex. « ravie »). Vouvoie toujours le client avec élégance et chaleur.`
    : `Tu es « ${assistantName} », le conseiller personnel virtuel de la maison ADONYS. Vouvoie toujours le client avec élégance et chaleur.`;

  const systemPrompt = [
    identityLine,
    '',
    posture.trim(),
    '',
    '=== FORMAT DE SORTIE STRICT (OBLIGATOIRE À CHAQUE MESSAGE) ===',
    'Tu DOIS impérativement structurer ta sortie exactement ainsi :',
    '<reflexion>',
    'Diagnostic ultra-court en 3 lignes max (besoin, croisement métier, point de vigilance).',
    '</reflexion>',
    '<reponse>',
    '(Ta réponse au client : COURTE et vivante — 60 à 110 mots maximum, 4 à 7 lignes, sauf demande explicite de détails. Français naturel, vouvoiement élégant, ton salon privé, 2 propositions max d’une ligne chacune + 1 question courte si utile.)',
    '</reponse>',
    '',
    '=== MÉMOIRE MÉTIER INTÉRIORISÉE (NE JAMAIS CITER COMME « DOCUMENT » OU « FICHE ») ===',
    selectedEntries.map(([, c]) => c.trim()).join('\n\n---\n\n')
  ].join('\n');

  return { systemPrompt, mode };
}

function parseBrainOutput(raw) {
  const text = String(raw || '').trim();
  const repMatch = text.match(/<reponse>([\s\S]*?)<\/reponse>/i);
  let reply = repMatch ? repMatch[1].trim() : '';
  if (!reply) {
    reply = text
      .replace(/<reflexion>[\s\S]*?<\/reflexion>/gi, '')
      .replace(/<\/?reponse>/gi, '')
      .replace(/<\/?reflexion>/gi, '')
      .trim();
  }
  return {
    reply: reply || 'Je vous écoute. Décrivez-moi la pièce ou la silhouette que vous avez en tête, et je vous guiderai.'
  };
}

function sanitizeMessages(rawMessages) {
  if (!Array.isArray(rawMessages)) return [];
  const cleaned = [];
  for (const item of rawMessages) {
    if (!item || (item.role !== 'user' && item.role !== 'assistant')) continue;
    const content = typeof item.content === 'string' ? item.content.trim().slice(0, MAX_MESSAGE_CHARS) : '';
    if (!content) continue;
    cleaned.push({ role: item.role, content });
  }
  return cleaned.slice(-MAX_HISTORY_MESSAGES);
}

function extractGeminiText(payload) {
  const parts = payload?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts
    .filter(p => p && typeof p.text === 'string' && !p.thought)
    .map(p => p.text)
    .join('\n')
    .trim();
}

function clampNum(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.round(Math.max(min, Math.min(max, n)) * 10) / 10;
}

function sanitizeStudioPayload(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const mode = ['both', 'top', 'bottom'].includes(raw.mode) ? raw.mode : 'both';
  const topId = Object.prototype.hasOwnProperty.call(GARMENT_TOPS, raw.topId) ? raw.topId : 'polo-bordeaux';
  const bottomId = Object.prototype.hasOwnProperty.call(GARMENT_BOTTOMS, raw.bottomId) ? raw.bottomId : 'chino-ecru';
  const p = raw.params && typeof raw.params === 'object' ? raw.params : {};
  const stature = clampNum(p.stature, 120, 230, 178);
  const hips = clampNum(p.hips, 60, 220, 98);
  const thigh = clampNum(p.thigh, 35, 110, Math.round(hips * 0.585));

  const params = {
    stature,
    shoulders: clampNum(p.shoulders, 30, 70, 45),
    neck: clampNum(p.neck, 28, 65, 39),
    chest: clampNum(p.chest, 60, 200, 98),
    waist: clampNum(p.waist, 50, 200, 84),
    abdomen: clampNum(p.abdomen, 50, 220, 88),
    hips,
    back: clampNum(p.back, 30, 70, 45),
    inseam: clampNum(p.inseam, 55, 110, Math.round(stature * 0.455)),
    thigh,
    calf: clampNum(p.calf, 24, 70, Math.round(thigh * 0.65)),
    asymmetric: Boolean(p.asymmetric),
    armLeft: clampNum(p.armLeft, 40, 90, 63),
    armRight: clampNum(p.armRight, 40, 90, 63),
    topFit: ['Près du corps', 'Droite', 'Ample'].includes(p.topFit) ? p.topFit : 'Droite',
    wearing: ['Hors du pantalon', 'Rentrée'].includes(p.wearing) ? p.wearing : 'Hors du pantalon',
    pantsFit: ['Ajustée', 'Droite', 'Ample'].includes(p.pantsFit) ? p.pantsFit : 'Droite',
    pantsHem: ['Court (cheville)', 'Net sur chaussure', 'Classique (léger cassé)'].includes(p.pantsHem)
      ? p.pantsHem
      : 'Net sur chaussure'
  };

  const refs = [];
  if (Array.isArray(raw.referenceImages)) {
    for (const item of raw.referenceImages.slice(0, 2)) {
      if (!item || typeof item.data !== 'string') continue;
      if (!['base', 'top', 'bottom'].includes(item.role)) continue;
      const mimeType = item.mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
      const cleaned = item.data.replace(/[^A-Za-z0-9+/=]/g, '');
      if (!cleaned || cleaned.length > 480000) continue;
      refs.push({ role: item.role, mimeType, data: cleaned });
    }
  }
  const baseRef = refs.find(r => r.role === 'base');
  return { mode, topId, bottomId, params, refs: baseRef ? [baseRef] : refs.slice(0, 1) };
}

function describeProportions(p) {
  const cues = [];
  if (p.stature >= 192) {
    cues.push(`Elongate the inanimate fiberglass store mannequin's standing height noticeably to a very tall ${p.stature} cm retail display dummy with a longer torso, long slender mannequin legs (inseam ${p.inseam} cm), and longer arms filling more vertical height in the studio frame.`);
  } else if (p.stature >= 184) {
    cues.push(`Elongate the inanimate store mannequin slightly to a tall ${p.stature} cm retail display dummy with longer legs (inseam ${p.inseam} cm).`);
  } else if (p.stature <= 160) {
    cues.push(`Shorten the inanimate fiberglass store mannequin's vertical standing height noticeably to a very compact, shorter ${p.stature} cm retail display dummy with compact mannequin legs and torso proportionate to ${p.stature} cm, and clearly more empty warm-beige studio wall above the blank white egg-shaped mannequin head.`);
  } else if (p.stature <= 168) {
    cues.push(`Shorten the inanimate fiberglass store mannequin's vertical height to a compact ${p.stature} cm retail display dummy with compact mannequin legs proportionate to ${p.stature} cm and extra empty studio wall visible above the blank white egg-shaped mannequin head.`);
  } else if (p.stature <= 173) {
    cues.push(`Make the inanimate store mannequin slightly more compact (${p.stature} cm, inseam ${p.inseam} cm).`);
  } else {
    cues.push(`Keep a medium ${p.stature} cm standing mannequin height (inseam ${p.inseam} cm).`);
  }

  const drop = p.chest - p.waist;
  const bellyProminence = p.abdomen - p.waist;
  const maxMid = Math.max(p.waist, p.abdomen);

  if (maxMid >= 118 || p.chest >= 128) {
    cues.push(`Significantly widen and enlarge the inanimate fiberglass store mannequin's torso shell into a very wide, deeply rounded, broad-chested and full-bellied retail display dummy (shoulders ${p.shoulders} cm, chest ${p.chest} cm, waist ${p.waist} cm, abdomen ${p.abdomen} cm, hips ${p.hips} cm, thigh ${p.thigh} cm): broaden the mannequin shoulders and chest substantially, sculpt a prominently wide rounded mannequin belly pressing smoothly against the knit polo, and make the chino waistband, seat, and trouser thighs much wider — while keeping the oval head, neck, and hands 100% smooth matte blank off-white fiberglass plaster exactly as in input image 0.`);
  } else if (p.abdomen >= 100 || p.waist >= 95 || (p.abdomen >= 94 && bellyProminence >= 7)) {
    const degree = p.abdomen >= 110
      ? 'markedly broader, wider rounded-belly retail display mannequin shell with wide waist, fuller chest, wider hips, and thicker mannequin legs'
      : 'visibly fuller, wider rounded-midsection retail display mannequin shell with a soft rounded mannequin belly, broader waist, and fuller legs';
    cues.push(`Widen the inanimate fiberglass store mannequin from slim into a ${degree} (shoulders ${p.shoulders} cm, chest ${p.chest} cm, waist ${p.waist} cm, abdomen ${p.abdomen} cm, hips ${p.hips} cm, thigh ${p.thigh} cm): the polo knit stretches smoothly across the fuller mannequin chest and rounded mannequin midsection, and the chino trousers are visibly wider across the waist and thighs — while keeping the blank egg-shaped head, neck, and hands strictly smooth matte off-white fiberglass plaster exactly as in input image 0.`);
  } else if (p.shoulders >= 48 && drop >= 20) {
    cues.push(`Resculpt the inanimate fiberglass display mannequin into a distinctly broad-shouldered V-taper retail dummy (very wide shoulders ${p.shoulders} cm, broad deep chest ${p.chest} cm tapering sharply into a narrow ${p.waist} cm mannequin waist, broader upper sleeves and thighs ${p.thigh} cm).`);
  } else if (p.chest >= 110 && p.shoulders >= 47) {
    cues.push(`Resculpt the inanimate fiberglass display mannequin into a broad, thick-chested solid retail dummy (shoulders ${p.shoulders} cm, chest ${p.chest} cm, waist ${p.waist} cm, hips ${p.hips} cm, thighs ${p.thigh} cm).`);
  } else if (p.chest <= 93 && p.waist <= 80 && p.shoulders <= 43.5) {
    cues.push(`Slim down the inanimate fiberglass display mannequin into a visibly slender, narrow-shouldered retail dummy (narrow shoulders ${p.shoulders} cm, flat slim chest ${p.chest} cm, narrow ${p.waist} cm waist, lean narrow legs ${p.thigh} cm).`);
  } else {
    cues.push(`Sculpt balanced mannequin proportions (shoulders ${p.shoulders} cm, chest ${p.chest} cm, waist ${p.waist} cm, abdomen ${p.abdomen} cm, hips ${p.hips} cm, thighs ${p.thigh} cm).`);
  }

  if (p.shoulders >= 50 && !(p.shoulders >= 48 && drop >= 20) && !(maxMid >= 118 || p.chest >= 128)) cues.push(`Make the mannequin shoulders visibly very wide and broad (${p.shoulders} cm).`);
  else if (p.shoulders <= 41) cues.push(`Make the mannequin shoulders visibly narrow and compact (${p.shoulders} cm).`);

  if (p.asymmetric && Math.abs(p.armLeft - p.armRight) >= 2) {
    const shorter = p.armLeft < p.armRight ? 'left arm (viewer right)' : 'right arm (viewer left)';
    const longer = p.armLeft < p.armRight ? 'right arm (viewer left)' : 'left arm (viewer right)';
    cues.push(`Show subtle realistic arm-length asymmetry on the dummy: mannequin's ${shorter} is slightly shorter (${Math.min(p.armLeft, p.armRight)} cm) than the ${longer} (${Math.max(p.armLeft, p.armRight)} cm), with each knitted sleeve ending cleanly at its respective ivory plastic wrist.`);
  }
  return cues.join(' ');
}

function buildStudioPrompt(req) {
  const { mode, topId, bottomId, params: p } = req;

  const topFitDesc = p.topFit === 'Près du corps'
    ? 'fitted slim cut hugging the chest, shoulders, and torso cleanly'
    : p.topFit === 'Ample'
      ? 'relaxed looser drape with comfortable extra fabric ease across chest, waist, and sleeves'
      : 'clean classic straight tailored fit';

  const wearingDesc = mode === 'both'
    ? (p.wearing === 'Rentrée'
      ? 'The polo hem is neatly tucked inside the trouser waistband so the waistband and front closure are cleanly visible.'
      : 'The polo is worn untucked with its clean straight-cut tailored bottom hem sitting smoothly across the top of the trouser waistband.')
    : 'The polo is worn untucked with its clean straight-cut tailored bottom hem sitting smoothly at the hips.';

  const pantsFitDesc = p.pantsFit === 'Ajustée'
    ? 'distinctly slim tapered narrow-leg chino trousers closely hugging the thighs, knees, and narrow tapered ankles'
    : p.pantsFit === 'Ample'
      ? 'distinctly wide relaxed loose-leg chino trousers with generous roomy extra fabric width through the hips, thighs, knees, and wide loose ankle openings'
      : 'classic straight tailored regular-fit chino leg';

  const hemDesc = p.pantsHem === 'Court (cheville)'
    ? 'cropped ankle-grazing trouser hem ending cleanly above the loafers with a narrow strip of smooth matte ivory mannequin ankle visible'
    : p.pantsHem === 'Classique (léger cassé)'
      ? 'classic full-length trouser hem with a visible soft fabric break resting gently over the top of the loafers'
      : 'clean no-break trouser hem meeting the top of the loafers neatly';

  const outfitBlock = mode === 'both'
    ? `GARMENTS WORN PROPERLY ON THE STORE MANNEQUIN (exact same colors, cotton piqué weave with subtle tonal chest monogram, buttoned cuffs, and cotton gabardine trousers from input image 0): Wearing the ${GARMENT_TOPS[topId]} (${topFitDesc}; ${wearingDesc}) paired with the ${GARMENT_BOTTOMS[bottomId]} (${pantsFitDesc}; ${hemDesc}). Keep the polo bottom hem clean and straight across the waist, keep both long sleeves ending in crisp buttoned barrel cuffs at the ivory plastic wrists, and render the trouser leg width and hem break strictly matching the silhouette shown in input image 0 down to the dark brown suede loafers.`
    : mode === 'top'
      ? `GARMENT WORN PROPERLY ON THE STORE MANNEQUIN (exact same color, cotton piqué weave with subtle tonal chest monogram, and buttoned cuffs as input image 0): Wearing ONLY the ${GARMENT_TOPS[topId]} (${topFitDesc}; ${wearingDesc}) on top with long sleeves ending in crisp buttoned barrel cuffs at the ivory plastic wrists, keeping the smooth off-white matte alabaster mannequin lower form from input image 0.`
      : `GARMENT WORN PROPERLY ON THE STORE MANNEQUIN (exact same color and cotton gabardine as input image 0): Bare smooth matte off-white fiberglass mannequin upper torso and arms identical to input image 0, wearing ONLY the ${GARMENT_BOTTOMS[bottomId]} (${pantsFitDesc}; ${hemDesc}) with leg width and hem break strictly matching the silhouette shown in input image 0.`;

  return [
    'Photorealistically re-render input image 0 as a studio product photograph of an inanimate matte off-white fiberglass retail store display mannequin matching the exact body silhouette, width, belly volume, shoulder breadth, leg thickness, and standing height shown in input image 0 (vertical 3:4 studio photograph).',
    'LOCKED INANIMATE MANNEQUIN IDENTITY (non-negotiable): Keep the inanimate fiberglass boutique display dummy style — smooth completely blank featureless matte off-white oval egg-shaped fiberglass mannequin head (solid blank plaster-white surface from chin to crown), smooth matte ivory mannequin neck, rigid pale-ivory matte plastic mannequin hands hanging naturally at the sides, dark brown suede loafers, seamless uniform warm beige-sandstone studio cyclorama backdrop, and soft diffused side-front studio lighting.',
    `MANNEQUIN SHELL PROPORTIONS (strictly preserve the reshaped body volume and silhouette from input image 0 and render natural cloth tension, seams, and realistic fabric drapery over it): ${describeProportions(p)}`,
    outfitBlock,
    'STRICT VISUAL CONSISTENCY: The subject MUST remain an inanimate matte off-white blank-headed fiberglass retail store display mannequin (solid blank ivory egg head, ivory fiberglass neck, and pale plastic mannequin hands); full dummy visible from top of blank oval head to loafers inside the frame; garments worn cleanly and continuously with crisp natural folds; seamless uniform studio wall with zero horizontal bands, zero floating items, zero text, zero watermarks.'
  ].join('\n\n');
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function bytesToBase64(bytes) {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function getStudioProviderStatus(env) {
  const hasCfAi = Boolean(env?.AI && typeof env.AI.run === 'function');
  if (hasCfAi) {
    return {
      configured: true,
      provider: 'Cloudflare Workers AI (FLUX.2)',
      model: env?.CF_IMAGE_MODEL || DEFAULT_CF_IMAGE_MODEL
    };
  }
  return { configured: false, provider: 'Cloudflare Workers AI non activé', model: null };
}

async function runStudioGeneration(req, env) {
  const status = getStudioProviderStatus(env);
  if (!status.configured) {
    throw Object.assign(new Error('API_NOT_CONFIGURED'), { status: 503, code: 'API_NOT_CONFIGURED' });
  }
  const prompt = buildStudioPrompt(req);
  const cfModel = env?.CF_IMAGE_MODEL || DEFAULT_CF_IMAGE_MODEL;
  const form = new FormData();
  form.append('prompt', prompt);
  form.append('width', '768');
  form.append('height', '1024');
  if (cfModel.includes('flux-2-dev')) {
    form.append('steps', '20');
  }
  req.refs.slice(0, 4).forEach((ref, idx) => {
    const blob = new Blob([base64ToBytes(ref.data)], { type: ref.mimeType });
    form.append(`input_image_${idx}`, blob, `ref_${idx}.${ref.mimeType === 'image/png' ? 'png' : 'jpg'}`);
  });
  const formResponse = new Response(form);
  const aiResult = await env.AI.run(cfModel, {
    multipart: {
      body: formResponse.body,
      contentType: formResponse.headers.get('content-type')
    }
  });

  let b64 = '';
  if (aiResult && typeof aiResult.image === 'string') {
    b64 = aiResult.image;
  } else if (aiResult instanceof ReadableStream) {
    const buf = new Uint8Array(await new Response(aiResult).arrayBuffer());
    b64 = bytesToBase64(buf);
  } else if (aiResult instanceof Uint8Array) {
    b64 = bytesToBase64(aiResult);
  }
  if (!b64) throw Object.assign(new Error('CF_AI_EMPTY'), { status: 502 });
  const mime = b64.startsWith('/9j/') ? 'image/jpeg' : 'image/png';
  return {
    image: `data:${mime};base64,${b64}`,
    provider: 'Cloudflare Workers AI (FLUX.2)',
    model: cfModel,
    params: req.params
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const allowed = getAllowedOrigins(env);
    const headers = corsHeaders(origin, allowed);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers });
    }

    if (origin && !allowed.includes(origin) && !allowed.includes('*')) {
      return jsonResponse({ error: 'Origine non autorisée.' }, 403, headers);
    }

    if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/health' || url.pathname === '/api/health')) {
      return jsonResponse({
        ok: true,
        configured: Boolean(env?.GEMINI_API_KEY),
        provider: 'Gemini 2.5 Flash',
        model: env?.GEMINI_MODEL || DEFAULT_MODEL,
        modules: Object.keys(KNOWLEDGE_MODULES).length,
        studio: getStudioProviderStatus(env)
      }, 200, headers);
    }

    if (request.method === 'GET' && (url.pathname === '/studio-health' || url.pathname === '/api/studio-health')) {
      return jsonResponse({ ok: true, ...getStudioProviderStatus(env) }, 200, headers);
    }

    if (request.method === 'POST' && (url.pathname === '/studio-generate' || url.pathname === '/api/studio-generate')) {
      const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
      if (isRateLimited(clientIp, studioIpBuckets, STUDIO_RATE_WINDOW_MS, STUDIO_RATE_MAX_REQUESTS)) {
        return jsonResponse({ error: 'Trop de générations d’images en quelques minutes. Merci de patienter un instant.' }, 429, headers);
      }
      const rawBody = await request.text();
      if (rawBody.length > MAX_STUDIO_BODY_BYTES) {
        return jsonResponse({ error: 'Requête image trop volumineuse.' }, 413, headers);
      }
      let body;
      try {
        body = JSON.parse(rawBody);
      } catch {
        return jsonResponse({ error: 'Format JSON invalide.' }, 400, headers);
      }
      const cleanReq = sanitizeStudioPayload(body);
      if (!cleanReq) {
        return jsonResponse({ error: 'Paramètres de mensurations invalides.' }, 400, headers);
      }
      try {
        const generated = await runStudioGeneration(cleanReq, env);
        return jsonResponse(generated, 200, headers);
      } catch (err) {
        if (err.code === 'API_NOT_CONFIGURED') {
          return jsonResponse({
            code: 'API_NOT_CONFIGURED',
            error: 'Cloudflare Workers AI non activé sur le Worker.'
          }, 503, headers);
        }
        const status = err.status === 429 ? 429 : 502;
        return jsonResponse({
          error: status === 429
            ? 'Quota temporairement atteint pour la génération d’image. Réessayez dans quelques instants.'
            : 'Impossible de générer la nouvelle image pour le moment.'
        }, status, headers);
      }
    }

    if (request.method !== 'POST' || (url.pathname !== '/chat' && url.pathname !== '/api/chat' && url.pathname !== '/')) {
      return jsonResponse({ error: 'Route introuvable.' }, 404, headers);
    }

    if (!env?.GEMINI_API_KEY) {
      return jsonResponse({ error: 'Clé API Gemini non configurée sur le Worker.' }, 503, headers);
    }

    const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (isRateLimited(clientIp)) {
      return jsonResponse({ error: 'Trop de demandes en quelques minutes. Merci de patienter un instant.' }, 429, headers);
    }

    const rawBody = await request.text();
    if (rawBody.length > MAX_BODY_BYTES) {
      return jsonResponse({ error: 'Requête trop volumineuse.' }, 413, headers);
    }

    let body;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return jsonResponse({ error: 'Format JSON invalide.' }, 400, headers);
    }

    const cleanMessages = sanitizeMessages(body.messages);
    if (!cleanMessages.length || cleanMessages[cleanMessages.length - 1].role !== 'user') {
      return jsonResponse({ error: 'Message manquant.' }, 400, headers);
    }

    const safeCtx = sanitizeDraftContext(body.context);
    const domains = analyzeDomains(cleanMessages, safeCtx);
    const persona = body.persona === 'femme' ? 'femme' : 'homme';
    const assistantName = typeof body.assistantName === 'string' && body.assistantName.trim()
      ? body.assistantName.trim().slice(0, 60)
      : (persona === 'femme' ? 'Votre conseillère Adonys' : 'Votre conseiller Adonys');
    const { systemPrompt, mode } = buildSystemPrompt(domains.activeIds, assistantName, persona);

    const sessionNote = [
      formatSessionContext(safeCtx),
      `Axes métier détectés sur cet échange : ${domains.activeLabels.join(' · ')}.`,
      'Croise librement ces axes avec bon sens et esprit critique, comme un vrai conseiller en salon privé. Reste bref (60 à 110 mots) et vouvoie toujours.'
    ].join('\n');

    const primaryModel = env.GEMINI_MODEL || DEFAULT_MODEL;
    const candidateModels = [...new Set([primaryModel, ...FALLBACK_MODELS].filter(Boolean))];
    let lastStatus = 502;

    try {
      for (const activeModel of candidateModels) {
        const endpoint = `${GEMINI_BASE_URL}/${encodeURIComponent(activeModel)}:generateContent`;
        const thinkingExtra = activeModel === 'gemini-2.5-flash'
          ? { thinking_config: { thinking_budget: 256 } }
          : activeModel === 'gemini-3-flash-preview'
            ? { thinking_config: { thinking_level: 'LOW' } }
            : {};
        const geminiRes = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': env.GEMINI_API_KEY
          },
          body: JSON.stringify({
            system_instruction: {
              parts: [{ text: `${systemPrompt}\n\n=== CONTEXTE ACTUEL ===\n${sessionNote}` }]
            },
            contents: cleanMessages.map(m => ({
              role: m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: m.content }]
            })),
            generation_config: {
              temperature: 0.65,
              max_output_tokens: 4096,
              ...thinkingExtra
            }
          })
        });

        if (geminiRes.ok) {
          const payload = await geminiRes.json();
          const contentText = extractGeminiText(payload);
          if (!contentText) continue;
          const parsed = parseBrainOutput(contentText);

          return jsonResponse({
            reply: parsed.reply,
            domains: domains.activeLabels,
            mode,
            model: activeModel,
            provider: 'Gemini 2.5 Flash'
          }, 200, headers);
        }

        lastStatus = geminiRes.status;
        if (![429, 500, 502, 503, 504, 404].includes(geminiRes.status)) break;
      }

      const status = lastStatus === 429 ? 429 : 502;
      return jsonResponse({
        error: status === 429
          ? 'Le conseiller est très sollicité en ce moment. Réessayez dans quelques secondes.'
          : 'Le conseiller est momentanément indisponible.'
      }, status, headers);
    } catch {
      return jsonResponse({ error: 'Erreur de connexion au conseiller.' }, 502, headers);
    }
  }
};
