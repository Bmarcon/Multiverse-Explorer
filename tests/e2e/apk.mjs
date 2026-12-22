// Plays the files inside the finished Android package, at the address and through the save bridge the app uses.
// The phone side of the bridge is imitated here; the Java itself needs a real device.
//   node tests/e2e/apk.mjs [file.apk]
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { createRequire } from 'node:module';
import { begin, root, talk, travel } from './lib.mjs';
const { chromium, devices } = createRequire(import.meta.url)('playwright'), need = (ok, why) => { if (!ok) throw new Error(why); };
const apk = process.argv[2] ?? join(root, 'release', readdirSync(join(root, 'release')).find((f) => f.endsWith('.apk'))), dir = mkdtempSync(join(tmpdir(), 'apk-'));
need(!spawnSync('unzip', ['-q', apk, 'assets/www/*', '-d', dir]).status, 'cannot open ' + apk);
const HOST = /HOST = "([^"]+)"/.exec(readFileSync(join(root, 'android/app/src/main/java/com/multiverse/explorer/MainActivity.java'), 'utf8'))[1], TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const browser = await chromium.launch(), disk = new Map();
const start = async () => {
  const ctx = await browser.newContext({ ...devices['Pixel 7 landscape'] }), page = await ctx.newPage(), errors = [], outside = [];
  page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await ctx.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.protocol === 'data:') return r.continue(); if (u.host !== HOST) { outside.push(u.href); return r.abort(); } const p = u.pathname === '/' ? '/index.html' : u.pathname; try { return r.fulfill({ status: 200, contentType: TYPE[extname(p)] ?? 'text/html', body: readFileSync(join(dir, 'assets/www', p)) }); } catch { return r.fulfill({ status: 404 }); } });
  await page.addInitScript((d) => { const m = new Map(d); window.DISK = m; window.BUZZ = 0; window.MVXNative = { read: (k) => m.get(k) ?? '', write: (k, v) => (m.set(k, v), true), remove: (k) => { m.delete(k); }, vibrate: () => { window.BUZZ++; }, quit: () => { window.QUIT = 1; } }; }, [...disk]);
  await page.goto(`https://${HOST}/index.html`); await page.waitForFunction(() => window.MVX && document.querySelector('.title [data-f]'), null, { timeout: 20000 });
  return { ctx, page, errors, outside };
};
let a = await start();
need((await a.page.evaluate(() => mvxBack())) === false, 'Back on the title screen should leave the game');
await a.page.touchscreen.tap(400, 40); await begin(a.page); await a.page.evaluate(() => { MVX.G.set.textSpeed = 80; }); await talk(a.page);
await a.page.evaluate(() => { const s = document.documentElement.style; s.setProperty('--safe-r', '44.0px'); s.setProperty('--safe-l', '44.0px'); window.dispatchEvent(new Event('resize')); }); await a.page.waitForTimeout(200);
const far = await a.page.evaluate(() => Math.max(...MVX.input.buttons.map((b) => b.x + b.r)) - innerWidth); need(far <= -44, 'buttons sit under the camera hole: ' + far);
need((await a.page.evaluate(() => mvxBack())) === true, 'Back should open the menu'); await a.page.waitForTimeout(200); need(await a.page.evaluate(() => !!document.querySelector('.panel')), 'no menu'); await a.page.evaluate(() => mvxBack()); await a.page.waitForTimeout(150); need(await a.page.evaluate(() => !document.querySelector('.panel')), 'Back did not close the menu');
await travel(a.page, 1060); await a.page.waitForTimeout(400); if (process.env.SHOTS) await a.page.screenshot({ path: process.env.SHOTS + '/apk.png' });
await a.page.evaluate(() => { MVX.G.save.credits = 777; MVX.G.persist(); }); for (const [k, v] of await a.page.evaluate(() => [...DISK])) disk.set(k, v); need(disk.size, 'nothing was saved through the bridge');
need(!a.errors.length && !a.outside.length, [...a.errors, ...a.outside].join('\n')); await a.ctx.close(); a = await start();
await a.page.getByRole('button', { name: 'Continue' }).first().click(); await a.page.waitForFunction(() => MVX.G.save?.credits === 777 && MVX.G.seed === 1060, null, { timeout: 8000 });
await browser.close(); console.log(`PASS apk: ${apk.split('/').pop()}, saved ${[...disk.keys()].join(', ')}, and nothing asked for the internet`);
