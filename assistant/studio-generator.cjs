'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_CF_IMAGE_MODEL = '@cf/black-forest-labs/flux-2-klein-4b';

const GARMENT_TOPS = {
  'polo-noir': {
    file: 'haut-polo-noir.jpg',
    label: 'deep charcoal-black fine-gauge merino knit long-sleeve polo sweater, soft folded knit collar, 3-button placket with dark horn buttons (top button subtly undone), ribbed cuffs and ribbed waist hem'
  },
  'polo-bordeaux': {
    file: 'haut-polo-bordeaux.jpg',
    label: 'rich deep burgundy oxblood-wine fine-gauge merino knit long-sleeve polo sweater, soft folded knit collar, 3-button placket with tonal burgundy buttons, ribbed cuffs and ribbed waist hem'
  },
  'polo-ecru': {
    file: 'haut-polo-ecru.jpg',
    label: 'luminous warm ecru cream-ivory fine-gauge knit long-sleeve polo sweater, soft folded knit collar, tonal light buttons, ribbed cuffs and ribbed waist hem'
  }
};

const GARMENT_BOTTOMS = {
  'chino-noir': {
    file: 'bas-chino-noir.jpg',
    label: 'matte charcoal-black cotton twill tailored chino trousers, clean flat front, slanted side pockets, tortoiseshell waist button, belt loops'
  },
  'chino-ecru': {
    file: 'bas-chino-ecru.jpg',
    label: 'warm cream-ecru light-sand cotton twill tailored chino trousers with subtle single front pleats, clean waistband with belt loops, slanted side pockets'
  },
  'chino-marine': {
    file: 'bas-chino-marine.jpg',
    label: 'deep slate navy-blue matte cotton twill tailored chino trousers, clean flat front, slanted side pockets, belt loops'
  }
};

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

  const stature = clampNum(p.stature, 152, 208, 178);
  const hips = clampNum(p.hips, 82, 138, 98);
  const thigh = clampNum(p.thigh, 44, 78, Math.round(hips * 0.585));

  const params = {
    stature,
    shoulders: clampNum(p.shoulders, 36, 58, 45),
    neck: clampNum(p.neck, 33, 50, 39),
    chest: clampNum(p.chest, 78, 138, 98),
    waist: clampNum(p.waist, 66, 132, 84),
    abdomen: clampNum(p.abdomen, 68, 142, 88),
    hips,
    back: clampNum(p.back, 36, 56, 45),
    inseam: clampNum(p.inseam, 66, 98, Math.round(stature * 0.455)),
    thigh,
    calf: clampNum(p.calf, 29, 50, Math.round(thigh * 0.65)),
    asymmetric: Boolean(p.asymmetric),
    armLeft: clampNum(p.armLeft, 48, 78, 63),
    armRight: clampNum(p.armRight, 48, 78, 63),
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
      if (!['top', 'bottom'].includes(item.role)) continue;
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

function describeProportions(p) {
  const cues = [];

  if (p.stature >= 192) {
    cues.push(`Very tall, elongated standing stature (${p.stature} cm): long torso, long slender limbs, elevated shoulder line occupying noticeably more vertical height inside the full-length frame.`);
  } else if (p.stature >= 184) {
    cues.push(`Tall standing stature (${p.stature} cm): elongated proportions and longer limbs.`);
  } else if (p.stature <= 168) {
    cues.push(`Noticeably compact, shorter standing stature (${p.stature} cm): shorter torso and legs, lower center of gravity, visibly shorter total height inside the fixed studio frame with extra empty studio backdrop above the head.`);
  } else if (p.stature <= 173) {
    cues.push(`Slightly compact stature (${p.stature} cm): modestly shorter legs and torso.`);
  } else {
    cues.push(`Balanced medium stature (${p.stature} cm).`);
  }

  const drop = p.chest - p.waist;
  const bellyProminence = p.abdomen - p.waist;

  if (p.abdomen >= 102 || p.waist >= 96 || (p.abdomen >= 96 && bellyProminence >= 7)) {
    const bellyDegree = p.abdomen >= 112 ? 'heavyset stocky build with a noticeably large, round protruding belly, wide thick waist, and broad heavy chest' : 'stocky fuller physique with a visible rounded belly and wider waist';
    cues.push(`Plus-size / fuller ${bellyDegree} (chest ${p.chest} cm, waist ${p.waist} cm, abdomen ${p.abdomen} cm, hips ${p.hips} cm, neck ${p.neck} cm): visibly wide thick torso, clear round abdominal fullness pushing softly against the polo hem, fuller wider hips and heavier thighs — strictly NOT a slim or athletic mannequin.`);
  } else if (p.shoulders >= 48 && drop >= 20) {
    cues.push(`Dramatic broad-shouldered athletic V-taper physique (very wide muscular shoulders ${p.shoulders} cm, broad thick chest ${p.chest} cm tapering sharply into a tight slim ${p.waist} cm waist, hips ${p.hips} cm): visibly wide heroic shoulder span, defined chest volume, narrow trim waist, muscular upper arms.`);
  } else if (p.chest >= 110 && p.shoulders >= 47) {
    cues.push(`Broad sturdy solid build (shoulders ${p.shoulders} cm, chest ${p.chest} cm, waist ${p.waist} cm, hips ${p.hips} cm): wide square shoulders, deep thick chest, solid full torso.`);
  } else if (p.chest <= 93 && p.waist <= 80 && p.shoulders <= 43.5) {
    cues.push(`Very slender, lean narrow frame (shoulders ${p.shoulders} cm, chest ${p.chest} cm, waist ${p.waist} cm, hips ${p.hips} cm): narrow trim shoulders, flat slim chest, very narrow waist and lean thin arms.`);
  } else {
    cues.push(`Proportioned classic medium torso (shoulders ${p.shoulders} cm, chest ${p.chest} cm, waist ${p.waist} cm, abdomen ${p.abdomen} cm, hips ${p.hips} cm).`);
  }

  if (p.shoulders >= 50 && !(p.shoulders >= 48 && drop >= 20)) {
    cues.push(`Very wide broad shoulder span (${p.shoulders} cm).`);
  } else if (p.shoulders <= 41) {
    cues.push(`Narrow delicate shoulder span (${p.shoulders} cm).`);
  }

  const legParts = [];
  if (p.inseam >= 88) legParts.push(`noticeably long legs (inseam ${p.inseam} cm)`);
  else if (p.inseam <= 75) legParts.push(`shorter compact legs (inseam ${p.inseam} cm)`);
  else legParts.push(`inseam ${p.inseam} cm`);

  if (p.thigh >= 63) legParts.push(`full muscular/thick thighs (${p.thigh} cm) and fuller calves (${p.calf} cm)`);
  else if (p.thigh <= 52) legParts.push(`slim slender thighs (${p.thigh} cm) and narrow calves (${p.calf} cm)`);
  else legParts.push(`medium thighs (${p.thigh} cm) and calves (${p.calf} cm)`);

  cues.push(`Lower body proportions: ${legParts.join(', ')}.`);

  if (p.asymmetric && Math.abs(p.armLeft - p.armRight) >= 2) {
    const shorter = p.armLeft < p.armRight ? 'left arm (viewer right)' : 'right arm (viewer left)';
    const longer = p.armLeft < p.armRight ? 'right arm (viewer left)' : 'left arm (viewer right)';
    cues.push(`Visible subtle left/right arm asymmetry: mannequin's ${shorter} is ${Math.min(p.armLeft, p.armRight)} cm while ${longer} is ${Math.max(p.armLeft, p.armRight)} cm, with each sleeve tailored cleanly to its exact wrist.`);
  } else if (p.armLeft >= 68) {
    cues.push(`Long arms (${p.armLeft} cm) with elongated sleeves.`);
  } else if (p.armLeft <= 58) {
    cues.push(`Shorter arms (${p.armLeft} cm) with proportionately shorter sleeves.`);
  }

  return cues.join(' ');
}

function buildStudioPrompt(req, imageIndexMap) {
  const { mode, topId, bottomId, params: p } = req;
  const top = GARMENT_TOPS[topId];
  const bottom = GARMENT_BOTTOMS[bottomId];

  const topFitDesc = p.topFit === 'Près du corps'
    ? 'close-fitting slim tailored cut following the chest, shoulders, and torso contours cleanly'
    : p.topFit === 'Ample'
      ? 'relaxed generous loose drape with soft ease across chest, waist, and sleeves'
      : 'clean classic straight tailored drape with balanced breathing room';

  const wearingDesc = mode === 'both'
    ? (p.wearing === 'Rentrée'
      ? 'The knit polo hem is neatly tucked inside the waistband of the trousers, clearly showing the tailored trouser waistband and front closure.'
      : 'The knit polo is worn untucked over the trousers with its ribbed hem sitting cleanly at mid-hip.')
    : 'The knit polo is worn untucked with its ribbed hem resting naturally at hip level.';

  const pantsFitDesc = p.pantsFit === 'Ajustée'
    ? 'slim tapered tailored leg following the thigh and calf smoothly'
    : p.pantsFit === 'Ample'
      ? 'relaxed wide straight leg with generous flowing cotton twill ease'
      : 'classic straight tailored chino leg';

  const hemDesc = p.pantsHem === 'Court (cheville)'
    ? 'cropped ankle-length hem ending cleanly just above the ankle bone with zero break'
    : p.pantsHem === 'Classique (léger cassé)'
      ? 'full-length hem with a subtle classic single break at the instep'
      : 'clean no-break hem resting neatly at the ankle/instep';

  const topRefNote = Number.isInteger(imageIndexMap.top)
    ? ` (reproduce exact color, fine knit texture, collar, buttons, and cuffs from input image ${imageIndexMap.top})`
    : '';
  const botRefNote = Number.isInteger(imageIndexMap.bottom)
    ? ` (reproduce exact color, cotton twill texture, pockets, pleats, and waistband from input image ${imageIndexMap.bottom})`
    : '';

  const outfitLines = [];
  if (mode === 'both') {
    outfitLines.push(
      `TOP GARMENT${topRefNote}: ${top.label}. Fit: ${topFitDesc}. ${wearingDesc}`,
      `BOTTOM GARMENT${botRefNote}: ${bottom.label}. Fit: ${pantsFitDesc}, ${hemDesc}.`
    );
  } else if (mode === 'top') {
    outfitLines.push(
      `TOP GARMENT ONLY${topRefNote}: ${top.label}. Fit: ${topFitDesc}. ${wearingDesc}`,
      'LOWER BODY: No trousers — keep the mannequin lower body in minimal smooth matte warm-alabaster sculptural mannequin form (seamless neutral plaster-stone atelier briefs/legs) so the focus stays 100% on the polo sweater.'
    );
  } else {
    outfitLines.push(
      'UPPER BODY: Bare sculptural matte warm-alabaster faceless atelier mannequin torso and arms (no shirt, no top garment) so the focus stays 100% on the trousers.',
      `BOTTOM GARMENT ONLY${botRefNote}: ${bottom.label}. Fit: ${pantsFitDesc}, ${hemDesc}.`
    );
  }

  return [
    'High-fashion Parisian bespoke atelier lookbook studio photograph (3:4 vertical portrait).',
    'SUBJECT: A single full-length standing luxury boutique display mannequin made of smooth matte warm-alabaster off-white plaster, WITH a complete sculpted smooth blank egg-shaped head (full abstract mannequin head present — NOT headless — completely smooth and featureless with zero eyes, zero nose, zero mouth, zero hair, zero human skin). Natural relaxed standing posture facing straight front toward the camera, arms resting cleanly along the sides, barefoot matte alabaster sculpted feet standing squarely on the studio floor.',
    `EXACT MANNEQUIN BODY PROPORTIONS (sculpt this brand-new mannequin accurately to these exact anatomical measurements): ${describeProportions(p)}`,
    ...outfitLines,
    'STUDIO & LIGHTING: Seamless matte warm sandstone-beige cyclorama backdrop (#e3d7c7 tone) curving smoothly into a matching studio floor, soft diffused architectural side-front lighting, delicate natural contact shadow beneath the feet, crisp fabric knit and twill micro-texture, subtle authentic garment folds matching the mannequin body volume.',
    'STRICT CONSTRAINTS: Full body visible from the top of the smooth blank mannequin head down to the feet with clean framing margins; NOT headless; no human face, no text, no watermark, no brand labels, no shoes, no props, photorealistic editorial photography.'
  ].join('\n\n');
}

function loadGarmentReferencesFromDisk(rootDir, req) {
  const refs = [];
  const indexMap = {};
  const cabineDir = path.join(rootDir, 'assets', 'cabine');

  if (req.mode !== 'bottom') {
    const filePath = path.join(cabineDir, GARMENT_TOPS[req.topId].file);
    if (fs.existsSync(filePath)) {
      indexMap.top = refs.length;
      refs.push({
        role: 'top',
        filename: GARMENT_TOPS[req.topId].file,
        mimeType: 'image/jpeg',
        buffer: fs.readFileSync(filePath)
      });
    }
  }
  if (req.mode !== 'top') {
    const filePath = path.join(cabineDir, GARMENT_BOTTOMS[req.bottomId].file);
    if (fs.existsSync(filePath)) {
      indexMap.bottom = refs.length;
      refs.push({
        role: 'bottom',
        filename: GARMENT_BOTTOMS[req.bottomId].file,
        mimeType: 'image/jpeg',
        buffer: fs.readFileSync(filePath)
      });
    }
  }
  return { refs, indexMap };
}

function buildRefsFromClient(clientRefs) {
  const indexMap = {};
  clientRefs.forEach((ref, idx) => { indexMap[ref.role] = idx; });
  return { refs: clientRefs, indexMap };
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
  refs.slice(0, 4).forEach((ref, idx) => {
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
  // Privilégier les images <=512px préparées par le navigateur (format optimal FLUX.2)
  const { refs, indexMap } = req.clientRefs.length > 0
    ? buildRefsFromClient(req.clientRefs)
    : loadGarmentReferencesFromDisk(rootDir, req);
  const prompt = buildStudioPrompt(req, indexMap);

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
