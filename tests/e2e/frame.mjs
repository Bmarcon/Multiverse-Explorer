// Plays the web copy (node tools/page.mjs) inside an ordinary web frame and inside the strictest kind.   node tests/e2e/frame.mjs
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs'; import { dirname, extname, join } from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), R = join(dirname(fileURLToPath(import.meta.url)), '../../release/page'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const run = async (kind, sandbox) => {
const srv = createServer((q, r) => { const p = q.url.split('?')[0]; if (p === '/host') { r.setHeader('content-type', 'text/html'); return r.end(`<body style="margin:0"><iframe sandbox="${sandbox}" src="/index.html" style="border:0;width:1200px;height:700px"></iframe>`); } try { r.setHeader('content-type', T[extname(p)] ?? 'text/plain'); r.end(readFileSync(join(R, p))); } catch { r.statusCode = 404; r.end(); } });
await new Promise((k) => srv.listen(0, k)); const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 700 } }), E = [];
p.on('pageerror', (e) => E.push(String(e).slice(0, 200))); p.on('console', (m) => m.type() === 'error' && E.push(m.text().slice(0, 200)));
await p.goto(`http://localhost:${srv.address().port}/host`); const f = p.frames()[1]; let how = 'ok';
try { await f.getByRole('button', { name: 'New game' }).click({ timeout: 12000 }); await f.getByRole('button', { name: 'Begin' }).click({ timeout: 5000 }); await p.waitForTimeout(2500); for (let i = 0; i < 40; i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(120); } await f.evaluate(() => { MVX.places.enterWorld(88); }); await p.waitForTimeout(2500); } catch (e) { how = String(e).split('\n')[0]; }
const bad = E.filter((e) => !/focus-without-user-activation/.test(e)); console.log(how === 'ok' && !bad.length ? 'PASS' : 'FAIL', kind, how, bad.slice(0, 4).join(' | ')); if (how !== 'ok' || bad.length) process.exitCode = 1; await b.close(); srv.close();
};
await Promise.all([run('ordinary frame', 'allow-scripts allow-same-origin'), run('strict frame', 'allow-scripts')]);
