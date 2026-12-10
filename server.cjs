'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { askGeminiBrain, DEFAULT_MODEL } = require('./assistant/brain.cjs');

const root = __dirname;
const port = Number(process.env.PORT || 5173);
const files = new Set(['/assets/chemise-photo.jpg', '/assets/chino-photo.jpg', '/assets/chemise-essentielle.svg', '/index.html', '/app.js', '/styles.css', '/assets/logo-bordeaux.png', '/assets/logo-beige.png', '/assets/monogramme.png', '/assets/banque/LOGO ADONIS - bordeaux/Logo Adonis-24.png', '/assets/banque/LOGO ADONIS - crème/Logo Adonis-25.png', '/assets/banque/Video Project 1.mp4', '/assets/assistant/conseiller.png', '/assets/assistant/conseillere.png']);
const MAX_BODY_BYTES = 24 * 1024;
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_REQUESTS = 40;
const ipBuckets = new Map();

// Charge un éventuel fichier .env local sans écraser les variables déjà définies
function loadLocalEnv() {
  const envPath = path.join(root, '.env');
  if (!fs.existsSync(envPath)) return;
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
    if (!(key in process.env)) process.env[key] = val;
  }
}
loadLocalEnv();

function loadKnowledgeModules() {
  const dir = path.join(root, 'assistant', 'knowledge');
  const map = {};
  if (!fs.existsSync(dir)) return map;
  for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.md')).sort()) {
    map[file] = fs.readFileSync(path.join(dir, file), 'utf8');
  }
  return map;
}

function isRateLimited(ip) {
  const now = Date.now();
  const list = (ipBuckets.get(ip) || []).filter(t => now - t < RATE_WINDOW_MS);
  if (list.length >= RATE_MAX_REQUESTS) {
    ipBuckets.set(ip, list);
    return true;
  }
  list.push(now);
  ipBuckets.set(ip, list);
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

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', chunk => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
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
for (const name of fs.readdirSync(path.join(root, 'assets', 'fonts'))) {
  if (/^[a-z-]+\.(ttf|otf)$/.test(name)) files.add('/assets/fonts/' + name);
}
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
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

  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405);
    return res.end();
  }
  if (url === '/') url = '/index.html';
  if (!files.has(url)) {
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
