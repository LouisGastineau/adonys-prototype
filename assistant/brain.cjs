'use strict';

/**
 * Moteur cognitif (« Cerveau de réflexion ») du Conseiller Personnel ADONYS — Google Gemini 2.5 Flash.
 *
 * Cascade de résilience : gemini-2.5-flash → gemini-3.1-flash-lite → gemini-3-flash-preview
 * Fenêtre d'1M tokens : charge la mémoire métier holistique complète (6 modules) à chaque échange.
 */

const DEFAULT_MODEL = 'gemini-2.5-flash';
const FALLBACK_MODELS = ['gemini-2.5-flash', 'gemini-3.1-flash-lite', 'gemini-3-flash-preview'];
const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const HOLISTIC_CHAR_LIMIT = 120000;
const MAX_HISTORY_MESSAGES = 14;
const MAX_MESSAGE_CHARS = 1600;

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
    .filter(([, score]) => score > 0)
    .map(([id]) => id);

  const activeIds = ranked.length ? ranked.slice(0, 3) : ['stylisme', 'adonys'];
  return {
    activeIds,
    activeLabels: activeIds.map(id => DOMAIN_META[id].label),
    scores
  };
}

function buildSystemPrompt(knowledgeMap, activeIds, assistantName = 'Votre conseiller Adonys', persona = 'homme') {
  const posture = knowledgeMap['06-cerveau-styliste-et-posture.md'] || '';
  const adonys = knowledgeMap['05-maison-adonys-catalogue-et-ethique.md'] || '';

  const allEntries = Object.entries(knowledgeMap)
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

  const memoryBlock = selectedEntries
    .map(([, content]) => content.trim())
    .join('\n\n---\n\n');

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
    memoryBlock || adonys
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

  if (!reply) {
    reply = 'Je vous écoute avec attention. Dites-moi la pièce que vous souhaitez associer ou ce qui vous gêne habituellement dans vos coupes, et nous allons trouver ensemble une silhouette qui vous ressemble.';
  }

  return { reply };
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

function toGeminiContents(cleanMessages) {
  return cleanMessages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }]
  }));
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

async function askGeminiBrain({ apiKey, model = DEFAULT_MODEL, messages, context, knowledgeMap, assistantName, persona = 'homme', fetchImpl = globalThis.fetch }) {
  const cleanMessages = sanitizeMessages(messages);
  if (!cleanMessages.length || cleanMessages[cleanMessages.length - 1].role !== 'user') {
    throw new Error('EMPTY_MESSAGE');
  }

  const safeCtx = sanitizeDraftContext(context);
  const domains = analyzeDomains(cleanMessages, safeCtx);
  const { systemPrompt, mode } = buildSystemPrompt(knowledgeMap, domains.activeIds, assistantName, persona);

  const sessionNote = [
    formatSessionContext(safeCtx),
    `Axes métier détectés sur cet échange : ${domains.activeLabels.join(' · ')}.`,
    'Croise librement ces axes avec bon sens et esprit critique, comme un vrai conseiller en salon privé. Reste bref (60 à 110 mots) et vouvoie toujours.'
  ].join('\n');

  const candidateModels = [...new Set([model, ...FALLBACK_MODELS].filter(Boolean))];
  let lastErr = null;

  for (const activeModel of candidateModels) {
    const endpoint = `${GEMINI_BASE_URL}/${encodeURIComponent(activeModel)}:generateContent`;
    const thinkingExtra = activeModel === 'gemini-2.5-flash'
      ? { thinking_config: { thinking_budget: 256 } }
      : activeModel === 'gemini-3-flash-preview'
        ? { thinking_config: { thinking_level: 'LOW' } }
        : {};
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: `${systemPrompt}\n\n=== CONTEXTE ACTUEL ===\n${sessionNote}` }]
        },
        contents: toGeminiContents(cleanMessages),
        generation_config: {
          temperature: 0.65,
          max_output_tokens: 4096,
          ...thinkingExtra
        }
      })
    });

    if (response.ok) {
      const payload = await response.json();
      const contentText = extractGeminiText(payload);
      if (!contentText) continue;
      const parsed = parseBrainOutput(contentText);

      return {
        reply: parsed.reply,
        domains: domains.activeLabels,
        mode,
        model: activeModel,
        provider: 'Gemini 2.5 Flash'
      };
    }

    const errText = await response.text().catch(() => '');
    lastErr = new Error(`GEMINI_HTTP_${response.status}`);
    lastErr.status = response.status;
    lastErr.details = errText.slice(0, 300);

    if (![429, 500, 502, 503, 504, 404].includes(response.status)) break;
  }

  throw lastErr || new Error('GEMINI_UNAVAILABLE');
}

module.exports = {
  DEFAULT_MODEL,
  FALLBACK_MODELS,
  DOMAIN_META,
  sanitizeDraftContext,
  sanitizeMessages,
  analyzeDomains,
  buildSystemPrompt,
  parseBrainOutput,
  extractGeminiText,
  askGeminiBrain
};
