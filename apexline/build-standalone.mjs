/* Build one self-contained HTML file for download/offline play.
   node apexline/build-standalone.mjs  ->  apexline/download/apexline-play.html */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(resolve(here, p), 'utf8');

let html = read('play.html');
const css = read('css/tailwind.css');

html = html.replace(/<link rel="stylesheet" href="css\/tailwind\.css[^"]*">/, `<style>\n${css}\n</style>`);
html = html.replace(/<link rel="manifest"[^>]*>\s*/, '');
html = html.replace(/<link rel="apple-touch-icon"[^>]*>\s*/, '');
html = html.replace(/<link rel="icon"[^>]*>\s*/, '');
html = html.replace(/<script src="\/js\/glow-account\.js[^"]*" defer><\/script>\s*/, '');
html = html.replace(/<script>\s*\/\* Service worker[\s\S]*?<\/script>\s*/, '');

const order = ['data.js', 'race-core.js', 'carart.js', 'store.js', 'engine.js', 'ui.js', 'app.js', 'intro.js'];
for (const name of order) {
  const tag = new RegExp(`<script src="js/${name.replace('.', '\\.')}" defer></script>`);
  if (!tag.test(html)) throw new Error('script tag not found: ' + name);
  html = html.replace(tag, `<script>\n${read('js/' + name)}\n</script>`);
}

// Offline build has no Glow server. Say so once, up front, instead of failing later.
html = html.replace('<body>', `<body>\n<script>window.APEXLINE_OFFLINE=true;<\/script>`);
if (/src="js\/|href="css\//.test(html)) throw new Error('external game asset still referenced');
html = html.replace('<title>Apexline', '<title>Apexline (offline)');
html = html.replace('<head>', `<!-- Apexline offline build. One file. No network needed. -->\n<head>`);

mkdirSync(resolve(here, 'download'), { recursive: true });
writeFileSync(resolve(here, 'download/apexline-play.html'), html);
console.log('wrote apexline/download/apexline-play.html', (html.length / 1024).toFixed(0) + ' KB');
