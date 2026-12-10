import * as THREE from './three.module.min.js';
import { GLTFLoader } from './GLTFLoader.js';

/**
 * Cabine 3D ADONYS — Moteur hybride Option A :
 *  1. Charge automatiquement un vrai modèle 3D sculpté `.glb` avec Morph Targets (Shape Keys)
 *     depuis `./cabine3d/models/adonys-mannequin.glb` (ou un `.glb` local chargé pour test).
 *  2. Si aucun `.glb` n'est encore présent, bascule proprement sur le mannequin paramétrique
 *     intégré habillé des 6 pièces préenregistrées (3 polos maille manches longues + 3 chinos)
 *     avec ombres de contact (Vertex AO) et textures maille / sergé.
 *
 * 100 % local, compatible GitHub Pages, aucune dépendance réseau externe.
 */

export const DEFAULT_GLB_URL = './cabine3d/models/adonys-mannequin.glb';

export const CATALOG_TOPS = [
  {
    id: 'polo-noir',
    name: 'Polo maille fine — Noir',
    shortName: 'Polo Noir',
    subtitle: 'Maille mérinos fine · col polo · patte 3 boutons · bords-côtes',
    image: 'assets/cabine/haut-polo-noir.jpg',
    color: '#1f2023',
    buttonColor: '#2d2e33',
    texture: 'knit',
    defaultFit: 'Droite'
  },
  {
    id: 'polo-bordeaux',
    name: 'Polo maille fine — Bordeaux',
    shortName: 'Polo Bordeaux',
    subtitle: 'Teinte signature Adonys · maille souple · bords-côtes',
    image: 'assets/cabine/haut-polo-bordeaux.jpg',
    color: '#531d29',
    buttonColor: '#411720',
    texture: 'knit',
    defaultFit: 'Droite'
  },
  {
    id: 'polo-ecru',
    name: 'Polo maille fine — Écru',
    shortName: 'Polo Écru',
    subtitle: 'Maille lumineuse ivoire · col tricoté · boutons nacre',
    image: 'assets/cabine/haut-polo-ecru.jpg',
    color: '#efe6d6',
    buttonColor: '#dcd0bc',
    texture: 'knit',
    defaultFit: 'Droite'
  }
];

export const CATALOG_BOTTOMS = [
  {
    id: 'chino-noir',
    name: 'Chino fuselé — Noir',
    shortName: 'Chino Noir',
    subtitle: 'Sergé de coton mat · coupe carotte / droite · bouton écaille',
    image: 'assets/cabine/bas-chino-noir.jpg',
    color: '#222428',
    buttonColor: '#5c4130',
    beltColor: '#1d1c1e',
    shoeColor: '#1e1e21',
    texture: 'chino',
    pleated: false,
    defaultFit: 'Ajustée'
  },
  {
    id: 'chino-ecru',
    name: 'Chino à pinces — Écru',
    shortName: 'Chino Écru',
    subtitle: 'Twill de coton clair · pinces avant · esprit Riviera',
    image: 'assets/cabine/bas-chino-ecru.jpg',
    color: '#e8dfcd',
    buttonColor: '#b38a56',
    beltColor: '#5b3924',
    shoeColor: '#4b2f1f',
    texture: 'chino',
    pleated: true,
    defaultFit: 'Droite'
  },
  {
    id: 'chino-marine',
    name: 'Chino droit — Bleu marine',
    shortName: 'Chino Marine',
    subtitle: 'Sergé structuré marine ardoise · poches biais · intemporel',
    image: 'assets/cabine/bas-chino-marine.jpg',
    color: '#2b3c4d',
    buttonColor: '#4c382a',
    beltColor: '#482d1d',
    shoeColor: '#3f271b',
    texture: 'chino',
    pleated: false,
    defaultFit: 'Droite'
  }
];

export const DEFAULT_BODY = {
  stature: 178,
  neck: 39,
  shoulders: 45,
  chest: 98,
  waist: 84,
  abdomen: 88,
  hips: 98,
  back: 45,
  front: 44,
  shirt: 70,
  arm: 63,
  biceps: 33,
  wrist: 17.5,
  inseam: 81,
  thigh: 57,
  calf: 37
};

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

function numVal(v, fallback, min, max) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? clamp(n, min, max) : fallback;
}

export function getTopItem(id) {
  return CATALOG_TOPS.find(t => t.id === id) || CATALOG_TOPS[1]; // Bordeaux par défaut
}

export function getBottomItem(id) {
  return CATALOG_BOTTOMS.find(b => b.id === id) || CATALOG_BOTTOMS[1]; // Écru par défaut
}

/**
 * Résout l'ensemble des mensurations (cm) depuis le brouillon boutique + réglages jambes.
 */
export function resolveMeasurements(draft, studio) {
  const m = draft?.measures || {};
  const read = (id, fb, min, max) => {
    const entry = m[id];
    if (entry && entry.status === 'entered' && Number(entry.value) > 0) {
      return clamp(Number(entry.value), min, max);
    }
    return fb;
  };

  const stature = read('stature', DEFAULT_BODY.stature, 150, 210);
  const autoInseam = Math.round(stature * 0.455);
  const hips = read('hips', DEFAULT_BODY.hips, 80, 140);
  const autoThigh = Math.round(hips * 0.585);
  const autoCalf = Math.round(autoThigh * 0.65);

  const asymmetric = Boolean(draft?.asymmetric);
  const baseArm = read('arm', Math.round(stature * 0.354), 48, 80);
  const baseBiceps = read('biceps', DEFAULT_BODY.biceps, 22, 52);
  const baseWrist = read('wrist', DEFAULT_BODY.wrist, 13, 25);

  const armLeft = asymmetric ? read('arm-left', baseArm, 48, 80) : baseArm;
  const armRight = asymmetric ? read('arm-right', baseArm, 48, 80) : baseArm;
  const bicepsLeft = asymmetric ? read('biceps-left', baseBiceps, 22, 52) : baseBiceps;
  const bicepsRight = asymmetric ? read('biceps-right', baseBiceps, 22, 52) : baseBiceps;
  const wristLeft = asymmetric ? read('wrist-left', baseWrist, 13, 25) : baseWrist;
  const wristRight = asymmetric ? read('wrist-right', baseWrist, 13, 25) : baseWrist;

  const hasExplicitShirt = m.shirt && m.shirt.status === 'entered' && Number(m.shirt.value) > 0;
  const inseam = numVal(studio?.lower?.inseam, autoInseam, 64, 102);
  const thigh = numVal(studio?.lower?.thigh, autoThigh, 42, 82);
  const calf = numVal(studio?.lower?.calf, autoCalf, 28, 54);

  return {
    stature,
    neck: read('neck', DEFAULT_BODY.neck, 32, 52),
    shoulders: read('shoulders', DEFAULT_BODY.shoulders, 36, 60),
    chest: read('chest', DEFAULT_BODY.chest, 76, 142),
    waist: read('waist', DEFAULT_BODY.waist, 64, 138),
    abdomen: read('abdomen', DEFAULT_BODY.abdomen, 66, 148),
    hips,
    back: read('back', Math.round(stature * 0.253), 34, 58),
    front: read('front', Math.round(stature * 0.247), 34, 58),
    shirt: hasExplicitShirt ? clamp(Number(m.shirt.value), 56, 98) : null,
    armLeft,
    armRight,
    bicepsLeft,
    bicepsRight,
    wristLeft,
    wristRight,
    asymmetric,
    inseam,
    thigh,
    calf
  };
}

/**
 * Calcule les poids normalisés [0..1] des Morph Targets (Shape Keys Blender/CLO3D)
 * à partir des mensurations réelles en cm et de la coupe choisie.
 */
export function computeMorphWeights(cm, fit = 'Droite', pantsFit = 'Droite') {
  const avgArm = (cm.armLeft + cm.armRight) * 0.5;
  const avgBiceps = (cm.bicepsLeft + cm.bicepsRight) * 0.5;

  return {
    stature_tall: clamp((cm.stature - 178) / 24, 0, 1),
    stature_short: clamp((178 - cm.stature) / 24, 0, 1),
    shoulders_wide: clamp((cm.shoulders - 45) / 11, 0, 1),
    shoulders_narrow: clamp((45 - cm.shoulders) / 9, 0, 1),
    neck_wide: clamp((cm.neck - 39) / 10, 0, 1),
    chest_large: clamp((cm.chest - 98) / 34, 0, 1),
    chest_slim: clamp((98 - cm.chest) / 20, 0, 1),
    waist_large: clamp((cm.waist - 84) / 38, 0, 1),
    waist_slim: clamp((84 - cm.waist) / 18, 0, 1),
    abdomen_large: clamp((cm.abdomen - 88) / 42, 0, 1),
    hips_large: clamp((cm.hips - 98) / 34, 0, 1),
    hips_slim: clamp((98 - cm.hips) / 16, 0, 1),
    arms_long: clamp((avgArm - 63) / 12, 0, 1),
    arms_short: clamp((63 - avgArm) / 12, 0, 1),
    arm_left_long: clamp((cm.armLeft - 63) / 12, 0, 1),
    arm_left_short: clamp((63 - cm.armLeft) / 12, 0, 1),
    arm_right_long: clamp((cm.armRight - 63) / 12, 0, 1),
    arm_right_short: clamp((63 - cm.armRight) / 12, 0, 1),
    biceps_large: clamp((avgBiceps - 33) / 15, 0, 1),
    thighs_large: clamp((cm.thigh - 57) / 20, 0, 1),
    calf_large: clamp((cm.calf - 37) / 12, 0, 1),
    inseam_long: clamp((cm.inseam - 81) / 15, 0, 1),
    inseam_short: clamp((81 - cm.inseam) / 15, 0, 1),
    fit_slim: fit === 'Près du corps' || fit === 'Ajustée' ? 1 : 0,
    fit_ample: fit === 'Ample' ? 1 : 0,
    pants_slim: pantsFit === 'Ajustée' ? 1 : 0,
    pants_ample: pantsFit === 'Ample' ? 1 : 0
  };
}

/**
 * Classe automatiquement les maillages d'un fichier `.glb` selon la convention de nommage Blender/CLO3D.
 */
function classifyGlbMesh(name) {
  const n = String(name || '').toLowerCase();
  if (/(polo_noir|haut_noir|top_noir|polo-noir)/.test(n)) return { role: 'top', variant: 'polo-noir' };
  if (/(polo_bordeaux|haut_bordeaux|top_bordeaux|polo-bordeaux)/.test(n)) return { role: 'top', variant: 'polo-bordeaux' };
  if (/(polo_ecru|haut_ecru|top_ecru|polo-ecru|polo_creme)/.test(n)) return { role: 'top', variant: 'polo-ecru' };
  if (/(chino_noir|bas_noir|pantalon_noir|chino-noir)/.test(n)) return { role: 'bottom', variant: 'chino-noir' };
  if (/(chino_ecru|bas_ecru|pantalon_ecru|chino-ecru|chino_creme)/.test(n)) return { role: 'bottom', variant: 'chino-ecru' };
  if (/(chino_marine|bas_marine|pantalon_marine|chino-marine|chino_navy)/.test(n)) return { role: 'bottom', variant: 'chino-marine' };
  if (/(top|polo|haut|shirt|chemise|knit|maille)/.test(n)) return { role: 'top', variant: 'shared' };
  if (/(bottom|chino|pantalon|trouser|pants|bas)/.test(n)) return { role: 'bottom', variant: 'shared' };
  if (/(shoe|chaussure|loafer|mocassin|boot|derby|sole)/.test(n)) return { role: 'shoes', variant: 'shared' };
  if (/(short|underwear|sous_vetement|calecon)/.test(n)) return { role: 'shorts', variant: 'shared' };
  if (/(mannequin|body|corps|avatar|head|tete|arm|leg|hand)/.test(n)) return { role: 'mannequin', variant: 'shared' };
  return { role: 'other', variant: 'shared' };
}

/**
 * Prépare un rig `.glb` importé : mise à l'échelle métrique automatique (1,78 m), centrage au sol,
 * inventaire des rôles de maillages et des Shape Keys (Morph Targets).
 */
function prepareGlbRig(gltfScene, label, texFactory) {
  const root = new THREE.Group();
  root.add(gltfScene);

  // Calcul boîte englobante brute pour normaliser cm → mètres et poser sur y = 0
  gltfScene.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(gltfScene);
  const rawSize = new THREE.Vector3();
  const rawCenter = new THREE.Vector3();
  rawBox.getSize(rawSize);
  rawBox.getCenter(rawCenter);

  let unitScale = 1;
  if (rawSize.y > 0.01) {
    // Si exporté en cm (~178) ou mm (~1780) ou hors échelle, normaliser autour de 1.78 m
    if (rawSize.y > 4 || rawSize.y < 0.5) {
      unitScale = 1.78 / rawSize.y;
    }
  }
  gltfScene.scale.multiplyScalar(unitScale);
  gltfScene.updateMatrixWorld(true);

  const normBox = new THREE.Box3().setFromObject(gltfScene);
  const normCenter = new THREE.Vector3();
  const normSize = new THREE.Vector3();
  normBox.getCenter(normCenter);
  normBox.getSize(normSize);
  gltfScene.position.x -= normCenter.x;
  gltfScene.position.z -= normCenter.z;
  gltfScene.position.y -= normBox.min.y;

  const entries = [];
  const detectedRoles = new Set();
  const detectedMorphs = new Set();

  gltfScene.traverse(obj => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;

    const info = classifyGlbMesh(obj.name);
    detectedRoles.add(info.role);

    if (obj.morphTargetDictionary) {
      for (const key of Object.keys(obj.morphTargetDictionary)) {
        detectedMorphs.add(key);
      }
    }

    // Cloner les matériaux partagés pour pouvoir recolorer indépendamment haut et bas sans collision
    const matsList = Array.isArray(obj.material) ? obj.material : [obj.material];
    const cloned = matsList.map(m => (m ? m.clone() : new THREE.MeshStandardMaterial({ color: '#ddd2c3', roughness: 0.8 })));
    obj.material = Array.isArray(obj.material) ? cloned : cloned[0];

    const hasBakedColorMap = cloned.some(m => Boolean(m.map));
    entries.push({ mesh: obj, role: info.role, variant: info.variant, materials: cloned, hasBakedColorMap });
  });

  const hasPerVariantTop = entries.some(e => e.role === 'top' && e.variant !== 'shared');
  const hasPerVariantBottom = entries.some(e => e.role === 'bottom' && e.variant !== 'shared');

  function applyState(cm, studio, fit) {
    const mode = studio.mode || 'both';
    const showTop = mode === 'both' || mode === 'top';
    const showBottom = mode === 'both' || mode === 'bottom';
    const topItem = getTopItem(studio.topId);
    const bottomItem = getBottomItem(studio.bottomId);
    const weights = computeMorphWeights(cm, fit, studio.pants?.fit || bottomItem.defaultFit);

    let appliedAnyMorph = false;
    let hasStatureMorph = false;

    for (const entry of entries) {
      const { mesh, role, variant, materials, hasBakedColorMap } = entry;

      // Visibilité selon mode Haut / Bas / Haut+Bas
      if (role === 'top') {
        mesh.visible = showTop && (hasPerVariantTop ? variant === topItem.id : true);
      } else if (role === 'bottom') {
        mesh.visible = showBottom && (hasPerVariantBottom ? variant === bottomItem.id : true);
      } else if (role === 'shorts') {
        mesh.visible = !showBottom;
      } else if (role === 'shoes') {
        mesh.visible = showBottom;
      }

      // Teinte & texture PBR dynamique si le mesh partagé n'a pas de texture couleur figée
      if (role === 'top' && variant === 'shared' && !hasBakedColorMap) {
        const col = new THREE.Color(topItem.color);
        for (const m of materials) {
          if (m.color) m.color.copy(col);
          if ('bumpMap' in m && !m.normalMap) {
            m.bumpMap = texFactory.get('knit');
            m.bumpScale = 0.0032;
          }
          if ('roughness' in m) m.roughness = 0.90;
          if ('sheen' in m) {
            m.sheen = 0.30;
            m.sheenColor = col.clone().lerp(new THREE.Color('#ffffff'), 0.25);
          }
          m.needsUpdate = true;
        }
      } else if (role === 'bottom' && variant === 'shared' && !hasBakedColorMap) {
        const col = new THREE.Color(bottomItem.color);
        for (const m of materials) {
          if (m.color) m.color.copy(col);
          if ('bumpMap' in m && !m.normalMap) {
            m.bumpMap = texFactory.get('chino');
            m.bumpScale = 0.0024;
          }
          if ('roughness' in m) m.roughness = 0.87;
          m.needsUpdate = true;
        }
      }

      // Application des Morph Targets (Shape Keys) par correspondance souple (insensible à la casse)
      if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
        for (const [rawKey, idx] of Object.entries(mesh.morphTargetDictionary)) {
          const k = rawKey.toLowerCase().replace(/[\s-]+/g, '_');
          if (k in weights) {
            mesh.morphTargetInfluences[idx] = weights[k];
            appliedAnyMorph = true;
            if (k === 'stature_tall' || k === 'stature_short') hasStatureMorph = true;
          }
        }
      }
    }

    // Adaptation proportionnelle douce en complément si les Shape Keys stature/largeur ne sont pas encore toutes sculptées
    const baseY = normSize.y > 0.5 ? normSize.y : 1.78;
    const scaleY = hasStatureMorph ? 1 : (cm.stature / 100) / baseY;
    const widthRatio = appliedAnyMorph ? 1 : clamp((cm.shoulders / 45) * 0.55 + (cm.chest / 98) * 0.45, 0.82, 1.28);
    const depthRatio = appliedAnyMorph ? 1 : clamp((cm.chest / 98) * 0.50 + (cm.abdomen / 88) * 0.50, 0.80, 1.34);
    root.scale.set(widthRatio, scaleY, depthRatio);
  }

  function dispose() {
    root.traverse(obj => {
      if (!obj.isMesh) return;
      if (obj.geometry) obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        if (m.map) m.map.dispose();
        if (m.normalMap) m.normalMap.dispose();
        if (m.roughnessMap) m.roughnessMap.dispose();
        if (m.aoMap) m.aoMap.dispose();
        m.dispose();
      }
    });
  }

  return {
    root,
    label,
    roles: [...detectedRoles],
    morphTargets: [...detectedMorphs].sort(),
    applyState,
    dispose
  };
}

/**
 * Calcule tous les repères anatomiques (en mètres) pour le mannequin paramétrique intégré.
 */
function computeLandmarks(cm) {
  const H = cm.stature / 100;
  const headH = clamp(H * 0.125, 0.205, 0.242);
  const shoeH = 0.024;
  const crotchY = clamp(cm.inseam / 100 + shoeH, H * 0.37, H * 0.515);
  const ankleY = shoeH + 0.058;
  const calfY = ankleY + (crotchY - ankleY) * 0.43;
  const kneeY = ankleY + (crotchY - ankleY) * 0.56;

  const neckTopY = H - headH + 0.022;
  const napeY = neckTopY - 0.064;
  const shoulderY = napeY - 0.062;
  const hipY = crotchY + Math.max(0.085, (napeY - crotchY) * 0.165);
  const waistY = clamp(napeY - cm.back / 100, hipY + 0.105, shoulderY - 0.23);
  const abdomenY = hipY + (waistY - hipY) * 0.50;
  const chestY = waistY + (shoulderY - waistY) * 0.58;
  const underarmY = shoulderY - 0.088;
  const headCenterY = H - headH * 0.5;

  const shoulderHalfW = (cm.shoulders / 100) * 0.5;
  const neckCirc = cm.neck / 100;
  const chestCirc = cm.chest / 100;
  const waistCirc = cm.waist / 100;
  const abdomenCirc = cm.abdomen / 100;
  const hipsCirc = cm.hips / 100;

  const bellyExcess = Math.max(0, (cm.abdomen - Math.min(cm.waist, cm.chest * 0.88)) / 100);
  const bellyForward = clamp(bellyExcess * 0.26, 0, 0.068);
  const chestFrontBoost = clamp((cm.front - cm.back) / 100 * 0.25, -0.012, 0.022);

  const rThigh = (cm.thigh / 100) / (2 * Math.PI);
  const rCalf = (cm.calf / 100) / (2 * Math.PI);
  const approxHipHalfX = (hipsCirc / (2 * Math.PI)) * 1.18;
  const legTopX = Math.max(approxHipHalfX * 0.48, rThigh + 0.016);
  const footX = legTopX + 0.022;

  return {
    H, headH, shoeH,
    ankleY, calfY, kneeY, crotchY, hipY, abdomenY, waistY, chestY, underarmY, shoulderY, napeY, neckTopY, headCenterY,
    shoulderHalfW, neckCirc, chestCirc, waistCirc, abdomenCirc, hipsCirc,
    bellyForward, chestFrontBoost,
    rThigh, rCalf, legTopX, footX,
    armLeftM: cm.armLeft / 100,
    armRightM: cm.armRight / 100,
    bicepsLeftR: (cm.bicepsLeft / 100) / (2 * Math.PI),
    bicepsRightR: (cm.bicepsRight / 100) / (2 * Math.PI),
    wristLeftR: (cm.wristLeft / 100) / (2 * Math.PI),
    wristRightR: (cm.wristRight / 100) / (2 * Math.PI)
  };
}

function sampleAnatomicalRing(segs, {
  targetCirc,
  aspect = 1.25,
  power = 2.15,
  zShift = 0,
  chestShape = 0,
  spineGroove = 0,
  bellyShape = 0,
  gluteShape = 0
}) {
  const pts = [];
  for (let i = 0; i < segs; i++) {
    const theta = (i / segs) * Math.PI * 2;
    const ct = Math.cos(theta);
    const st = Math.sin(theta);

    const sx = Math.sign(ct) * Math.pow(Math.abs(ct), 2 / power);
    const sz = Math.sign(st) * Math.pow(Math.abs(st), 2 / power);
    let x = sx * aspect;
    let z = sz;

    if (chestShape > 0 && st > 0) {
      const pecSide = Math.sin(theta * 2);
      const sternum = Math.exp(-Math.pow((theta - Math.PI * 0.5) / 0.24, 2));
      z += chestShape * (0.14 * Math.pow(st, 1.6) + 0.055 * (1 - sternum) * st - 0.045 * sternum);
      x += chestShape * 0.025 * Math.sign(ct) * Math.abs(pecSide) * st;
    }
    if (spineGroove > 0 && st < 0) {
      const spine = Math.exp(-Math.pow((theta - Math.PI * 1.5) / 0.24, 2));
      z += spineGroove * 0.055 * spine;
      const scap = Math.exp(-Math.pow((Math.abs(theta - Math.PI * 1.5) - 0.58) / 0.34, 2));
      z -= spineGroove * 0.04 * scap;
    }
    if (bellyShape > 0 && st > 0) {
      z += bellyShape * Math.pow(st, 1.8) * 0.28;
    }
    if (gluteShape > 0 && st < 0) {
      const gluteCleft = Math.exp(-Math.pow((theta - Math.PI * 1.5) / 0.19, 2));
      z -= gluteShape * (0.20 * Math.pow(-st, 1.5) - 0.045 * gluteCleft);
    }
    pts.push([x, z]);
  }

  let perim = 0;
  for (let i = 0; i < segs; i++) {
    const a = pts[i], b = pts[(i + 1) % segs];
    perim += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  const scale = targetCirc / Math.max(perim, 1e-4);

  const out = [];
  let maxX = 0;
  for (let i = 0; i < segs; i++) {
    const x = pts[i][0] * scale;
    const z = pts[i][1] * scale + zShift;
    out.push([x, z]);
    if (Math.abs(x) > maxX) maxX = Math.abs(x);
  }
  return { pts: out, maxX };
}

/**
 * Construit une BufferGeometry lissée avec prise en charge de Vertex AO (ombres de contact).
 */
function buildLoftGeometry(rings, { closeBottom = false, closeTop = false, uvRepeatU = 1, uvScaleV = 2.6, topDown = false, aoFn = null } = {}) {
  const numRings = rings.length;
  const segs = rings[0].pts.length;
  const stride = segs + 1;

  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  const vCoords = [0];
  for (let r = 1; r < numRings; r++) {
    const prev = rings[r - 1], curr = rings[r];
    const dy = (curr.y !== undefined && prev.y !== undefined)
      ? Math.abs(curr.y - prev.y)
      : Math.hypot(curr.pts[0][0] - prev.pts[0][0], curr.pts[0][1] - prev.pts[0][1], curr.pts[0][2] - prev.pts[0][2]);
    vCoords.push(vCoords[r - 1] + dy * uvScaleV);
  }

  for (let r = 0; r < numRings; r++) {
    const ring = rings[r];
    const v = vCoords[r];
    const rn = r / Math.max(1, numRings - 1);
    for (let s = 0; s <= segs; s++) {
      const p = ring.pts[s % segs];
      const th = ((s % segs) / segs) * Math.PI * 2;
      if (p.length === 3) {
        positions.push(p[0], p[1], p[2]);
      } else {
        const y = ring.yFn ? ring.yFn(s % segs, segs) : ring.y;
        positions.push(p[0], y, p[1]);
      }
      uvs.push((s / segs) * uvRepeatU, v);
      const ao = aoFn ? clamp(aoFn(rn, th, ring), 0.55, 1.0) : 1.0;
      colors.push(ao, ao, ao);
    }
  }

  for (let r = 0; r < numRings - 1; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * stride + s, b = a + 1, c = (r + 1) * stride + s, d = c + 1;
      if (topDown) indices.push(a, b, c, b, d, c);
      else indices.push(a, c, b, b, c, d);
    }
  }

  if (closeBottom) {
    const baseIdx = positions.length / 3;
    let cx = 0, cy = 0, cz = 0;
    const r0 = rings[0];
    for (let s = 0; s < segs; s++) {
      const p = r0.pts[s];
      cx += p[0];
      cy += p.length === 3 ? p[1] : (r0.yFn ? r0.yFn(s, segs) : r0.y);
      cz += p.length === 3 ? p[2] : p[1];
    }
    positions.push(cx / segs, cy / segs, cz / segs);
    uvs.push(0.5, 0);
    colors.push(0.82, 0.82, 0.82);
    for (let s = 0; s < segs; s++) {
      if (topDown) indices.push(baseIdx, s + 1, s);
      else indices.push(baseIdx, s, s + 1);
    }
  }

  if (closeTop) {
    const topIdx = positions.length / 3;
    let cx = 0, cy = 0, cz = 0;
    const rn = rings[numRings - 1];
    const rowStart = (numRings - 1) * stride;
    for (let s = 0; s < segs; s++) {
      const p = rn.pts[s];
      cx += p[0];
      cy += p.length === 3 ? p[1] : (rn.yFn ? rn.yFn(s, segs) : rn.y);
      cz += p.length === 3 ? p[2] : p[1];
    }
    positions.push(cx / segs, cy / segs, cz / segs);
    uvs.push(0.5, vCoords[numRings - 1]);
    colors.push(0.95, 0.95, 0.95);
    for (let s = 0; s < segs; s++) {
      if (topDown) indices.push(topIdx, rowStart + s, rowStart + s + 1);
      else indices.push(topIdx, rowStart + s + 1, rowStart + s);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const norm = geo.attributes.normal;
  for (let r = 0; r < numRings; r++) {
    const i0 = r * stride, i1 = r * stride + segs;
    const nx = norm.getX(i0) + norm.getX(i1);
    const ny = norm.getY(i0) + norm.getY(i1);
    const nz = norm.getZ(i0) + norm.getZ(i1);
    const len = Math.hypot(nx, ny, nz) || 1;
    norm.setXYZ(i0, nx / len, ny / len, nz / len);
    norm.setXYZ(i1, nx / len, ny / len, nz / len);
  }
  norm.needsUpdate = true;
  return geo;
}

function buildLimbGeometry(samples, segs = 32, { closeTop = true, closeBottom = true, uvRepeatU = 1.4, uvScaleV = 2.6, aoFn = null } = {}) {
  const rings = [];
  const refForward = new THREE.Vector3(0, 0, 1);

  for (let i = 0; i < samples.length; i++) {
    const prev = samples[Math.max(0, i - 1)].center;
    const next = samples[Math.min(samples.length - 1, i + 1)].center;
    const tangent = new THREE.Vector3().subVectors(next, prev).normalize();
    const right = new THREE.Vector3().crossVectors(refForward, tangent);
    if (right.lengthSq() < 1e-5) right.set(1, 0, 0);
    else right.normalize();
    const forward = new THREE.Vector3().crossVectors(tangent, right).normalize();

    const s = samples[i];
    const rx = s.rx, rz = s.rz ?? s.rx;
    const crease = s.crease || 0;
    const wave = s.wave || 0;
    const pts = [];

    for (let k = 0; k < segs; k++) {
      const theta = (k / segs) * Math.PI * 2;
      const ct = Math.cos(theta), st = Math.sin(theta);
      let lx = ct * rx, lz = st * rz;
      if (crease > 0) lz += Math.sign(st) * crease * Math.pow(Math.abs(st), 8);
      if (wave > 0) {
        const w = wave * Math.cos(theta * 5 + i * 0.38);
        lx += ct * w;
        lz += st * w;
      }
      const p = new THREE.Vector3().copy(s.center).addScaledVector(right, lx).addScaledVector(forward, lz);
      pts.push([p.x, p.y, p.z]);
    }
    rings.push({ pts });
  }
  return buildLoftGeometry(rings, { closeBottom, closeTop, uvRepeatU, uvScaleV, topDown: true, aoFn });
}

function torsoSliceAt(y, L, segs = 56) {
  const {
    crotchY, hipY, abdomenY, waistY, chestY, underarmY, shoulderY, napeY, neckTopY,
    shoulderHalfW, neckCirc, chestCirc, waistCirc, abdomenCirc, hipsCirc,
    bellyForward, chestFrontBoost
  } = L;

  const trapY = lerp(shoulderY, napeY, 0.52);
  const knots = [
    { y: crotchY - 0.025, c: hipsCirc * 0.90, asp: 1.30, p: 2.1, z: -0.012, chest: 0, spine: 0.2, belly: 0.0, glute: 0.85 },
    { y: hipY,            c: hipsCirc,        asp: 1.32, p: 2.15, z: -0.008, chest: 0, spine: 0.35, belly: 0.2, glute: 1.0 },
    { y: abdomenY,        c: abdomenCirc,     asp: 1.24, p: 2.12, z: bellyForward, chest: 0, spine: 0.55, belly: 0.65 + bellyForward * 8, glute: 0.25 },
    { y: waistY,          c: waistCirc,       asp: 1.26, p: 2.14, z: bellyForward * 0.55, chest: 0.08, spine: 0.75, belly: 0.30 + bellyForward * 5, glute: 0.0 },
    { y: chestY,          c: chestCirc,       asp: 1.36, p: 2.22, z: 0.006 + chestFrontBoost, chest: 0.95, spine: 0.80, belly: 0.0, glute: 0.0 },
    { y: underarmY,       c: chestCirc * 1.02, asp: 1.48, p: 2.24, z: 0.003 + chestFrontBoost * 0.7, chest: 0.70, spine: 0.65, belly: 0, glute: 0 },
    { y: shoulderY,       c: Math.max(chestCirc * 0.98, shoulderHalfW * 4.35), asp: 1.88, p: 2.28, z: -0.006, chest: 0.22, spine: 0.40, belly: 0, glute: 0 },
    { y: trapY,           c: lerp(Math.max(chestCirc * 0.98, shoulderHalfW * 4.35), neckCirc * 1.10, 0.58), asp: 1.50, p: 2.12, z: -0.005, chest: 0.05, spine: 0.20, belly: 0, glute: 0 },
    { y: napeY,           c: neckCirc * 1.08, asp: 1.12, p: 2.02, z: -0.003, chest: 0, spine: 0.10, belly: 0, glute: 0 },
    { y: neckTopY + 0.022, c: neckCirc * 0.95, asp: 1.02, p: 2.0,  z: 0.004, chest: 0, spine: 0, belly: 0, glute: 0 }
  ];

  let i = 0;
  while (i < knots.length - 2 && y > knots[i + 1].y) i++;
  const k0 = knots[i], k1 = knots[i + 1];
  const t = smoothstep(k0.y, k1.y, y);

  let ring = sampleAnatomicalRing(segs, {
    targetCirc: lerp(k0.c, k1.c, t),
    aspect: lerp(k0.asp, k1.asp, t),
    power: lerp(k0.p, k1.p, t),
    zShift: lerp(k0.z, k1.z, t),
    chestShape: lerp(k0.chest, k1.chest, t),
    spineGroove: lerp(k0.spine, k1.spine, t),
    bellyShape: lerp(k0.belly, k1.belly, t),
    gluteShape: lerp(k0.glute, k1.glute, t)
  });

  const shoulderBand = Math.exp(-Math.pow((y - shoulderY) / 0.036, 2));
  if (shoulderBand > 0.04) {
    const desiredMaxX = lerp(ring.maxX, shoulderHalfW * 0.97, shoulderBand * 0.85);
    const scaleX = desiredMaxX / Math.max(ring.maxX, 1e-4);
    for (const p of ring.pts) p[0] *= scaleX;
    ring.maxX = desiredMaxX;
  }
  return ring;
}

function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#ece4d9');

  const panel = (w, h, color, intensity, pos, rot) => {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity) });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    envScene.add(mesh);
  };

  panel(6, 6, '#fff8ee', 1.35, [0, 4.5, 0], [Math.PI / 2, 0, 0]);
  panel(4.5, 4.5, '#fff4e6', 1.30, [4.2, 2.2, 2.5], [0, -Math.PI / 2.6, 0]);
  panel(4, 4, '#eef1f6', 0.80, [-4.2, 2.0, 2.0], [0, Math.PI / 2.6, 0]);
  panel(5, 3.5, '#f6e7d8', 1.15, [0, 2.6, -4.4], [0, 0, 0]);
  panel(8, 8, '#d4c3ae', 0.65, [0, -1.5, 0], [-Math.PI / 2, 0, 0]);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

function createTextureFactory() {
  const cache = new Map();

  function get(kind) {
    if (cache.has(kind)) return cache.get(kind);
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    if (kind === 'mannequin') {
      for (let i = 0; i < 6500; i++) {
        const v = 120 + Math.floor(Math.random() * 18);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(Math.random() * size, Math.random() * size, 1.5, 1.5);
      }
    } else if (kind === 'knit') {
      // Maille jersey / côtes fines réalistes pour les 3 polos
      for (let x = 0; x < size; x += 3) {
        const colTone = (x % 6 === 0) ? 142 : 114;
        ctx.fillStyle = `rgb(${colTone},${colTone},${colTone})`;
        ctx.fillRect(x, 0, 2, size);
      }
      for (let y = 0; y < size; y += 3) {
        const rowTone = (y % 6 === 0) ? 136 : 116;
        ctx.fillStyle = `rgba(${rowTone},${rowTone},${rowTone},0.42)`;
        ctx.fillRect(0, y, size, 1.5);
      }
      for (let i = 0; i < 3200; i++) {
        const v = 112 + Math.floor(Math.random() * 32);
        ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
        ctx.fillRect(Math.random() * size, Math.random() * size, 1.6, 1.6);
      }
    } else if (kind === 'rib') {
      // Bord-côte marqué (poignets et bas des polos maille)
      for (let x = 0; x < size; x += 6) {
        ctx.fillStyle = '#9e9e9e';
        ctx.fillRect(x, 0, 3, size);
        ctx.fillStyle = '#626262';
        ctx.fillRect(x + 3, 0, 3, size);
      }
    } else {
      // Sergé / Chino diagonal
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x += 2) {
          const diag = ((x + y) % 4) / 4;
          const v = Math.floor(128 + (diag - 0.5) * 20 + (Math.random() - 0.5) * 8);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(x, y, 2, 1);
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(kind === 'mannequin' ? 3 : kind === 'rib' ? 10 : 7, kind === 'mannequin' ? 3 : 7);
    tex.needsUpdate = true;
    cache.set(kind, tex);
    return tex;
  }

  function disposeAll() {
    for (const tex of cache.values()) tex.dispose();
    cache.clear();
  }

  return { get, disposeAll };
}

function buildOpenStripGeometry(grid, flip = false) {
  const rows = grid.length, cols = grid[0].length;
  const positions = [], uvs = [], colors = [], indices = [];
  for (let r = 0; r < rows; r++) {
    const ao = lerp(0.84, 1.0, r / Math.max(1, rows - 1));
    for (let c = 0; c < cols; c++) {
      const p = grid[r][c];
      positions.push(p[0], p[1], p[2]);
      uvs.push((c / (cols - 1)) * 2.4, (r / (rows - 1)) * 0.6);
      colors.push(ao, ao, ao);
    }
  }
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c, b = a + 1, d = (r + 1) * cols + c, e = d + 1;
      if (flip) indices.push(a, b, d, b, e, d);
      else indices.push(a, d, b, b, d, e);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function ensureVertexColors(geo, shade = 1.0) {
  if (!geo.attributes.color) {
    const count = geo.attributes.position.count;
    const arr = new Float32Array(count * 3);
    arr.fill(shade);
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  }
  return geo;
}

/**
 * Mannequin d'atelier sans visage (fallback intégré quand aucun `.glb` n'est encore présent).
 */
function buildProceduralMannequin(L, mats, { showShorts = false, showShoes = true } = {}) {
  const group = new THREE.Group();
  const segs = 56;

  // Torse + cou avec léger AO sous le menton et aux hanches
  const torsoRings = [];
  const numTorso = 50;
  let maxTorsoHalfX = 0;
  for (let i = 0; i <= numTorso; i++) {
    const y = lerp(L.crotchY - 0.020, L.neckTopY + 0.018, i / numTorso);
    const ring = torsoSliceAt(y, L, segs);
    if (y >= L.crotchY && y <= L.chestY && ring.maxX > maxTorsoHalfX) maxTorsoHalfX = ring.maxX;
    torsoRings.push({ y, pts: ring.pts });
  }
  const torsoGeo = buildLoftGeometry(torsoRings, {
    closeBottom: true, closeTop: true, uvRepeatU: 2, uvScaleV: 2,
    aoFn: (rn) => 1.0 - Math.exp(-Math.pow((rn - 0.94) / 0.06, 2)) * 0.14
  });
  const torsoMesh = new THREE.Mesh(torsoGeo, mats.mannequin);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  group.add(torsoMesh);

  // Tête sculpturale sans visage (sphérique vraie, douce)
  const headRings = [];
  const headSegs = 44, headSteps = 28;
  const headHalfH = L.headH * 0.50, headW = L.headH * 0.345, headD = L.headH * 0.425;
  const headCY = L.H - headHalfH;
  for (let i = 0; i <= headSteps; i++) {
    const phi = lerp(0.06, Math.PI - 0.06, i / headSteps);
    const u = (1 - Math.cos(phi)) * 0.5;
    const sinP = Math.sin(phi);
    const y = headCY - Math.cos(phi) * headHalfH;
    const rx = Math.max(0.005, headW * sinP * lerp(0.70, 1.03, smoothstep(0.05, 0.62, u)));
    const rz = Math.max(0.005, headD * sinP * lerp(0.82, 1.05, smoothstep(0.08, 0.58, u)));
    const zShift = lerp(0.016, -0.010, smoothstep(0.05, 0.72, u));
    const pts = [];
    for (let s = 0; s < headSegs; s++) {
      const th = (s / headSegs) * Math.PI * 2;
      const ct = Math.cos(th), st = Math.sin(th);
      const jawTaper = st > 0 ? lerp(0.88, 1.0, smoothstep(0.08, 0.55, u)) : 1.0;
      pts.push([ct * rx * jawTaper, st * rz + zShift]);
    }
    headRings.push({ y, pts });
  }
  const headMesh = new THREE.Mesh(buildLoftGeometry(headRings, { closeBottom: true, closeTop: true }), mats.mannequin);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  group.add(headMesh);

  // Bras gauche (+X) & droit (-X)
  const maxBiceps = Math.max(L.bicepsLeftR, L.bicepsRightR);
  const shoulderX = L.shoulderHalfW * 0.90;
  const clearanceNeeded = Math.max(0, (maxTorsoHalfX + 0.044 + maxBiceps) - shoulderX);
  const baseAbduct = clamp(0.115 + Math.atan2(clearanceNeeded, Math.max(0.35, L.shoulderY - L.hipY)), 0.11, 0.34);

  const armData = {};
  for (const side of ['left', 'right']) {
    const sign = side === 'left' ? 1 : -1;
    const armLen = side === 'left' ? L.armLeftM : L.armRightM;
    const rBiceps = side === 'left' ? L.bicepsLeftR : L.bicepsRightR;
    const rWrist = side === 'left' ? L.wristLeftR : L.wristRightR;
    const rShoulder = Math.max(rBiceps * 1.02, 0.049);
    const rElbow = lerp(rBiceps, rWrist, 0.44);
    const upperLen = armLen * 0.51, foreLen = armLen * 0.49;

    const p0 = new THREE.Vector3(sign * shoulderX, L.shoulderY - 0.026, -0.009);
    const pElbow = new THREE.Vector3(p0.x + sign * Math.sin(baseAbduct) * upperLen, p0.y - Math.cos(baseAbduct) * upperLen, p0.z - 0.006);
    const foreAbduct = baseAbduct * 0.52;
    const pWrist = new THREE.Vector3(pElbow.x + sign * Math.sin(foreAbduct) * foreLen, pElbow.y - Math.cos(foreAbduct) * foreLen, pElbow.z + 0.042);

    const curve = new THREE.CatmullRomCurve3([
      p0,
      new THREE.Vector3().lerpVectors(p0, pElbow, 0.45).add(new THREE.Vector3(sign * 0.005, 0, -0.003)),
      pElbow,
      new THREE.Vector3().lerpVectors(pElbow, pWrist, 0.52).add(new THREE.Vector3(0, 0, 0.005)),
      pWrist
    ]);

    const samples = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const center = curve.getPoint(t);
      let r;
      if (t < 0.16) r = lerp(rShoulder * 0.94, rBiceps * 1.01, smoothstep(0, 0.16, t));
      else if (t < 0.48) r = lerp(rBiceps * 1.01, rElbow, smoothstep(0.16, 0.48, t));
      else if (t < 0.65) r = lerp(rElbow, rElbow * 1.03, smoothstep(0.48, 0.65, t));
      else r = lerp(rElbow * 1.03, rWrist, smoothstep(0.65, 1.0, t));
      samples.push({ center, rx: r * 0.96, rz: r * 1.04 });
    }
    const armMesh = new THREE.Mesh(buildLimbGeometry(samples, 26), mats.mannequin);
    armMesh.castShadow = true;
    armMesh.receiveShadow = true;
    group.add(armMesh);

    const capGeo = ensureVertexColors(new THREE.SphereGeometry(rShoulder * 0.96, 20, 14));
    capGeo.scale(0.92, 0.80, 0.94);
    const capMesh = new THREE.Mesh(capGeo, mats.mannequin);
    capMesh.position.copy(p0).add(new THREE.Vector3(-sign * 0.008, 0.002, 0));
    group.add(capMesh);

    const handLen = clamp(L.H * 0.088, 0.135, 0.175);
    const handDir = new THREE.Vector3().subVectors(pWrist, pElbow).normalize();
    const handGeo = ensureVertexColors(new THREE.CapsuleGeometry(rWrist * 0.56, handLen * 0.48, 8, 16));
    handGeo.scale(0.82, 1.0, 1.25);
    const handMesh = new THREE.Mesh(handGeo, mats.mannequin);
    handMesh.position.copy(pWrist).addScaledVector(handDir, handLen * 0.42);
    handMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), handDir);
    handMesh.castShadow = true;
    group.add(handMesh);

    armData[side] = { sign, p0, pElbow, pWrist, curve, rShoulder, rBiceps, rElbow, rWrist, armLen };
  }

  // Jambes & chaussures
  const legData = {};
  for (const side of ['left', 'right']) {
    const sign = side === 'left' ? 1 : -1;
    const pHip = new THREE.Vector3(sign * L.legTopX, L.hipY - 0.025, -0.006);
    const pCrotch = new THREE.Vector3(sign * (L.legTopX + 0.004), L.crotchY - 0.02, 0);
    const pKnee = new THREE.Vector3(sign * (L.legTopX + 0.012), L.kneeY, 0.008);
    const pCalf = new THREE.Vector3(sign * (L.legTopX + 0.018), L.calfY, -0.008);
    const pAnkle = new THREE.Vector3(sign * L.footX, L.ankleY, -0.012);
    const curve = new THREE.CatmullRomCurve3([pHip, pCrotch, pKnee, pCalf, pAnkle]);
    const rKnee = clamp(lerp(L.rThigh, L.rCalf, 0.56), 0.048, 0.088);
    const rAnkle = clamp(L.rCalf * 0.62, 0.032, 0.056);

    const samples = [];
    for (let i = 0; i <= 28; i++) {
      const t = i / 28;
      const center = curve.getPoint(t);
      let r;
      if (t < 0.22) r = lerp(L.rThigh * 1.04, L.rThigh, smoothstep(0, 0.22, t));
      else if (t < 0.52) r = lerp(L.rThigh, rKnee, smoothstep(0.22, 0.52, t));
      else if (t < 0.72) r = lerp(rKnee, L.rCalf, smoothstep(0.52, 0.72, t));
      else r = lerp(L.rCalf, rAnkle, smoothstep(0.72, 1.0, t));
      samples.push({ center, rx: r * 0.97, rz: r * 1.03 });
    }
    const legMesh = new THREE.Mesh(buildLimbGeometry(samples, 28), mats.mannequin);
    legMesh.castShadow = true;
    legMesh.receiveShadow = true;
    group.add(legMesh);

    const footLen = clamp(L.H * 0.145, 0.22, 0.295);
    const footW = clamp(rAnkle * 2.3, 0.085, 0.112);
    const footH = showShoes ? 0.064 : 0.052;
    const footMat = showShoes ? mats.shoe : mats.mannequin;

    const footGroup = new THREE.Group();
    const upperGeo = ensureVertexColors(new THREE.CapsuleGeometry(footW * 0.45, footLen * 0.56, 8, 18));
    upperGeo.rotateX(Math.PI / 2);
    upperGeo.scale(1.0, footH / (footW * 0.9), 1.0);
    const upperMesh = new THREE.Mesh(upperGeo, footMat);
    upperMesh.position.set(0, footH * 0.46, footLen * 0.22);
    upperMesh.castShadow = true;
    footGroup.add(upperMesh);

    if (showShoes) {
      const soleGeo = new THREE.CapsuleGeometry(footW * 0.47, footLen * 0.58, 6, 16);
      soleGeo.rotateX(Math.PI / 2);
      soleGeo.scale(1.0, 0.18, 1.0);
      const soleMesh = new THREE.Mesh(soleGeo, mats.sole);
      soleMesh.position.set(0, 0.011, footLen * 0.22);
      footGroup.add(soleMesh);
    }

    const collarMesh = new THREE.Mesh(ensureVertexColors(new THREE.CylinderGeometry(rAnkle * 0.98, rAnkle * 1.06, 0.048, 20)), mats.mannequin);
    collarMesh.position.set(0, 0.062, 0);
    footGroup.add(collarMesh);

    footGroup.position.set(sign * L.footX, 0, -0.012);
    footGroup.rotation.y = sign * 0.08;
    group.add(footGroup);

    legData[side] = { sign, pHip, pCrotch, pKnee, pCalf, pAnkle, curve, rKnee, rAnkle };
  }

  if (showShorts) {
    const shortRings = [];
    for (let i = 0; i <= 14; i++) {
      const y = lerp(L.crotchY - 0.015, L.waistY - 0.025, i / 14);
      const base = torsoSliceAt(y, L, 48);
      shortRings.push({ y, pts: base.pts.map(([x, z]) => { const r = Math.hypot(x, z) || 1e-4; return [x + (x / r) * 0.0055, z + (z / r) * 0.0055]; }) });
    }
    group.add(new THREE.Mesh(buildLoftGeometry(shortRings, { closeBottom: true, closeTop: true }), mats.atelierShorts));
    for (const side of ['left', 'right']) {
      const ld = legData[side];
      const legShortSamples = [];
      for (let i = 0; i <= 8; i++) {
        const t = (i / 8) * 0.34;
        const r = lerp(L.rThigh * 1.06, L.rThigh * 0.97, t / 0.34) + 0.007;
        legShortSamples.push({ center: ld.curve.getPoint(t), rx: r, rz: r * 1.03 });
      }
      group.add(new THREE.Mesh(buildLimbGeometry(legShortSamples, 26, { closeTop: true, closeBottom: false }), mats.atelierShorts));
    }
  }

  return { group, armData, legData };
}

/**
 * Construit le Polo maille manches longues (fidèle aux 3 photos : col polo tricoté,
 * patte courte 3 boutons, bords-côtes poignets et taille, plis doux + Vertex AO).
 */
function buildKnitPolo(L, cm, fit, wearing, armData, mats, { hasTrousers = true, trouserFit = 'Droite' } = {}) {
  const group = new THREE.Group();
  const ease = fit === 'Près du corps' || fit === 'Ajustée'
    ? { chest: 0.012, waist: 0.010, hip: 0.011, sleeve: 0.008, straightness: 0.25, drape: 0.0018 }
    : fit === 'Ample'
      ? { chest: 0.024, waist: 0.025, hip: 0.023, sleeve: 0.016, straightness: 0.80, drape: 0.0038 }
      : { chest: 0.017, waist: 0.018, hip: 0.017, sleeve: 0.011, straightness: 0.56, drape: 0.0026 };

  const tucked = wearing === 'Rentrée' && hasTrousers;
  const segs = 60;
  const pantClear = trouserFit === 'Ample' ? 0.036 : trouserFit === 'Ajustée' ? 0.024 : 0.029;

  // Un polo maille à bord-côte s'arrête juste au niveau des hanches (plus net qu'une chemise)
  const defaultLen = Math.max(0.61, L.napeY - (L.hipY - 0.018));
  const poloLenM = cm.shirt ? clamp(cm.shirt / 100, 0.56, 0.86) : defaultLen;
  const ribH = tucked ? 0.0 : 0.052;
  const hemY = tucked ? (L.waistY - 0.036) : clamp(L.napeY - poloLenM, L.crotchY - 0.06, L.waistY - 0.05);
  const bodyBottomY = hemY + ribH;

  const chestBase = torsoSliceAt(L.chestY, L, segs);
  const abdomenBase = torsoSliceAt(L.abdomenY, L, segs);

  const rings = [];
  const numRows = 40;
  const topY = L.napeY + 0.002;
  const frontCurvePts = [];

  for (let i = 0; i <= numRows; i++) {
    const t = i / numRows;
    const y = lerp(bodyBottomY, topY, t);
    const body = torsoSliceAt(y, L, segs);

    let radEase;
    if (y >= L.shoulderY) radEase = lerp(ease.chest * 0.62, 0.0055, smoothstep(L.shoulderY, topY, y));
    else if (y >= L.chestY) radEase = lerp(ease.chest, ease.chest * 0.62, smoothstep(L.chestY, L.shoulderY, y));
    else if (y >= L.waistY) radEase = lerp(ease.waist, ease.chest, smoothstep(L.waistY, L.chestY, y));
    else radEase = lerp(ease.hip, ease.waist, smoothstep(bodyBottomY, L.waistY, y));

    if (!tucked && hasTrousers) {
      const belowWaist = smoothstep(L.waistY + 0.07, L.abdomenY, y);
      radEase = Math.max(radEase, lerp(radEase, pantClear, belowWaist));
    }

    // Léger blousant doux juste au-dessus du bord-côte (très caractéristique des polos en maille fine)
    let knitBlouse = 0;
    if (!tucked && t < 0.22) {
      knitBlouse = Math.sin((t / 0.22) * Math.PI) * 0.0065;
    } else if (tucked) {
      const b = Math.exp(-Math.pow((y - (L.waistY + 0.04)) / 0.035, 2)) * 0.008;
      const cinch = smoothstep(L.waistY + 0.024, bodyBottomY, y) * (-radEase + 0.003);
      knitBlouse = b + cinch;
    }

    const drapeAmp = ease.drape * (1 - smoothstep(L.waistY, L.chestY, y));
    const pts = [];
    for (let s = 0; s < segs; s++) {
      const th = (s / segs) * Math.PI * 2;
      const bx = body.pts[s][0], bz = body.pts[s][1];
      const br = Math.hypot(bx, bz) || 1e-4;
      let x = bx + (bx / br) * (radEase + knitBlouse);
      let z = bz + (bz / br) * (radEase + knitBlouse);

      if (!tucked && y < L.chestY) {
        const refX = Math.max(Math.abs(chestBase.pts[s][0]), Math.abs(abdomenBase.pts[s][0])) + ease.chest * 0.80;
        if (Math.abs(x) < refX) {
          x = Math.sign(x || Math.cos(th)) * lerp(Math.abs(x), refX, ease.straightness * smoothstep(L.chestY, L.waistY, y));
        }
      }
      if (drapeAmp > 0) {
        const wave = drapeAmp * (Math.cos(th * 6) * 0.65 + Math.cos(th * 10 + 0.7) * 0.35);
        const rr = Math.hypot(x, z) || 1e-4;
        x += (x / rr) * wave;
        z += (z / rr) * wave;
      }
      pts.push([x, z]);
    }
    const fIdx = Math.round(segs * 0.25);
    frontCurvePts.push(new THREE.Vector3(pts[fIdx][0], y, pts[fIdx][1]));
    rings.push({ y, pts });
  }

  // Vertex AO réaliste : ombres sous le col, sous les aisselles et juste au-dessus du bord-côte
  const bodyGeo = buildLoftGeometry(rings, {
    closeBottom: false, closeTop: false, uvRepeatU: 2.2, uvScaleV: 2.8,
    aoFn: (rn, th) => {
      const collarShadow = rn > 0.88 ? lerp(1.0, 0.80, (rn - 0.88) / 0.12) : 1.0;
      const sideFactor = Math.pow(Math.abs(Math.cos(th)), 4);
      const armpitShadow = 1.0 - sideFactor * Math.exp(-Math.pow((rn - 0.72) / 0.10, 2)) * 0.18;
      const ribSeam = rn < 0.08 ? lerp(0.86, 1.0, rn / 0.08) : 1.0;
      return collarShadow * armpitShadow * ribSeam;
    }
  });
  const bodyMesh = new THREE.Mesh(bodyGeo, mats.top);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // Bord-côte bas du polo (maille côtelée légèrement resserrée, fidèle aux 3 photos)
  if (!tucked) {
    const ribRings = [];
    const topRibRing = rings[0].pts;
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      const y = lerp(hemY, bodyBottomY, t);
      const shrink = lerp(0.955, 0.992, t);
      ribRings.push({ y, pts: topRibRing.map(([x, z]) => [x * shrink, z * shrink]) });
    }
    const ribMesh = new THREE.Mesh(
      buildLoftGeometry(ribRings, { closeBottom: false, closeTop: false, uvRepeatU: 3.0, uvScaleV: 1.5, aoFn: (rn) => lerp(0.84, 0.96, rn) }),
      mats.topRib
    );
    ribMesh.castShadow = true;
    ribMesh.receiveShadow = true;
    group.add(ribMesh);
  }

  // Patte polo courte (3 boutons uniquement sur le haut du torse — exact design des 3 photos)
  const placketW = 0.028;
  const placketThick = 0.0046;
  const startRow = Math.round(frontCurvePts.length * 0.62);
  const endRow = frontCurvePts.length - 3;
  const pPos = [], pIdx = [], pUvs = [], pCols = [];
  for (let i = startRow; i <= endRow; i++) {
    const pt = frontCurvePts[i];
    const t = (i - startRow) / Math.max(1, endRow - startRow);
    const zIn = pt.z + 0.0005, zOut = pt.z + placketThick;
    pPos.push(-placketW * 0.52, pt.y, zIn, -placketW * 0.45, pt.y, zOut, placketW * 0.45, pt.y, zOut, placketW * 0.52, pt.y, zIn);
    pUvs.push(0, t, 0.05, t, 0.15, t, 0.2, t);
    pCols.push(0.86, 0.86, 0.86, 0.98, 0.98, 0.98, 0.98, 0.98, 0.98, 0.86, 0.86, 0.86);
  }
  for (let i = 0; i < endRow - startRow; i++) {
    const row = i * 4, next = row + 4;
    for (let k = 0; k < 3; k++) pIdx.push(row + k, row + k + 1, next + k, row + k + 1, next + k + 1, next + k);
  }
  const placketGeo = new THREE.BufferGeometry();
  placketGeo.setAttribute('position', new THREE.Float32BufferAttribute(pPos, 3));
  placketGeo.setAttribute('uv', new THREE.Float32BufferAttribute(pUvs, 2));
  placketGeo.setAttribute('color', new THREE.Float32BufferAttribute(pCols, 3));
  placketGeo.setIndex(pIdx);
  placketGeo.computeVertexNormals();
  const placketMesh = new THREE.Mesh(placketGeo, mats.top);
  placketMesh.castShadow = true;
  group.add(placketMesh);

  // 3 boutons assortis sur la patte courte
  const placketCurve = new THREE.CatmullRomCurve3(frontCurvePts.slice(startRow, endRow + 1));
  const btnGeo = new THREE.CylinderGeometry(0.0056, 0.0056, 0.0028, 16);
  btnGeo.rotateX(Math.PI / 2);
  for (let b = 0; b < 3; b++) {
    const t = lerp(0.18, 0.86, b / 2);
    const pt = placketCurve.getPoint(t);
    const btn = new THREE.Mesh(btnGeo, mats.button);
    btn.position.set(0, pt.y, pt.z + placketThick + 0.0016);
    btn.castShadow = true;
    group.add(btn);
  }

  // Col polo tricoté souple (pied de col bas + rabat souple ouvert en V naturel)
  const neckR = (L.neckCirc / (2 * Math.PI)) + 0.009;
  const collarBaseY = L.napeY - 0.003;
  const bandH = 0.032;
  const collarSegs = 48;
  const gapAngle = 0.27;

  const bandRings = [];
  for (let r = 0; r <= 5; r++) {
    const v = r / 5;
    const pts = [];
    for (let s = 0; s <= collarSegs; s++) {
      const u = s / collarSegs;
      const th = (Math.PI * 0.5 + gapAngle) + u * (Math.PI * 2 - gapAngle * 2);
      const frontDrop = Math.max(0, Math.sin(th)) * 0.015;
      const radius = neckR * lerp(1.07, 1.00, v);
      pts.push([Math.cos(th) * radius * 1.04, collarBaseY - frontDrop + v * bandH * lerp(1.0, 0.78, Math.max(0, Math.sin(th))), Math.sin(th) * radius * 1.03 + 0.002]);
    }
    bandRings.push(pts);
  }
  const bandMesh = new THREE.Mesh(buildOpenStripGeometry(bandRings), mats.topRib);
  bandMesh.castShadow = true;
  group.add(bandMesh);

  const leafRings = [];
  for (let r = 0; r <= 10; r++) {
    const v = r / 10;
    const pts = [];
    for (let s = 0; s <= collarSegs; s++) {
      const u = s / collarSegs;
      const th = (Math.PI * 0.5 + gapAngle * 0.82) + u * (Math.PI * 2 - gapAngle * 1.64);
      const frontFactor = smoothstep(-0.15, 0.90, Math.sin(th));
      const leafDrop = lerp(0.052, 0.078, frontFactor);
      const flareOut = lerp(0.020, 0.044, frontFactor);
      const roll = Math.sin(v * Math.PI) * 0.009;
      const rad = neckR * 1.03 + v * flareOut + roll;
      const frontDip = Math.max(0, Math.sin(th)) * 0.015;
      const topEdgeY = collarBaseY - frontDip + bandH * lerp(1.0, 0.80, Math.max(0, Math.sin(th)));
      const y = topEdgeY + Math.sin(v * Math.PI * 0.5) * 0.005 - Math.pow(v, 1.15) * leafDrop;
      const spreadAngle = th + (u < 0.5 ? 1 : -1) * frontFactor * v * 0.22;
      pts.push([Math.cos(spreadAngle) * rad * 1.05, y, Math.sin(spreadAngle) * rad * 1.05 + 0.005 + frontFactor * v * 0.016]);
    }
    leafRings.push(pts);
  }
  const leafMesh = new THREE.Mesh(buildOpenStripGeometry(leafRings, true), mats.topRib);
  leafMesh.castShadow = true;
  leafMesh.receiveShadow = true;
  group.add(leafMesh);

  // Manches longues en maille + poignets bord-côte (gauche & droite indépendantes)
  for (const side of ['left', 'right']) {
    const ad = armData[side];
    const sign = ad.sign;

    const capGeo = ensureVertexColors(new THREE.SphereGeometry(ad.rShoulder + ease.sleeve * 0.82, 22, 14), 0.96);
    capGeo.scale(0.92, 0.80, 0.94);
    const capMesh = new THREE.Mesh(capGeo, mats.top);
    capMesh.position.copy(ad.p0).add(new THREE.Vector3(-sign * 0.008, 0.002, 0));
    capMesh.castShadow = true;
    group.add(capMesh);

    const endT = 0.89;
    const samples = [];
    for (let i = 0; i <= 24; i++) {
      const f = i / 24;
      const t = f * endT;
      const center = ad.curve.getPoint(t);
      let r = t < 0.48
        ? lerp(ad.rShoulder + ease.sleeve * 0.84, ad.rElbow + ease.sleeve * 0.98, smoothstep(0, 0.48, t))
        : lerp(ad.rElbow + ease.sleeve * 0.98, ad.rWrist + ease.sleeve * 0.96 + 0.004, smoothstep(0.48, endT, t));
      // Légers plis de maille au coude et au-dessus du bord-côte
      const elbowFold = Math.exp(-Math.pow((f - 0.52) / 0.08, 2)) * 0.003;
      const cuffBlouse = Math.exp(-Math.pow((f - 0.93) / 0.08, 2)) * 0.0045;
      samples.push({ center, rx: r + elbowFold + cuffBlouse, rz: (r + elbowFold + cuffBlouse) * 1.04, wave: f > 0.15 ? 0.0014 : 0 });
    }
    const sleeveMesh = new THREE.Mesh(
      buildLimbGeometry(samples, 28, {
        closeTop: true, closeBottom: false, uvRepeatU: 1.5, uvScaleV: 2.6,
        aoFn: (rn) => 1.0 - Math.exp(-Math.pow((rn - 0.52) / 0.12, 2)) * 0.09
      }),
      mats.top
    );
    sleeveMesh.castShadow = true;
    sleeveMesh.receiveShadow = true;
    group.add(sleeveMesh);

    // Poignet bord-côte maille (sans bouton)
    const cStart = ad.curve.getPoint(endT);
    const cEnd = ad.curve.getPoint(0.995);
    const cMid = new THREE.Vector3().lerpVectors(cStart, cEnd, 0.5);
    const cDir = new THREE.Vector3().subVectors(cEnd, cStart);
    const cLen = Math.max(0.055, cDir.length());
    cDir.normalize();
    const cuffR = ad.rWrist + 0.0075;
    const cuffMesh = new THREE.Mesh(ensureVertexColors(new THREE.CylinderGeometry(cuffR * 1.06, cuffR, cLen, 26, 1, true), 0.92), mats.topRib);
    cuffMesh.position.copy(cMid);
    cuffMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), cDir);
    cuffMesh.castShadow = true;
    group.add(cuffMesh);
  }

  return group;
}

/**
 * Construit le pantalon Chino (fidèle aux 3 photos : ceinture + passants + bouton écaille,
 * pinces sur l'écru, coupe fuselée/droite/ample, Vertex AO).
 */
function buildChino(L, bottomItem, pantsOpts, legData, mats) {
  const group = new THREE.Group();
  const segs = 56;
  const fit = pantsOpts?.fit || bottomItem.defaultFit || 'Droite';
  const pleated = Boolean(bottomItem.pleated);

  const fitSpec = fit === 'Ajustée'
    ? { waist: 0.007, hip: 0.011, thigh: 0.010, knee: 0.010, ankle: 0.056, taper: 0.87 }
    : fit === 'Ample'
      ? { waist: 0.010, hip: 0.022, thigh: 0.025, knee: 0.030, ankle: 0.086, taper: 0.99 }
      : { waist: 0.008, hip: 0.016, thigh: 0.017, knee: 0.020, ankle: 0.070, taper: 0.94 };

  const waistTopY = L.waistY + 0.014;
  const bandH = 0.038;
  const pelvisBottomY = L.crotchY - 0.034;

  const pelvisRings = [];
  let hipOuterX = 0;
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const y = lerp(pelvisBottomY, waistTopY, t);
    const body = torsoSliceAt(y, L, segs);
    const ease = lerp(fitSpec.hip, fitSpec.waist, smoothstep(L.hipY, waistTopY, y));
    const forkTaper = lerp(0.92, 1.0, smoothstep(0, 0.25, t));

    const pts = body.pts.map(([x, z], idx) => {
      const th = (idx / segs) * Math.PI * 2;
      const r = Math.hypot(x, z) || 1e-4;
      // Pinces avant subtiles sur le chino écru
      let pleat = 0;
      if (pleated && Math.sin(th) > 0.35 && t > 0.25 && t < 0.88) {
        const p1 = Math.exp(-Math.pow((Math.abs(th - Math.PI * 0.5) - 0.34) / 0.08, 2));
        pleat = p1 * 0.0055 * Math.sin(t * Math.PI);
      }
      const ox = (x + (x / r) * (ease + pleat)) * forkTaper;
      const oz = (z + (z / r) * (ease + pleat)) * forkTaper;
      if (Math.abs(y - L.hipY) < 0.025 && Math.abs(ox) > hipOuterX) hipOuterX = Math.abs(ox);
      return [ox, oz];
    });
    pelvisRings.push({ y, pts });
  }
  const pelvisMesh = new THREE.Mesh(
    buildLoftGeometry(pelvisRings, {
      closeBottom: true, closeTop: true, uvRepeatU: 2.2, uvScaleV: 2.6,
      aoFn: (rn) => lerp(0.76, 1.0, smoothstep(0, 0.35, rn))
    }),
    mats.bottom
  );
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  group.add(pelvisMesh);

  // Bouton écaille / ambre sur la ceinture montée + 5 passants (visible en port rentré / Bas seul)
  const waistRing = pelvisRings[pelvisRings.length - 2].pts;
  const frontPt = waistRing[Math.round(segs * 0.25)];
  const topBtnGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.0036, 18);
  topBtnGeo.rotateX(Math.PI / 2);
  const topBtn = new THREE.Mesh(topBtnGeo, mats.pantsButton);
  topBtn.position.set(0, waistTopY - bandH * 0.45, frontPt[1] + 0.0022);
  group.add(topBtn);

  const loopGeo = ensureVertexColors(new THREE.BoxGeometry(0.009, bandH * 0.92, 0.005), 0.95);
  for (const ang of [Math.PI * 0.32, Math.PI * 0.68, Math.PI * 1.15, Math.PI * 1.5, Math.PI * 1.85]) {
    const idx = Math.round(((ang / (Math.PI * 2)) % 1) * segs) % segs;
    const lp = waistRing[idx];
    const loop = new THREE.Mesh(loopGeo, mats.bottom);
    loop.position.set(lp[0] * 1.015, waistTopY - bandH * 0.46, lp[1] * 1.015);
    loop.rotation.y = -ang + Math.PI * 0.5;
    group.add(loop);
  }

  // Jambes du chino
  const hemTargetY = pantsOpts?.hem === 'Court (cheville)'
    ? L.ankleY + 0.032
    : pantsOpts?.hem === 'Classique (léger cassé)'
      ? 0.032
      : 0.052;

  for (const side of ['left', 'right']) {
    const ld = legData[side];
    const sign = ld.sign;
    const maxLegTopR = Math.max(L.rThigh + 0.008, (hipOuterX || 0.19) - L.legTopX - 0.004);
    const topR = Math.min(L.rThigh + fitSpec.thigh, maxLegTopR);
    const thighR = L.rThigh + fitSpec.thigh;
    const kneeR = Math.max(ld.rKnee + fitSpec.knee, thighR * (fit === 'Ajustée' ? 0.78 : fit === 'Droite' ? 0.87 : 0.95));
    const hemR = Math.max(ld.rAnkle + 0.015, Math.min(kneeR * fitSpec.taper, fitSpec.ankle));

    const pTop = new THREE.Vector3(sign * (L.legTopX - 0.008), L.hipY - 0.015, -0.004);
    const pUpper = new THREE.Vector3(sign * (L.legTopX + 0.003), L.crotchY - 0.055, 0.001);
    const pMid = new THREE.Vector3(sign * (L.legTopX + 0.013), L.kneeY, 0.005);
    const pHem = new THREE.Vector3(sign * L.footX, hemTargetY, -0.004);
    const legCurve = new THREE.CatmullRomCurve3([pTop, pUpper, pMid, pHem]);

    const samples = [];
    for (let i = 0; i <= 28; i++) {
      const t = i / 28;
      const center = legCurve.getPoint(t);
      let r = t < 0.16 ? lerp(topR * 0.92, thighR, smoothstep(0, 0.16, t))
        : t < 0.56 ? lerp(thighR, kneeR, smoothstep(0.16, 0.56, t))
          : lerp(kneeR, hemR, smoothstep(0.56, 1.0, t));
      const breakFlare = (pantsOpts?.hem === 'Classique (léger cassé)' && t > 0.90) ? Math.sin(((t - 0.90) / 0.10) * Math.PI) * 0.005 : 0;
      samples.push({ center, rx: r * 0.97 + breakFlare, rz: r * 1.04 + breakFlare, crease: pleated && t > 0.18 ? 0.0045 : 0.0016, wave: t > 0.25 ? 0.0014 : 0 });
    }
    const legMesh = new THREE.Mesh(
      buildLimbGeometry(samples, 32, {
        closeTop: true, closeBottom: false, uvRepeatU: 1.8, uvScaleV: 2.8,
        aoFn: (rn) => lerp(0.82, 1.0, smoothstep(0, 0.22, rn)) * (rn > 0.93 ? lerp(1.0, 0.88, (rn - 0.93) / 0.07) : 1.0)
      }),
      mats.bottomDouble
    );
    legMesh.castShadow = true;
    legMesh.receiveShadow = true;
    group.add(legMesh);
  }

  return group;
}

function buildMeasurementGuides(L, armData, legData, mats, { showLower = true, mode = 'both' } = {}) {
  const group = new THREE.Group();
  const addRing = (y, margin, mat) => {
    const slice = torsoSliceAt(y, L, 64);
    const pts = slice.pts.map(([x, z]) => {
      const r = Math.hypot(x, z) || 1e-4;
      return new THREE.Vector3(x + (x / r) * margin, y, z + (z / r) * margin);
    });
    group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, 0.0028, 6, true), mat));
  };

  addRing(L.napeY + 0.015, 0.012, mats.guideWine);
  addRing(L.chestY, mode === 'bottom' ? 0.008 : 0.032, mats.guideWine);
  addRing(L.waistY, 0.032, mats.guideGold);
  addRing(L.abdomenY, 0.032, mats.guideWine);
  addRing(L.hipY, 0.030, mats.guideGold);

  const shCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-L.shoulderHalfW, L.shoulderY + 0.012, -0.02),
    new THREE.Vector3(0, L.shoulderY + 0.025, -0.045),
    new THREE.Vector3(L.shoulderHalfW, L.shoulderY + 0.012, -0.02)
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(shCurve, 24, 0.003, 6, false), mats.guideGold));

  if (armData) {
    for (const side of ['left', 'right']) {
      const ad = armData[side];
      const pts = [];
      for (let i = 0; i <= 14; i++) {
        const p = ad.curve.getPoint(i / 14).clone();
        p.x += ad.sign * (ad.rBiceps + 0.028);
        pts.push(p);
      }
      group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0026, 6, false), mats.guideWine));
    }
  }
  if (showLower && legData) {
    const ld = legData.left;
    const inseamCurve = new THREE.LineCurve3(
      new THREE.Vector3(0.012, L.crotchY - 0.02, 0),
      new THREE.Vector3(ld.pAnkle.x - ld.rAnkle - 0.02, L.ankleY, 0)
    );
    group.add(new THREE.Mesh(new THREE.TubeGeometry(inseamCurve, 8, 0.0028, 6, false), mats.guideGold));
  }
  return group;
}

/**
 * Monte la scène 3D interactive (avec chargement automatique `.glb` + Morph Targets + fallback polo/chino).
 */
export function mountCabine3D(container, initialConfig, { onStatus } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const envTex = createStudioEnvironment(renderer);
  scene.environment = envTex;
  scene.environmentIntensity = 0.44;

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 25);

  const hemi = new THREE.HemisphereLight('#fffaf2', '#c3af98', 0.56);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#fff5e7', 1.40);
  keyLight.position.set(2.5, 3.3, 2.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 10;
  keyLight.shadow.camera.left = -1.4;
  keyLight.shadow.camera.right = 1.4;
  keyLight.shadow.camera.top = 2.4;
  keyLight.shadow.camera.bottom = -0.3;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.018;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#f4e2d2', 0.80);
  rimLight.position.set(-2.1, 2.7, -2.5);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight('#e8edf5', 0.28);
  fillLight.position.set(-1.9, 1.4, 2.0);
  scene.add(fillLight);

  // Socle d'atelier
  const podiumGroup = new THREE.Group();
  const plinthGeo = new THREE.CylinderGeometry(0.45, 0.48, 0.036, 64);
  const plinthMat = new THREE.MeshStandardMaterial({ color: '#ece3d6', roughness: 0.82, metalness: 0.04 });
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = -0.018;
  plinth.receiveShadow = true;
  podiumGroup.add(plinth);

  const trimGeo = new THREE.TorusGeometry(0.452, 0.004, 12, 72);
  trimGeo.rotateX(Math.PI / 2);
  const trimMat = new THREE.MeshStandardMaterial({ color: '#561c24', roughness: 0.42, metalness: 0.35 });
  const trim = new THREE.Mesh(trimGeo, trimMat);
  trim.position.y = -0.001;
  podiumGroup.add(trim);

  const tickGeo = new THREE.BoxGeometry(0.003, 0.0015, 0.022);
  const tickMat = new THREE.MeshStandardMaterial({ color: '#b5a28c', roughness: 0.6 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(tickGeo, tickMat);
    tick.position.set(Math.sin(a) * 0.42, 0.0005, Math.cos(a) * 0.42);
    tick.rotation.y = a;
    podiumGroup.add(tick);
  }

  const shadowFloor = new THREE.Mesh(
    new THREE.CircleGeometry(2.6, 48).rotateX(-Math.PI / 2),
    new THREE.ShadowMaterial({ opacity: 0.14 })
  );
  shadowFloor.position.y = -0.036;
  shadowFloor.receiveShadow = true;
  podiumGroup.add(shadowFloor);
  scene.add(podiumGroup);

  const texFactory = createTextureFactory();
  const mats = {
    mannequin: new THREE.MeshPhysicalMaterial({
      color: '#dfd4c5',
      bumpMap: texFactory.get('mannequin'),
      bumpScale: 0.0012,
      roughness: 0.72,
      metalness: 0.02,
      sheen: 0.16,
      sheenColor: new THREE.Color('#f7efe4'),
      sheenRoughness: 0.85,
      vertexColors: true
    }),
    atelierShorts: new THREE.MeshPhysicalMaterial({
      color: '#cfc2b0',
      bumpMap: texFactory.get('chino'),
      bumpScale: 0.0014,
      roughness: 0.86,
      side: THREE.DoubleSide
    }),
    top: new THREE.MeshPhysicalMaterial({
      color: '#531d29',
      bumpMap: texFactory.get('knit'),
      bumpScale: 0.0034,
      roughness: 0.91,
      sheen: 0.30,
      sheenColor: new THREE.Color('#8a4b58'),
      sheenRoughness: 0.85,
      side: THREE.DoubleSide,
      vertexColors: true
    }),
    topRib: new THREE.MeshPhysicalMaterial({
      color: '#531d29',
      bumpMap: texFactory.get('rib'),
      bumpScale: 0.0042,
      roughness: 0.93,
      sheen: 0.25,
      sheenColor: new THREE.Color('#8a4b58'),
      sheenRoughness: 0.88,
      side: THREE.DoubleSide,
      vertexColors: true
    }),
    button: new THREE.MeshPhysicalMaterial({
      color: '#411720',
      roughness: 0.28,
      metalness: 0.14,
      clearcoat: 0.55
    }),
    bottom: new THREE.MeshPhysicalMaterial({
      color: '#e8dfcd',
      bumpMap: texFactory.get('chino'),
      bumpScale: 0.0024,
      roughness: 0.88,
      sheen: 0.16,
      sheenColor: new THREE.Color('#f2ece0'),
      sheenRoughness: 0.90,
      side: THREE.FrontSide,
      vertexColors: true
    }),
    bottomDouble: new THREE.MeshPhysicalMaterial({
      color: '#e8dfcd',
      bumpMap: texFactory.get('chino'),
      bumpScale: 0.0024,
      roughness: 0.88,
      sheen: 0.16,
      sheenColor: new THREE.Color('#f2ece0'),
      sheenRoughness: 0.90,
      side: THREE.DoubleSide,
      vertexColors: true
    }),
    pantsButton: new THREE.MeshStandardMaterial({
      color: '#6b4932',
      roughness: 0.34,
      metalness: 0.10
    }),
    shoe: new THREE.MeshStandardMaterial({ color: '#41291e', roughness: 0.76, metalness: 0.04 }),
    sole: new THREE.MeshStandardMaterial({ color: '#221814', roughness: 0.85 }),
    guideWine: new THREE.MeshBasicMaterial({ color: '#561c24', transparent: true, opacity: 0.88 }),
    guideGold: new THREE.MeshBasicMaterial({ color: '#b48d61', transparent: true, opacity: 0.92 })
  };

  const figureRoot = new THREE.Group();
  const guideRoot = new THREE.Group();
  scene.add(figureRoot);
  scene.add(guideRoot);

  let activeGlbRig = null;
  let lastConfig = initialConfig;
  let currentStatureM = 1.78;
  let destroyed = false;

  function clearGroup(grp) {
    grp.traverse(obj => { if (obj.isMesh && obj.geometry) obj.geometry.dispose(); });
    while (grp.children.length) grp.remove(grp.children[0]);
  }

  function reportStatus() {
    if (typeof onStatus !== 'function') return;
    if (activeGlbRig) {
      onStatus({
        source: 'glb',
        label: activeGlbRig.label,
        roles: activeGlbRig.roles,
        morphTargets: activeGlbRig.morphTargets
      });
    } else {
      onStatus({
        source: 'procedural',
        label: 'Mannequin de secours intégré (en attente de adonys-mannequin.glb)',
        roles: ['mannequin', 'top', 'bottom', 'shoes'],
        morphTargets: []
      });
    }
  }

  function renderFigure(cfg) {
    lastConfig = cfg;
    const { draft, studio } = cfg;
    const mode = studio.mode || 'both';
    const showTop = mode === 'both' || mode === 'top';
    const showBottom = mode === 'both' || mode === 'bottom';
    const showGuides = Boolean(studio.showGuides);

    const cm = resolveMeasurements(draft, studio);
    const L = computeLandmarks(cm);
    currentStatureM = L.H;

    const topItem = getTopItem(studio.topId);
    const bottomItem = getBottomItem(studio.bottomId);

    // Si un vrai fichier .glb (Option A) est chargé, on pilote directement ses Morph Targets et ses variantes !
    if (activeGlbRig) {
      activeGlbRig.applyState(cm, studio, draft.fit || topItem.defaultFit);
      clearGroup(guideRoot);
      if (showGuides) {
        guideRoot.add(buildMeasurementGuides(L, null, null, mats, { showLower: showBottom, mode }));
      }
      return;
    }

    // Sinon : rendu du mannequin paramétrique de secours habillé de vos 6 pièces (3 polos + 3 chinos)
    const topCol = new THREE.Color(topItem.color);
    const topSheen = topCol.clone().lerp(new THREE.Color('#ffffff'), 0.25);
    for (const tm of [mats.top, mats.topRib]) {
      tm.color.copy(topCol);
      tm.sheenColor.copy(topSheen);
      tm.needsUpdate = true;
    }
    mats.button.color.set(topItem.buttonColor);

    const botCol = new THREE.Color(bottomItem.color);
    const botSheen = botCol.clone().lerp(new THREE.Color('#ffffff'), 0.20);
    for (const bm of [mats.bottom, mats.bottomDouble]) {
      bm.color.copy(botCol);
      bm.sheenColor.copy(botSheen);
      bm.needsUpdate = true;
    }
    mats.pantsButton.color.set(bottomItem.buttonColor);
    mats.shoe.color.set(bottomItem.shoeColor);

    clearGroup(figureRoot);
    clearGroup(guideRoot);

    const { group: mannequinGroup, armData, legData } = buildProceduralMannequin(L, mats, {
      showShorts: !showBottom,
      showShoes: showBottom
    });
    figureRoot.add(mannequinGroup);

    const pFit = studio.pants?.fit || bottomItem.defaultFit;
    if (showBottom) {
      figureRoot.add(buildChino(L, bottomItem, { ...(studio.pants || {}), fit: pFit }, legData, mats));
    }
    if (showTop) {
      figureRoot.add(buildKnitPolo(L, cm, draft.fit || topItem.defaultFit, draft.wearing || 'Hors du pantalon', armData, mats, { hasTrousers: showBottom, trouserFit: pFit }));
    }
    if (showGuides) {
      guideRoot.add(buildMeasurementGuides(L, armData, legData, mats, { showLower: showBottom, mode }));
    }
  }

  const gltfLoader = new GLTFLoader();

  async function loadGlbFromUrl(url, label = 'adonys-mannequin.glb', { silentNotFound = false } = {}) {
    try {
      if (silentNotFound) {
        const probe = await fetch(url, { method: 'HEAD' }).catch(() => null);
        if (!probe || !probe.ok) {
          reportStatus();
          return false;
        }
      }
      const gltf = await gltfLoader.loadAsync(url);
      if (destroyed) return false;
      if (activeGlbRig) {
        figureRoot.remove(activeGlbRig.root);
        activeGlbRig.dispose();
        activeGlbRig = null;
      }
      clearGroup(figureRoot);
      activeGlbRig = prepareGlbRig(gltf.scene, label, texFactory);
      figureRoot.add(activeGlbRig.root);
      renderFigure(lastConfig);
      reportStatus();
      return true;
    } catch (err) {
      if (!silentNotFound) throw err;
      reportStatus();
      return false;
    }
  }

  async function loadGlbFromFile(file) {
    const objUrl = URL.createObjectURL(file);
    try {
      return await loadGlbFromUrl(objUrl, file.name, { silentNotFound: false });
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  }

  function clearCustomGlb() {
    if (activeGlbRig) {
      figureRoot.remove(activeGlbRig.root);
      activeGlbRig.dispose();
      activeGlbRig = null;
    }
    renderFigure(lastConfig);
    reportStatus();
  }

  // Contrôleur orbital sphérique
  const camState = {
    azimuth: 0.34, targetAzimuth: 0.34,
    polar: 1.44, targetPolar: 1.44,
    radius: 3.15, targetRadius: 3.15,
    focusY: 0.94, targetFocusY: 0.94,
    autoRotate: false, dragging: false,
    pointers: new Map(), lastDist: 0, lastX: 0, lastY: 0
  };

  function applyCameraPreset(preset) {
    const H = currentStatureM;
    if (preset === 'front') { camState.targetAzimuth = 0; camState.targetPolar = 1.46; camState.targetRadius = H * 1.78; camState.targetFocusY = H * 0.52; }
    else if (preset === 'side') { camState.targetAzimuth = Math.PI * 0.5; camState.targetPolar = 1.46; camState.targetRadius = H * 1.74; camState.targetFocusY = H * 0.52; }
    else if (preset === 'back') { camState.targetAzimuth = Math.PI; camState.targetPolar = 1.46; camState.targetRadius = H * 1.78; camState.targetFocusY = H * 0.52; }
    else if (preset === 'top') { camState.targetAzimuth = 0.28; camState.targetPolar = 1.44; camState.targetRadius = H * 1.02; camState.targetFocusY = H * 0.69; }
    else if (preset === 'bottom') { camState.targetAzimuth = 0.32; camState.targetPolar = 1.48; camState.targetRadius = H * 1.18; camState.targetFocusY = H * 0.34; }
    else { camState.targetAzimuth = 0.36; camState.targetPolar = 1.44; camState.targetRadius = H * 1.76; camState.targetFocusY = H * 0.52; }
  }

  const dom = renderer.domElement;
  dom.style.touchAction = 'none';
  dom.style.cursor = 'grab';

  const onPointerDown = e => {
    dom.setPointerCapture(e.pointerId);
    camState.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    camState.autoRotate = false;
    if (camState.pointers.size === 1) {
      camState.dragging = true; camState.lastX = e.clientX; camState.lastY = e.clientY;
      dom.style.cursor = 'grabbing';
    } else if (camState.pointers.size === 2) {
      const [a, b] = [...camState.pointers.values()];
      camState.lastDist = Math.hypot(b.x - a.x, b.y - a.y);
    }
  };
  const onPointerMove = e => {
    if (!camState.pointers.has(e.pointerId)) return;
    camState.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (camState.pointers.size === 2) {
      const [a, b] = [...camState.pointers.values()];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      if (camState.lastDist > 0) camState.targetRadius = clamp(camState.targetRadius + (camState.lastDist - dist) * 0.008, 1.1, 4.6);
      camState.lastDist = dist;
    } else if (camState.dragging) {
      const dx = e.clientX - camState.lastX, dy = e.clientY - camState.lastY;
      camState.lastX = e.clientX; camState.lastY = e.clientY;
      camState.targetAzimuth -= dx * 0.009;
      camState.targetPolar = clamp(camState.targetPolar - dy * 0.0065, 0.35, 1.72);
    }
  };
  const onPointerUp = e => {
    camState.pointers.delete(e.pointerId);
    if (camState.pointers.size < 2) camState.lastDist = 0;
    if (camState.pointers.size === 0) { camState.dragging = false; dom.style.cursor = 'grab'; }
  };
  const onWheel = e => {
    e.preventDefault();
    camState.targetRadius = clamp(camState.targetRadius + e.deltaY * 0.0018, 1.1, 4.6);
  };

  dom.addEventListener('pointerdown', onPointerDown);
  dom.addEventListener('pointermove', onPointerMove);
  dom.addEventListener('pointerup', onPointerUp);
  dom.addEventListener('pointercancel', onPointerUp);
  dom.addEventListener('wheel', onWheel, { passive: false });

  function resize() {
    const w = Math.max(240, container.clientWidth);
    const h = Math.max(320, container.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  renderFigure(initialConfig);
  applyCameraPreset(initialConfig.studio?.mode === 'top' ? 'top' : initialConfig.studio?.mode === 'bottom' ? 'bottom' : 'three-quarter');
  camState.azimuth = camState.targetAzimuth;
  camState.polar = camState.targetPolar;
  camState.radius = camState.targetRadius;
  camState.focusY = camState.targetFocusY;

  // Tentative silencieuse de chargement automatique du modèle haute définition `.glb` s'il a été déposé dans cabine3d/models/
  loadGlbFromUrl(DEFAULT_GLB_URL, 'adonys-mannequin.glb', { silentNotFound: true });

  let rafId = 0;
  let lastTime = performance.now();
  function tick(now) {
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    if (camState.autoRotate && !camState.dragging) camState.targetAzimuth += dt * 0.42;
    const damp = 1 - Math.exp(-dt * 9.5);
    camState.azimuth = lerp(camState.azimuth, camState.targetAzimuth, damp);
    camState.polar = lerp(camState.polar, camState.targetPolar, damp);
    camState.radius = lerp(camState.radius, camState.targetRadius, damp);
    camState.focusY = lerp(camState.focusY, camState.targetFocusY, damp);
    const sinP = Math.sin(camState.polar);
    camera.position.set(
      Math.sin(camState.azimuth) * sinP * camState.radius,
      camState.focusY + Math.cos(camState.polar) * camState.radius,
      Math.cos(camState.azimuth) * sinP * camState.radius
    );
    camera.lookAt(0, camState.focusY, 0);
    renderer.render(scene, camera);
  }
  rafId = requestAnimationFrame(tick);

  return {
    update: renderFigure,
    setView(preset) { camState.autoRotate = false; applyCameraPreset(preset); },
    setAutoRotate(flag) { camState.autoRotate = Boolean(flag); },
    loadGlbFromFile,
    loadGlbFromUrl,
    clearCustomGlb,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      if (activeGlbRig) { activeGlbRig.dispose(); activeGlbRig = null; }
      clearGroup(figureRoot);
      clearGroup(guideRoot);
      texFactory.disposeAll();
      envTex.dispose();
      for (const m of Object.values(mats)) m.dispose();
      plinthGeo.dispose(); plinthMat.dispose();
      trimGeo.dispose(); trimMat.dispose();
      tickGeo.dispose(); tickMat.dispose();
      renderer.dispose();
    }
  };
}
