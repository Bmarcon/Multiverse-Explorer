// Shared helpers: a static server for dist/, a browser page, and a few ways to drive the game quickly.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
export const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
/** `init` runs in the page before the game does, `without` names a file the server says it does not have, and `wait: false` returns before the title is up. */
export async function open({ init, arg, without, wait = true, ...opt } = {}) {
  const gone = { file: without };
  const srv = createServer((q, r) => { try { const p = q.url.split('?')[0]; if (gone.file && p.includes(gone.file)) throw 0; const f = join(process.env.MVX_DIST ?? join(root, 'dist'), p === '/' ? 'index.html' : p); r.setHeader('content-type', type[extname(f)] ?? 'application/octet-stream'); r.end(readFileSync(f)); } catch { r.statusCode = 404; r.end(); } });
  await new Promise((ok) => srv.listen(0, ok));
  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ...opt }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e.stack ?? e).slice(0, 700)));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`missing file: ${r.status()} ${new URL(r.url()).pathname}`); });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  if (init) await page.addInitScript(init, arg);
  await page.goto(`http://localhost:${srv.address().port}/`);
  if (wait) await page.waitForFunction(() => window.MVX && document.querySelector('.title [data-f]'), null, { timeout: 20000 });
  return { page, ctx, errors, gone, close: async () => { await browser.close(); srv.close(); } };
}
/** Starts a new game through the real title screen. */
export async function begin(page, name = 'Ryan') {
  await page.getByRole('button', { name: 'New game' }).click();
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForFunction(() => MVX.G.map && MVX.G.save?.story.intro, null, { timeout: 10000 });
  void name;
}
/** Every option clicked so far, so a script can prove it took the branch it meant to and not the fallback. */
export const picked = [];
/** Clicks through whatever is being said until nobody is talking. Picks option text from `choices` when offered, and fails if there was a menu and none of them ever came up. */
export async function talk(page, choices = [], ms = 60000) {
  await page.waitForTimeout(160);
  const t0 = Date.now(), from = picked.length;
  while (Date.now() - t0 < ms) {
    const r = await page.evaluate((want) => {
      const C = [...document.querySelectorAll('#ui .opt:not(:disabled)')].filter((b) => b.offsetParent);
      if (C.length) { const b = want.map((w) => C.find((c) => c.textContent.includes(w))).find(Boolean) ?? C[C.length - 1]; const t = b.textContent; b.click(); return t; }
      const p = document.querySelector('#ui .picture') ?? document.querySelector('#ui .say'); if (p) { p.click(); return '-'; }
      return MVX.G.busy ? 'wait' : 'done';
    }, choices);
    if (r === 'done') { const got = picked.slice(from); if (choices.length && got.length && !got.some((g) => choices.some((c) => g.includes(c)))) throw new Error(`none of ${JSON.stringify(choices)} was offered; took ${JSON.stringify(got)}`); return; }
    if (r !== 'wait' && r !== '-') picked.push(r);
    await page.waitForTimeout(r === 'wait' ? 80 : 40);
  }
  throw new Error('talk() timed out');
}
/** Stands next to something and uses it: a person's id, or a prop's tag. */
export async function use(page, what, choices = [], ms = 60000) {
  await page.waitForFunction(() => !MVX.G.busy && !MVX.ui.modal(), null, { timeout: 15000 });
  // It is late and they have gone in: knock at their own door, as a player would.
  const home = await page.evaluate((w) => { const G = MVX.G, a = G.person(w); if (G.kind !== 'world' || !a?.hidden || a.mode !== 'inside') return false; MVX.places.enterRoom(G.map.buildings[a.person.home]); return true; }, what);
  if (home) { await page.waitForTimeout(250); await use(page, what, choices, ms); await leave(page); return; }
  const ok = await page.evaluate((w) => {
    const G = MVX.G, a = G.person(w), p = G.map.byTag.get(w) ?? G.map.props.find((q) => q.tag === w && !q.gone), t = a && !a.hidden ? a : p;
    if (!t) return `nothing called ${w} in ${G.kind} ${G.seed}: ${G.actors.filter((q) => q.person).map((q) => q.person.id + (q.hidden ? '(in)' : '')).join()} | ${G.map.props.filter((q) => q.tag).map((q) => q.tag).slice(0, 60).join()}`;
    for (const f of G.actors) if (f.team === 'foe' && Math.hypot(f.x - t.x, f.y - t.y) < 420) f.gone = true;
    const q = G.map.nearestFree(t.x, t.y + (a ? 26 : 22), 8); G.player.x = q.x; G.player.y = q.y; G.player.face(t.x, t.y); G.snapCam(); G.combatT = 0;
    return '';
  }, what);
  if (ok) throw new Error(ok);
  await page.waitForTimeout(140);
  // Children run about. Keep up with them, as a player would, until they are the one the button is for.
  for (let i = 0; i < 20; i++) { const off = await page.evaluate((w) => { const G = MVX.G, a = G.person(w); if (!a || a.hidden || a.mode !== 'script' || G.busy || G.target?.actor === a) return false; const q = G.map.nearestFree(a.x + a.vx * 0.05, a.y + 14, 6); G.player.x = q.x; G.player.y = q.y; G.player.face(a.x, a.y); return true; }, what); if (!off) break; await page.waitForTimeout(30); }
  const tgt = await page.evaluate(() => MVX.G.target?.label ?? null);
  await page.keyboard.press('e');
  await talk(page, choices, ms);
  return tgt;
}
/** Goes in through a building's door. */
export async function enter(page, role) {
  await page.evaluate((r) => { const G = MVX.G, b = G.map.buildings.find((q) => q.role === r); MVX.places.enterRoom(b); }, role);
  await page.waitForTimeout(250);
}
export const leave = (page) => page.evaluate(() => MVX.places.leaveRoom());
export async function travel(page, seed, choices = []) { await page.evaluate((s) => void MVX.places.travel(s), seed); await page.waitForTimeout(1200); await talk(page, choices, 20000); }
/** Defeats everything with this tag, in as many real blows as the game wants. */
export async function beat(page, test, choices = [], ms = 40000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const n = await page.evaluate((t) => { const G = MVX.G, f = G.actors.filter((a) => a.team === 'foe' && !a.dead && !a.gone && a.mode !== 'script' && (a.def?.id === t || a.tag === t)); G.player.hp = G.player.maxHp; if (G.busy) return -1; for (const a of f) MVX.hurt(a, a.maxHp * 0.35, { from: G.player }); return f.length; }, test);
    if (n === 0) return;
    if (n < 0) { await talk(page, choices); return; }
    await page.waitForTimeout(260);
  }
  throw new Error('beat() timed out on ' + test);
}
export const state = (page) => page.evaluate(() => { const s = MVX.G.save; return { act: s.act, digits: s.digits, ev: s.evidence.length, goal: document.getElementById('goal').textContent, kind: MVX.G.kind, seed: MVX.G.seed, bag: s.bag.filter(Boolean).map((b) => b.id + b.n).join(' '), cr: s.credits, crew: s.crew.map((c) => c.name) }; });
/** Waits for the doorway the gun fired to finish opening, then walks into it, with the keys or with a thumb on the stick. */
export async function through(page, thumb = false) {
  await page.waitForFunction(() => MVX.G.door?.open, null, { timeout: 9000 }); const was = await page.evaluate(() => MVX.G.seed);
  for (let i = 0; i < 80; i++) {
    const w = await page.evaluate(() => { const q = MVX.G.door, p = MVX.G.player; if (!q || MVX.G.busy) return null; MVX.G.player.hp = MVX.G.player.maxHp; return [q.x - p.x, q.y - p.y]; }); if (!w) break;
    if (thumb) { await page.evaluate(([x, y]) => { const m = Math.hypot(x, y) || 1; Object.assign(MVX.input.stick, { active: true, x: x / m, y: y / m }); }, w); await page.waitForTimeout(60); continue; }
    const keys = [Math.abs(w[0]) > 7 ? (w[0] > 0 ? 'd' : 'a') : '', Math.abs(w[1]) > 7 ? (w[1] > 0 ? 's' : 'w') : ''].filter(Boolean); for (const k of keys) await page.keyboard.down(k); await page.waitForTimeout(60); for (const k of keys) await page.keyboard.up(k);
  }
  if (thumb) await page.evaluate(() => Object.assign(MVX.input.stick, { active: false, x: 0, y: 0 }));
  await page.waitForFunction((s) => MVX.G.seed !== s, was, { timeout: 8000 });
}
