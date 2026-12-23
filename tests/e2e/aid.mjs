// Asking for help, on a keyboard, a controller and glass, and following a dog who has smelled something.
import { open, begin, talk, few, wreck } from './lib.mjs';
const need = (ok, what) => { if (!ok) throw new Error(what); };
const glass = (w, h) => ({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
/** Somewhere open, with one of them beside you and three people who have already seen you. */
const scrap = (page, who, foes = true) => page.evaluate(async ([who, foes]) => {
  const { G, S, places, foe, aid } = MVX, s = G.save, home = { runa: 3, sable: 47, thessaly: 112, juno: 2600 }[who]; s.crew = []; s.active = null; s.act = 3; s.up = { suit1: true }; for (const k of ['gun', 'dead', 'intro', 'wire']) s.story[k] = 1; s.weapons = []; S.addWeapon(s, 'saw', 2); S.addWeapon(s, 'nailer', 1); S.give(s, 'medgel', 3); s.quick = 'medgel';
  const p = places.buildWorld(home).people.find((q) => q.id === who); s.crew.push({ seed: home, id: who, name: p.name, sprite: p.sprite, portrait: p.portrait, danger: p.danger, species: p.species, traits: p.traits, job: p.job, mood: 60, story: p.story, pitch: p.pitch }); s.active = `${home}:${who}`;
  s.clock = 20 * S.DAY + 14 * 60; places.enterWorld(42); G.busy = 0; G.cds.aid = 0; G.map.groups.length = 0; const c = G.map.centre, P = G.player; for (const q of [...G.map.props]) if (Math.hypot(q.x - c.x, q.y - c.y - 160) < 200) G.map.removeProp(q);
  P.x = c.x; P.y = c.y + 160; P.maxHp = P.hp = 1e5; const a = G.actors.find((q) => q.ally); a.x = P.x - 40; a.y = P.y + 6; a.maxHp = a.hp = 1e5; window.FOES = foes ? [['raider', 90, 20], ['bruiser', 130, -40], ['raider', 70, 70]].map(([id, x, y]) => { const f = foe(id, P.x + x, P.y + y); f.aggro = true; f.cd = 5; f.maxHp = f.hp = 1e5; return f; }) : []; G.snapCam(); void aid;
}, [who, foes]);
const hud = (page) => page.evaluate(() => { const e = document.querySelector('#aid'), r = e.getBoundingClientRect(); return { on: e.classList.contains('on') && r.width > 0, wait: e.classList.contains('wait'), name: e.querySelector('span')?.textContent, key: e.querySelector('b')?.className, box: [r.left, r.top, innerWidth - r.right, innerHeight - r.bottom].map(Math.round) }; });
const settle = (page, f, what) => page.waitForFunction(f, null, { timeout: 5000 }).catch(() => { throw new Error(what); });
const RUN = {
  keys: { opt: {}, async f(page, log) {
    await scrap(page, 'runa', false); await page.waitForTimeout(250); need(!(await hud(page)).on, 'the picture is up with nothing to do');
    for (const [who, name, did] of [['runa', 'Pin', () => FOES.some((f) => f.pin > 0) && FOES.some((f) => f.lure)], ['sable', 'Decoy', () => FOES.some((f) => f.lure && !f.lure.at.ally)], ['thessaly', 'Pulse', () => FOES.some((f) => f.act === 'stun')], ['juno', 'Expose', () => FOES.some((f) => f.expose > 0)]]) {
      await scrap(page, who); await page.keyboard.press('Shift'); await settle(page, () => document.querySelector('#aid').classList.contains('on'), `no picture of ${who}`); const a = await hud(page); need(a.name === name && !a.wait && a.box.every((v) => v >= 0), JSON.stringify(a));
      if (who === 'thessaly') { await page.evaluate(() => { for (const f of FOES) f.cd = 0; }); await settle(page, () => FOES.some((f) => f.act === 'wind'), 'nobody swings'); } await page.keyboard.press('c'); await settle(page, did, `${who} did nothing`); await settle(page, () => document.querySelector('#aid').classList.contains('wait'), `${who} is ready again at once`); log.push(name);
    }
    // Pressed during a conversation it means nothing.
    await scrap(page, 'juno'); await page.evaluate(() => { void MVX.ui.say(null, 'Somebody is talking.'); MVX.G.busy = 1; }); await page.keyboard.press('c'); await page.waitForTimeout(150); need(await page.evaluate(() => MVX.G.cds.aid === 0), 'asked in the middle of a sentence'); need(!(await hud(page)).on, 'the picture is up during a scene'); await page.evaluate(() => { document.querySelector('#ui .say')?.click(); }); await page.waitForTimeout(80); await page.evaluate(() => { document.querySelector('#ui .say')?.click(); MVX.G.ui.endTalk(); MVX.G.busy = 0; });
    await page.waitForTimeout(150); await page.keyboard.press('Escape'); await page.waitForSelector('#ui .panel'); await page.locator('#ui .tab', { hasText: 'Options' }).click(); need(await page.locator('#ui .panel', { hasText: 'Ask your companion' }).count(), 'not in the list of controls');
  } },
  pad: { opt: {}, async f(page, log) {
    await page.evaluate(() => { const p = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; window.PAD = p; navigator.getGamepads = () => [p]; });
    const tap = async (i) => { await page.evaluate((k) => { PAD.buttons[k].pressed = true; }, i); await page.waitForTimeout(90); await page.evaluate((k) => { PAD.buttons[k].pressed = false; }, i); await page.waitForTimeout(90); };
    for (const i of [12, 13, 14, 15]) {
      await scrap(page, 'juno'); await tap(5); await settle(page, () => document.querySelector('#aid b')?.className === 'pad', 'it still says C'); const x = await page.evaluate(() => [MVX.G.player.x, MVX.G.player.y]); await tap(i); await settle(page, () => FOES.some((f) => f.expose > 0), `d-pad ${i} did nothing`); const y = await page.evaluate(() => [MVX.G.player.x, MVX.G.player.y]); need(Math.hypot(x[0] - y[0], x[1] - y[1]) < 30, `d-pad ${i} walked: ${x} ${y}`);
    }
    log.push('any way you press it');
    // In a menu the same buttons still only move about.
    await scrap(page, 'juno'); await tap(9); await page.waitForSelector('#ui .panel'); await tap(13); await tap(1); await page.waitForTimeout(200); need(await page.evaluate(() => MVX.G.cds.aid === 0), 'the menu pressed it');
  } },
  touch: { opt: glass(844, 390), async f(page, log) {
    for (const [w, h] of [[844, 390], [390, 844], [884, 1104], [667, 375], [360, 640]]) {
      await page.setViewportSize({ width: w, height: h }); await page.touchscreen.tap(Math.round(w * 0.2), Math.round(h * 0.6)); await scrap(page, 'sable'); await page.waitForTimeout(350);
      const r = await page.evaluate(() => { const B = [...document.querySelectorAll('.tb')].filter((e) => e.offsetParent && getComputedStyle(e).visibility !== 'hidden').map((e) => { const q = e.getBoundingClientRect(); return { k: e.className, x: q.left + q.width / 2, y: q.top + q.height / 2, r: q.width / 2 }; }), a = B.find((q) => /\baid\b/.test(q.k)); if (!a) return { none: B.map((q) => q.k) }; const bad = B.filter((q) => q !== a && Math.hypot(q.x - a.x, q.y - a.y) < q.r + a.r - 1).map((q) => q.k); return { a, bad, off: a.x - a.r < 0 || a.y - a.r < 0 || a.x + a.r > innerWidth || a.y + a.r > innerHeight, desk: getComputedStyle(document.querySelector('#aid')).display }; });
      need(r.a, `no button at ${w}x${h}: ${r.none}`); need(!r.bad.length && !r.off, `crowded at ${w}x${h}: ${JSON.stringify(r)}`); need(r.desk === 'none', 'two pictures at once'); need(r.a.r * 2 >= 36, `too small for a thumb: ${r.a.r * 2}`);
      await page.touchscreen.tap(r.a.x, r.a.y); await settle(page, () => FOES.some((f) => f.lure), `nothing happened at ${w}x${h}`); log.push(`${w}x${h}`);
    }
    await scrap(page, 'sable', false); await page.waitForTimeout(250); need(!(await page.evaluate(() => [...document.querySelectorAll('.tb.aid')].some((e) => e.offsetParent && getComputedStyle(e).visibility !== 'hidden'))), 'the button stays when nothing needs doing');
  } },
  crumb: { opt: {}, async f(page, log) {
    await page.evaluate(() => { const { G, places, aid } = MVX, s = G.save; s.dog = true; s.act = 3; for (const k of ['walkies', 'gun', 'dead']) s.story[k] = 1; places.enterWorld(42); G.busy = 0; G.map.groups.length = 0; const c = aid.caches().cache, q = G.map.nearestFree(c.x + 200, c.y + 40, 8); G.player.x = q.x; G.player.y = q.y; const d = G.actors.find((a) => a.pet); d.x = q.x + 14; d.y = q.y; G.actors = G.actors.filter((a) => a === G.player || a.pet); G.snapCam(); });
    await settle(page, () => document.querySelector('#aid').classList.contains('on'), 'she has not noticed'); await page.keyboard.press('c'); await settle(page, () => MVX.aid.caches().leading, 'she is not going anywhere');
    await page.evaluate(() => { const c = MVX.aid.caches().cache; MVX.G.player.x = c.x + 40; MVX.G.player.y = c.y + 4; }); await page.waitForFunction(() => MVX.G.map.byTag.get('crumbcache'), null, { timeout: 15000 }); await page.waitForTimeout(400);
    const from = await page.evaluate(() => { const c = MVX.G.map.byTag.get('crumbcache'), P = MVX.G.player; P.x = c.x; P.y = c.y + 26; P.face(c.x, c.y); return MVX.G.save.credits; }); await settle(page, () => MVX.G.target?.prop?.tag === 'crumbcache' || MVX.G.target?.label, 'nothing to look at'); await page.keyboard.press('e'); await talk(page); await page.waitForTimeout(900);
    need(await page.evaluate(() => MVX.G.save.story.crumbDug === 1 && MVX.G.d.flags.cache === 1), 'it was not opened'); log.push(`dug one up, ${from} credits before`);
    await page.evaluate(() => { MVX.places.enterGarage(); MVX.places.enterWorld(42); MVX.G.busy = 0; }); need(await page.evaluate(() => !MVX.aid.caches().cache), 'there is another one there');
  } },
};
const PARTS = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(RUN);
let fail = 0;
await few(PARTS, async (part) => {
  const log = [], { page, errors, close } = await open(RUN[part].opt); let bad = '';
  try { await begin(page); await page.evaluate(() => { MVX.G.set.textSpeed = 80; }); await talk(page); await RUN[part].f(page, log); } catch (e) { bad = String(e.stack ?? e).slice(0, 1200) + (await wreck()); }
  await close(); const ok = !bad && !errors.length; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${part} ${log.join(' | ')}${bad ? '\n  ' + bad : ''}${errors.length ? '\n  errors: ' + [...new Set(errors)].slice(0, 5).join('\n  ') : ''}`);
}, 4);
process.exit(fail ? 1 : 0);
