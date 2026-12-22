// Bundles the game into dist/: one page, one script, one stylesheet, and the art. No network at run time.
//   node tools/build.mjs           release build
//   node tools/build.mjs --serve   build, then serve on http://localhost:5173 (rebuilds on change)
import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync, readFileSync, writeFileSync, watch, statSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, extname, dirname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), out = join(root, 'dist'), serve = process.argv.includes('--serve');

export async function make(dev = false) {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, 'assets'), { recursive: true });
  await build({ entryPoints: [join(root, 'src/main.ts')], bundle: true, format: 'iife', target: ['chrome87'], outfile: join(out, 'game.js'), minify: !dev, sourcemap: dev, legalComments: 'none', charset: 'utf8', loader: { '.json': 'json' } });
  cpSync(join(root, 'web/assets'), join(out, 'assets'), { recursive: true, filter: (f) => !f.endsWith('atlas.json') });
  cpSync(join(root, 'web/fonts'), join(out, 'fonts'), { recursive: true });
  const fonts = [['Pixelify Sans', 'pixelify-sans'], ['Silkscreen', 'silkscreen'], ['VT323', 'vt323'], ['Jersey 10', 'jersey-10']].map(([n, f]) => `@font-face{font-family:"${n}";src:url(fonts/${f}-latin-400-normal.woff2) format("woff2");font-display:block}`).join('\n')
    // Its own digits are hard to tell apart (5 and S, 7 and 1), which will not do in a game about numbers.
    + `\n@font-face{font-family:"Pixelify Sans";src:url(fonts/vt323-latin-400-normal.woff2) format("woff2");font-display:block;unicode-range:U+30-39;size-adjust:122%}`;
  writeFileSync(join(out, 'style.css'), fonts + '\n' + readFileSync(join(root, 'web/style.css'), 'utf8').replace(/@font-face\s*{[^}]*}/g, ''));
  cpSync(join(root, 'web/index.html'), join(out, 'index.html'));
  const size = (d) => readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(join(d, e.name)) : statSync(join(d, e.name)).size), 0);
  console.log(`dist ready, ${(size(out) / 1e6).toFixed(1)} MB`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await make(serve);
  if (serve) {
    const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.map': 'application/json' };
    createServer((q, r) => { try { const p = normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^(\.\.[/\\])+/, ''), f = join(out, p === '/' ? 'index.html' : p); r.setHeader('content-type', type[extname(f)] ?? 'application/octet-stream'); r.setHeader('cache-control', 'no-store'); r.end(readFileSync(f)); } catch { r.statusCode = 404; r.end(); } }).listen(5173, () => console.log('http://localhost:5173'));
    let t; for (const d of ['src', 'web']) watch(join(root, d), { recursive: true }, () => { clearTimeout(t); t = setTimeout(() => make(true).catch((e) => console.error(String(e))), 200); });
  }
}
