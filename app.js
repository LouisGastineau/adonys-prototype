'use strict';

const KEY = 'adonys-local-v1';
const MEASUREMENTS_KEY = 'adonys-measurements-v1';
const ADVISOR_KEY = 'adonys-advisor-v1';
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
  'Épaules larges ou taille fine : quelle coupe choisir ?'
];
const PRICE = 120;
const SHIPPING = 5;
const COLORS = [['Blanc', '#f7f5ef'], ['Bleu clair', '#b8d5ec'], ['Bleu marine', '#26364d'], ['Beige', '#ddc8a4'], ['Gris', '#a9aaac'], ['Noir', '#292929'], ['Rose pâle', '#e8c1cb']];
const MATERIALS = [['Coton', 'Un toucher à comparer sur échantillon.', 'cotton'], ['Lin', 'Un aspect texturé à découvrir au toucher.', 'linen'], ['Coton-lin', 'Une composition à préciser avec l’atelier.', 'blend'], ['Me faire conseiller', 'Partons de vos besoins de confort.', '']];
const NEEDS = ['Col trop serré', 'Épaules mal ajustées', 'Poitrine trop serrée', 'Tissu qui baille à la taille', 'Manches trop longues ou courtes', 'Longueur de chemise inadaptée'];
const COMFORT = ['Doux au toucher', 'Extensible', 'Léger', 'Facile d’entretien', 'Peu de frottements', 'Opaque'];
const GROUPS = [
  [['neck', 'Tour de cou', 'Autour de la base du cou, sans serrer.'], ['chest', 'Tour de poitrine', 'Autour de la partie la plus forte de la poitrine ; gardez le ruban horizontal.'], ['waist', 'Tour de taille', 'Au creux naturel de la taille, sans rentrer le ventre.'], ['abdomen', 'Tour de ventre', 'Autour de la partie la plus forte du ventre.'], ['hips', 'Tour de bassin', 'Autour de la partie la plus forte du bassin.']],
  [['stature', 'Stature', 'Votre hauteur totale, sans chaussures.'], ['shoulders', 'Largeur d’épaules', 'Entre les extrémités des épaules, dans le dos ; faites-vous aider.'], ['back', 'Longueur dos jusqu’à la taille', 'De la base du cou dans le dos jusqu’à la taille naturelle.'], ['front', 'Longueur devant jusqu’à la taille', 'Du point haut de l’épaule, à la base du cou, jusqu’à la taille, en passant sur la poitrine.'], ['shirt', 'Longueur souhaitée de chemise', 'De la base du cou dans le dos jusqu’au bas souhaité. À confirmer selon la façon de la porter.']],
  [['arm', 'Longueur de bras', 'De l’extrémité de l’épaule au poignet, bras légèrement fléchi.'], ['biceps', 'Tour de bras', 'Autour de la partie la plus forte du haut du bras, sans serrer.'], ['wrist', 'Tour de poignet', 'Autour du poignet, sans ajouter vous-même d’aisance.']]
];
const MEASURE_RANGES = {
  neck: [20, 70, 39], chest: [50, 200, 96], waist: [40, 200, 82],
  abdomen: [40, 220, 88], hips: [50, 220, 98], stature: [100, 230, 175],
  shoulders: [20, 80, 45], back: [20, 90, 44], front: [20, 90, 44],
  shirt: [35, 130, 74], arm: [25, 100, 62], biceps: [15, 80, 32], wrist: [8, 40, 17]
};
function rangeProgress(value, min, max) {
  return Math.max(0, Math.min(100, (Number(value) - Number(min)) / (Number(max) - Number(min)) * 100));
}
function storedConfig(c) {
  return { ...c, measures: c.keepMeasurements === true ? c.measures : {}, shareMeasurements: false };
}
function rememberMeasurements() {
  try {
    if (state.draft.keepMeasurements) localStorage.setItem(MEASUREMENTS_KEY, JSON.stringify(state.draft.measures));
    else localStorage.removeItem(MEASUREMENTS_KEY);
  } catch { announce('Impossible de conserver ou d’effacer les mesures dans ce navigateur.'); }
}
const GROUP_NAMES = ['Tours du corps', 'Épaules et longueurs', 'Bras et poignets'];
const fresh = () => ({ needs: [], needsNote: '', asymmetric: false, seated: false, fastening: false, fit: 'Droite', wearing: 'Hors du pantalon', collar: 'Classique', sleeves: 'Longues', color: 'Bleu clair', customColor: '', material: 'Coton', comfort: [], fabricNote: '', measures: {}, shareMeasurements: false, keepMeasurements: false, help: false });
let state = { draft: fresh(), cart: [], editingId: null };
let order = null;
let customerDraft = {};
let measureGroup = 0;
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
    state = { draft: { ...fresh(), ...saved.draft }, cart: saved.cart.filter(x => x && typeof x.id === 'string' && x.config?.measures), editingId: saved.editingId || null };
    for (const key of ['needs', 'comfort']) if (!Array.isArray(state.draft[key])) state.draft[key] = [];
    if (!state.draft.measures || typeof state.draft.measures !== 'object') state.draft.measures = {};
    if (!state.cart.some(x => x.id === state.editingId)) state.editingId = null;
  }
} catch { storageWorks = false; }
state.draft = storedConfig(state.draft);
state.cart = state.cart.map(item => ({ ...item, config: storedConfig(item.config) }));
try {
  const remembered = JSON.parse(localStorage.getItem(MEASUREMENTS_KEY) || 'null');
  if (remembered && typeof remembered === 'object' && !Array.isArray(remembered)) {
    state.draft.measures = remembered;
    state.draft.keepMeasurements = true;
  }
} catch { storageWorks = false; }
const main = document.getElementById('main');
const dialog = document.getElementById('modal');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = n => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const clone = x => JSON.parse(JSON.stringify(x));
const route = () => location.hash.slice(1).split('?')[0] || 'catalogue';
const colorValue = c => COLORS.find(x => x[0] === c.color)?.[1] || '#ddc8a4';
const colorName = c => c.color === 'Autre couleur' ? c.customColor.trim() || 'Autre couleur à préciser' : c.color;

function save() {
  try { sessionStorage.setItem(KEY, JSON.stringify({ version: 1, ...state, draft: storedConfig(state.draft), cart: state.cart.map(item => ({ ...item, config: storedConfig(item.config) })) })); } catch { storageWorks = false; }
  document.getElementById('cart-count').textContent = state.cart.length;
  document.querySelector('.cart-link').setAttribute('aria-label', `Mon panier, ${state.cart.length} article${state.cart.length > 1 ? 's' : ''}`);
}
function announce(message) { document.getElementById('announcement').textContent = message; }
function go(to) { if (route() === to) render(true); else location.hash = to; }
function button(text, action, attrs = '', secondary = false) { return `<button type="button" class="button${secondary ? ' secondary' : ''}" data-action="${action}" ${attrs}>${text}</button>`; }
function link(text, to, secondary = false) { return `<a class="button${secondary ? ' secondary' : ''}" href="#${to}">${text}</a>`; }
function intro(kicker, title, description) { return `<div class="page-intro"><span class="eyebrow">${kicker}</span><h1>${title}</h1><p>${description}</p></div>`; }
function crumb(items) { return `<div class="breadcrumbs"><a href="#catalogue">La collection</a>${items.map(x => `<span aria-hidden="true">/</span><span>${x}</span>`).join('')}</div>`; }
function field(label, key, placeholder = '', type = 'text') { return `<label class="field">${label}<input type="${type}" data-bind="${key}" value="${esc(state.draft[key])}" placeholder="${esc(placeholder)}" maxlength="180"></label>`; }
function textarea(label, key, placeholder) { return `<label class="field">${label} <small>Facultatif</small><textarea data-bind="${key}" rows="3" maxlength="1200" placeholder="${esc(placeholder)}">${esc(state.draft[key])}</textarea></label>`; }
function checkbox(label, key, value, checked) { return `<label class="check"><input type="checkbox" ${value ? `data-list="${key}" value="${esc(value)}"` : `data-bind="${key}"`} ${checked ? 'checked' : ''}>${esc(label)}</label>`; }
function choices(label, key, values) { return `<fieldset><legend>${label}</legend><div class="choices">${values.map(x => `<label class="choice"><input type="radio" name="${key}" data-bind="${key}" value="${esc(x)}" ${state.draft[key] === x ? 'checked' : ''}><span>${esc(x)}</span></label>`).join('')}</div></fieldset>`; }
function select(label, key, values) { return `<label class="field">${label}<select data-bind="${key}">${values.map(x => `<option ${state.draft[key] === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`; }

function shirt() {
  return '<img class="shirt-art" src="assets/chemise-photo.jpg" alt="Photo de référence : chemise écrue sur cintre">';
}

function preview() { const c = state.draft; return `<aside class="preview-panel" aria-label="Aperçu de votre chemise"><span class="eyebrow">Votre pièce, en cours</span>${shirt(c)}<h3>L’Essentielle</h3><div class="preview-tags">${esc(c.fit)} · ${esc(c.collar)}<br>${esc(colorName(c))} · ${esc(c.material)}<br>Manches ${esc(c.sleeves.toLowerCase())}</div><hr><div class="preview-price"><span>Votre chemise</span><span>${eur(PRICE)}</span></div><p>Prix de démonstration. Les options de ce prototype n’ajoutent aucun supplément.</p><p class="small">Visuel fixe de référence. Vos choix sont enregistrés dans le récapitulatif.</p><a class="advisor-inline-link" href="#conseiller">Demander l’avis de ${esc(ASSISTANT.name.toLowerCase())} →</a></aside>`; }
function steps(current) { return `<nav class="steps" aria-label="Étapes de personnalisation">${[['besoins', 'Vos besoins'], ['coupe', 'La coupe'], ['tissu', 'Le tissu'], ['mesures', 'Vos mesures'], ['recap', 'Votre pièce']].map(([to, label], i) => `<a href="#${to}" ${current === to ? 'aria-current="step"' : ''}><span>${i + 1}</span>${label}</a>`).join('')}</nav>`; }
function config(current, kicker, title, description, body, previous, next, nextLabel) {
  return `${steps(current)}<div class="container">${intro(kicker, title, description)}<div class="config-layout"><div class="form-stack">${body}<div class="form-actions">${link('← Retour', previous, true)}${link(`${nextLabel} <span class="arrow" aria-hidden="true">→</span>`, next)}</div></div><div id="live-preview">${preview()}</div></div></div>`;
}
function catalog() {
  const c = { ...fresh(), color: 'Blanc' };
  return `<section class="hero"><div class="hero-copy"><span class="eyebrow">Le vestiaire Adonys</span><h1>Une garde - robe<br><em>à votre mesure.</em></h1><p>Adonys, devenez le vôtre.</p>${link('Découvrir l’Essentielle <span class="arrow" aria-hidden="true">↗</span>', 'produit')}<div class="hero-note">Collection 01 / Le sur-mesure</div></div><div class="hero-art"><img class="campaign-photo" src="assets/banque/ae0b20f60c4e757eb3c02254b237aee5.jpg" alt="Inspiration de silhouette : cardigan bordeaux, chemise blanche et pantalon sable"><div class="art-caption"><span>Éditorial / 01</span><span>Inspiration de style</span></div></div></section>
  <section class="container section-space"><div class="section-heading"><div><span class="eyebrow">La première pièce</span><h2>Un vestiaire qui commence par vous.</h2></div><p>Pour ce prototype, découvrez notre premier modèle de chemise personnalisable.</p></div><div class="collection-grid"><article class="product-card"><a href="#produit" class="product-art" aria-label="Découvrir la chemise Essentielle">${shirt({ ...c, color: 'Bleu clair' })}</a><div class="product-info"><span class="eyebrow">Chemise sur mesure</span><h3>L’Essentielle</h3><p>Une base intemporelle.<br>Une coupe à faire vôtre.</p><div class="swatch-preview" aria-label="Plusieurs couleurs proposées">${COLORS.slice(0, 4).map(x => `<span style="background:${x[1]}"></span>`).join('')}</div><span>${eur(PRICE)} <small>prix fictif</small></span><a class="text-link" href="#produit">Découvrir le modèle →</a></div></article><div class="principles">${[['01', 'Un modèle, votre interprétation.', 'Col, manches, tissu et couleur : composez la chemise qui vous ressemble.'], ['02', 'Vos proportions, sans compromis.', 'Préparez vos mesures, y compris les différences entre le côté gauche et le côté droit.'], ['03', 'Un accompagnement si nécessaire.', 'Les points incertains sont identifiés avant de passer à la fabrication.']].map(([n, title, p]) => `<div class="principle"><span>${n}</span><div><h3>${title}</h3><p>${p}</p></div></div>`).join('')}</div></div></section><section class="style-stories container section-space"><div class="section-heading"><div><span class="eyebrow">Les inspirations de la maison</span><h2>Une allure à faire vôtre.</h2></div><p>Des associations de couleurs et de matières pour imaginer votre vestiaire. Visuels d’inspiration, hors catalogue.</p></div><div class="story-grid"><figure><img loading="lazy" src="assets/banque/2556462e0029f2405a320b053091c358.jpg" alt="Silhouette dans des tons bruns, chemise et cravate sous une veste"><figcaption>01 / Les tons de terre</figcaption></figure><figure><img loading="lazy" src="assets/banque/52ffc1807edcc178cf5148effaf99c4a.jpg" alt="Détail d’une chemise blanche avec un cardigan bordeaux et un pantalon gris"><figcaption>02 / Le bordeaux en signature</figcaption></figure><figure><img loading="lazy" src="assets/banque/f2e9d7932e76c00dbb83b0a0f375dc83.jpg" alt="Silhouette en maille écrue et pantalon brun"><figcaption>03 / Les nuances naturelles</figcaption></figure></div></section><section class="editorial-band"><div><span class="eyebrow">La maison Adonys</span><h2>Le style se fait sien.</h2></div><p>Ce n’est pas à vous de rentrer dans une taille. Choisissez un modèle : nous partons de vos proportions pour lui donner votre allure.</p></section><section class="advisor-cta-banner"><div class="advisor-cta-inner"><div><span class="eyebrow">Salon privé · Maison Adonys</span><h2>Besoin d’un regard de styliste ?</h2><p>Associer un pantalon que vous avez déjà chez vous, choisir une coupe adaptée à vos proportions, comparer lin et coton ou découvrir nos engagements éthiques : échangez librement avec ${esc(ASSISTANT.name.toLowerCase())}.</p></div>${link(`Ouvrir ${esc(ASSISTANT.name.toLowerCase())} <span class="arrow" aria-hidden="true">→</span>`, 'conseiller')}</div></section>`;
}
function product() { return `<div class="container">${crumb(['Chemises', 'L’Essentielle'])}<section class="product-detail"><div class="product-art">${shirt({ ...fresh(), color: 'Blanc' })}<span class="image-label">Photo de référence · modèle à confirmer</span></div><div class="detail-copy"><span class="eyebrow">La première pièce / 01</span><h1>L’Essentielle.</h1><div class="price">${eur(PRICE)} TTC <small>Prix fictif pour le prototype</small></div><p class="description">Une chemise à partir d’un modèle, façonnée selon vos proportions. Vous choisissez les détails ; votre silhouette donne la mesure.</p><div class="detail-tags"><span>Adaptée à vos mesures</span><span>7 couleurs indicatives</span><span>Accompagnement possible</span></div>${button('Personnaliser ma chemise <span class="arrow" aria-hidden="true">→</span>', 'start')}<a class="advisor-inline-link" href="#conseiller">Un doute sur la coupe, la matière ou une association ? Parler à ${esc(ASSISTANT.name.toLowerCase())} →</a><p class="subtle-note">Sans création de compte · options sans supplément dans ce test.</p><details open><summary>Ce que vous pouvez personnaliser</summary><p>Coupe, col, longueur des manches, couleur et matière. Vous pouvez aussi préciser vos priorités de confort et vos difficultés avec les tailles standards.</p></details><details><summary>Mesures, fabrication et livraison</summary><p>Les mesures incertaines doivent être vérifiées avant fabrication. Le délai réel et les conditions commerciales restent à définir. La livraison de démonstration est de ${eur(SHIPPING)} par commande.</p></details><details><summary>À propos de cette version</summary><p>Le catalogue, les prix et les illustrations servent à tester le parcours. Aucune commande réelle n’est enregistrée, aucun paiement n’est effectué.</p></details></div></section></div>`; }
function needsPage() { const c = state.draft; return config('besoins', '01 / Vos besoins', 'On part de vous.', 'Qu’est-ce qui ne vous convient généralement pas dans les chemises que vous essayez ?', `<fieldset><legend>Vos difficultés habituelles <small>Plusieurs choix possibles</small></legend><div class="checks">${NEEDS.map(x => checkbox(x, 'needs', x, c.needs.includes(x))).join('')}</div></fieldset>${textarea('Qu’aimeriez-vous améliorer ?', 'needsNote', 'Ex. : plus d’aisance quand je tends les bras, une manche plus courte…')}<fieldset><legend>Des points à prévoir</legend><div class="form-stack">${checkbox('Différences entre le côté gauche et le côté droit', 'asymmetric', null, c.asymmetric)}${checkbox('Confort en position assise', 'seated', null, c.seated)}${checkbox('Facilité à enfiler ou à fermer la chemise', 'fastening', null, c.fastening)}</div></fieldset><div class="notice">Décrivez ce que vous ressentez. Vous n’avez pas besoin de nommer ou de classer votre morphologie.</div>`, 'produit', 'coupe', 'Choisir ma coupe'); }
function fitPage() { return config('coupe', '02 / Coupe & détails', 'Une allure qui vous ressemble.', 'Ces choix définissent votre intention. Le patron et l’aisance restent à ajuster à vos mesures.', `${choices('Votre préférence de coupe', 'fit', ['Près du corps', 'Droite', 'Ample', 'À définir ensemble'])}${choices('Vous la portez plutôt…', 'wearing', ['Hors du pantalon', 'Rentrée', 'Les deux'])}<div class="form-pair">${select('Col souhaité', 'collar', ['Classique', 'Col officier', 'À définir ensemble'])}${select('Manches', 'sleeves', ['Longues', 'Courtes'])}</div><p class="subtle-note">L’illustration vous aide à vous projeter. Elle ne prédit pas le tombé exact du vêtement.</p>`, 'besoins', 'tissu', 'Choisir mon tissu'); }
function fabricPage() { const c = state.draft; return config('tissu', '03 / Tissu & couleur', 'Le détail fait la différence.', 'Choisissez une couleur, une matière et ce qui compte pour votre confort.', `<fieldset><legend>Votre couleur</legend><div class="swatches">${COLORS.map(([name, hex]) => `<label class="color-option"><input type="radio" name="color" aria-label="${name}" data-bind="color" value="${name}" ${c.color === name ? 'checked' : ''}><span><i style="background:${hex}" aria-hidden="true"></i>${name}</span></label>`).join('')}</div><div class="other-colors">${choices('Ou laissez-vous le choix', 'color', ['Autre couleur', 'À définir avec l’atelier'])}</div><div id="custom-color-field" ${c.color !== 'Autre couleur' ? 'hidden' : ''}>${field('Quelle couleur avez-vous en tête ?', 'customColor', 'Ex. : vert sauge, bordeaux…')}</div></fieldset><fieldset><legend>Votre matière <small>Options indicatives, selon les tissus de l’atelier</small></legend><div class="materials">${MATERIALS.map(([name, desc, texture]) => `<label class="material-option"><input type="radio" name="material" data-bind="material" value="${name}" ${c.material === name ? 'checked' : ''}><span>${texture ? `<i class="texture ${texture}" aria-hidden="true"></i>` : ''}${name}<small>${desc}</small></span></label>`).join('')}</div></fieldset><fieldset><legend>Vos priorités de confort <small>Plusieurs choix possibles</small></legend><div class="checks">${COMFORT.map(x => checkbox(x, 'comfort', x, c.comfort.includes(x))).join('')}</div></fieldset>${textarea('Une précision ou une matière à éviter ?', 'fabricNote', 'Ex. : tissus rêches, étiquettes dans le cou…')}<p class="subtle-note">Teinte, toucher et propriétés à confirmer sur échantillon. Les textures affichées sont schématiques.</p>`, 'coupe', 'mesures', 'Préparer mes mesures'); }

function groupsFor(config) {
  const arms = config.sleeves === 'Courtes' ? [GROUPS[2][1]] : GROUPS[2];
  return [GROUPS[0], GROUPS[1], config.asymmetric ? arms.flatMap(([id, name, guide]) => [['' + id + '-left', name + ' · gauche', guide], ['' + id + '-right', name + ' · droit', guide]]) : arms];
}
function measureValue(c, id) { return c.measures[id] || { value: '', status: 'pending' }; }
function measureStats(c) { const all = groupsFor(c).flat(); const filled = all.filter(([id]) => { const m = measureValue(c, id); return m.status === 'entered' && Number(m.value) > 0; }).length; return { all, filled, missing: all.length - filled }; }
function measureStatus(m) { return m.status === 'entered' && Number(m.value) > 0 ? `${m.value} cm` : m.status === 'check' ? `${m.value ? m.value + ' cm · ' : ''}à vérifier` : m.status === 'unknown' ? 'Aide demandée' : 'À compléter'; }
function measuresPage() {
  const c = state.draft, stats = measureStats(c);
  const rows = groupsFor(c)[measureGroup].map(([id, name, guide]) => {
    const m = measureValue(c, id), [min, max, initial] = MEASURE_RANGES[id.replace(/-(left|right)$/, '')];
    const entered = m.status === 'entered' && Number(m.value) > 0;
    const value = entered ? Number(m.value) : initial;
    return `<div class="measure-row"><div><h3 id="label-${id}">${name}</h3><p id="guide-${id}">${guide}</p></div><div class="measure-control"><div class="measure-direct"><input id="direct-${id}" type="number" min="1" max="350" step="0.1" inputmode="decimal" data-measure-direct="${id}" value="${entered ? esc(m.value) : ''}" placeholder="—" aria-label="${esc(name)} en centimètres" aria-describedby="guide-${id}"><span aria-hidden="true">cm</span></div><input id="measure-${id}" type="range" style="--range-progress:${rangeProgress(value, Math.min(min, value), Math.max(max, value))}%" min="${Math.min(min, value)}" max="${Math.max(max, value)}" step="0.1" data-measure="${id}" value="${value}" aria-valuetext="${entered ? esc(m.value) + ' cm' : 'À compléter'}" aria-labelledby="label-${id}" aria-describedby="guide-${id}"><div class="measure-scale" aria-hidden="true"><span data-measure-min="${id}">${Math.min(min, value)} cm</span><span data-measure-max="${id}">${Math.max(max, value)} cm</span></div></div></div>`;
  }).join('');
  return `${steps('mesures')}<div class="container">${intro('04 / Un repère à la fois', 'Préparons vos mesures.', 'Un mètre souple et, si possible, une personne pour vous aider. Vous pouvez laisser un point en attente.')}<div class="config-layout"><div><div class="measure-progress"><span id="measure-progress-text">${stats.filled} / ${stats.all.length} mesures renseignées</span><span>Groupe ${measureGroup + 1} sur 3</span></div><div class="meter" aria-hidden="true"><span id="measure-meter" style="width:${stats.filled / stats.all.length * 100}%"></span></div><div class="measure-tabs" aria-label="Groupes de mesures">${GROUP_NAMES.map((n, i) => `<button type="button" data-action="measure-group" data-index="${i}" aria-pressed="${i === measureGroup}">${i + 1}. ${n}</button>`).join('')}</div><div class="check-inline">${checkbox('Distinguer le côté gauche et le côté droit', 'asymmetric', null, c.asymmetric)}</div><h2 style="font-size:29px;color:var(--wine)">${GROUP_NAMES[measureGroup]}</h2>${rows}<fieldset class="measurement-consent"><legend>Vos mesures, vos choix</legend>${checkbox('Partager mes mesures avec notre IA pour recevoir des conseils', 'shareMeasurements', null, c.shareMeasurements)}<p>Les valeurs seront transmises lorsque vous envoyez un message au conseiller. Décocher arrête les prochains partages, sans effacer les échanges déjà envoyés.</p>${checkbox('Conserver mes mesures pour plus tard sur ce navigateur uniquement', 'keepMeasurements', null, c.keepMeasurements)}<p>Enregistrement sur ce navigateur uniquement. Décocher supprime la sauvegarde ; sans sauvegarde, les mesures disparaissent au rechargement. Les mesures saisies librement dans le chat sont envoyées avec votre message.</p></fieldset><p class="subtle-note">Centimètres · mesures du corps, sauf longueur souhaitée de chemise.<br>Guide préparatoire à valider avec l’atelier avant une utilisation réelle.</p><div class="form-actions">${button('← Retour', 'measure-back', '', true)}${button(measureGroup < 2 ? 'Groupe suivant →' : 'Vérifier ma chemise →', 'measure-next')}</div></div><aside class="preview-panel"><span class="eyebrow">À votre rythme</span><h3>Une mesure incertaine ?</h3><p>Laissez le champ vide si vous ne connaissez pas encore la mesure. Vous pouvez demander un accompagnement.</p>${button(c.help ? 'Accompagnement souhaité' : 'Me faire accompagner', 'help', '', true)}<p>L’équipe devra confirmer ces points avant fabrication. Aucun rendez-vous n’est réservé ici.</p><hr><p>${c.sleeves === 'Courtes' ? 'Manches courtes : le tour de bras est demandé. La longueur finie sera définie avec l’atelier.' : 'Manches longues : longueur des bras, tours de bras et de poignets.'}</p></aside></div></div>`;
}
function configText(c) { return `${c.fit} · col ${c.collar.toLowerCase()} · manches ${c.sleeves.toLowerCase()}\n${colorName(c)} · ${c.material}\n${c.wearing}`; }
function needsText(c) { return [...c.needs, c.asymmetric && 'Différences gauche / droite', c.seated && 'Confort en position assise', c.fastening && 'Facilité à enfiler ou fermer', c.needsNote].filter(Boolean).join('\n') || 'Aucun besoin particulier renseigné.'; }
function recapPage() { const c = state.draft, stats = measureStats(c); return `${steps('recap')}<div class="container">${intro('05 / Votre pièce', 'Tout est dans les détails.', 'Vérifiez votre configuration avant de l’ajouter au panier.')}<div class="config-layout"><div><section class="summary-section"><div class="summary-heading"><h2>L’Essentielle</h2><a href="#coupe" class="text-link">Modifier la coupe</a></div><p>${esc(configText(c))}</p><a href="#tissu" class="text-link">Modifier couleur et matière</a><p>Confort : ${esc(c.comfort.join(', ') || 'à préciser')}${c.fabricNote ? '\n' + esc(c.fabricNote) : ''}</p></section><section class="summary-section"><div class="summary-heading"><h2>Vos besoins</h2><a class="text-link" href="#besoins">Modifier</a></div><p>${esc(needsText(c))}</p></section><section class="summary-section"><div class="summary-heading"><h2>Vos mesures</h2><a class="text-link" href="#mesures">Revoir</a></div><div class="notice">${stats.missing ? `${stats.missing} mesure(s) à compléter ou à vérifier.` : 'Toutes les mesures sont renseignées, à valider avant fabrication.'} ${c.help ? 'Accompagnement souhaité.' : ''}</div><details><summary>Voir les ${stats.all.length} mesures</summary><table class="measure-summary"><caption class="sr-only">Récapitulatif des mesures</caption><tbody>${stats.all.map(([id, label]) => `<tr><td>${label}</td><td>${esc(measureStatus(measureValue(c, id)))}</td></tr>`).join('')}</tbody></table></details><p>La fabrication ne démarre qu’après vérification des mesures. Vous pouvez continuer cette simulation avec des points en attente.</p>${button('Besoin d’aide pour les mesures', 'help', '', true)}</section><div class="form-actions">${link('← Mes mesures', 'mesures', true)}${button(state.editingId ? 'Enregistrer les modifications' : 'Ajouter au panier →', 'add-cart')}</div></div><aside class="preview-panel">${shirt(c)}<h3>Votre Essentielle</h3><div class="preview-price"><span>Prix TTC</span><span>${eur(PRICE)}</span></div><p>Personnalisation incluse dans cette démonstration. Livraison : ${eur(SHIPPING)} par commande.</p><p>Votre configuration et vos mesures seront conservées ensemble dans le panier.</p></aside></div></div>`; }
function totals(action, label, submit = false) { const total = state.cart.length * PRICE; return `<aside class="totals"><h2>Votre commande</h2><div class="total-row"><span>${state.cart.length} chemise${state.cart.length > 1 ? 's' : ''}</span><span>${eur(total)}</span></div><div class="total-row"><span>Personnalisation</span><span>Incluse</span></div><div class="total-row"><span>Livraison</span><span>${eur(SHIPPING)}</span></div><div class="total-row grand"><span>Total TTC</span><span>${eur(total + SHIPPING)}</span></div>${submit ? `<button type="submit" form="checkout-form" class="button full">${label}</button>` : button(label, action)}<p>Prix fictifs pour le prototype.<br>Aucun débit ni aucune commande réelle.</p></aside>`; }
function cartPage() { if (!state.cart.length) return `<div class="container"><section class="empty-state"><span class="empty-symbol">01</span><h1>Votre première pièce vous attend.</h1><p>Votre panier est vide. Commencez par un modèle,<br>puis faites-le vôtre.</p>${link('Découvrir la collection →', 'catalogue')}</section></div>`; return `<div class="container">${intro('Votre sélection', 'Votre panier.', 'Chaque chemise conserve ses propres options et sa propre fiche de mesures.')}<div class="cart-layout"><div>${state.cart.map(item => `<article class="cart-item"><div class="product-art">${shirt(item.config)}</div><div><div class="cart-item-header"><h2>L’Essentielle</h2><strong>${eur(PRICE)}</strong></div><p>${esc(configText(item.config))}</p><p>${measureStats(item.config).filled} / ${measureStats(item.config).all.length} mesures renseignées · validation avant fabrication</p><div class="cart-actions"><button class="text-link" data-action="edit-cart" data-id="${esc(item.id)}">Modifier ma chemise</button><button class="text-link" data-action="remove-cart" data-id="${esc(item.id)}">Retirer</button></div></div></article>`).join('')}<div style="margin-top:24px">${link('Continuer mes achats', 'catalogue', true)}</div></div>${totals('checkout', 'Passer commande →')}</div></div>`; }
function checkoutField(label, key, autocomplete, type = 'text') { return `<label class="field">${label}<input type="${type}" name="${key}" value="${esc(customerDraft[key] || '')}" autocomplete="${autocomplete}" required maxlength="180" ${key === 'postcode' ? 'pattern="[0-9]{5}" inputmode="numeric" title="Un code postal français à 5 chiffres"' : ''}></label>`; }
function checkoutPage() { if (!state.cart.length) return cartPage(); return `<div class="container">${intro('La dernière étape', 'Bientôt votre évidence.', 'Commande de démonstration, sans compte et sans paiement réel.')}<div class="cart-layout"><form id="checkout-form" class="form-stack"><section class="checkout-section"><div class="checkout-heading"><h2>01. Vos coordonnées</h2><button type="button" class="text-link" data-action="demo-customer">Utiliser des coordonnées fictives</button></div><div class="form-stack">${checkoutField('Adresse e-mail', 'email', 'email', 'email')}<div class="form-pair">${checkoutField('Prénom', 'firstName', 'given-name')}${checkoutField('Nom', 'lastName', 'family-name')}</div></div></section><section class="checkout-section"><h2>02. Votre livraison</h2><div class="form-stack">${checkoutField('Adresse', 'address', 'street-address')}<div class="form-pair">${checkoutField('Code postal', 'postcode', 'postal-code')}${checkoutField('Ville', 'city', 'address-level2')}</div><label class="field">Pays<select name="country" autocomplete="country-name"><option>France</option></select></label><p class="small">Livraison à domicile : ${eur(SHIPPING)}. Délai à confirmer après validation de vos mesures.</p></div></section><section class="checkout-section"><h2>03. Paiement simulé</h2><div class="mock-card"><span>Carte de démonstration</span><span>•••• 4242</span></div><p class="small" style="margin-top:14px">Ne saisissez aucune véritable donnée bancaire. Ce bouton ne déclenche aucun paiement.</p></section><label class="check"><input type="checkbox" name="demoConsent" required ${customerDraft.demoConsent ? 'checked' : ''}>Je comprends qu’il s’agit d’un test : aucune commande réelle ni aucun paiement.</label><div class="notice">Les mesures manquantes ou incertaines seront signalées dans la confirmation. La fabrication reste à valider.</div><a href="#panier" class="text-link">← Retour au panier</a></form>${totals('', `Simuler la commande — ${eur(state.cart.length * PRICE + SHIPPING)}`, true)}</div></div>`; }
function confirmationPage() { if (!order) return `<div class="container"><div class="empty-state"><h1>Aucune commande de test.</h1><p>Parcourez la boutique pour essayer une commande.</p>${link('Retour à la collection', 'catalogue')}</div></div>`; const missing = order.items.reduce((n, x) => n + measureStats(x.config).missing, 0); return `<div class="container section-space"><section class="order-banner"><span class="eyebrow" style="color:var(--sand)">Simulation terminée / ${esc(order.id)}</span><h1>Votre pièce commence ici.</h1><p>Votre commande de test est confirmée. Aucun débit, aucun e-mail et aucune fabrication n’ont été déclenchés.</p></section><div class="order-layout"><div><h2>Votre sélection</h2>${order.items.map(x => `<section class="summary-section"><h3>L’Essentielle — ${eur(PRICE)}</h3><p>${esc(configText(x.config))}</p></section>`).join('')}<section class="summary-section"><h3>Total de démonstration : ${eur(order.total)} TTC</h3><p>Livraison : ${esc(order.customer.firstName)} ${esc(order.customer.lastName)}<br>${esc(order.customer.address)}<br>${esc(order.customer.postcode)} ${esc(order.customer.city)}, France</p></section><div style="margin-top:25px">${link('Retour à la boutique →', 'catalogue')}</div></div><div><h2>La suite, dans le service envisagé.</h2><ol class="order-progress"><li>Commande reçue</li><li>Mesures à vérifier${missing ? ` · ${missing} point(s) en attente` : ''}</li><li>Fabrication après validation</li><li>Expédition de votre chemise</li></ol><div class="notice" style="margin-top:30px">Cette confirmation reste uniquement dans l’onglet courant et disparaît au rechargement. Aucune information n’est envoyée à un atelier.</div></div></div></div>`; }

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
  const c = state.draft, base = fresh(), stats = measureStats(c);
  return c.needs.length > 0 || c.comfort.length > 0 || c.asymmetric || c.seated || c.fastening || c.fit !== base.fit || c.wearing !== base.wearing || c.collar !== base.collar || c.sleeves !== base.sleeves || c.color !== base.color || c.material !== base.material || stats.filled > 0 || state.cart.length > 0;
}
function advisorContext() {
  const c = state.draft, stats = measureStats(c);
  return {
    started: draftHasActivity(),
    fit: c.fit,
    wearing: c.wearing,
    collar: c.collar,
    sleeves: c.sleeves,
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
      reply: 'Chez Adonys, nous préférons la transparence honnête aux promesses irréalistes.\n\nNotre premier levier écologique, c’est **zéro surproduction** : produire à la demande ou sur précommande évite les 20 à 30 % d’invendus de la mode classique, ce qui réduit l’empreinte d’une pièce d’environ **25 % en CO₂ et 29 % en eau** par rapport à la production de masse. Côté origine, plutôt qu’un faux discours « 100 % France à petit prix », nous privilégions des **tissus européens sourcés** et une confection confiée à des ateliers partenaires en **Europe et au Maroc**, en toute clarté.\n\nEnfin, le vêtement le plus durable reste celui que vous portez vraiment pendant des années parce que sa coupe vous va — et côté confidentialité, aucune donnée personnelle ni mensuration chiffrée n’est transmise ni conservée lors de nos échanges.',
      reasoning: '1. Besoin réel : vérifier la crédibilité éthique sans discours marketing creux.\n2. Croisement : modèle zéro stock (ACV −25 % CO₂ / −29 % eau) + transparence origine Europe/Maroc + souveraineté données.\n3. Vigilance : assumer l’impossibilité économique du 100 % France à prix accessible.\n4. Angle : concret, chiffré, sincère.',
      domains: ['Maison Adonys & éthique', 'Matières & haute couture'],
      preview: true
    };
  }
  const activeHint = ctx.started ? ` Je vois d’ailleurs que vous explorez actuellement *L’Essentielle* en **${colorName(state.draft)} (${ctx.material})**, coupe **${ctx.fit}**.` : '';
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
  if (input) input.disabled = advisorState.busy;
  updateAdvisorHaloState();
}
function advisorPage() {
  const c = state.draft, started = draftHasActivity(), p = activePersona();
  const hasChat = advisorState.messages.length > 0 || advisorState.busy;
  const contextBlock = started
    ? `<div class="advisor-context-pill"><strong>L’Essentielle</strong><br>${esc(c.fit)} · ${esc(colorName(c))} · ${esc(c.material)}<br>Col ${esc(c.collar.toLowerCase())} · Manches ${esc(c.sleeves.toLowerCase())}</div><a class="text-link" href="#recap">Voir ma pièce →</a>`
    : `<p>Aucune pièce en cours.</p><a class="text-link" href="#produit">Découvrir L’Essentielle →</a>`;

  return `<section class="advisor-hero"><div class="advisor-hero-inner"><div><span class="eyebrow">Salon privé · Maison Adonys</span><h1>Parlons de votre allure.</h1></div><div class="advisor-status" id="advisor-status-badge">${advisorStatusHtml()}</div></div></section>
  <div class="advisor-stage"><div class="advisor-layout"><section class="advisor-chat" aria-label="Conversation avec ${esc(p.name)}"><div class="advisor-chat-bar" id="advisor-chat-bar" ${hasChat ? '' : 'hidden'}><span class="advisor-bar-spacer" aria-hidden="true"></span><div class="advisor-bar-center"><div class="advisor-bar-figure">${advisorFigureHtml('bar')}</div><strong class="advisor-bar-title">${esc(p.name)}</strong></div><button type="button" class="text-link" data-action="advisor-clear">Nouvel échange</button></div><div class="advisor-messages${hasChat ? '' : ' is-empty'}" id="advisor-messages" aria-live="polite">${advisorMessagesHtml()}</div><div class="advisor-starters" id="advisor-starters" ${hasChat ? 'hidden' : ''}>${ADVISOR_STARTERS.map(q => `<button type="button" class="starter-chip" data-action="advisor-prompt" data-prompt="${esc(q)}">${esc(q)}</button>`).join('')}</div><form id="advisor-form" class="advisor-composer"><label class="sr-only" for="advisor-input">Votre question au conseiller</label><textarea id="advisor-input" name="prompt" rows="2" maxlength="1600" placeholder="Décrivez une pièce, une occasion ou une question de coupe…" ${advisorState.busy ? 'disabled' : ''}></textarea><button type="submit" id="advisor-send" class="button" ${advisorState.busy ? 'disabled' : ''}>Envoyer →</button><div class="advisor-hint"><span>Entrée pour envoyer · Maj+Entrée pour une ligne</span><span>Confidentialité : aucune donnée personnelle conservée</span></div></form></section><aside class="advisor-aside" aria-label="Repères"><div class="aside-card paper aside-persona-card" id="advisor-side-persona" ${hasChat ? '' : 'hidden'}><div class="advisor-side-figure">${advisorFigureHtml('side')}</div><strong class="advisor-side-name">${esc(p.name)}</strong><div class="advisor-side-switch">${advisorPersonaSwitchHtml()}</div></div><div class="aside-card"><span class="eyebrow">Votre pièce</span>${contextBlock}<p class="small aside-note">Style uniquement · aucune mensuration transmise.</p></div><div class="aside-card paper"><span class="eyebrow">Savoir-faire</span><div class="aside-tags"><span>Garde-robe</span><span>Morphologie</span><span>Matières</span><span>Mesures</span><span>Éthique</span></div></div></aside></div></div>`;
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
    announce('Réponse du conseiller reçue.');
  }
}

const pages = { catalogue: catalog, produit: product, besoins: needsPage, coupe: fitPage, tissu: fabricPage, mesures: measuresPage, recap: recapPage, panier: cartPage, commande: checkoutPage, confirmation: confirmationPage, conseiller: advisorPage };
function render(focus = false) {
  const requested = route();
  const current = pages[requested] ? requested : 'catalogue';
  main.innerHTML = (pages[current] || catalog)();
  const advisorCallToAction = main.querySelector('.advisor-cta-inner .button[href="#conseiller"]');
  if (advisorCallToAction?.firstChild) advisorCallToAction.firstChild.textContent = 'Poser une question ';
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
  }
  const maison = main.querySelector('.editorial-band');
  if (maison) {
    const mark = document.createElement('img');
    mark.className = 'editorial-mark';
    mark.src = 'assets/banque/LOGO%20ADONIS%20-%20bordeaux/Logo%20Adonis-24.png';
    mark.alt = '';
    maison.prepend(mark);
  }
  main.querySelector('.collection-grid')?.closest('section')?.setAttribute('id', 'collection');
  main.querySelector('.style-stories')?.setAttribute('id', 'la-maison');
  main.classList.remove('fade-in'); void main.offsetWidth; main.classList.add('fade-in');
  document.title = `adonys — ${{ catalogue: 'Devenez le vôtre.', produit: 'L’Essentielle', besoins: 'Vos besoins', coupe: 'Votre coupe', tissu: 'Tissu & couleur', mesures: 'Vos mesures', recap: 'Votre chemise', panier: 'Votre panier', commande: 'Votre commande', confirmation: 'Confirmation de test', conseiller: ASSISTANT.name }[current] || 'La collection'}`;
  const nav = document.getElementById('nav-catalogue');
  if (['catalogue', 'produit'].includes(current)) nav.setAttribute('aria-current', 'page'); else nav.removeAttribute('aria-current');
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
  save();
  if (focus) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
}
function showModal(html) { document.getElementById('modal-content').innerHTML = html; if (!dialog.open) dialog.showModal(); }
function previewUpdate() { const target = document.getElementById('live-preview'); if (target) target.innerHTML = preview(); }
function updateMeasureCount() { const s = measureStats(state.draft); const text = document.getElementById('measure-progress-text'); if (text) text.textContent = `${s.filled} / ${s.all.length} mesures renseignées`; const meter = document.getElementById('measure-meter'); if (meter) meter.style.width = `${s.filled / s.all.length * 100}%`; }
function updateInput(e) {
  const el = e.target;
  if (el.closest('#checkout-form') && el.name) { customerDraft[el.name] = el.type === 'checkbox' ? el.checked : el.value; return; }
  if (el.dataset.bind) {
    state.draft[el.dataset.bind] = el.type === 'checkbox' ? el.checked : el.value;
    if (el.dataset.bind === 'color') { const field = document.getElementById('custom-color-field'); if (field) field.hidden = el.value !== 'Autre couleur'; }
    if (el.dataset.bind === 'keepMeasurements') {
      if (!el.checked) state.cart.forEach(item => { item.config.keepMeasurements = false; });
      rememberMeasurements();
    }
    save(); previewUpdate();
    if (el.dataset.bind === 'asymmetric' && route() === 'mesures') render(false);
  } else if (el.dataset.list) {
    const list = state.draft[el.dataset.list];
    state.draft[el.dataset.list] = el.checked ? [...new Set([...list, el.value])] : list.filter(x => x !== el.value); save();
  } else if (el.dataset.measure || el.dataset.measureDirect) {
    const id = el.dataset.measure || el.dataset.measureDirect;
    const valid = el.value !== '' && el.validity.valid && Number(el.value) >= 1 && Number(el.value) <= 350;
    const m = { value: valid ? el.value : '', status: valid ? 'entered' : 'pending' };
    state.draft.measures[id] = m;
    const slider = main.querySelector(`[data-measure="${id}"]`);
    const direct = main.querySelector(`[data-measure-direct="${id}"]`);
    if (direct && el.dataset.measure) direct.value = m.value;
    if (slider) {
      const [min, max, initial] = MEASURE_RANGES[id.replace(/-(left|right)$/, '')];
      const value = valid ? Number(m.value) : initial;
      slider.min = Math.min(min, value);
      slider.max = Math.max(max, value);
      slider.value = value;
      slider.style.setProperty('--range-progress', `${rangeProgress(value, slider.min, slider.max)}%`);
      slider.setAttribute('aria-valuetext', valid ? m.value + ' cm' : 'À compléter');
      const lower = main.querySelector(`[data-measure-min="${id}"]`);
      const upper = main.querySelector(`[data-measure-max="${id}"]`);
      if (lower) lower.textContent = slider.min + ' cm';
      if (upper) upper.textContent = slider.max + ' cm';
    }
    if (state.draft.keepMeasurements) rememberMeasurements();
    save(); updateMeasureCount();
  }
}
document.addEventListener('input', updateInput);
// Select controls are handled on change to support native select behavior consistently.
document.addEventListener('change', e => { if (e.target.tagName === 'SELECT') updateInput(e); });
document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]'); if (!el) return;
  const action = el.dataset.action;
  if (action === 'about') showModal('<span class="eyebrow">L’atelier des possibles</span><h2>Bienvenue chez adonys.</h2><p>Ce prototype local permet d’essayer un parcours de boutique de chemises sur mesure, du catalogue à la commande.</p><p>Les prix sont fictifs. Il n’y a ni paiement, ni e-mail, ni envoi de mesures à un serveur. Le panier et la configuration restent dans la session de cet onglet.</p><p>Le logo et les couleurs proviennent de votre charte. Les polices Monea Alegante et Century Gothic sont intégrées au site et chargées localement.</p>');
  if (action === 'close-modal') dialog.close();
  if (action === 'reset') showModal('<h2>Repartir de zéro ?</h2><p>Le panier et la configuration de cet onglet seront effacés.</p><div class="modal-actions">' + button('Effacer la session', 'confirm-reset') + '</div>');
  if (action === 'confirm-reset') { state = { draft: fresh(), cart: [], editingId: null }; order = null; customerDraft = {}; measureGroup = 0; rememberMeasurements(); advisorState.messages = []; advisorState.error = ''; saveAdvisor(); save(); dialog.close(); go('catalogue'); announce('Session effacée.'); }
  if (action === 'advisor-clear') { advisorState.messages = []; advisorState.error = ''; advisorState.speaking = false; saveAdvisor(); refreshAdvisorFeed(); announce('Nouvelle conversation prête.'); }
  if (action === 'advisor-prompt') { sendAdvisorMessage(el.dataset.prompt || ''); }
  if (action === 'advisor-persona') {
    const next = el.dataset.persona === 'femme' ? 'femme' : 'homme';
    if (advisorState.persona !== next) {
      advisorState.persona = next;
      saveAdvisor();
      refreshAdvisorFeed();
      announce(`${activePersona().name} sélectionné.`);
    }
  }
  if (action === 'start') {
    if (state.editingId) { state.draft = fresh(); state.editingId = null; }
    measureGroup = 0; save(); go('besoins');
  }
  if (action === 'measure-group') { measureGroup = Number(el.dataset.index); render(false); const active = main.querySelector(`[data-action="measure-group"][data-index="${measureGroup}"]`); active?.focus({ preventScroll: true }); }
  if (action === 'measure-next' || action === 'measure-back') {
    const invalid = main.querySelector('input[type="number"]:invalid'); if (action === 'measure-next' && invalid) return invalid.reportValidity();
    if (action === 'measure-next') { if (measureGroup < 2) { measureGroup++; render(true); } else go('recap'); }
    else if (measureGroup > 0) { measureGroup--; render(true); } else go('tissu');
  }
  if (action === 'help') { state.draft.help = true; save(); showModal('<span class="eyebrow">Une mesure à la fois</span><h2>Vous pouvez être accompagné.</h2><p>Votre souhait d’accompagnement est ajouté à cette chemise. Complétez ce que vous connaissez et laissez les autres mesures « À vérifier » ou « Je ne sais pas ».</p><p>Dans le service envisagé, l’équipe confirme ces points avant fabrication. Aucun rendez-vous n’est réservé dans ce prototype.</p><p><a class="text-link" href="#conseiller" data-action="close-modal">Poser une question sur les mesures à ' + esc(ASSISTANT.name.toLowerCase()) + ' →</a></p>'); }
  if (action === 'add-cart') {
    const id = state.editingId;
    const item = { id: id || uid(), config: clone(state.draft) };
    const index = state.cart.findIndex(x => x.id === id);
    if (index >= 0) state.cart[index] = item; else state.cart.push(item);
    state.editingId = null; state.draft = fresh(); save(); go('panier'); announce(index >= 0 ? 'Votre chemise a été mise à jour.' : 'Votre chemise a été ajoutée au panier.');
  }
  if (action === 'edit-cart') { const item = state.cart.find(x => x.id === el.dataset.id); if (item) { state.draft = clone(item.config); state.editingId = item.id; save(); go('recap'); } }
  if (action === 'remove-cart') { state.cart = state.cart.filter(x => x.id !== el.dataset.id); if (state.editingId === el.dataset.id) state.editingId = null; save(); render(false); announce('Chemise retirée du panier.'); }
  if (action === 'checkout' && state.cart.length) go('commande');
  if (action === 'demo-customer') { customerDraft = { email: 'camille@example.com', firstName: 'Camille', lastName: 'Exemple', address: '10 rue Exemple', postcode: '49000', city: 'Angers', country: 'France', demoConsent: false }; const form = document.getElementById('checkout-form'); for (const [k, v] of Object.entries(customerDraft)) { if (form.elements[k] && k !== 'demoConsent') form.elements[k].value = v; } announce('Coordonnées fictives remplies.'); }
});
document.addEventListener('keydown', e => {
  if (e.target?.id === 'advisor-input' && e.key === 'Enter' && !e.shiftKey) {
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
  order = { id: 'DEMO-' + Date.now().toString().slice(-6), items: clone(state.cart), customer: data, total: state.cart.length * PRICE + SHIPPING };
  state.cart = []; state.editingId = null; state.draft = fresh(); customerDraft = {}; save(); go('confirmation');
});
dialog.addEventListener('click', e => { if (e.target === dialog) { const r = dialog.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close(); } });
window.addEventListener('hashchange', () => {
  const anchor = location.hash.slice(1);
  if (anchor === 'collection' || anchor === 'la-maison') {
    render(false);
    document.getElementById(anchor)?.scrollIntoView();
  } else render(true);
});
render();
