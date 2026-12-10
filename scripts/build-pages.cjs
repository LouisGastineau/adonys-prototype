// Assemble only the public website, excluding tests and source archives.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
if (path.dirname(output) !== root) throw new Error('Invalid output directory');
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });
const scanPages = ['index.html', 'styles.css', 'app.js', 'cabine3d/studio.js'];
const vendorFiles = ['favicon.ico', 'cabine3d/three.module.min.js', 'cabine3d/GLTFLoader.js', 'cabine3d/BufferGeometryUtils.js', 'cabine3d/THREE-LICENSE.txt'];
const pages = [...scanPages, ...vendorFiles];
const assets = new Set(['assets/PHOTO-CREDIT.txt', 'assets/banque/Video Project 1.mp4']);
const modelsDir = path.join(root, 'cabine3d', 'models');
if (fs.existsSync(modelsDir)) {
  for (const name of fs.readdirSync(modelsDir)) {
    if (/\.(glb|gltf)$/i.test(name)) assets.add('cabine3d/models/' + name);
  }
}
const studioPhotosDir = path.join(root, 'assets', 'cabine', 'studio');
if (fs.existsSync(studioPhotosDir)) {
  for (const name of fs.readdirSync(studioPhotosDir)) {
    if (/\.(jpg|jpeg|png|webp)$/i.test(name)) assets.add('assets/cabine/studio/' + name);
  }
}
for (const file of scanPages) {
  const content = fs.readFileSync(path.join(root, file), 'utf8');
  for (const match of content.matchAll(/assets\/[a-zA-Z0-9_.%/-]+\.(?:png|jpg|jpeg|webp|svg|ttf|otf|woff2?)/g)) {
    try { assets.add(decodeURIComponent(match[0])); } catch { assets.add(match[0]); }
  }
}
for (const file of [...pages, ...assets]) {
  const source = path.resolve(root, file);
  if (!source.startsWith(root + path.sep)) throw new Error('Invalid asset path');
  if (!fs.statSync(source).isFile()) throw new Error('Missing asset: ' + file);
  const destination = path.join(output, file);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination);
}
fs.writeFileSync(path.join(output, '.nojekyll'), '');
console.log(`GitHub Pages: ${pages.length + assets.size} files prepared in dist/`);
