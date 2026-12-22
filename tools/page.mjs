// A copy of dist/ for putting on the web as a single private page. Usage: node tools/page.mjs <folder>
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), out = resolve(process.argv[2] ?? join(root, 'release/page'));
rmSync(out, { recursive: true, force: true }); cpSync(join(root, 'dist'), out, { recursive: true });
const f = join(out, 'index.html'), say = 'A playable top-down pixel-art role-playing game. You build a portal gun, type any number to visit the world with that number, meet its people, take sides, fight, craft and follow a man in a grey coat. Works with keyboard and mouse, a controller, or touch. Progress is kept in this browser. Similar in spirit to action RPGs with procedurally generated worlds.';
writeFileSync(f, readFileSync(f, 'utf8').replace('</title>', `</title>\n<meta name="claude:search" content="${say}">`));
console.log('page ready in ' + out);
