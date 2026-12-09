# Conseiller Personnel ADONYS — Architecture « Cerveau de Réflexion » (Google Gemini 2.5 Flash)

## 1. Pourquoi un « Cerveau de Réflexion » au lieu d’un RAG scolaire ?

Un **RAG classique** découpe des PDF en fragments isolés et demande au modèle de recopier les extraits trouvés. Résultat : réponses froides, scolaires et aveugles aux liens entre disciplines.

Notre architecture fonctionne en **4 couches cognitives** :
1. **Mémoire métier holistique (`assistant/knowledge/*.md`)** : 6 modules rédigés comme le savoir intériorisé d’un maître tailleur (morphologies, stylisme & associations, matières & haute couture, mesures/retouches, maison Adonys & éthique, posture cognitive). Grâce à la fenêtre d’1 million de tokens de **Gemini 2.5 Flash**, **tout le corpus (~40 600 caractères ≈ 10 000 tokens)** est chargé d’un bloc à chaque tour : l’IA croise toutes les disciplines simultanément.
2. **Contexte vivant de la session boutique (RGPD strict)** : si le client a commencé à configurer *L’Essentielle* (coupe, couleur, matière, difficultés de confort, asymétrie), le conseiller le sait en direct — **sans jamais recevoir ni coordonnées, ni mensurations chiffrées en cm**.
3. **Réflexion native + protocole en 2 temps (`<reflexion>` → `<reponse>`)** : Gemini 2.5 Flash active son budget de réflexion natif (`thinking_budget: 512`) puis structure son diagnostic silencieux avant de rédiger une réponse fluide et vivante.
4. **Transparence pédagogique pour le jury** : sous chaque réponse, un discret tiroir *« Voir la réflexion du conseiller »* permet de démontrer en soutenance le raisonnement croisé de l’IA.

---

## 2. Sécurité & RGPD (points clés pôle Cyber)

- **Zéro clé API dans le front-end** : la clé Gemini n’est jamais dans `app.js` ni dans GitHub Pages.
- **Clé en en-tête sécurisé (`x-goog-api-key`)** : jamais exposée dans une URL.
- **CORS verrouillé** : le Worker n’accepte que `https://louisgastineau.github.io` (et `localhost` en test).
- **Rate-limiting** : 25 requêtes / 5 min / IP sur le Worker pour protéger le quota gratuit.
- **Minimisation RGPD** : filtrage strict par liste blanche côté serveur (aucun nom, e-mail, adresse ou mensuration chiffrée ne transite ; zéro journalisation des conversations).

---

## 3. Tester en local en 1 minute

1. Créez une clé API **gratuite** (sans carte bancaire) sur [aistudio.google.com/apikey](https://aistudio.google.com/apikey) → **Create API Key**.
2. À la racine du projet `adonys-prototype-main`, copiez `.env.example` en `.env` et collez votre clé :
   ```env
   GEMINI_API_KEY=votre_cle_gemini
   GEMINI_MODEL=gemini-2.5-flash
   ```
   *(Le fichier `.env` est listé dans `.gitignore` : il ne sera jamais commité.)*
3. Lancez le serveur local :
   ```powershell
   npm start
   ```
4. Ouvrez **http://localhost:5173/#conseiller** : le badge passe au vert **« Gemini 2.5 Flash · Cerveau actif »**.

---

## 4. Déployer le proxy gratuit sur Cloudflare Workers (pour GitHub Pages)

```powershell
npm run sync-knowledge
cd cloudflare-worker
npx wrangler login
npx wrangler secret put GEMINI_API_KEY
npx wrangler deploy
```

Puis collez l’URL `https://adonys-conseiller-ia.<votre-compte>.workers.dev/chat` dans `ASSISTANT.apiUrl` en haut de `app.js`, vérifiez (`npm run check && npm run build`) et poussez sur `main`.
