'use strict';

/**
 * Synchronise la base de connaissances (assistant/knowledge/*.md)
 * vers le module prêt-à-déployer du Cloudflare Worker (cloudflare-worker/knowledge-bundle.js).
 *
 * Usage : node scripts/sync-knowledge.cjs
 */

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const knowledgeDir = path.join(root, 'assistant', 'knowledge');
const workerDir = path.join(root, 'cloudflare-worker');
const outFile = path.join(workerDir, 'knowledge-bundle.js');

fs.mkdirSync(workerDir, { recursive: true });

const files = fs
  .readdirSync(knowledgeDir)
  .filter(f => f.endsWith('.md'))
  .sort();

const bundle = {};
let totalChars = 0;

for (const file of files) {
  const content = fs.readFileSync(path.join(knowledgeDir, file), 'utf8').trim();
  bundle[file] = content;
  totalChars += content.length;
}

const js = [
  '// Généré automatiquement par `node scripts/sync-knowledge.cjs` depuis assistant/knowledge/*.md',
  '// Ne pas modifier à la main : éditez les fiches Markdown puis relancez `npm run sync-knowledge`.',
  `export const KNOWLEDGE_MODULES = ${JSON.stringify(bundle, null, 2)};`,
  ''
].join('\n');

fs.writeFileSync(outFile, js, 'utf8');
console.log(`Mémoire métier synchronisée : ${files.length} modules (${totalChars} caractères) → cloudflare-worker/knowledge-bundle.js`);
