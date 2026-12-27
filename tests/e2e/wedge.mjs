// The Door Wedge with real buttons: dialled, walked across, got caught on, and shut again; on a keyboard, a controller and the phone’s own glass.
//   node tests/e2e/wedge.mjs [keys|pad|glass|sorts|pace] [shots=folder]
import { join } from 'node:path';
import { open, begin, talk } from './lib.mjs';
const need = (ok, what) => { if (!ok) throw new Error(what); };
const touch = (w, h) => ({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const until = (page, f, what, arg = null, ms = 30000) => page.waitForFunction(f, arg, { timeout: ms }).catch(() => { throw new Error(what); });
const SHOTS = process.argv.find((a) => a.startsWith('shots='))?.slice(6), shot = async (page, n) => { if (SHOTS) await page.screenshot({ path: join(SHOTS, `${n}.png`) }); };
/** On the bank of a real lake, across from a chest nobody can walk to, with the gun fitted and two cold worlds behind you. */
const bank = (page) => page.evaluate(() => {
  const { G, S, places, profile, sealsOf } = MVX, s = G.save; s.act = 3; Object.assign(s.story, { gun: 1, dead: 1, intro: 1, wire: 1, citadel: 1, plan_wedge: 1, h_rift1: 1 }); Object.assign(s.up, { scan1: true, scan2: true, wedge: true, suit1: true }); s.bag = s.bag.map(() => null); S.give(s, 'rift', 12); s.clock = 20 * S.DAY + 700; delete s.ready; G.set.hints = false;
  const pick = (n, f) => { for (; ; n++) { const p = profile(n, s.zero); if (!p.rare && !p.secret && !p.authored && f(p)) return n; } }; window.ICE = pick(1000, (p) => p.biome === 'frost' && !p.second && !p.law && p.danger === 2); window.HARD = pick(1000, (p) => p.biome === 'frost' && !p.second && !p.law && p.danger === 9);
  for (const n of [ICE, HARD]) S.delta(s, n).visits = 1; const k = pick(2000, (p) => ['meadow', 'verdant'].includes(p.biome) && !p.second && !p.law && sealsOf(p).includes('gap') && p.weather === 'clear'); places.enterWorld(k); G.busy = 0;
  const m = G.map, at = m.sites.find((q) => q.kind === 'gap'), c = m.byTag.get(at.tag + 'c'), P = G.player; window.CHEST = { x: c.x, y: c.y }; const clear = () => { m.groups.length = 0; for (const a of G.actors) if (a.team === 'foe') a.gone = true; G.combatT = 0; }; clear(); window.CLEAR = clear;
  const q = m.nearestFree(at.x, at.y + 12, 8); P.x = q.x; P.y = q.y; P.face(c.x, c.y); P.hp = P.maxHp; G.snapCam(); return k;
});
/** Walks towards somewhere with the keys, the way a person does, until it’s near enough. */
async function walk(page, f, near, ms = 15000) {
  const held = new Set(), t0 = Date.now(); try { while (Date.now() - t0 < ms) {
    const d = await page.evaluate((g) => { const q = new Function(`return ${g}`)()(), p = MVX.G.player; return { x: q.x - p.x, y: q.y - p.y }; }, String(f)); if (Math.hypot(d.x, d.y) < near) return true;
    const want = new Set(); if (d.x > 8) want.add('d'); if (d.x < -8) want.add('a'); if (d.y > 8) want.add('s'); if (d.y < -8) want.add('w'); for (const k of [...held]) if (!want.has(k)) { await page.keyboard.up(k); held.delete(k); } for (const k of want) if (!held.has(k)) { await page.keyboard.down(k); held.add(k); } await page.waitForTimeout(40);
  } return false; } finally { for (const k of held) await page.keyboard.up(k); }
}
const opened = (page) => until(page, () => MVX.G.ajar[0]?.k >= 1, 'nothing opened');
const RUN = {
  keys: { opt: {}, async f(page, log) {
    await bank(page); await page.waitForTimeout(300); await talk(page); await page.keyboard.press('r'); await page.waitForSelector('.panel .dial'); need(!(await page.locator('.rowb.ajar').count()), 'nothing’s to hand yet');
    for (const d of String(await page.evaluate(() => ICE))) { await page.keyboard.press(d); await page.waitForTimeout(40); } need(/Ice underfoot\. .*everybody slides\./.test(await page.locator('.read').innerText()), 'it doesn’t say what it’s good for'); await shot(page, 'dial'); await page.getByRole('button', { name: /Leave it ajar/ }).click(); await opened(page); need(await page.evaluate(() => MVX.S.count(MVX.G.save, 'rift') < 12 && !MVX.G.busy && !MVX.G.door), 'not paid for, or it opened a real door as well'); await page.waitForTimeout(500); await shot(page, 'open'); log.push('dialled');
    need(await walk(page, () => CHEST, 44), 'couldn’t walk across to the chest: ' + JSON.stringify(await page.evaluate(() => [MVX.G.player.x, MVX.G.player.y, CHEST]))); await shot(page, 'across'); await page.keyboard.press('e'); await until(page, () => Object.values(MVX.G.d.flags).length && MVX.G.map.props.some((p) => /^seal\d+c$/.test(p.tag ?? '') && (p.used || p.open || p.gone || p.label !== 'Open it')) || MVX.G.busy || MVX.G.pickups.length, 'the chest won’t open'); await talk(page); log.push('across, and into the chest');
    // Closed in the middle of it, and Continue.
    await page.evaluate(() => { const w = MVX.G.ajar[0]; if (w) { MVX.G.player.x = w.x; MVX.G.player.y = w.y; } MVX.G.persist(); }); await page.reload(); await page.waitForFunction(() => window.MVX && document.querySelector('.title [data-f]')); await page.getByRole('button', { name: /Continue as/ }).click(); await page.waitForFunction(() => MVX.G.map && MVX.G.player && !MVX.G.busy, null, { timeout: 10000 }); need(await page.evaluate(() => !MVX.G.ajar.length && !MVX.G.map.iced.size && !MVX.G.map.blocked(MVX.G.player.x, MVX.G.player.y, 5.6)), 'still open after Continue, or in the lake'); log.push('Continue');
    // Again with one press, and stay on it too long.
    await page.evaluate(() => { MVX.G.set.textSpeed = 80; }); await bank(page); await page.waitForTimeout(200); await talk(page); await page.evaluate(() => MVX.wedge.keep(ICE, true)); await page.keyboard.press('r'); await page.locator('.rowb.ajar').first().click(); await opened(page); need(await walk(page, () => MVX.G.ajar[0], 24), 'can’t get to the middle'); await page.evaluate(() => { const w = MVX.G.ajar[0], P = MVX.G.player; w.t = w.life - 3.6; window.HP = P.hp; const g = MVX.G.float.bind(MVX.G); window.SAID = []; MVX.G.float = (x, y, t, ...a) => { SAID.push(t); g(x, y, t, ...a); }; }); await page.waitForTimeout(500); await shot(page, 'going'); await until(page, () => !MVX.G.ajar.length, 'it never shut'); await page.waitForTimeout(120); await shot(page, 'splash');
    need(await page.evaluate(() => SAID.includes('Cold!') && MVX.G.player.hp >= HP - 1 && !MVX.G.map.blocked(MVX.G.player.x, MVX.G.player.y, 5.6)), 'no splash, or hurt, or left in the water'); log.push('caught on it');
  } },
  pad: { opt: {}, async f(page, log) {
    await page.evaluate(() => { const p = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; window.PAD = p; navigator.getGamepads = () => [p]; }); const tap = async (i) => { await page.evaluate((k) => { PAD.buttons[k].pressed = true; }, i); await page.waitForTimeout(70); await page.evaluate((k) => { PAD.buttons[k].pressed = false; }, i); await page.waitForTimeout(110); };
    await bank(page); await page.evaluate(() => MVX.wedge.keep(ICE, true)); await page.waitForTimeout(200); await talk(page); await tap(14); await page.evaluate(() => { if (!document.querySelector('.panel')) window.NOPE = 1; }); if (await page.evaluate(() => window.NOPE)) await page.keyboard.press('r'); await page.waitForSelector('.panel .dial');
    // Down the list with the pad’s own arrows, to the one that’s kept to hand.
    const on = () => page.evaluate(() => !!document.activeElement?.classList.contains('ajar') && document.activeElement.classList.contains('rowb')); let n = 0; for (const k of [15, 15, 15, 15, 13, 13, 13, 12, 12, 12, 12, 12]) { if (await on()) break; await tap(k); n++; } need(await on(), 'the controller can’t get to it'); await tap(0); await opened(page); log.push(`${n} presses`);
    await page.evaluate(() => { const w = MVX.G.ajar[0], p = MVX.G.player, d = Math.hypot(w.x - p.x, w.y - p.y); window.FROM = { x: p.x, y: p.y }; PAD.axes[0] = (w.x - p.x) / d; PAD.axes[1] = (w.y - p.y) / d; }); await until(page, () => MVX.G.map.icedAt(MVX.G.player.x, MVX.G.player.y) && Math.hypot(MVX.G.player.vx, MVX.G.player.vy) > 40, 'the stick doesn’t take you on to it'); await page.evaluate(() => { PAD.axes[0] = PAD.axes[1] = 0; }); const v = await page.evaluate(() => new Promise((ok) => { const p = MVX.G.player, x = p.x, y = p.y; setTimeout(() => ok(Math.hypot(p.x - x, p.y - y)), 500); })); need(v > 8, `let go and it stops dead (${v.toFixed(1)})`); log.push('slides');
  } },
  /** Both of a folding phone’s screens, and an ordinary one held both ways. */
  glass: { opt: touch(840, 360), async f(page, log) {
    for (const [w, h] of [[840, 360], [360, 840], [840, 720], [720, 840], [390, 844], [640, 360]]) {
      await page.setViewportSize({ width: w, height: h }); await page.touchscreen.tap(Math.round(w * 0.2), Math.round(h * 0.6)); await bank(page); await page.evaluate(() => { MVX.wedge.keep(HARD, true); MVX.wedge.keep(ICE, true); }); await page.waitForTimeout(300); await talk(page);
      const b = await page.getByRole('button', { name: 'Portal gun' }).boundingBox(); need(b, `${w}x${h}: no way to the gun`); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForSelector('.panel .dial', { timeout: 5000 }); await page.waitForTimeout(250);
      const row = page.locator('.rowb.ajar').first(), r = await row.boundingBox(); need(r && r.height >= 34 && r.y >= 0 && r.y + r.height <= h, `${w}x${h}: can’t reach it without scrolling ${JSON.stringify(r)}`); const over = await page.evaluate(() => [...document.querySelectorAll('.dial .btn,.dial .rowb')].filter((q) => q.offsetParent && q.scrollWidth > q.clientWidth + 2).map((q) => q.textContent)); need(!over.length, `${w}x${h}: ${over.join()}`); await shot(page, `dial-${w}x${h}`);
      await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await opened(page); await page.waitForTimeout(500); await shot(page, `ring-${w}x${h}`); log.push(`${w}x${h}`); await page.evaluate(() => MVX.wedge.shutAll());
    }
  } },
  /** One of everything there is: the sentence fits on both of the Fold’s screens, it opens, and it keeps up with a crowd in it. */
  sorts: { opt: touch(840, 360), async f(page, log) {
    await bank(page); await page.waitForTimeout(300); await talk(page);
    const all = await page.evaluate(() => { const L = {}, long = []; for (let n = 1000; n < 9000; n++) { const p = MVX.profile(n, MVX.G.save.zero), w = MVX.wedgeOf(p); if (p.rare || p.secret || p.authored) continue; const k = (w.other ? 'half ' : '') + w.does.join('+'); if (!w.other && w.does.length === 1) L[k] ??= n; long.push([w.line.length + w.name.length * 2, n]); } long.sort((a, b) => b[0] - a[0]); window.LONG = long.slice(0, 3).map((q) => q[1]); for (const n of [...Object.values(L), ...LONG]) MVX.S.delta(MVX.G.save, n).visits = 1; window.SORTS = L; return Object.entries(L); }); need(all.length === 25, `only ${all.length} sorts`);
    for (const [w, h] of [[840, 360], [360, 840], [840, 720], [720, 840], [390, 844], [360, 640]]) for (let i = 0; i < 3; i++) {
      await page.setViewportSize({ width: w, height: h }); await page.touchscreen.tap(Math.round(w * 0.2), Math.round(h * 0.6)); await page.waitForTimeout(60); const b = await page.getByRole('button', { name: 'Portal gun' }).boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForSelector('.panel .dial', { timeout: 5000 });
      for (const d of String(await page.evaluate((k) => LONG[k], i))) await page.keyboard.press(d); await page.waitForTimeout(150); await shot(page, `long-${w}x${h}-${i}`);
      const bad = await page.evaluate(() => [...document.querySelectorAll('.dial .btn,.dial .rowb,.dial .read,.dial .read *')].filter((q) => q.offsetParent && (q.scrollWidth > q.clientWidth + 2 && getComputedStyle(q).display !== 'inline' || q.getBoundingClientRect().right > innerWidth + 1)).map((q) => q.className + ': ' + q.textContent.slice(0, 60))); need(!bad.length, `${w}x${h}: too long for it: ${bad.join(' | ')}`);
      const says = await page.evaluate(() => [...document.querySelectorAll('.dial .fit.ajar')].filter((q) => q.offsetParent).map((q) => { const r = q.getBoundingClientRect(); return [r.top >= 0 && r.bottom <= innerHeight, q.textContent]; })); need(says.length === 1 && says[0][0] && says[0][1].length > 40, `${w}x${h}: you can’t see what it does before you fire: ${JSON.stringify(says)}`);
      need(await page.getByRole('button', { name: /Leave .*ajar/ }).count(), `${w}x${h}: nothing to press`); await page.keyboard.press('Escape'); await page.waitForTimeout(120);
    }
    // Each of them, with a crowd in it and the busiest second of its life, on the big screen.
    await page.evaluate(() => { MVX.flush = document.querySelector('canvas').getContext('2d'); }); const cost = [];
    for (const [k, n] of all) { const ms = await page.evaluate((n) => { const { G, S, wedge } = MVX, P = G.player; wedge.shutAll(); CLEAR(); G.actors = G.actors.filter((a) => a === P || a.team !== 'foe'); G.zones = []; G.teles = []; G.shots = []; S.give(G.save, 'rift', 9); P.hp = P.maxHp = 1e5; if (!wedge.leaveAjar(n)) return -1; const w = G.ajar[0]; for (let i = 0; i < 8; i++) { const q = G.map.nearestFree(w.x + Math.cos(i) * 60, w.y + Math.sin(i) * 45, 8), a = MVX.foe(['boar', 'wolf', 'drone', 'gunner'][i % 4], q.x, q.y); a.hp = a.maxHp = 1e5; a.aggro = true; G.actors.push(a); } const l = []; for (let i = 0; i < 260; i++) { const t = performance.now(); MVX.step(1 / 60); MVX.render(1 / 60); MVX.flush.getImageData(0, 0, 1, 1); if (i > 80) l.push(performance.now() - t); } l.sort((a, b) => a - b); return l[l.length >> 1]; }, n); need(ms > 0, `${k} wouldn’t open`); cost.push([k, ms]); }
    cost.sort((a, b) => b[1] - a[1]); log.push(`${all.length} sorts open`, `dearest ${cost.slice(0, 4).map(([k, m]) => `${k} ${m.toFixed(1)}`).join(', ')} ms, cheapest ${cost.at(-1)[0]} ${cost.at(-1)[1].toFixed(1)}`); need(cost[0][1] < 12, `${cost[0][0]} takes ${cost[0][1].toFixed(1)} ms a frame`);
  } },
  /** What it costs to have one open: a frame with, against a frame without, and the worst single one. */
  pace: { opt: touch(840, 720), async f(page, log) {
    await bank(page); await page.waitForTimeout(600); await talk(page); await page.evaluate(() => { MVX.flush = document.querySelector('canvas').getContext('2d'); }); const run = (n) => page.evaluate((k) => { const l = []; for (let i = 0; i < k; i++) { const t = performance.now(); MVX.step(1 / 60); MVX.render(1 / 60); MVX.flush.getImageData(0, 0, 1, 1); l.push(performance.now() - t); } l.sort((a, b) => a - b); return { mean: l.reduce((a, b) => a + b, 0) / k, worst: l.at(-1) }; }, n);
    await run(200); const a = await run(300); await page.evaluate(() => { MVX.G.busy = 0; MVX.wedge.leaveAjar(HARD); }); const o = await run(60), b = await run(300); need(await page.evaluate(() => MVX.G.ajar.length === 1), 'it had shut'); await page.evaluate(() => { const w = MVX.G.ajar[0]; w.t = w.life - 3.2; }); const c = await run(260); need(await page.evaluate(() => !MVX.G.ajar.length), 'it hadn’t'); const f = (q) => `${q.mean.toFixed(1)} ms, worst ${q.worst.toFixed(1)}`; log.push(`without ${f(a)}; opening ${f(o)}; open ${f(b)}; closing ${f(c)}`); need(b.mean < a.mean + 6 && o.worst < 60 && c.worst < 60, log.join());
  } },
};
const list = process.argv.slice(2).filter((a) => !a.includes('=')); let good = true;
for (const k of list.length ? list : Object.keys(RUN)) {
  const log = [], { opt, f } = RUN[k], g = await open(opt);
  try { await begin(g.page); await g.page.evaluate(() => { MVX.G.set.textSpeed = 80; }); await talk(g.page); await f(g.page, log); need(!g.errors.length, [...new Set(g.errors)].join('\n')); console.log(`PASS ${k} · ${log.join(', ')}`); } catch (e) { good = false; await shot(g.page, `fail-${k}`).catch(() => {}); console.log(`FAIL ${k} · ${log.join(', ')} · ${e.stack?.slice(0, 700)}`); }
  await g.close();
}
process.exit(good ? 0 : 1);
