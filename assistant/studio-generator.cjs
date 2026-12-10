'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_CF_IMAGE_MODEL = '@cf/black-forest-labs/flux-2-klein-4b';

const GARMENT_TOPS = {
  'polo-noir': {
    file: 'haut-polo-noir.jpg',
    label: 'deep charcoal-black fine-gauge merino knit long-sleeve polo sweater with folded knit collar, 3-button placket, and full-length sleeves to the wrists'
  },
  'polo-bordeaux': {
    file: 'haut-polo-bordeaux.jpg',
    label: 'deep burgundy oxblood-wine fine-gauge merino knit long-sleeve polo sweater with folded knit collar, 3-button placket, and full-length sleeves to the wrists'
  },
  'polo-ecru': {
    file: 'haut-polo-ecru.jpg',
    label: 'warm cream-ecru ivory fine-gauge merino knit long-sleeve polo sweater with folded knit collar, tonal buttons, and full-length sleeves to the wrists'
  }
};

const GARMENT_BOTTOMS = {
  'chino-noir': {
    file: 'bas-chino-noir.jpg',
    label: 'matte charcoal-black tailored cotton twill chino trousers worn smoothly down both legs'
  },
  'chino-ecru': {
    file: 'bas-chino-ecru.jpg',
    label: 'warm cream-ecru light-sand tailored cotton twill pleated chino trousers worn smoothly down both legs'
  },
  'chino-marine': {
    file: 'bas-chino-marine.jpg',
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

  // 1. Stature & vertical proportion inside the fixed 3:4 studio frame
  if (p.stature >= 192) {
    cues.push(`Reshape the mannequin to a noticeably TALL, elongated ${p.stature} cm stature with a longer torso, noticeably longer legs (inseam ${p.inseam} cm), and longer arms, filling more vertical height in the frame.`);
  } else if (p.stature >= 184) {
    cues.push(`Reshape the mannequin to a tall ${p.stature} cm stature with elongated legs (inseam ${p.inseam} cm) and slightly longer torso.`);
  } else if (p.stature <= 168) {
    cues.push(`Reshape the mannequin to a noticeably petite, compact ${p.stature} cm stature with a compact torso, lower overall height (inseam ${p.inseam} cm), and clearly more empty studio wall visible above the mannequin's head.`);
  } else if (p.stature <= 173) {
    cues.push(`Reshape the mannequin to a slightly compact ${p.stature} cm stature (inseam ${p.inseam} cm).`);
  } else {
    cues.push(`Keep a medium ${p.stature} cm standing height (inseam ${p.inseam} cm).`);
  }

  // 2. Torso girth, shoulders, belly, hips & thighs
  const drop = p.chest - p.waist;
  const bellyProminence = p.abdomen - p.waist;

  if (p.abdomen >= 100 || p.waist >= 95 || (p.abdomen >= 94 && bellyProminence >= 7)) {
    const degree = p.abdomen >= 112
      ? 'markedly heavyset, stocky plus-size build with a prominently wide, rounded belly, thick broad waist, fuller heavy chest, wider hips, and thicker heavier thighs'
      : 'visibly fuller, heavier rounded midsection with a soft belly, wider waist, broader chest, and fuller thighs';
    cues.push(`Transform the mannequin's body from slim to a ${degree} (chest ${p.chest} cm, waist ${p.waist} cm, abdomen ${p.abdomen} cm, hips ${p.hips} cm, thigh ${p.thigh} cm): the polo knit stretches smoothly and naturally over the fuller chest and rounded stomach, and the trousers are noticeably wider across the waist, seat, and thighs.`);
  } else if (p.shoulders >= 48 && drop >= 20) {
    cues.push(`Transform the mannequin's body into a distinctly BROAD-SHOULDERED, muscular athletic V-taper build (very wide shoulders ${p.shoulders} cm, broad expanded chest ${p.chest} cm tapering sharply into a narrow slim ${p.waist} cm waist, athletic muscular arms and thighs ${p.thigh} cm).`);
  } else if (p.chest >= 110 && p.shoulders >= 47) {
    cues.push(`Transform the mannequin's body into a broad, sturdy, thick-chested solid physique (shoulders ${p.shoulders} cm, chest ${p.chest} cm, waist ${p.waist} cm, hips ${p.hips} cm, thighs ${p.thigh} cm).`);
  } else if (p.chest <= 93 && p.waist <= 80 && p.shoulders <= 43.5) {
    cues.push(`Transform the mannequin's body into a visibly SLENDER, lean, narrow-shouldered frame (narrow shoulders ${p.shoulders} cm, flat slim chest ${p.chest} cm, narrow waist ${p.waist} cm, slim lean thighs ${p.thigh} cm).`);
  } else {
    cues.push(`Sculpt balanced proportions (shoulders ${p.shoulders} cm, chest ${p.chest} cm, waist ${p.waist} cm, abdomen ${p.abdomen} cm, hips ${p.hips} cm, thighs ${p.thigh} cm).`);
  }

  if (p.shoulders >= 50 && !(p.shoulders >= 48 && drop >= 20)) {
    cues.push(`Make the shoulders visibly very wide and broad (${p.shoulders} cm).`);
  } else if (p.shoulders <= 41) {
    cues.push(`Make the shoulders visibly narrow and compact (${p.shoulders} cm).`);
  }

  if (p.asymmetric && Math.abs(p.armLeft - p.armRight) >= 2) {
    const shorter = p.armLeft < p.armRight ? 'left arm (viewer right)' : 'right arm (viewer left)';
    const longer = p.armLeft < p.armRight ? 'right arm (viewer left)' : 'left arm (viewer right)';
    cues.push(`Show subtle realistic arm-length asymmetry: mannequin's ${shorter} is slightly shorter (${Math.min(p.armLeft, p.armRight)} cm) than the ${longer} (${Math.max(p.armLeft, p.armRight)} cm), with each knitted sleeve ending cleanly at its respective wrist.`);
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
      ? 'The polo hem is neatly tucked inside the trouser waistband so the waistband and front pleats/closure are cleanly visible.'
      : 'The polo is worn untucked with its ribbed bottom hem sitting smoothly over the top of the trouser waistband.')
    : 'The polo is worn untucked with its ribbed bottom hem sitting smoothly at the hips.';

  const pantsFitDesc = p.pantsFit === 'Ajustée'
    ? 'slim tapered leg closely following thigh and calf'
    : p.pantsFit === 'Ample'
      ? 'relaxed wider straight leg with generous drape'
      : 'classic straight tailored chino leg';

  const hemDesc = p.pantsHem === 'Court (cheville)'
    ? 'ankle-grazing trouser hem ending cleanly just above the top of the loafers'
    : p.pantsHem === 'Classique (léger cassé)'
      ? 'classic full-length trouser hem with a subtle gentle break resting on the loafers'
      : 'clean no-break trouser hem meeting the top of the loafers neatly';

  const outfitBlock = mode === 'both'
    ? `GARMENTS WORN PROPERLY ON THE MANNEQUIN (exact same colors and fabrics as input image 0): Wearing the ${top.label} (${topFitDesc}; ${wearingDesc}) paired with the ${bottom.label} (${pantsFitDesc}; ${hemDesc}). Both knitted sleeves completely cover the full length of both arms continuously from shoulder to wrist, and the trousers cover both legs continuously from waist to loafers.`
    : mode === 'top'
      ? `GARMENT WORN PROPERLY ON THE MANNEQUIN (exact same color and fabric as input image 0): Wearing ONLY the ${top.label} (${topFitDesc}; ${wearingDesc}) on top with full uninterrupted knitted sleeves covering both arms from shoulder to wrist, keeping the neutral alabaster mannequin lower body from image 0.`
      : `GARMENT WORN PROPERLY ON THE MANNEQUIN (exact same color and fabric as input image 0): Bare sculptural matte alabaster mannequin upper torso and arms as in image 0, wearing ONLY the ${bottom.label} (${pantsFitDesc}; ${hemDesc}) worn cleanly from the waist down both legs.`;

  return [
    'Edit input image 0 to produce a standardized Parisian luxury fashion lookbook studio photograph (3:4 vertical portrait).',
    'STRICT VISUAL STANDARDIZATION: Keep the EXACT same aesthetic as input image 0 — a single full-length standing faceless boutique mannequin in smooth matte warm-alabaster plaster with a complete featureless egg-shaped head, relaxed natural arms hanging cleanly at the sides, sculpted hands, brown suede loafers, same seamless warm beige-sandstone studio cyclorama backdrop, and same soft diffused editorial lighting.',
    `BODY PROPORTION RESCULPTING (essential — visibly update the mannequin silhouette to these exact client measurements): ${describeBodyTransformation(p)}`,
    outfitBlock,
    'ABSOLUTE RULES: Every garment is worn naturally and continuously on the mannequin body with realistic fabric drape and creases; keep uninterrupted full-length knitted sleeves covering the forearms down to the wrists; keep the full mannequin head-to-shoe inside the frame; zero folded or extra floating garments, no human face, no text, no watermark.'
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
