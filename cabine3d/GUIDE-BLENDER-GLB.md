# Guide Option A — Créer et intégrer le modèle 3D réaliste (`.glb` + Morph Targets)

Ce guide explique comment passer du mannequin paramétrique de secours à un **vrai modèle 3D sculpté haute définition** (mannequin sans visage + polo maille + chino avec vrais plis textiles), 100 % compatible avec **GitHub Pages** et piloté en direct par les mensurations du client.

---

## 1. Outils recommandés (gratuits ou essai gratuit)

1. **Blender** (gratuit, open-source) + l’extension gratuite **MPFB2 / MakeHuman** (génère en 2 minutes un corps humain anatomique réaliste aux proportions exactes, sans traits du visage si l’on applique un matériau mat lisse et lisse légèrement le visage en mode *Sculpt*).
2. **Pour les 2 vêtements** (il ne faut créer que **2 patrons 3D** pour couvrir vos **6 pièces / 15 combinaisons** !) :
   - **Voie rapide 100 % gratuite (Blender)** : dupliquer les faces du torse/bras pour le **polo maille** et des jambes/bassin pour le **chino**, ajouter un modificateur *Solidify* + *Cloth Simulation* (10 frames de gravité) pour obtenir des plis naturels aux coudes, aisselles, taille et chevilles.
   - **Voie haute couture (CLO3D ou Marvelous Designer — essai gratuit 14–30 j)** : drapé physique ultra-réaliste du polo maille (col tricoté, patte 3 boutons, bords-côtes) et du chino (pinces, poches biais, cassé sur chaussure), puis export en `.obj`/`.fbx` vers Blender pour regrouper les maillages et créer les *Shape Keys*.

---

## 2. Convention de nommage des maillages (Objets Blender)

Le chargeur `cabine3d/studio.js` reconnaît automatiquement vos objets par leur nom (insensible à la casse) :

| Nom d’objet recommandé | Rôle dans la Cabine 3D |
|---|---|
| `mannequin` | Corps complet du mannequin d’atelier sans visage (base **1,78 m**, debout pieds posés sur `Z = 0` dans Blender) |
| `top_polo` | Le **polo maille manches longues** — recoloré automatiquement en **Noir**, **Bordeaux** ou **Écru** *(laisser sans image couleur figée si vous voulez le recolorage auto, ou gardez une Normal Map de maille !)* |
| `bottom_chino` | Le **pantalon chino** — recoloré automatiquement en **Noir**, **Écru** ou **Bleu marine** |
| `shoes` *(optionnel)* | Chaussures / mocassins affichés automatiquement quand le bas est actif |
| `shorts` *(optionnel)* | Short d’atelier discret affiché uniquement en mode **Haut seul** |

> **Variantes séparées (optionnel)** : si vous préférez 6 maillages distincts avec chacun sa texture dédiée (ex. pinces marquées uniquement sur l’écru), nommez-les :
> `top_polo_noir`, `top_polo_bordeaux`, `top_polo_ecru`, `bottom_chino_noir`, `bottom_chino_ecru`, `bottom_chino_marine`. Le moteur basculera leur visibilité automatiquement !

---

## 3. Shape Keys (Morph Targets) pilotées par les mensurations

Créez votre modèle de base sur les cotes neutres (**stature 178 cm**, épaules 45 cm, poitrine 98 cm, taille 84 cm, ventre 88 cm, bassin 98 cm, bras 63 cm, entrejambe 81 cm, cuisse 57 cm).

Ajoutez ensuite tout ou partie de ces **Shape Keys** *(identiques sur `mannequin`, `top_polo` et `bottom_chino` pour que les vêtements suivent le corps sans jamais traverser la peau)* :

| Nom exact de la Shape Key | Valeur `1.0` correspond à… |
|---|---|
| `stature_tall` / `stature_short` | +24 cm (202 cm) / −24 cm (154 cm) |
| `shoulders_wide` / `shoulders_narrow` | Épaules 56 cm / Épaules 36 cm |
| `neck_wide` | Tour de cou 49 cm |
| `chest_large` / `chest_slim` | Poitrine 132 cm / Poitrine 78 cm |
| `waist_large` / `waist_slim` | Taille 122 cm / Taille 66 cm |
| `abdomen_large` | Tour de ventre 130 cm |
| `hips_large` / `hips_slim` | Bassin 132 cm / Bassin 82 cm |
| `arms_long` / `arms_short` | Bras 75 cm / Bras 51 cm |
| `arm_left_long` / `arm_right_long` | Asymétrie gauche / droite (+12 cm) |
| `biceps_large` | Tour de bras 48 cm |
| `thighs_large` | Tour de cuisse 77 cm |
| `inseam_long` / `inseam_short` | Entrejambe 96 cm / 66 cm |
| `fit_slim` / `fit_ample` | Coupe du haut : Ajustée / Ample |
| `pants_slim` / `pants_ample` | Coupe du bas : Ajustée / Ample |

> **Astuce démarrage rapide** : même si vous ne sculptez au début que les 5 Shape Keys principales (`shoulders_wide`, `chest_large`, `waist_large`, `abdomen_large`, `hips_large`), le site adapte déjà automatiquement la stature et toutes les autres cotes !

---

## 4. Paramètres d’export Blender → `.glb`

Dans Blender : **File → Export → glTF 2.0 (.glb/.gltf)** :
- **Format** : `glTF Binary (.glb)`
- **Include** : cocher *Selected Objects* (si besoin)
- **Transform** : cocher `+Y Up` (par défaut)
- **Data → Mesh** : cocher *Apply Modifiers* (attention : garder les Shape Keys intactes !), *UVs*, *Normals*
- **Data → Shape Keys** : **COCHER `Shape Keys`** (indispensable !)
- **Compression Draco** : **LAISSER DÉCOCHÉ** (garantit un chargement 100 % natif sans décodeur WASM externe)
- Taille cible recommandée : **1 à 6 Mo** (suffisant pour un rendu superbe et un chargement rapide sur GitHub Pages).

---

## 5. Tester instantanément puis publier sur GitHub

1. **Test immédiat sans toucher au dépôt** : ouvrez `#cabine`, lancez la simulation 3D, ouvrez l’onglet **« Modèle .glb »** et cliquez sur **« Tester un fichier .glb local… »** pour prévisualiser votre export et vérifier la liste des Shape Keys détectées.
2. **Intégration permanente (local + GitHub Pages)** :
   - Copiez votre fichier validé ici : **`cabine3d/models/adonys-mannequin.glb`**
   - Relancez `npm run check` et `npm run build` (le script copie automatiquement tout fichier `.glb` de `cabine3d/models/` vers `dist/cabine3d/models/`).
   - Commit & push sur `main` : GitHub Pages déploiera automatiquement votre modèle 3D haute définition.
