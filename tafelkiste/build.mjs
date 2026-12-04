// Baut die Tafelkiste als eine einzige HTML-Datei: dist/index.html
// Die Datei läuft per Doppelklick, auf GitHub Pages oder auf jedem Webspace.
// Mitmach-Werkzeuge (Code für die Klasse) brauchen weiterhin server.js.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const pub = new URL('./public/', import.meta.url);
const read = (p, enc = 'utf8') => readFileSync(new URL(p, pub), enc);

const js = await build({
  entryPoints: [new URL('js/app.js', pub).pathname],
  bundle: true, format: 'iife', minify: true, write: false,
  target: ['es2020'], legalComments: 'inline',
});
let code = js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

let css = read('css/style.css').replace(/url\(['"]?\.\.\/fonts\/([^'")]+)['"]?\)/g,
  (_, f) => `url(data:font/woff2;base64,${read('fonts/' + f, null).toString('base64')})`);
const icon = 'data:image/svg+xml;base64,' + Buffer.from(read('favicon.svg')).toString('base64');

let html = read('index.html')
  .replace(/<link rel="icon"[^>]*>/, `<link rel="icon" href="${icon}" type="image/svg+xml">`)
  .replace(/\s*<link rel="manifest"[^>]*>/, '')
  .replace(/<link rel="stylesheet"[^>]*>/, () => `<style>\n${css}\n</style>`)
  .replace(/<script type="module"[^>]*><\/script>/, () => `<script>\n${code}\n</script>`);

mkdirSync(new URL('./dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('./dist/index.html', import.meta.url), html);
console.log(`dist/index.html: ${(html.length / 1024).toFixed(0)} KB`);
