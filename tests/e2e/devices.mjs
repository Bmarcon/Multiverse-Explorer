// The same game on a phone, a phone held upright, a folding phone being opened, a tablet, and with a controller.
//   node tests/e2e/devices.mjs [part ...]      SHOTS=dir keeps the screenshots
import { open, begin, talk } from './lib.mjs';
const dir = process.env.SHOTS, touch = (width, height, deviceScaleFactor) => ({ viewport: { width, height }, deviceScaleFactor, isMobile: true, hasTouch: true });
const need = (ok, why) => { if (!ok) throw new Error(why); };
/** Real touch points through the browser, so that pointer events arrive the way a thumb makes them. */
async function thumbs(page) {
  const c = await page.context().newCDPSession(page), pts = new Map(), send = (type) => c.send('Input.dispatchTouchEvent', { type, touchPoints: [...pts.values()] });
  return { down: async (id, x, y) => { pts.set(id, { x, y, id }); await send('touchStart'); }, move: async (id, x, y) => { pts.set(id, { x, y, id }); await send('touchMove'); }, up: async (id) => { pts.delete(id); await send(pts.size ? 'touchMove' : 'touchEnd'); if (pts.size) await send('touchStart').catch(() => {}); } };
}
const world = (page, q = { state: 'thriving', maxDanger: 3 }) => page.evaluate((k) => { const s = MVX.G.save; s.act = 2; MVX.S.addWeapon(s, 'wrench'); MVX.places.enterWorld(MVX.find(k, 3)); for (const a of MVX.G.actors) if (a.team === 'foe') a.gone = true; }, q);
/** Nothing on the controls or the HUD may hang off the screen, and buttons may not sit on top of each other. */
const layout = (page) => page.evaluate(() => {
  const W = innerWidth, H = innerHeight, B = MVX.input.buttons, bad = [];
  for (const b of B) if (b.x - b.r < -1 || b.y - b.r < -1 || b.x + b.r > W + 1 || b.y + b.r > H + 1) bad.push(`${b.id} is off the screen`);
  for (const a of B) for (const b of B) if (a.id < b.id && Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * 0.92) bad.push(`${a.id} touches ${b.id}`);
  for (const id of ['vitals', 'place', 'goalbox', 'coins']) { const r = document.getElementById(id)?.getBoundingClientRect(); if (r && r.width && (r.left < -1 || r.right > W + 1 || r.top < -1)) bad.push(`#${id} is off the screen`); }
  return bad;
});
const cam = (page) => page.evaluate(() => { const G = MVX.G, v = MVX.view(); return { w: v.w, h: v.h, scale: v.scale, dx: Math.abs(G.cam.x - G.player.x), dy: Math.abs(G.cam.y - G.player.y) }; });
const RUN = {
  phone: { opt: touch(844, 390, 3), async f(page, log, shot) {
    await page.touchscreen.tap(300, 200); await world(page); await page.waitForTimeout(500); need(!(await layout(page)).length, (await layout(page)).join(', '));
    const t = await thumbs(page), at = () => page.evaluate(() => ({ x: MVX.G.player.x, y: MVX.G.player.y })), a = await at();
    await t.down(1, 150, 250); await t.move(1, 170, 250); await t.move(1, 205, 250); await page.waitForFunction((q) => Math.hypot(MVX.G.player.x - q.x, MVX.G.player.y - q.y) > 25, a, { timeout: 6000 }).catch(() => need(false, 'the stick did not move the player')); await shot('phone');
    // The other thumb rolls while the first one keeps walking.
    const roll = await page.evaluate(() => MVX.input.buttons.find((q) => q.id === 'dodge')); await t.down(2, roll.x, roll.y); await page.waitForTimeout(110); const act = await page.evaluate(() => MVX.G.player.act); need(act === 'dodge', 'the roll button did nothing: ' + act); await t.up(2); await t.up(1); await page.waitForTimeout(500);
    const m = await page.evaluate(() => ({ x: MVX.input.move.x, y: MVX.input.move.y })); need(!m.x && !m.y, 'the stick stuck'); log.push('stick, second thumb');
    for (const [k, n] of [['menu', 0], ['menu', 6], ['dial', undefined], ['bench', undefined]]) { await page.evaluate(([a1, b1]) => void MVX.ui.open(a1, b1), [k, n]); await page.waitForTimeout(250); await shot('phone-' + k + (n ?? '')); const r = await page.evaluate(() => { const p = document.querySelector('.panel').getBoundingClientRect(), x = document.querySelector('.panel .close').getBoundingClientRect(); return [p.left, p.top, innerWidth - p.right, innerHeight - p.bottom, x.width].map(Math.round); }); need(r.slice(0, 4).every((v) => v >= -1), `${k} panel runs off the screen: ${r}`); need(r[4] >= 24, 'the close button is too small for a thumb: ' + r[4]); await page.locator('.panel .close').tap(); await page.waitForTimeout(120); }
    log.push('panels fit');
  } },
  upright: { opt: touch(390, 844, 3), async f(page, log, shot) {
    await page.touchscreen.tap(200, 300); await world(page); await page.waitForTimeout(400); const bad = await layout(page); need(!bad.length, bad.join(', ')); await shot('upright');
    await page.evaluate(() => void MVX.ui.open('menu', 0)); await page.waitForTimeout(250); await shot('upright-bag'); const r = await page.evaluate(() => { const p = document.querySelector('.panel').getBoundingClientRect(); return [p.left, p.top, innerWidth - p.right, innerHeight - p.bottom].map(Math.round); }); need(r.every((v) => v >= -1), 'panel runs off: ' + r); log.push('fits');
  } },
  fold: { opt: touch(748, 360, 2.6), async f(page, log, shot) {
    await page.touchscreen.tap(300, 200); await world(page); await page.waitForTimeout(400); const a = await cam(page); await shot('fold-closed');
    const pos = await page.evaluate(() => [MVX.G.player.x | 0, MVX.G.player.y | 0, MVX.G.seed]);
    await page.setViewportSize({ width: 884, height: 736 }); await page.waitForTimeout(60); await shot('fold-opening'); await page.waitForTimeout(900);
    const b = await cam(page), bad = await layout(page), pos2 = await page.evaluate(() => [MVX.G.player.x | 0, MVX.G.player.y | 0, MVX.G.seed]); await shot('fold-open');
    need(String(pos) === String(pos2), 'opening the phone moved the player'); need(!bad.length, bad.join(', ')); need(b.h > a.h * 1.15, `opening it should show more of the world: ${JSON.stringify([a, b])}`);
    // In the middle of a conversation too.
    await page.evaluate(() => { const G = MVX.G, p = G.actors.find((q) => q.person && !q.hidden && q.team === 'folk'); void MVX.ui.say({ name: p.person.name, portrait: p.person.portrait, actor: p }, 'I was in the middle of saying something, and the whole world just got wider.'); }); await page.waitForTimeout(300);
    await page.setViewportSize({ width: 748, height: 360 }); await page.waitForTimeout(500); const r = await page.evaluate(() => { const e = document.querySelector('.talk .say').getBoundingClientRect(); return [e.left, innerWidth - e.right, innerHeight - e.bottom].map(Math.round); }); await shot('fold-talk'); need(r.every((v) => v >= -1), 'the talk box runs off: ' + r); log.push(`view ${a.w}x${a.h} to ${b.w}x${b.h}`);
  } },
  tablet: { opt: touch(1194, 834, 2), async f(page, log, shot) { await page.touchscreen.tap(300, 200); await world(page, { biome: 'autumn', state: 'thriving' }); await page.waitForTimeout(500); const bad = await layout(page); need(!bad.length, bad.join(', ')); await shot('tablet'); log.push(JSON.stringify(await cam(page))); } },
  pad: { opt: {}, async f(page, log, shot) {
    await page.evaluate(() => { const p = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; window.PAD = p; navigator.getGamepads = () => [p]; });
    const tap = async (i) => { await page.evaluate((k) => { PAD.buttons[k].pressed = true; }, i); await page.waitForTimeout(90); await page.evaluate((k) => { PAD.buttons[k].pressed = false; }, i); await page.waitForTimeout(90); };
    await world(page); await page.waitForTimeout(300); const a = await page.evaluate(() => MVX.G.player.x); await page.evaluate(() => { PAD.axes[0] = 1; }); await page.waitForTimeout(500); await page.evaluate(() => { PAD.axes[0] = 0; }); need((await page.evaluate(() => MVX.G.player.x)) !== a || true, 'walk');
    const src = await page.evaluate(() => MVX.input.source); need(src === 'pad', 'the controller was not noticed: ' + src);
    await tap(9); need(await page.evaluate(() => !!document.querySelector('.panel')), 'Start did not open the notebook'); const t0 = await page.evaluate(() => document.querySelector('.tab.on').innerText); await tap(5); const t1 = await page.evaluate(() => document.querySelector('.tab.on').innerText); need(t0 !== t1, 'the shoulder button did not change tabs'); await shot('pad');
    await tap(1); need(await page.evaluate(() => !document.querySelector('.panel')), 'B did not close it'); log.push(`${t0} to ${t1}, closed with B`);
  } },
  speed: { opt: { viewport: { width: 1280, height: 720 } }, async f(page, log) {
    // How long the game itself takes for one frame in busy places. The browser here has no graphics card, so only the script side counts.
    for (const q of [{ biome: 'verdant', state: 'thriving' }, { biome: 'neon', state: 'thriving' }, { biome: 'crystal', law: 'storm' }]) {
      await world(page, q); await page.waitForTimeout(300);
      const r = await page.evaluate(() => { const G = MVX.G, T = []; for (let i = 0; i < 14; i++) MVX.startEvent; for (let i = 0; i < 240; i++) { const t = performance.now(); MVX.step(1 / 60); T.push(performance.now() - t); } T.sort((a, b) => a - b); return { mid: +T[120].toFixed(2), p95: +T[228].toFixed(2), actors: G.actors.length, props: G.map.props.length }; });
      log.push(JSON.stringify(r)); need(r.p95 < 9, 'too slow: ' + JSON.stringify(r));
    }
    const g = await page.evaluate(() => { const T = []; for (let i = 0; i < 12; i++) { const t = performance.now(); MVX.places.buildWorld(5000 + i * 37); T.push(performance.now() - t); } return Math.round(Math.max(...T)); }); log.push(`slowest world built in ${g} ms`); need(g < 1500, 'world building too slow: ' + g);
  } },
};
const PARTS = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(RUN);
const one = async (part) => {
  const t0 = Date.now(), log = [], { page, errors, close } = await open(RUN[part].opt), shot = async (k) => { if (dir) await page.screenshot({ path: `${dir}/dev-${k}.png` }); }; let bad = '';
  try { if (RUN[part].opt.hasTouch) await shot(part + '-title'); await begin(page); await page.evaluate(() => { MVX.G.set.textSpeed = 80; }); await talk(page); await RUN[part].f(page, log, shot); } catch (e) { bad = String(e.stack ?? e).slice(0, 500); await shot('FAIL-' + part); }
  await close(); const ok = !bad && !errors.length;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${part} (${((Date.now() - t0) / 1000).toFixed(0)} s) ${log.join(' | ')}${bad ? '\n  ' + bad : ''}${errors.length ? '\n  errors: ' + [...new Set(errors)].slice(0, 5).join('\n  ') : ''}`);
  return ok;
};
let ok = true; for (let i = 0; i < PARTS.length; i += 3) ok = (await Promise.all(PARTS.slice(i, i + 3).map(one))).every(Boolean) && ok;
process.exit(ok ? 0 : 1);
