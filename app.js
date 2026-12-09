'use strict';

const KEY = 'adonys-local-v1';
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
const GROUP_NAMES = ['Tours du corps', 'Épaules et longueurs', 'Bras et poignets'];
const fresh = () => ({ needs: [], needsNote: '', asymmetric: false, seated: false, fastening: false, fit: 'Droite', wearing: 'Hors du pantalon', collar: 'Classique', sleeves: 'Longues', color: 'Bleu clair', customColor: '', material: 'Coton', comfort: [], fabricNote: '', measures: {}, help: false });
let state = { draft: fresh(), cart: [], editingId: null };
let order = null;
let customerDraft = {};
let measureGroup = 0;
let storageWorks = true;
try {
  const saved = JSON.parse(sessionStorage.getItem(KEY) || 'null');
  if (saved?.version === 1 && Array.isArray(saved.cart)) {
    state = { draft: { ...fresh(), ...saved.draft }, cart: saved.cart.filter(x => x && typeof x.id === 'string' && x.config?.measures), editingId: saved.editingId || null };
    for (const key of ['needs', 'comfort']) if (!Array.isArray(state.draft[key])) state.draft[key] = [];
    if (!state.draft.measures || typeof state.draft.measures !== 'object') state.draft.measures = {};
    if (!state.cart.some(x => x.id === state.editingId)) state.editingId = null;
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
  try { sessionStorage.setItem(KEY, JSON.stringify({ version: 1, ...state })); } catch { storageWorks = false; }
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

function preview() { const c = state.draft; return `<aside class="preview-panel" aria-label="Aperçu de votre chemise"><span class="eyebrow">Votre pièce, en cours</span>${shirt(c)}<h3>L’Essentielle</h3><div class="preview-tags">${esc(c.fit)} · ${esc(c.collar)}<br>${esc(colorName(c))} · ${esc(c.material)}<br>Manches ${esc(c.sleeves.toLowerCase())}</div><hr><div class="preview-price"><span>Votre chemise</span><span>${eur(PRICE)}</span></div><p>Prix de démonstration. Les options de ce prototype n’ajoutent aucun supplément.</p><p class="small">Visuel fixe de référence. Vos choix sont enregistrés dans le récapitulatif.</p></aside>`; }
function steps(current) { return `<nav class="steps" aria-label="Étapes de personnalisation">${[['besoins', 'Vos besoins'], ['coupe', 'La coupe'], ['tissu', 'Le tissu'], ['mesures', 'Vos mesures'], ['recap', 'Votre pièce']].map(([to, label], i) => `<a href="#${to}" ${current === to ? 'aria-current="step"' : ''}><span>${i + 1}</span>${label}</a>`).join('')}</nav>`; }
function config(current, kicker, title, description, body, previous, next, nextLabel) {
  return `${steps(current)}<div class="container">${intro(kicker, title, description)}<div class="config-layout"><div class="form-stack">${body}<div class="form-actions">${link('← Retour', previous, true)}${link(`${nextLabel} <span class="arrow" aria-hidden="true">→</span>`, next)}</div></div><div id="live-preview">${preview()}</div></div></div>`;
}
function catalog() {
  const c = { ...fresh(), color: 'Blanc' };
  return `<section class="hero"><div class="hero-copy"><span class="eyebrow">Le vestiaire Adonys</span><h1>Devenez<br><em>le vôtre.</em></h1><p>Des essentiels aux lignes affirmées. Un vestiaire à faire sien.</p>${link('Découvrir l’Essentielle <span class="arrow" aria-hidden="true">↗</span>', 'produit')}<div class="hero-note">Collection 01 / Le sur-mesure</div></div><div class="hero-art"><img class="campaign-photo" src="assets/banque/ae0b20f60c4e757eb3c02254b237aee5.jpg" alt="Inspiration de silhouette : cardigan bordeaux, chemise blanche et pantalon sable"><div class="art-caption"><span>Éditorial / 01</span><span>Inspiration de style</span></div></div></section>
  <section class="container section-space"><div class="section-heading"><div><span class="eyebrow">La première pièce</span><h2>Un vestiaire qui commence par vous.</h2></div><p>Pour ce prototype, découvrez notre premier modèle de chemise personnalisable.</p></div><div class="collection-grid"><article class="product-card"><a href="#produit" class="product-art" aria-label="Découvrir la chemise Essentielle">${shirt({ ...c, color: 'Bleu clair' })}</a><div class="product-info"><span class="eyebrow">Chemise sur mesure</span><h3>L’Essentielle</h3><p>Une base intemporelle.<br>Une coupe à faire vôtre.</p><div class="swatch-preview" aria-label="Plusieurs couleurs proposées">${COLORS.slice(0, 4).map(x => `<span style="background:${x[1]}"></span>`).join('')}</div><span>${eur(PRICE)} <small>prix fictif</small></span><a class="text-link" href="#produit">Découvrir le modèle →</a></div></article><div class="principles">${[['01', 'Un modèle, votre interprétation.', 'Col, manches, tissu et couleur : composez la chemise qui vous ressemble.'], ['02', 'Vos proportions, sans compromis.', 'Préparez vos mesures, y compris les différences entre le côté gauche et le côté droit.'], ['03', 'Un accompagnement si nécessaire.', 'Les points incertains sont identifiés avant de passer à la fabrication.']].map(([n, title, p]) => `<div class="principle"><span>${n}</span><div><h3>${title}</h3><p>${p}</p></div></div>`).join('')}</div></div></section><section class="style-stories container section-space"><div class="section-heading"><div><span class="eyebrow">Les inspirations de la maison</span><h2>Une allure à faire vôtre.</h2></div><p>Des associations de couleurs et de matières pour imaginer votre vestiaire. Visuels d’inspiration, hors catalogue.</p></div><div class="story-grid"><figure><img loading="lazy" src="assets/banque/2556462e0029f2405a320b053091c358.jpg" alt="Silhouette dans des tons bruns, chemise et cravate sous une veste"><figcaption>01 / Les tons de terre</figcaption></figure><figure><img loading="lazy" src="assets/banque/52ffc1807edcc178cf5148effaf99c4a.jpg" alt="Détail d’une chemise blanche avec un cardigan bordeaux et un pantalon gris"><figcaption>02 / Le bordeaux en signature</figcaption></figure><figure><img loading="lazy" src="assets/banque/f2e9d7932e76c00dbb83b0a0f375dc83.jpg" alt="Silhouette en maille écrue et pantalon brun"><figcaption>03 / Les nuances naturelles</figcaption></figure></div></section><section class="editorial-band"><div><span class="eyebrow">La maison Adonys</span><h2>Le style se fait sien.</h2></div><p>Ce n’est pas à vous de rentrer dans une taille. Choisissez un modèle : nous partons de vos proportions pour lui donner votre allure.</p></section>`;
}
function product() { return `<div class="container">${crumb(['Chemises', 'L’Essentielle'])}<section class="product-detail"><div class="product-art">${shirt({ ...fresh(), color: 'Blanc' })}<span class="image-label">Photo de référence · modèle à confirmer</span></div><div class="detail-copy"><span class="eyebrow">La première pièce / 01</span><h1>L’Essentielle.</h1><div class="price">${eur(PRICE)} TTC <small>Prix fictif pour le prototype</small></div><p class="description">Une chemise à partir d’un modèle, façonnée selon vos proportions. Vous choisissez les détails ; votre silhouette donne la mesure.</p><div class="detail-tags"><span>Adaptée à vos mesures</span><span>7 couleurs indicatives</span><span>Accompagnement possible</span></div>${button('Personnaliser ma chemise <span class="arrow" aria-hidden="true">→</span>', 'start')}<p class="subtle-note">Sans création de compte · options sans supplément dans ce test.</p><details open><summary>Ce que vous pouvez personnaliser</summary><p>Coupe, col, longueur des manches, couleur et matière. Vous pouvez aussi préciser vos priorités de confort et vos difficultés avec les tailles standards.</p></details><details><summary>Mesures, fabrication et livraison</summary><p>Les mesures incertaines doivent être vérifiées avant fabrication. Le délai réel et les conditions commerciales restent à définir. La livraison de démonstration est de ${eur(SHIPPING)} par commande.</p></details><details><summary>À propos de cette version</summary><p>Le catalogue, les prix et les illustrations servent à tester le parcours. Aucune commande réelle n’est enregistrée, aucun paiement n’est effectué.</p></details></div></section></div>`; }
function needsPage() { const c = state.draft; return config('besoins', '01 / Vos besoins', 'On part de vous.', 'Qu’est-ce qui ne vous convient généralement pas dans les chemises que vous essayez ?', `<fieldset><legend>Vos difficultés habituelles <small>Plusieurs choix possibles</small></legend><div class="checks">${NEEDS.map(x => checkbox(x, 'needs', x, c.needs.includes(x))).join('')}</div></fieldset>${textarea('Qu’aimeriez-vous améliorer ?', 'needsNote', 'Ex. : plus d’aisance quand je tends les bras, une manche plus courte…')}<fieldset><legend>Des points à prévoir</legend><div class="form-stack">${checkbox('Différences entre le côté gauche et le côté droit', 'asymmetric', null, c.asymmetric)}${checkbox('Confort en position assise', 'seated', null, c.seated)}${checkbox('Facilité à enfiler ou à fermer la chemise', 'fastening', null, c.fastening)}</div></fieldset><div class="notice">Décrivez ce que vous ressentez. Vous n’avez pas besoin de nommer ou de classer votre morphologie.</div>`, 'produit', 'coupe', 'Choisir ma coupe'); }
function fitPage() { return config('coupe', '02 / Coupe & détails', 'Une allure qui vous ressemble.', 'Ces choix définissent votre intention. Le patron et l’aisance restent à ajuster à vos mesures.', `${choices('Votre préférence de coupe', 'fit', ['Près du corps', 'Droite', 'Ample', 'À définir ensemble'])}${choices('Vous la portez plutôt…', 'wearing', ['Hors du pantalon', 'Rentrée', 'Les deux'])}<div class="form-pair">${select('Col souhaité', 'collar', ['Classique', 'Col officier', 'À définir ensemble'])}${select('Manches', 'sleeves', ['Longues', 'Courtes'])}</div><p class="subtle-note">L’illustration vous aide à vous projeter. Elle ne prédit pas le tombé exact du vêtement.</p>`, 'besoins', 'tissu', 'Choisir mon tissu'); }
function fabricPage() { const c = state.draft; return config('tissu', '03 / Tissu & couleur', 'Le détail fait la différence.', 'Choisissez une couleur, une matière et ce qui compte pour votre confort.', `<fieldset><legend>Votre couleur</legend><div class="swatches">${COLORS.map(([name, hex]) => `<label class="color-option"><input type="radio" name="color" aria-label="${name}" data-bind="color" value="${name}" ${c.color === name ? 'checked' : ''}><span><i style="background:${hex}" aria-hidden="true"></i>${name}</span></label>`).join('')}</div><div class="other-colors">${choices('Ou laissez-vous le choix', 'color', ['Autre couleur', 'À définir avec l’atelier'])}</div><div id="custom-color-field" ${c.color !== 'Autre couleur' ? 'hidden' : ''}>${field('Quelle couleur avez-vous en tête ?', 'customColor', 'Ex. : vert sauge, bordeaux…')}</div></fieldset><fieldset><legend>Votre matière <small>Options indicatives, selon les tissus de l’atelier</small></legend><div class="materials">${MATERIALS.map(([name, desc, texture]) => `<label class="material-option"><input type="radio" name="material" data-bind="material" value="${name}" ${c.material === name ? 'checked' : ''}><span>${texture ? `<i class="texture ${texture}" aria-hidden="true"></i>` : ''}${name}<small>${desc}</small></span></label>`).join('')}</div></fieldset><fieldset><legend>Vos priorités de confort <small>Plusieurs choix possibles</small></legend><div class="checks">${COMFORT.map(x => checkbox(x, 'comfort', x, c.comfort.includes(x))).join('')}</div></fieldset>${textarea('Une précision ou une matière à éviter ?', 'fabricNote', 'Ex. : tissus rêches, étiquettes dans le cou…')}<p class="subtle-note">Teinte, toucher et propriétés à confirmer sur échantillon. Les textures affichées sont schématiques.</p>`, 'coupe', 'mesures', 'Préparer mes mesures'); }

function groupsFor(config) {
  const arms = config.sleeves === 'Courtes' ? [GROUPS[2][1]] : GROUPS[2];
  return [GROUPS[0], GROUPS[1], config.asymmetric ? arms.flatMap(([id, name, guide]) => [['' + id + '-left', name + ' · gauche', guide], ['' + id + '-right', name + ' · droit', guide]]) : arms];
}
function measureValue(c, id) { return c.measures[id] || { value: '', status: 'pending' }; }
function measureStats(c) { const all = groupsFor(c).flat(); const filled = all.filter(([id]) => { const m = measureValue(c, id); return m.status === 'entered' && Number(m.value) > 0; }).length; return { all, filled, missing: all.length - filled }; }
function measureStatus(m) { return m.status === 'entered' && Number(m.value) > 0 ? `${m.value} cm · à valider` : m.status === 'check' ? `${m.value ? m.value + ' cm · ' : ''}à vérifier` : m.status === 'unknown' ? 'Aide demandée' : 'À compléter'; }
function measuresPage() {
  const c = state.draft, stats = measureStats(c);
  const rows = groupsFor(c)[measureGroup].map(([id, name, guide]) => { const m = measureValue(c, id); return `<div class="measure-row"><div><h3 id="label-${id}">${name}</h3><p id="guide-${id}">${guide}</p></div><div class="measure-control"><input type="number" min="1" max="350" step="0.1" inputmode="decimal" data-measure="${id}" value="${esc(m.value)}" placeholder="En cm" aria-labelledby="label-${id}" aria-describedby="guide-${id}" ${['unknown', 'check'].includes(m.status) ? 'disabled' : ''}><select data-measure-status="${id}" aria-label="État : ${name}">${[['pending', 'À renseigner'], ['entered', 'Mesure saisie'], ['check', 'À vérifier'], ['unknown', 'Je ne sais pas']].map(([v, label]) => `<option value="${v}" ${v === m.status ? 'selected' : ''}>${label}</option>`).join('')}</select></div></div>`; }).join('');
  return `${steps('mesures')}<div class="container">${intro('04 / Un repère à la fois', 'Préparons vos mesures.', 'Un mètre souple et, si possible, une personne pour vous aider. Vous pouvez laisser un point en attente.')}<div class="config-layout"><div><div class="measure-progress"><span id="measure-progress-text">${stats.filled} / ${stats.all.length} mesures renseignées</span><span>Groupe ${measureGroup + 1} sur 3</span></div><div class="meter" aria-hidden="true"><span id="measure-meter" style="width:${stats.filled / stats.all.length * 100}%"></span></div><div class="measure-tabs" aria-label="Groupes de mesures">${GROUP_NAMES.map((n, i) => `<button type="button" data-action="measure-group" data-index="${i}" aria-pressed="${i === measureGroup}">${i + 1}. ${n}</button>`).join('')}</div><div class="check-inline">${checkbox('Distinguer le côté gauche et le côté droit', 'asymmetric', null, c.asymmetric)}</div><h2 style="font-size:29px;color:var(--wine)">${GROUP_NAMES[measureGroup]}</h2>${rows}<p class="subtle-note">Centimètres · mesures du corps, sauf longueur souhaitée de chemise.<br>Guide préparatoire à valider avec l’atelier avant une utilisation réelle.</p><div class="form-actions">${button('← Retour', 'measure-back', '', true)}${button(measureGroup < 2 ? 'Groupe suivant →' : 'Vérifier ma chemise →', 'measure-next')}</div></div><aside class="preview-panel"><span class="eyebrow">À votre rythme</span><h3>Une mesure incertaine ?</h3><p>Ne renseignez pas une valeur au hasard. Marquez-la « À vérifier » ou « Je ne sais pas ».</p>${button(c.help ? 'Accompagnement souhaité' : 'Me faire accompagner', 'help', '', true)}<p>L’équipe devra confirmer ces points avant fabrication. Aucun rendez-vous n’est réservé ici.</p><hr><p>${c.sleeves === 'Courtes' ? 'Manches courtes : le tour de bras est demandé. La longueur finie sera définie avec l’atelier.' : 'Manches longues : longueur des bras, tours de bras et de poignets.'}</p></aside></div></div>`;
}
function configText(c) { return `${c.fit} · col ${c.collar.toLowerCase()} · manches ${c.sleeves.toLowerCase()}\n${colorName(c)} · ${c.material}\n${c.wearing}`; }
function needsText(c) { return [...c.needs, c.asymmetric && 'Différences gauche / droite', c.seated && 'Confort en position assise', c.fastening && 'Facilité à enfiler ou fermer', c.needsNote].filter(Boolean).join('\n') || 'Aucun besoin particulier renseigné.'; }
function recapPage() { const c = state.draft, stats = measureStats(c); return `${steps('recap')}<div class="container">${intro('05 / Votre pièce', 'Tout est dans les détails.', 'Vérifiez votre configuration avant de l’ajouter au panier.')}<div class="config-layout"><div><section class="summary-section"><div class="summary-heading"><h2>L’Essentielle</h2><a href="#coupe" class="text-link">Modifier la coupe</a></div><p>${esc(configText(c))}</p><a href="#tissu" class="text-link">Modifier couleur et matière</a><p>Confort : ${esc(c.comfort.join(', ') || 'à préciser')}${c.fabricNote ? '\n' + esc(c.fabricNote) : ''}</p></section><section class="summary-section"><div class="summary-heading"><h2>Vos besoins</h2><a class="text-link" href="#besoins">Modifier</a></div><p>${esc(needsText(c))}</p></section><section class="summary-section"><div class="summary-heading"><h2>Vos mesures</h2><a class="text-link" href="#mesures">Revoir</a></div><div class="notice">${stats.missing ? `${stats.missing} mesure(s) à compléter ou à vérifier.` : 'Toutes les mesures sont renseignées, à valider avant fabrication.'} ${c.help ? 'Accompagnement souhaité.' : ''}</div><details><summary>Voir les ${stats.all.length} mesures</summary><table class="measure-summary"><caption class="sr-only">Récapitulatif des mesures</caption><tbody>${stats.all.map(([id, label]) => `<tr><td>${label}</td><td>${esc(measureStatus(measureValue(c, id)))}</td></tr>`).join('')}</tbody></table></details><p>La fabrication ne démarre qu’après vérification des mesures. Vous pouvez continuer cette simulation avec des points en attente.</p>${button('Besoin d’aide pour les mesures', 'help', '', true)}</section><div class="form-actions">${link('← Mes mesures', 'mesures', true)}${button(state.editingId ? 'Enregistrer les modifications' : 'Ajouter au panier →', 'add-cart')}</div></div><aside class="preview-panel">${shirt(c)}<h3>Votre Essentielle</h3><div class="preview-price"><span>Prix TTC</span><span>${eur(PRICE)}</span></div><p>Personnalisation incluse dans cette démonstration. Livraison : ${eur(SHIPPING)} par commande.</p><p>Votre configuration et vos mesures seront conservées ensemble dans le panier.</p></aside></div></div>`; }
function totals(action, label, submit = false) { const total = state.cart.length * PRICE; return `<aside class="totals"><h2>Votre commande</h2><div class="total-row"><span>${state.cart.length} chemise${state.cart.length > 1 ? 's' : ''}</span><span>${eur(total)}</span></div><div class="total-row"><span>Personnalisation</span><span>Incluse</span></div><div class="total-row"><span>Livraison</span><span>${eur(SHIPPING)}</span></div><div class="total-row grand"><span>Total TTC</span><span>${eur(total + SHIPPING)}</span></div>${submit ? `<button type="submit" form="checkout-form" class="button full">${label}</button>` : button(label, action)}<p>Prix fictifs pour le prototype.<br>Aucun débit ni aucune commande réelle.</p></aside>`; }
function cartPage() { if (!state.cart.length) return `<div class="container"><section class="empty-state"><span class="empty-symbol">01</span><h1>Votre première pièce vous attend.</h1><p>Votre panier est vide. Commencez par un modèle,<br>puis faites-le vôtre.</p>${link('Découvrir la collection →', 'catalogue')}</section></div>`; return `<div class="container">${intro('Votre sélection', 'Votre panier.', 'Chaque chemise conserve ses propres options et sa propre fiche de mesures.')}<div class="cart-layout"><div>${state.cart.map(item => `<article class="cart-item"><div class="product-art">${shirt(item.config)}</div><div><div class="cart-item-header"><h2>L’Essentielle</h2><strong>${eur(PRICE)}</strong></div><p>${esc(configText(item.config))}</p><p>${measureStats(item.config).filled} / ${measureStats(item.config).all.length} mesures renseignées · validation avant fabrication</p><div class="cart-actions"><button class="text-link" data-action="edit-cart" data-id="${esc(item.id)}">Modifier ma chemise</button><button class="text-link" data-action="remove-cart" data-id="${esc(item.id)}">Retirer</button></div></div></article>`).join('')}<div style="margin-top:24px">${link('Continuer mes achats', 'catalogue', true)}</div></div>${totals('checkout', 'Passer commande →')}</div></div>`; }
function checkoutField(label, key, autocomplete, type = 'text') { return `<label class="field">${label}<input type="${type}" name="${key}" value="${esc(customerDraft[key] || '')}" autocomplete="${autocomplete}" required maxlength="180" ${key === 'postcode' ? 'pattern="[0-9]{5}" inputmode="numeric" title="Un code postal français à 5 chiffres"' : ''}></label>`; }
function checkoutPage() { if (!state.cart.length) return cartPage(); return `<div class="container">${intro('La dernière étape', 'Bientôt votre évidence.', 'Commande de démonstration, sans compte et sans paiement réel.')}<div class="cart-layout"><form id="checkout-form" class="form-stack"><section class="checkout-section"><div class="checkout-heading"><h2>01. Vos coordonnées</h2><button type="button" class="text-link" data-action="demo-customer">Utiliser des coordonnées fictives</button></div><div class="form-stack">${checkoutField('Adresse e-mail', 'email', 'email', 'email')}<div class="form-pair">${checkoutField('Prénom', 'firstName', 'given-name')}${checkoutField('Nom', 'lastName', 'family-name')}</div></div></section><section class="checkout-section"><h2>02. Votre livraison</h2><div class="form-stack">${checkoutField('Adresse', 'address', 'street-address')}<div class="form-pair">${checkoutField('Code postal', 'postcode', 'postal-code')}${checkoutField('Ville', 'city', 'address-level2')}</div><label class="field">Pays<select name="country" autocomplete="country-name"><option>France</option></select></label><p class="small">Livraison à domicile : ${eur(SHIPPING)}. Délai à confirmer après validation de vos mesures.</p></div></section><section class="checkout-section"><h2>03. Paiement simulé</h2><div class="mock-card"><span>Carte de démonstration</span><span>•••• 4242</span></div><p class="small" style="margin-top:14px">Ne saisissez aucune véritable donnée bancaire. Ce bouton ne déclenche aucun paiement.</p></section><label class="check"><input type="checkbox" name="demoConsent" required ${customerDraft.demoConsent ? 'checked' : ''}>Je comprends qu’il s’agit d’un test : aucune commande réelle ni aucun paiement.</label><div class="notice">Les mesures manquantes ou incertaines seront signalées dans la confirmation. La fabrication reste à valider.</div><a href="#panier" class="text-link">← Retour au panier</a></form>${totals('', `Simuler la commande — ${eur(state.cart.length * PRICE + SHIPPING)}`, true)}</div></div>`; }
function confirmationPage() { if (!order) return `<div class="container"><div class="empty-state"><h1>Aucune commande de test.</h1><p>Parcourez la boutique pour essayer une commande.</p>${link('Retour à la collection', 'catalogue')}</div></div>`; const missing = order.items.reduce((n, x) => n + measureStats(x.config).missing, 0); return `<div class="container section-space"><section class="order-banner"><span class="eyebrow" style="color:var(--sand)">Simulation terminée / ${esc(order.id)}</span><h1>Votre pièce commence ici.</h1><p>Votre commande de test est confirmée. Aucun débit, aucun e-mail et aucune fabrication n’ont été déclenchés.</p></section><div class="order-layout"><div><h2>Votre sélection</h2>${order.items.map(x => `<section class="summary-section"><h3>L’Essentielle — ${eur(PRICE)}</h3><p>${esc(configText(x.config))}</p></section>`).join('')}<section class="summary-section"><h3>Total de démonstration : ${eur(order.total)} TTC</h3><p>Livraison : ${esc(order.customer.firstName)} ${esc(order.customer.lastName)}<br>${esc(order.customer.address)}<br>${esc(order.customer.postcode)} ${esc(order.customer.city)}, France</p></section><div style="margin-top:25px">${link('Retour à la boutique →', 'catalogue')}</div></div><div><h2>La suite, dans le service envisagé.</h2><ol class="order-progress"><li>Commande reçue</li><li>Mesures à vérifier${missing ? ` · ${missing} point(s) en attente` : ''}</li><li>Fabrication après validation</li><li>Expédition de votre chemise</li></ol><div class="notice" style="margin-top:30px">Cette confirmation reste uniquement dans l’onglet courant et disparaît au rechargement. Aucune information n’est envoyée à un atelier.</div></div></div></div>`; }

const pages = { catalogue: catalog, produit: product, besoins: needsPage, coupe: fitPage, tissu: fabricPage, mesures: measuresPage, recap: recapPage, panier: cartPage, commande: checkoutPage, confirmation: confirmationPage };
function render(focus = false) {
  const requested = route();
  const current = pages[requested] ? requested : 'catalogue';
  main.innerHTML = (pages[current] || catalog)();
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
  document.title = `adonys — ${{ catalogue: 'Devenez le vôtre.', produit: 'L’Essentielle', besoins: 'Vos besoins', coupe: 'Votre coupe', tissu: 'Tissu & couleur', mesures: 'Vos mesures', recap: 'Votre chemise', panier: 'Votre panier', commande: 'Votre commande', confirmation: 'Confirmation de test' }[current] || 'La collection'}`;
  const nav = document.getElementById('nav-catalogue');
  if (['catalogue', 'produit'].includes(current)) nav.setAttribute('aria-current', 'page'); else nav.removeAttribute('aria-current');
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
    save(); previewUpdate();
    if (el.dataset.bind === 'asymmetric' && route() === 'mesures') render(false);
  } else if (el.dataset.list) {
    const list = state.draft[el.dataset.list];
    state.draft[el.dataset.list] = el.checked ? [...new Set([...list, el.value])] : list.filter(x => x !== el.value); save();
  } else if (el.dataset.measure) {
    const id = el.dataset.measure;
    const valid = el.value !== '' && el.validity.valid && Number(el.value) > 0;
    const m = { value: el.value, status: valid ? 'entered' : 'pending' };
    state.draft.measures[id] = m;
    const sel = main.querySelector(`[data-measure-status="${id}"]`); if (sel) sel.value = m.status;
    save(); updateMeasureCount();
  } else if (el.dataset.measureStatus) {
    const id = el.dataset.measureStatus, m = measureValue(state.draft, id);
    m.status = el.value;
    if (m.status === 'entered' && !(Number(m.value) >= 1 && Number(m.value) <= 350)) { m.status = 'pending'; el.value = m.status; }
    state.draft.measures[id] = m;
    const input = main.querySelector(`[data-measure="${id}"]`); if (input) input.disabled = ['unknown', 'check'].includes(m.status);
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
  if (action === 'confirm-reset') { state = { draft: fresh(), cart: [], editingId: null }; order = null; customerDraft = {}; measureGroup = 0; save(); dialog.close(); go('catalogue'); announce('Session effacée.'); }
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
  if (action === 'help') { state.draft.help = true; save(); showModal('<span class="eyebrow">Une mesure à la fois</span><h2>Vous pouvez être accompagné.</h2><p>Votre souhait d’accompagnement est ajouté à cette chemise. Complétez ce que vous connaissez et laissez les autres mesures « À vérifier » ou « Je ne sais pas ».</p><p>Dans le service envisagé, l’équipe confirme ces points avant fabrication. Aucun rendez-vous n’est réservé dans ce prototype.</p>'); }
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
document.addEventListener('submit', e => {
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
