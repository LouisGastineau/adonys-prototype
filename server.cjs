const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = __dirname;
const port = Number(process.env.PORT || 5173);
const files = new Set(['/assets/chemise-photo.jpg', '/assets/chemise-essentielle.svg', '/index.html', '/app.js', '/styles.css', '/assets/logo-bordeaux.png', '/assets/logo-beige.png', '/assets/monogramme.png', '/assets/banque/LOGO ADONIS - bordeaux/Logo Adonis-24.png', '/assets/banque/LOGO ADONIS - crème/Logo Adonis-25.png']);
for (const name of fs.readdirSync(path.join(root, 'assets', 'banque'))) {
  if (/^[a-f0-9]+\.jpg$/.test(name)) files.add('/assets/banque/' + name);
}
for (const name of fs.readdirSync(path.join(root, 'assets', 'fonts'))) {
  if (/^[a-z-]+\.(ttf|otf)$/.test(name)) files.add('/assets/fonts/' + name);
}
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.otf': 'font/otf' };
http.createServer((req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); return res.end(); }
  let url;
  try { url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400); return res.end(); }
  if (url === '/') url = '/index.html';
  if (!files.has(url)) { res.writeHead(404); return res.end('Introuvable'); }
  fs.readFile(path.join(root, url), (err, data) => {
    if (err) { res.writeHead(404); return res.end('Introuvable'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(url)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}).listen(port, '127.0.0.1', () => console.log(`Boutique ADONYS : http://localhost:${port}`));
