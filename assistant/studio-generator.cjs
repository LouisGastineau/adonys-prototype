'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_CF_IMAGE_MODEL = '@cf/black-forest-labs/flux-2-klein-4b';

const GARMENT_TOPS = {
  'polo-noir': {
    file: 'banque/polo noir/polo 4.jpg',
    label: 'deep charcoal-black textured cotton piqué long-sleeve polo shirt with structured folded polo collar, 2-button placket, subtle tonal black embroidered double-S monogram crest on the left chest, buttoned barrel cuffs, and clean straight-cut polo hem'
  },
  'polo-bordeaux': {
    file: 'banque/polo bordeau/polo 6.jpg',
    label: 'deep burgundy oxblood-wine (#561c24) textured cotton piqué long-sleeve polo shirt with structured folded polo collar, 2-button placket, subtle tonal burgundy embroidered double-S monogram crest on the left chest, buttoned barrel cuffs, and clean straight-cut polo hem'
  },
  'polo-ecru': {
    file: 'banque/polo creme/polo 2.jpg',
    label: 'warm cream-ivory textured cotton piqué long-sleeve polo shirt with structured folded polo collar, 2-button placket, subtle tonal cream embroidered double-S monogram crest on the left chest, buttoned barrel cuffs, and clean straight-cut polo hem'
  }
};

const GARMENT_BOTTOMS = {
  'chino-noir': {
    file: 'banque/chino noir/9.jpg',
    label: 'matte charcoal-black tailored cotton twill chino trousers worn smoothly down both legs'
  },
  'chino-ecru': {
    file: 'banque/chino creme/4.jpg',
    label: 'warm cream-ecru light-sand tailored cotton twill pleated chino trousers worn smoothly down both legs'
  },
  'chino-marine': {
    file: 'banque/chino bleu/3.jpg',
    label: 'deep slate navy-blue tailored cotton twill chino trousers worn smoothly down both legs'
  }
};

function studioBaseFilename(mode, topId, bottomId) {
  if (mode === 'top') return `top-${topId}.jpg`;
  if (mode === 'bottom') return `bottom-${bottomId}.jpg`;
  return `combo-${topId}-${bottomId}.jpg`;
}

function clampNum(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.round(Math.max(min, Math.min(max, n)) * 10) / 10;
}

function sanitizeStudioRequest(raw) {
  if (!raw || typeof raw !== 'object') {
    throw Object.assign(new Error('INVALID_PAYLOAD'), { status: 400 });
  }
  const mode = ['both', 'top', 'bottom'].includes(raw.mode) ? raw.mode : 'both';
  const topId = Object.prototype.hasOwnProperty.call(GARMENT_TOPS, raw.topId) ? raw.topId : 'polo-bordeaux';
  const bottomId = Object.prototype.hasOwnProperty.call(GARMENT_BOTTOMS, raw.bottomId) ? raw.bottomId : 'chino-ecru';
  const p = raw.params && typeof raw.params === 'object' ? raw.params : {};

  const stature = clampNum(p.stature, 120, 230, 178);
  const hips = clampNum(p.hips, 60, 220, 98);
  const thigh = clampNum(p.thigh, 35, 110, Math.round(hips * 0.585));

  const params = {
    stature,
    shoulders: clampNum(p.shoulders, 30, 70, 45),
    neck: clampNum(p.neck, 28, 65, 39),
    chest: clampNum(p.chest, 60, 200, 98),
    waist: clampNum(p.waist, 50, 200, 84),
    abdomen: clampNum(p.abdomen, 50, 220, 88),
    hips,
    back: clampNum(p.back, 30, 70, 45),
    inseam: clampNum(p.inseam, 55, 110, Math.round(stature * 0.455)),
    thigh,
    calf: clampNum(p.calf, 24, 70, Math.round(thigh * 0.65)),
    asymmetric: Boolean(p.asymmetric),
    armLeft: clampNum(p.armLeft, 40, 90, 63),
    armRight: clampNum(p.armRight, 40, 90, 63),
    topFit: ['Près du corps', 'Droite', 'Ample'].includes(p.topFit) ? p.topFit : 'Droite',
    wearing: ['Hors du pantalon', 'Rentrée'].includes(p.wearing) ? p.wearing : 'Hors du pantalon',
    pantsFit: ['Ajustée', 'Droite', 'Ample'].includes(p.pantsFit) ? p.pantsFit : 'Droite',
    pantsHem: ['Court (cheville)', 'Net sur chaussure', 'Classique (léger cassé)'].includes(p.pantsHem)
      ? p.pantsHem
      : 'Net sur chaussure'
  };

  const refs = [];
  if (Array.isArray(raw.referenceImages)) {
    for (const item of raw.referenceImages.slice(0, 2)) {
      if (!item || typeof item.data !== 'string') continue;
      if (!['base', 'top', 'bottom'].includes(item.role)) continue;
      const mimeType = item.mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
      const cleaned = item.data.replace(/[^A-Za-z0-9+/=]/g, '');
      if (!cleaned || cleaned.length > 480000) continue;
      refs.push({
        role: item.role,
        filename: `${item.role}.${mimeType === 'image/png' ? 'png' : 'jpg'}`,
        mimeType,
        buffer: Buffer.from(cleaned, 'base64')
      });
    }
  }

  return { mode, topId, bottomId, params, clientRefs: refs };
}

function describeBodyTransformation(p) {
  const cues = [];

  // 1. Stature & vertical proportion inside the fixed 3:4 studio frame (purely sculptural dummy wording)
  if (p.stature >= 192) {
    cues.push(`Elongate the inanimate fiberglass store mannequin's standing height noticeably to a very tall ${p.stature} cm retail display dummy with a longer torso, long slender mannequin legs (inseam ${p.inseam} cm), and longer arms filling more vertical height in the studio frame.`);
  } else if (p.stature >= 184) {
    cues.push(`Elongate the inanimate store mannequin slightly to a tall ${p.stature} cm retail display dummy with longer legs (inseam ${p.inseam} cm).`);
  } else if (p.stature <= 160) {
    cues.push(`Shorten the inanimate fiberglass store mannequin's vertical standing height noticeably to a very compact, shorter ${p.stature} cm retail display dummy with compact mannequin legs and torso proportionate to ${p.stature} cm, and clearly more empty warm-beige studio wall above the blank white egg-shaped mannequin head.`);
  } else if (p.stature <= 168) {
    cues.push(`Shorten the inanimate fiberglass store mannequin's vertical height to a compact ${p.stature} cm retail display dummy with compact mannequin legs proportionate to ${p.stature} cm and extra empty studio wall visible above the blank white egg-shaped mannequin head.`);
  } else if (p.stature <= 173) {
    cues.push(`Make the inanimate store mannequin slightly more compact (${p.stature} cm, inseam ${p.inseam} cm).`);
  } else {
    cues.push(`Keep a medium ${p.stature} cm standing mannequin height (inseam ${p.inseam} cm).`);
  }

  // 2. Fiberglass mannequin torso shell girth, shoulders, belly, hips & legs (zero human-model trigger terms)
  const drop = p.chest - p.waist;
  const bellyProminence = p.abdomen - p.waist;
  const maxMid = Math.max(p.waist, p.abdomen);

  if (maxMid >= 118 || p.chest >= 128) {
    cues.push(`Significantly widen and enlarge the inanimate fiberglass store mannequin's torso shell into a very wide, deeply rounded, broad-chested and full-bellied retail display dummy (shoulders ${p.shoulders} cm, chest ${p.chest} cm, waist ${p.waist} cm, abdomen ${p.abdomen} cm, hips ${p.hips} cm, thigh ${p.thigh} cm): broaden the mannequin shoulders and chest substantially, sculpt a prominently wide rounded mannequin belly pressing smoothly against the knit polo, and make the chino waistband, seat, and trouser thighs much wider — while keeping the oval head, neck, and hands 100% smooth matte blank off-white fiberglass plaster exactly as in input image 0.`);
  } else if (p.abdomen >= 100 || p.waist >= 95 || (p.abdomen >= 94 && bellyProminence >= 7)) {
    const degree = p.abdomen >= 110
      ? 'markedly broader, wider rounded-belly retail display mannequin shell with wide waist, fuller chest, wider hips, and thicker mannequin legs'
      : 'visibly fuller, wider rounded-midsection retail display mannequin shell with a soft rounded mannequin belly, broader waist, and fuller legs';
    cues.push(`Widen the inanimate fiberglass store mannequin from slim into a ${degree} (shoulders ${p.shoulders} cm, chest ${p.chest} cm, waist ${p.waist} cm, abdomen ${p.abdomen} cm, hips ${p.hips} cm, thigh ${p.thigh} cm): the polo knit stretches smoothly across the fuller mannequin chest and rounded mannequin midsection, and the chino trousers are visibly wider across the waist and thighs — while keeping the blank egg-shaped head, neck, and hands strictly smooth matte off-white fiberglass plaster exactly as in input image 0.`);
  } else if (p.shoulders >= 48 && drop >= 20) {
    cues.push(`Resculpt the inanimate fiberglass display mannequin into a distinctly broad-shouldered V-taper retail dummy (very wide shoulders ${p.shoulders} cm, broad deep chest ${p.chest} cm tapering sharply into a narrow ${p.waist} cm mannequin waist, broader upper sleeves and thighs ${p.thigh} cm).`);
  } else if (p.chest >= 110 && p.shoulders >= 47) {
    cues.push(`Resculpt the inanimate fiberglass display mannequin into a broad, thick-chested solid retail dummy (shoulders ${p.shoulders} cm, chest ${p.chest} cm, waist ${p.waist} cm, hips ${p.hips} cm, thighs ${p.thigh} cm).`);
  } else if (p.chest <= 93 && p.waist <= 80 && p.shoulders <= 43.5) {
    cues.push(`Slim down the inanimate fiberglass display mannequin into a visibly slender, narrow-shouldered retail dummy (narrow shoulders ${p.shoulders} cm, flat slim chest ${p.chest} cm, narrow ${p.waist} cm waist, lean narrow legs ${p.thigh} cm).`);
  } else {
    cues.push(`Sculpt balanced mannequin proportions (shoulders ${p.shoulders} cm, chest ${p.chest} cm, waist ${p.waist} cm, abdomen ${p.abdomen} cm, hips ${p.hips} cm, thighs ${p.thigh} cm).`);
  }

  if (p.shoulders >= 50 && !(p.shoulders >= 48 && drop >= 20) && !(maxMid >= 118 || p.chest >= 128)) {
    cues.push(`Make the mannequin shoulders visibly very wide and broad (${p.shoulders} cm).`);
  } else if (p.shoulders <= 41) {
    cues.push(`Make the mannequin shoulders visibly narrow and compact (${p.shoulders} cm).`);
  }

  if (p.asymmetric && Math.abs(p.armLeft - p.armRight) >= 2) {
    const shorter = p.armLeft < p.armRight ? 'left arm (viewer right)' : 'right arm (viewer left)';
    const longer = p.armLeft < p.armRight ? 'right arm (viewer left)' : 'left arm (viewer right)';
    cues.push(`Show subtle realistic arm-length asymmetry on the dummy: mannequin's ${shorter} is slightly shorter (${Math.min(p.armLeft, p.armRight)} cm) than the ${longer} (${Math.max(p.armLeft, p.armRight)} cm), with each knitted sleeve ending cleanly at its respective ivory plastic wrist.`);
  }

  return cues.join(' ');
}

function buildStudioPrompt(req) {
  const { mode, topId, bottomId, params: p } = req;
  const top = GARMENT_TOPS[topId];
  const bottom = GARMENT_BOTTOMS[bottomId];

  const topFitDesc = p.topFit === 'Près du corps'
    ? 'fitted slim cut hugging the chest, shoulders, and torso cleanly'
    : p.topFit === 'Ample'
      ? 'relaxed looser drape with comfortable extra fabric ease across chest, waist, and sleeves'
      : 'clean classic straight tailored fit';

  const wearingDesc = mode === 'both'
    ? (p.wearing === 'Rentrée'
      ? 'The polo hem is neatly tucked inside the trouser waistband so the waistband and front closure are cleanly visible.'
      : 'The polo is worn untucked with its clean straight-cut tailored bottom hem sitting smoothly across the top of the trouser waistband.')
    : 'The polo is worn untucked with its clean straight-cut tailored bottom hem sitting smoothly at the hips.';

  const pantsFitDesc = p.pantsFit === 'Ajustée'
    ? 'distinctly slim tapered narrow-leg chino trousers closely hugging the thighs, knees, and narrow tapered ankles'
    : p.pantsFit === 'Ample'
      ? 'distinctly wide relaxed loose-leg chino trousers with generous roomy extra fabric width through the hips, thighs, knees, and wide loose ankle openings'
      : 'classic straight tailored regular-fit chino leg';

  const hemDesc = p.pantsHem === 'Court (cheville)'
    ? 'cropped ankle-grazing trouser hem ending cleanly above the loafers with a narrow strip of smooth matte ivory mannequin ankle visible'
    : p.pantsHem === 'Classique (léger cassé)'
      ? 'classic full-length trouser hem with a visible soft fabric break resting gently over the top of the loafers'
      : 'clean no-break trouser hem meeting the top of the loafers neatly';

  const outfitBlock = mode === 'both'
    ? `GARMENTS WORN PROPERLY ON THE STORE MANNEQUIN (exact same colors, cotton piqué weave with subtle tonal chest monogram, buttoned cuffs, and cotton gabardine trousers from input image 0): Wearing the ${top.label} (${topFitDesc}; ${wearingDesc}) paired with the ${bottom.label} (${pantsFitDesc}; ${hemDesc}). Keep the polo bottom hem clean and straight across the waist, keep both long sleeves ending in crisp buttoned barrel cuffs at the ivory plastic wrists, and render the trouser leg width and hem break strictly matching the silhouette shown in input image 0 down to the dark brown suede loafers.`
    : mode === 'top'
      ? `GARMENT WORN PROPERLY ON THE STORE MANNEQUIN (exact same color, cotton piqué weave with subtle tonal chest monogram, and buttoned cuffs as input image 0): Wearing ONLY the ${top.label} (${topFitDesc}; ${wearingDesc}) on top with long sleeves ending in crisp buttoned barrel cuffs at the ivory plastic wrists, keeping the smooth off-white matte alabaster mannequin lower form from input image 0.`
      : `GARMENT WORN PROPERLY ON THE STORE MANNEQUIN (exact same color and cotton gabardine as input image 0): Bare smooth matte off-white fiberglass mannequin upper torso and arms identical to input image 0, wearing ONLY the ${bottom.label} (${pantsFitDesc}; ${hemDesc}) with leg width and hem break strictly matching the silhouette shown in input image 0.`;

  return [
    'Photorealistically re-render input image 0 as a studio product photograph of an inanimate matte off-white fiberglass retail store display mannequin matching the exact body silhouette, width, belly volume, shoulder breadth, leg thickness, and standing height shown in input image 0 (vertical 3:4 studio photograph).',
    'LOCKED INANIMATE MANNEQUIN IDENTITY (non-negotiable): Keep the inanimate fiberglass boutique display dummy style — smooth completely blank featureless matte off-white oval egg-shaped fiberglass mannequin head (solid blank plaster-white surface from chin to crown), smooth matte ivory mannequin neck, rigid pale-ivory matte plastic mannequin hands hanging naturally at the sides, dark brown suede loafers, seamless uniform warm beige-sandstone studio cyclorama backdrop, and soft diffused side-front studio lighting.',
    `MANNEQUIN SHELL PROPORTIONS (strictly preserve the reshaped body volume and silhouette from input image 0 and render natural cloth tension, seams, and realistic fabric drapery over it): ${describeBodyTransformation(p)}`,
    outfitBlock,
    'STRICT VISUAL CONSISTENCY: The subject MUST remain an inanimate matte off-white blank-headed fiberglass retail store display mannequin (solid blank ivory egg head, ivory fiberglass neck, and pale plastic mannequin hands); full dummy visible from top of blank oval head to loafers inside the frame; garments worn cleanly and continuously with crisp natural folds; seamless uniform studio wall with zero horizontal bands, zero floating items, zero text, zero watermarks.'
  ].join('\n\n');
}

function loadStudioBaseFromDisk(rootDir, req) {
  const filename = studioBaseFilename(req.mode, req.topId, req.bottomId);
  const filePath = path.join(rootDir, 'assets', 'cabine', 'studio', filename);
  if (!fs.existsSync(filePath)) return [];
  return [{
    role: 'base',
    filename,
    mimeType: 'image/jpeg',
    buffer: fs.readFileSync(filePath)
  }];
}

function redactSecrets(text, secrets = []) {
  let out = String(text || '');
  for (const s of secrets) {
    if (s && s.length >= 6) out = out.split(s).join('[REDACTED]');
  }
  return out;
}

async function generateWithCloudflareRest({ accountId, apiToken, model, prompt, refs }) {
  const activeModel = model || DEFAULT_CF_IMAGE_MODEL;
  const form = new FormData();
  form.append('prompt', prompt);
  form.append('width', '768');
  form.append('height', '1024');
  if (activeModel.includes('flux-2-dev')) {
    form.append('steps', '20');
  }
  refs.slice(0, 1).forEach((ref, idx) => {
    const blob = new Blob([ref.buffer], { type: ref.mimeType });
    form.append(`input_image_${idx}`, blob, ref.filename || `ref_${idx}.jpg`);
  });

  const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${activeModel}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiToken}` },
    body: form
  });

  if (!res.ok) {
    const rawDetail = await res.text().catch(() => '');
    const err = new Error(`CF_AI_IMAGE_ERROR_${res.status}`);
    if (res.status === 401 || res.status === 403) {
      err.status = 401;
      err.code = 'INVALID_API_KEY';
    } else if (res.status === 429) {
      err.status = 429;
      err.code = 'QUOTA_EXCEEDED';
    } else {
      err.status = 502;
    }
    err.detail = redactSecrets(rawDetail, [accountId, apiToken]).slice(0, 320);
    throw err;
  }

  const contentType = String(res.headers.get('content-type') || '').toLowerCase();
  if (contentType.startsWith('image/')) {
    const buf = Buffer.from(await res.arrayBuffer());
    return {
      image: `data:${contentType.split(';')[0]};base64,${buf.toString('base64')}`,
      provider: 'Cloudflare Workers AI',
      model: activeModel
    };
  }

  const payload = await res.json();
  const b64 = payload?.result?.image || payload?.image;
  if (!b64) {
    const err = new Error('CF_AI_EMPTY_IMAGE');
    err.status = 502;
    err.detail = redactSecrets(JSON.stringify(payload?.errors || 'empty'), [accountId, apiToken]).slice(0, 300);
    throw err;
  }
  const mime = b64.startsWith('/9j/') ? 'image/jpeg' : 'image/png';
  return {
    image: `data:${mime};base64,${b64}`,
    provider: 'Cloudflare Workers AI',
    model: activeModel
  };
}

function getStudioProviderStatus(env = process.env) {
  const hasCf = Boolean((env.CF_ACCOUNT_ID || '').trim() && (env.CF_API_TOKEN || '').trim());
  if (hasCf) {
    return {
      configured: true,
      provider: 'Cloudflare Workers AI (FLUX.2)',
      model: env.CF_IMAGE_MODEL || DEFAULT_CF_IMAGE_MODEL
    };
  }
  return {
    configured: false,
    provider: 'Cloudflare Workers AI non configuré',
    model: null
  };
}

async function generateStudioImage({ rootDir, payload, env = process.env }) {
  const status = getStudioProviderStatus(env);
  if (!status.configured) {
    throw Object.assign(new Error('API_NOT_CONFIGURED'), { status: 503, code: 'API_NOT_CONFIGURED' });
  }

  const req = sanitizeStudioRequest(payload);
  // Toujours utiliser la référence studio déjà portée (<=512px) pour éviter tout artefact de vêtement plié
  const baseClientRef = req.clientRefs.find(r => r.role === 'base');
  const refs = baseClientRef ? [baseClientRef] : loadStudioBaseFromDisk(rootDir, req);
  const prompt = buildStudioPrompt(req);

  const out = await generateWithCloudflareRest({
    accountId: env.CF_ACCOUNT_ID.trim(),
    apiToken: env.CF_API_TOKEN.trim(),
    model: env.CF_IMAGE_MODEL || DEFAULT_CF_IMAGE_MODEL,
    prompt,
    refs
  });
  return { ...out, params: req.params };
}

module.exports = {
  DEFAULT_CF_IMAGE_MODEL,
  sanitizeStudioRequest,
  buildStudioPrompt,
  getStudioProviderStatus,
  generateStudioImage
};
