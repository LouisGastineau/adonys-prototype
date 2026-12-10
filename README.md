# ADONYS — Boutique locale de démonstration

Prototype sans dépendances : HTML, CSS et JavaScript, avec un serveur local Node.js.

## Démarrer

Dans ce dossier, avec Node.js installé :

```powershell
npm start
```

Puis ouvrir **http://localhost:5173**. Aucun `npm install` n’est nécessaire.
Le serveur écoute uniquement sur l’ordinateur local. Si le port est occupé :

```powershell
$env:PORT = '5174'
npm start
```

## Parcours

Catalogue → fiche produit → besoins → coupe → tissu et couleur → mesures guidées → récapitulatif → panier → livraison et paiement simulé → confirmation.

- Couleurs, matières et préférences de confort sélectionnables.
- Mesures séparées gauche/droite et états « à vérifier / je ne sais pas ».
- Les manches courtes demandent uniquement le tour de bras dans le groupe bras/poignets ; la longueur finie reste à définir avec l’atelier.
- Chaque chemise du panier possède sa propre copie de configuration et de mesures.
- Modification et suppression d’articles, plusieurs chemises dans un panier.
- La configuration et le panier sont conservés dans `sessionStorage` pour cet onglet. Les valeurs des mesures en sont exclues tant que « Conserver mes mesures pour plus tard » reste décoché. Le pied de page permet de tout effacer.
- Les coordonnées de commande ne sont pas conservées en stockage persistant ; la confirmation disparaît au rechargement.
- À la commande, « Utiliser des coordonnées fictives » remplit le formulaire pour le test.

## Éditer

- `styles.css` : couleurs, mise en page, styles responsive. Les tokens sont au début du fichier.
- `app.js` : contenu, options, état de session et logique du parcours.
- `assets/` : logos originaux transparents extraits de la charte fournie. Leur recadrage est fait en CSS sans modifier les sources.
- `server.cjs` : serveur statique local, sans backend métier.

## Charte

Palette : bordeaux `#561C24`, beige `#C7B7A3`, noir `#000000`. Le blanc et des neutres clairs servent de surfaces de lecture.

Le logo fourni écrit **adonys** ; cette orthographe est utilisée dans le prototype.
Les polices de la charte, **Monea Alegante Regular** et **Century Gothic**, ne sont pas incluses. Le CSS les utilise si installées localement, sinon passe à des polices de remplacement. Pour un rendu exact sur tous les postes, ajouter les fichiers webfont autorisés puis les déclarer avec `@font-face`.

La chemise est une illustration SVG de principe, pas une photo de produit ni une simulation fidèle de coupe. Les textures de tissu sont schématiques.

## Limites de démonstration

Prix de la chemise : 120 € ; livraison : 5 € par commande ; options sans supplément. Tous ces prix sont fictifs. Aucun paiement, e-mail, rendez-vous ou ordre de fabrication n’est déclenché. Aucun appel réseau externe n’est nécessaire.

Le guide de mesures et les options doivent être validés avec l’atelier. Le parcours autorise une commande simulée avec des mesures manquantes et l’indique clairement ; la politique réelle de validation et de paiement reste à définir.

## Vérification

```powershell
npm run check
```

Le scénario Playwright dans `tests/boutique.cjs` couvre le parcours, la modification du panier, les mesures asymétriques et l’affichage mobile. Il utilise Playwright uniquement pour la vérification, pas pour exécuter la boutique.

## Référence visuelle et banque d’images (9 décembre 2026)

L’aperçu Figma Make partagé a été consulté en lecture seule. La version locale adapte sa direction : accueil bordeaux, slogan sur deux lignes, navigation avec logo central, ivoire et sable, bande de présentation de la maison. Le parcours de chemise sur mesure est conservé.

Quatre photos du ZIP fourni sont utilisées comme inspirations éditoriales, distinctes de la fiche produit. Les cinq photos et deux vidéos originales sont conservées dans `assets/banque/`. Les vidéos ne sont pas diffusées dans cette version. Les fontes web de la référence ne sont pas embarquées ; le rendu dépend des fontes locales et des substitutions CSS.

Retouches DA : bandeau supérieur retiré, hero sans margin auto et sans largeur maximale. La prévisualisation utilise désormais le fichier fixe `assets/chemise-essentielle.svg` ; les options sont conservées indépendamment de ce visuel.

La preview utilise maintenant une vraie photo de chemise ecrue : `assets/chemise-photo.jpg`, Marina Podrez / Pexels. Source dans `assets/PHOTO-CREDIT.txt`. Elle remplace le SVG dans tous les ecrans et reste indicative.

Apercu agrandi : photo pleine largeur du panneau, cadrage carre CSS, marge photo nulle, padding panneau 14px. Polices prioritaires : Monea Alegante Regular et Century Gothic ; fichiers absents au 9 decembre 2026, integration webfont en attente des fichiers utilisateur. Les substitutions restent actives tant que les fontes ne sont pas disponibles.

## Polices intégrées

Les archives fournies ont été intégrées dans `assets/fonts/` : Monea Alegante Regular et Century Gothic Paneuropean (Regular, SemiBold, Bold, Italic). Les déclarations `@font-face` sont locales et ne dépendent plus des polices installées sur le poste. Les vérifications navigateur contrôlent leur chargement réel.

Le Readme joint à Monea indique une version démo réservée à un usage personnel, sans usage commercial. Il est conservé dans `assets/fonts/monea-readme.txt` ; une licence adaptée sera nécessaire avant la mise en ligne commerciale.

## GitHub Pages — publication automatique

Le workflow `.github/workflows/pages.yml` vérifie le JavaScript, construit `dist/` et publie le site à chaque push sur `main`. Dans Settings > Pages, choisir la source GitHub Actions. Le script `npm run build` ne copie que les fichiers et médias utilisés par le site ; les vidéos, tests et fichiers temporaires ne sont pas publiés. Les chemins relatifs permettent le fonctionnement sous `/adonys-prototype/`.

Après une modification : vérifier le parcours concerné, exécuter `npm run check` et `npm run build`, puis commit et push sur `main`. Vérifier ensuite le succès du workflow et le site public. Le site reste une démonstration sans paiement ni commande réelle.

## Mesures et choix de partage

Les mesures se règlent avec des curseurs (pas de 0,1 cm), utilisables au clavier. Un curseur non manipulé ne compte pas comme une mesure renseignée. Un champ numérique synchronisé permet une saisie directe au dixième de centimètre. Laisser le champ vide permet de garder une mesure en attente.

Deux choix indépendants sont décochés par défaut :
- « Partager mes mesures avec notre IA pour recevoir des conseils » joint les mesures renseignées au prochain message au conseiller. Le choix est réinitialisé au rechargement. Décocher empêche les futurs partages ; les échanges déjà envoyés ne sont pas effacés. Les valeurs librement écrites dans un message restent envoyées avec ce message.
- « Conserver mes mesures pour plus tard » sauvegarde les mesures dans ce navigateur (localStorage) et les restaure à la prochaine visite. Décocher supprime cette sauvegarde et retire les mesures des copies persistées du panier. Sans ce choix, les valeurs restent en mémoire uniquement et disparaissent au rechargement.

Le partage chiffré nécessite aussi de déployer la version modifiée du Worker Cloudflare ; publier uniquement le frontend ne suffit pas.

Vérification ciblée sans dépendances : `node tests/measurements.cjs`.
