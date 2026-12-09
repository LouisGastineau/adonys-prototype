# Conseiller Personnel ADONYS — Architecture « Cerveau de Réflexion » 100 % Souveraine (OVHcloud France + Mistral)

## 1. Souveraineté & Architecture

Le conseiller personnel Adonys repose sur une **IA française hébergée en France** :
- **Fournisseur d’inférence** : **OVHcloud AI Endpoints** (`oai.endpoints.kepler.ai.cloud.ovh.net`, datacenters France / UE, juridiction européenne **hors Cloud Act**).
- **Modèle principal** : **`Mistral-Small-3.2-24B-Instruct-2506`** (Mistral AI sur OVHcloud France).
- **Cascade de résilience 100 % France** : `Mistral-Small-3.2-24B` → `Meta-Llama-3_3-70B-Instruct` → `gemma-4-26b-a4b` (tous hébergés sur OVHcloud France, 0 € sans CB en mode prototype).
- **Proxy léger** : Cloudflare Worker (`https://adonys-conseiller-ia.adonys-mdsu.workers.dev`) assurant CORS strict, rate-limiting par IP et filtrage RGPD par liste blanche.

---

## 2. Pourquoi un « Cerveau de Réflexion » au lieu d’un RAG scolaire ?

1. **Mémoire métier structurée (`assistant/knowledge/*.md`)** : 6 modules rédigés comme le savoir d’un maître tailleur (morphologies, stylisme, matières & haute couture, mesures/retouches, maison Adonys & éthique, posture cognitive).
2. **Routage cognitif multi-domaines** : active automatiquement le socle Adonys + les 2 disciplines les plus pertinentes selon la conversation (~18 000 caractères), pour une réponse rapide et croisée.
3. **Contexte vivant anonyme (RGPD strict)** : seuls les choix de style/confort en cours sont transmis — jamais de nom, e-mail, adresse ni mensuration chiffrée en cm.
4. **Réflexion invisible (`<reflexion>` → `<reponse>`)** : diagnostic silencieux en 3 lignes avant de formuler une réponse courte et naturelle (60 à 110 mots).

---

## 3. Commandes utiles

```powershell
npm start                  # Lancer en local (http://localhost:5173/#conseiller) — marche sans clé API !
npm run sync-knowledge     # Synchroniser assistant/knowledge/*.md vers le Cloudflare Worker
npm run check              # Vérifier la syntaxe JS
npm run build              # Construire dist/ pour GitHub Pages
```

Pour redéployer le Worker après une modification des fiches `assistant/knowledge/*.md` :
```powershell
npm run sync-knowledge
cd cloudflare-worker
npx wrangler deploy
```

*(Pour passer en production sans limite de 2 req/min par modèle : ajouter une clé API OVHcloud via `npx wrangler secret put OVH_API_KEY` — aucun changement de code nécessaire.)*
