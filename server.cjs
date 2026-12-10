'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { askGeminiBrain, DEFAULT_MODEL } = require('./assistant/brain.cjs');
const { getStudioProviderStatus, generateStudioImage } = require('./assistant/studio-generator.cjs');

const root = __dirname;
const port = Number(process.env.PORT || 5173);
const files = new Set(['/favicon.ico', '/assets/favicon-32.png', '/assets/favicon-192.png', '/assets/apple-touch-icon.png', '/assets/chemise-photo.jpg', '/assets/chino-photo.jpg', '/assets/chemise-essentielle.svg', '/index.html', '/app.js', '/styles.css', '/cabine3d/studio.js', '/cabine3d/three.module.min.js', '/cabine3d/GLTFLoader.js', '/cabine3d/BufferGeometryUtils.js', '/assets/logo-bordeaux.png', '/assets/logo-beige.png', '/assets/monogramme.png', '/assets/banque/LOGO ADONIS - bordeaux/Logo Adonis-24.png', '/assets/banque/LOGO ADONIS - crème/Logo Adonis-25.png', '/assets/banque/Video Project 1.mp4', '/assets/assistant/conseiller.png', '/assets/assistant/conseillere.png']);
const MAX_BODY_BYTES = 24 * 1024;
const MAX_STUDIO_BODY_BYTES = 1200 * 1024;
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_REQUESTS = 40;
const STUDIO_RATE_WINDOW_MS = 10 * 60 * 1000;
const STUDIO_RATE_MAX_REQUESTS = 15;
const ipBuckets = new Map();
const studioIpBuckets = new Map();

// Lit le fichier .env local (rechargé à chaud pour la Cabine Studio IA sans redémarrer)
function parseLocalEnvFile() {
  const envPath = path.join(root, '.env');
  const parsed = {};
  if (!fs.existsSync(envPath)) return parsed;
  for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (val) parsed[key] = val;
  }
  return parsed;
}
function getRuntimeEnv() {
  return { ...parseLocalEnvFile(), ...Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== undefined && v !== '')) };
}
for (const [k, v] of Object.entries(parseLocalEnvFile())) {
  if (!(k in process.env)) process.env[k] = v;
}

function loadKnowledgeModules() {
  const dir = path.join(root, 'assistant', 'knowledge');
  const map = {};
  if (!fs.existsSync(dir)) return map;
  for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.md')).sort()) {
    map[file] = fs.readFileSync(path.join(dir, file), 'utf8');
  }
  return map;
}

function isRateLimited(ip, buckets = ipBuckets, windowMs = RATE_WINDOW_MS, maxReq = RATE_MAX_REQUESTS) {
  const now = Date.now();
  const list = (buckets.get(ip) || []).filter(t => now - t < windowMs);
  if (list.length >= maxReq) {
    buckets.set(ip, list);
    return true;
  }
  list.push(now);
  buckets.set(ip, list);
  return false;
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer'
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', chunk => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(Object.assign(new Error('TOO_LARGE'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('INVALID_JSON'), { status: 400 }));
      }
    });
    req.on('error', () => reject(Object.assign(new Error('READ_ERROR'), { status: 400 })));
  });
}

for (const name of fs.readdirSync(path.join(root, 'assets', 'banque'))) {
  if (/^[a-f0-9]+\.jpg$/.test(name)) files.add('/assets/banque/' + name);
}
for (const folder of ['chino bleu', 'chino creme', 'chino noir', 'polo bordeau', 'polo creme', 'polo noir']) {
  const dir = path.join(root, 'assets', 'banque', folder);
  if (fs.existsSync(dir)) {
    for (const name of fs.readdirSync(dir)) {
      if (/^[a-z0-9 ._-]+\.(jpg|jpeg|png|webp)$/i.test(name)) files.add(`/assets/banque/${folder}/${name}`);
    }
  }
}
for (const name of fs.readdirSync(path.join(root, 'assets', 'fonts'))) {
  if (/^[a-z-]+\.(ttf|otf)$/.test(name)) files.add('/assets/fonts/' + name);
}
const cabineAssetsDir = path.join(root, 'assets', 'cabine');
if (fs.existsSync(cabineAssetsDir)) {
  for (const name of fs.readdirSync(cabineAssetsDir)) {
    if (/^[a-z0-9-]+\.(jpg|jpeg|png|webp)$/i.test(name)) files.add('/assets/cabine/' + name);
  }
}
const cabineStudioDir = path.join(root, 'assets', 'cabine', 'studio');
if (fs.existsSync(cabineStudioDir)) {
  for (const name of fs.readdirSync(cabineStudioDir)) {
    if (/^[a-z0-9-]+\.(jpg|jpeg|png|webp)$/i.test(name)) files.add('/assets/cabine/studio/' + name);
  }
}
const inspirationsDir = path.join(root, 'assets', 'inspirations');
if (fs.existsSync(inspirationsDir)) {
  for (const name of fs.readdirSync(inspirationsDir)) {
    if (/^[a-z0-9-]+\.(jpg|jpeg|png|webp)$/i.test(name)) files.add('/assets/inspirations/' + name);
  }
}
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.mp4': 'video/mp4',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf'
};

http.createServer(async (req, res) => {
  let url;
  try {
    url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400);
    return res.end();
  }

  // Endpoint de statut du conseiller IA local
  if (url === '/api/health' && req.method === 'GET') {
    const knowledge = loadKnowledgeModules();
    return sendJson(res, 200, {
      ok: true,
      configured: Boolean(process.env.GEMINI_API_KEY),
      provider: 'Gemini 2.5 Flash',
      model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
      modules: Object.keys(knowledge).length
    });
  }

  // Endpoint local du Cerveau de réflexion Gemini
  if (url === '/api/chat' && req.method === 'POST') {
    if (!process.env.GEMINI_API_KEY) {
      return sendJson(res, 503, { error: 'GEMINI_API_KEY absente. Créez un fichier .env à partir de .env.example.' });
    }
    const ip = req.socket?.remoteAddress || '127.0.0.1';
    if (isRateLimited(ip)) {
      return sendJson(res, 429, { error: 'Trop de requêtes. Patientez quelques instants.' });
    }
    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      return sendJson(res, err.status || 400, { error: err.status === 413 ? 'Requête trop volumineuse.' : 'Format JSON invalide.' });
    }
    try {
      const knowledgeMap = loadKnowledgeModules();
      const result = await askGeminiBrain({
        apiKey: process.env.GEMINI_API_KEY,
        model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
        messages: body.messages,
        context: body.context,
        knowledgeMap,
        assistantName: typeof body.assistantName === 'string' ? body.assistantName.slice(0, 60) : undefined,
        persona: body.persona === 'femme' ? 'femme' : 'homme'
      });
      return sendJson(res, 200, result);
    } catch (err) {
      if (err.message === 'EMPTY_MESSAGE') return sendJson(res, 400, { error: 'Message manquant.' });
      if (err.status === 429) return sendJson(res, 429, { error: 'Le conseiller est momentanément sollicité. Réessayez dans quelques secondes.' });
      return sendJson(res, 502, { error: 'Impossible de joindre le conseiller pour le moment.' });
    }
  }

  // Endpoint de statut du moteur Studio Photo IA (Option B — Cloudflare Workers AI)
  if (url === '/api/studio-health' && req.method === 'GET') {
    const status = getStudioProviderStatus(getRuntimeEnv());
    return sendJson(res, 200, { ok: true, ...status });
  }

  // Endpoint de génération d'image Studio Photo IA à la demande aux mensurations
  if (url === '/api/studio-generate' && req.method === 'POST') {
    const ip = req.socket?.remoteAddress || '127.0.0.1';
    if (isRateLimited(ip, studioIpBuckets, STUDIO_RATE_WINDOW_MS, STUDIO_RATE_MAX_REQUESTS)) {
      return sendJson(res, 429, { error: 'Trop de générations d’images en quelques minutes. Patientez un instant.' });
    }
    let body;
    try {
      body = await readJsonBody(req, MAX_STUDIO_BODY_BYTES);
    } catch (err) {
      return sendJson(res, err.status || 400, { error: err.status === 413 ? 'Requête trop volumineuse.' : 'Format JSON invalide.' });
    }
    try {
      const result = await generateStudioImage({ rootDir: root, payload: body, env: getRuntimeEnv() });
      return sendJson(res, 200, result);
    } catch (err) {
      if (err.code === 'API_NOT_CONFIGURED') {
        return sendJson(res, 503, {
          code: 'API_NOT_CONFIGURED',
          error: 'Cloudflare Workers AI non configuré en local (.env).'
        });
      }
      console.error('[Studio IA]', err.message, err.detail || '');
      if (err.code === 'INVALID_API_KEY' || err.status === 401) {
        return sendJson(res, 401, {
          error: 'Identifiants Cloudflare invalides (vérifiez CF_ACCOUNT_ID, CF_API_TOKEN et la permission « Workers AI » dans .env).'
        });
      }
      if (err.status === 400) return sendJson(res, 400, { error: 'Paramètres de mensurations invalides.' });
      if (err.status === 429) {
        return sendJson(res, 429, {
          error: 'Quota gratuit Cloudflare Workers AI (10 000 Neurons/jour) atteint pour aujourd’hui. Réinitialisation à minuit UTC.'
        });
      }
      return sendJson(res, 502, { error: 'La génération d’image IA a échoué pour le moment.' });
    }
  }

  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405);
    return res.end();
  }
  if (url === '/') url = '/index.html';
  const isGlbModel = /^\/cabine3d\/models\/[a-zA-Z0-9._-]+\.(glb|gltf)$/.test(url);
  if (!files.has(url) && !isGlbModel) {
    res.writeHead(404);
    return res.end('Introuvable');
  }
  fs.readFile(path.join(root, url), (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end('Introuvable');
    }
    res.writeHead(200, {
      'Content-Type': types[path.extname(url)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer'
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}).listen(port, '127.0.0.1', () => {
  const mode = process.env.GEMINI_API_KEY ? 'Gemini 2.5 Flash actif' : 'mode local sans clé (ajouter .env pour activer Gemini)';
  console.log(`Boutique ADONYS : http://localhost:${port} — Conseiller : ${mode}`);
});
