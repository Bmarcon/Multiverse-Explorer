// Plays the web copy (node tools/page.mjs) inside an ordinary web frame and inside the strictest kind.   node tests/e2e/frame.mjs
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs'; import { dirname, extname, join } from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), R = join(dirname(fileURLToPath(import.meta.url)), '../../release/page'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const ready = (f) => f.getByRole('button', { name: 'New game' });
/** Holds one picture back if asked to. The game has to say so where a player can see it, and start once the picture is there. */
const run = async (kind, sandbox, without) => {
  const srv = createServer((q, r) => { const p = q.url.split('?')[0]; if (p === '/favicon.ico') { r.statusCode = 204; return r.end(); } if (without && p.includes(without)) { r.statusCode = 404; return r.end(); } if (p === '/host') { r.setHeader('content-type', 'text/html'); return r.end(`<body style="margin:0"><iframe sandbox="${sandbox}" src="/index.html" style="border:0;width:1200px;height:700px"></iframe>`); } try { r.setHeader('content-type', T[extname(p)] ?? 'text/plain'); r.end(readFileSync(join(R, p))); } catch { r.statusCode = 404; r.end(); } });
  await new Promise((k) => srv.listen(0, k)); const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 700 } }), E = [], need = (ok, why) => { if (!ok) throw new Error(why); };
  p.on('pageerror', (e) => E.push(String(e).slice(0, 200))); p.on('console', (m) => m.type() === 'error' && E.push(m.text().slice(0, 200)));
  const bad = () => E.filter((e) => !/focus-without-user-activation/.test(e)); let how = 'ok';
  try {
    await p.goto(`http://localhost:${srv.address().port}/host`); const f = p.frames()[1];
    if (without) {
      const note = f.locator('#boot [role=alert]'), again = note.getByRole('button', { name: 'Try again' });
      for (let i = 0; i < 2; i++) { await note.waitFor({ state: 'visible', timeout: 12000 }); need(/pictures didn’t load/.test(await note.textContent()), 'no word about the picture'); need(!(await ready(f).count()), 'it started without its picture'); if (!i) { await again.click(); await f.waitForFunction(() => performance.getEntriesByType('resource').filter((q) => q.name.includes('atlas2')).length > 1 || document.querySelector('#boot [role=alert]')); } }
      need(bad().every((e) => /404|atlas2/.test(e)), 'something else went wrong: ' + bad().join(' | ')); without = ''; E.length = 0; await again.click();
    }
    await ready(f).click({ timeout: 12000 }); await f.getByRole('button', { name: 'Begin' }).click({ timeout: 5000 }); await f.waitForFunction(() => MVX.G.map && MVX.G.save?.story.intro, null, { timeout: 12000 });
    for (let i = 0; i < 150 && await f.evaluate(() => MVX.G.busy > 0 || MVX.ui.modal()); i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(100); }
    await f.evaluate(() => { MVX.places.enterWorld(88); }); await f.waitForFunction(() => MVX.G.seed === 88 && MVX.G.time > 0); await p.waitForTimeout(1500);
  } catch (e) { how = String(e).split('\n')[0]; }
  const good = how === 'ok' && !bad().length; console.log(good ? 'PASS' : 'FAIL', kind, how, bad().slice(0, 4).join(' | ')); if (!good) process.exitCode = 1; await b.close(); srv.close();
};
const cases = [['ordinary frame', 'allow-scripts allow-same-origin'], ['strict frame', 'allow-scripts'], ['a missing picture is said out loud, and can be asked for again', 'allow-scripts allow-same-origin', 'atlas2.']];
if (process.env.MVX_JOBS === '1') for (const c of cases) await run(...c); else await Promise.all(cases.map((c) => run(...c)));
