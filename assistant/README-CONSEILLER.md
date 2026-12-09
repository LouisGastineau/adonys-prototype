# Conseiller Personnel ADONYS — Architecture « Cerveau de Réflexion » (Mistral AI · UE)

## 1. Pourquoi un « Cerveau de Réflexion » au lieu d’un RAG scolaire ?

Un **RAG classique** découpe des PDF en fragments isolés et demande au modèle de recopier les extraits trouvés. Résultat : réponses froides, scolaires et aveugles aux liens entre disciplines.

Notre architecture fonctionne en **4 couches cognitives** :
1. **Mémoire métier holistique (`assistant/knowledge/*.md`)** : 6 modules rédigés comme le savoir intériorisé d’un maître tailleur (morphologies, stylisme & associations, matières & haute couture, mesures/retouches, maison Adonys & éthique, posture cognitive). Le corpus (~40 000 caractères ≈ 10 000 tokens) tient largement dans le contexte de Mistral Small (et profite du *Context Caching* Mistral) : l’IA croise **toutes les disciplines simultanément**. *(Au-delà de 45 000 caractères, le moteur bascule automatiquement en routage cognitif multi-domaines.)*
2. **Contexte vivant de la session boutique (RGPD strict)** : si le client a commencé à configurer *L’Essentielle* (coupe, couleur, matière, difficultés de confort, asymétrie), le conseiller le sait en direct — **sans jamais recevoir ni coordonnées, ni mensurations chiffrées en cm**.
3. **Protocole de réflexion interne en 2 temps (`<reflexion>` → `<reponse>`)** : avant d’écrire au client, Mistral diagnostique silencieusement le besoin réel, croise les disciplines, vérifie les pièges éventuels (*ex. le lin pur demande plus d’aisance*) et choisit un angle conversationnel vivant.
4. **Transparence pédagogique pour le jury** : sous chaque réponse, un discret tiroir *« Voir la réflexion du conseiller »* permet de démontrer en soutenance le raisonnement croisé de l’IA.

---

## 2. Sécurité, RGPD & Souveraineté (points clés pôle Cyber)

- **IA souveraine européenne** : appels vers `https://api.mistral.ai` (Mistral AI, société française).
- **Zéro clé API dans le front-end** : la clé n’est jamais dans `app.js` ni dans GitHub Pages.
- **CORS verrouillé** : le Worker n’accepte que `https://louisgastineau.github.io` (et `localhost` en test).
- **Rate-limiting** : 25 requêtes / 5 min / IP sur le Worker pour protéger le quota gratuit.
- **Minimisation RGPD** : filtrage strict par liste blanche côté serveur (aucun nom, e-mail, adresse ou mensuration chiffrée ne transite vers Mistral ; zéro journalisation des conversations).

---

## 3. Tester en local en 1 minute

1. Créez une clé API **gratuite** (sans carte bancaire) sur [console.mistral.ai](https://console.mistral.ai/) (offre *Experiment / Free*).
2. À la racine du projet `adonys-prototype-main`, copiez `.env.example` en `.env` et collez votre clé :
   ```env
   MISTRAL_API_KEY=votre_cle_mistral
   MISTRAL_MODEL=mistral-small-latest
   ```
   *(Le fichier `.env` est listé dans `.gitignore` : il ne sera jamais commité.)*
3. Lancez le serveur local :
   ```powershell
   npm start
   ```
4. Ouvrez **http://localhost:5173/#conseiller** : le badge passe au vert **« Mistral AI (UE) · Cerveau actif »**.

---

## 4. Déployer le proxy gratuit sur Cloudflare Workers (pour GitHub Pages)

Cloudflare Workers offre **100 000 requêtes / jour gratuitement** (sans carte bancaire) :

1. Créez un compte gratuit sur [dash.cloudflare.com](https://dash.cloudflare.com/).
2. Dans le dossier `cloudflare-worker/`, déployez le Worker :
   ```powershell
   npm run sync-knowledge
   cd cloudflare-worker
   npx wrangler login
   npx wrangler secret put MISTRAL_API_KEY
   npx wrangler deploy
   ```
   *(Collez votre clé Mistral lorsque `wrangler secret put` vous la demande.)*
3. Cloudflare vous renvoie une URL du type :
   `https://adonys-conseiller-mistral.<votre-sous-domaine>.workers.dev`
4. Ouvrez `app.js` (lignes 4 à 10) et collez l’URL dans `ASSISTANT.apiUrl` :
   ```js
   const ASSISTANT = {
     name: 'Votre conseiller', // ← Remplacez par le nom choisi !
     role: 'Stylisme, morphologie, matières & maison Adonys',
     apiUrl: 'https://adonys-conseiller-mistral.<votre-sous-domaine>.workers.dev/chat'
   };
   ```
5. Vérifiez et publiez sur GitHub Pages :
   ```powershell
   npm run check
   npm run build
   git add -A
   git commit -m "Intégration du conseiller personnel Mistral AI"
   git push origin main
   ```

---

## 5. Enrichir la base de connaissances (pôle Data)

1. Modifiez ou ajoutez des fiches Markdown dans `assistant/knowledge/` (ex. `07-pantalons-et-chinos.md`).
2. En local, `server.cjs` recharge automatiquement les fichiers à chaque requête.
3. Avant de redéployer sur Cloudflare Workers, lancez simplement :
   ```powershell
   npm run sync-knowledge
   cd cloudflare-worker
   npx wrangler deploy
   ```
