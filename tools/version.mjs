// Pone en index.html una versión según el contenido, para que el navegador nunca mezcle archivos viejos y nuevos.
// Uso, antes de publicar: node tools/version.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url), js = readdirSync(new URL('js/', root)).filter(f => f.endsWith('.js')).sort(), h = createHash('sha1');
for (const f of [...js.map(f => 'js/' + f), 'css/style.css', ...readdirSync(new URL('moves/', root)).sort().map(f => 'moves/' + f)]) h.update(readFileSync(new URL(f, root)));
const v = h.digest('hex').slice(0, 8), file = new URL('index.html', root), map = JSON.stringify({ imports: Object.fromEntries(js.map(f => [`./js/${f}`, `./js/${f}?v=${v}`])) });
let s = readFileSync(file, 'utf8');
s = s.replace(/<script type="importmap">.*?<\/script>\n/s, '').replace('<link rel="preload" as="image" href="img/wall2.webp"', `<script type="importmap">${map}</script>\n$&`);
s = s.replace(/css\/style\.css(\?v=\w+)?"/, `css/style.css?v=${v}"`).replace(/src="js\/main\.js(\?v=\w+)?"/, `src="js/main.js?v=${v}"`).replace(/const V = '\w*'/, `const V = '${v}'`);
writeFileSync(file, s); console.log(v, js.length, 'módulos');
