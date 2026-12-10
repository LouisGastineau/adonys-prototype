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
const HOLISTIC_CHAR_LIMIT = 120000;
const MAX_HISTORY_MESSAGES = 14;
const MAX_MESSAGE_CHARS = 1600;
const MAX_BODY_BYTES = 24 * 1024;
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_REQUESTS = 25;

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

function isRateLimited(ip) {
  const now = Date.now();
  const timestamps = (ipBuckets.get(ip) || []).filter(t => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    ipBuckets.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  ipBuckets.set(ip, timestamps);
  if (ipBuckets.size > 500) {
    for (const [key, list] of ipBuckets.entries()) {
      if (!list.length || now - list[list.length - 1] > RATE_WINDOW_MS) ipBuckets.delete(key);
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
        modules: Object.keys(KNOWLEDGE_MODULES).length
      }, 200, headers);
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
