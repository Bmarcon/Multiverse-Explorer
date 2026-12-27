// Beyond the Dial, with real buttons: the gun in a fight, the bench and codex without a mouse, a mystery played through
// the screen with the page closed half way, and every rare world on every sort of glass.
//   node tests/e2e/beyond.mjs [keys|hands|remap|pad|touch|menus|letters|home|rare|legends]
import { open, begin, talk, use, through } from './lib.mjs';
const need = (ok, what) => { if (!ok) throw new Error(what); };
const glass = (w, h) => ({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const until = (page, f, what, arg = null, ms = 8000) => page.waitForFunction(f, arg, { timeout: ms }).catch(() => { throw new Error(what); });
/** Open ground, everything fitted to the gun, and one wolf who cannot be bothered. */
const field = (page) => page.evaluate(() => {
  const { G, S, places, foe } = MVX, s = G.save; s.act = 3; Object.assign(s.story, { gun: 1, dead: 1, intro: 1, wire: 1, h_rift1: 1 }); Object.assign(s.up, { suit1: true, blink: true, blink2: true, catch: true, catch2: true, trap: true }); s.weapons = []; s.hands = [null, null, null]; S.addWeapon(s, 'saw', 2); s.energy = 100; s.clock = 20 * S.DAY + 840; places.enterWorld(42);
  G.busy = 0; G.map.groups.length = 0; for (const a of G.actors) if (a.team === 'foe') a.gone = true; const c = G.map.centre, P = G.player; for (const q of [...G.map.props]) if (Math.hypot(q.x - c.x, q.y - c.y - 160) < 260) G.map.removeProp(q);
  P.x = c.x; P.y = c.y + 160; P.maxHp = P.hp = 1e5; P.fx = 1; P.fy = 0; const f = foe('wolf', P.x + 90, P.y); f.maxHp = f.hp = 1e5; f.aggro = true; f.cd = 99; f.def = { ...f.def, speed: 0 }; window.WOLF = f; window.AT = { x: P.x, y: P.y }; G.cds.rift = 0;
});
const moved = () => Math.hypot(MVX.G.player.x - AT.x, MVX.G.player.y - AT.y) > 50;
/** Closed, opened again, and Continue. */
const pages = async (page) => { await page.evaluate(() => MVX.G.persist()); await page.reload(); await page.waitForFunction(() => window.MVX && document.querySelector('.title [data-f]')); await page.getByRole('button', { name: /Continue as/ }).click(); await page.waitForFunction(() => MVX.G.map && MVX.G.player && !MVX.G.busy, null, { timeout: 10000 }); await page.evaluate(() => { MVX.G.set.textSpeed = 80; }); };
/** Types a number into the gun and walks through what it opens. */
async function dial(page, n) {
  const calm = () => page.evaluate(() => { for (const a of MVX.G.actors) if (a.team === 'foe') a.gone = true; MVX.G.map.groups.length = 0; MVX.G.combatT = 0; }); await calm(); await talk(page);
  await page.keyboard.press('r'); await page.waitForSelector('.panel .dial'); for (const d of String(n)) { await page.keyboard.press(d); await page.waitForTimeout(60); } await page.keyboard.press('Enter'); await until(page, () => MVX.G.door?.open, `no door to ${n}`); await calm(); await through(page);
  await until(page, (k) => MVX.G.seed === k && !MVX.G.busy, `did not reach ${n}`, n, 15000); await calm(); await page.waitForTimeout(300); await talk(page);
}
const label = async (page, l, picks = []) => { const t = await page.evaluate((x) => MVX.G.map.props.find((p) => p.label === x && !p.gone)?.tag, l); need(t, `no “${l}” here`); await use(page, t, picks); };
/** Moves about a panel with the arrows until this is the thing that is lit. */
async function reach(page, what, max = 140) {
  for (let i = 0; i < max; i++) { const r = await page.evaluate((w) => { const want = [...document.querySelectorAll('#ui [data-f]')].find((b) => !b.disabled && b.offsetParent && (b.title || b.textContent).includes(w)), on = document.activeElement; if (!want) return 'none'; if (on === want) return 'here'; const a = want.getBoundingClientRect(), b = on?.getBoundingClientRect() ?? { left: 0, top: 0, width: 0, height: 0 }, dx = a.left + a.width / 2 - b.left - b.width / 2, dy = a.top + a.height / 2 - b.top - b.height / 2; return Math.abs(dy) > a.height * 0.6 ? (dy > 0 ? 'ArrowDown' : 'ArrowUp') : dx > 0 ? 'ArrowRight' : 'ArrowLeft'; }, what);
    if (r === 'here') return; need(r !== 'none', `nothing called ${what} on the screen`); await page.keyboard.press(r); await page.waitForTimeout(25); }
  throw new Error(`the arrows never get to ${what}`);
}
const RUN = {
  keys: { opt: {}, async f(page, log) {
    await field(page); await page.waitForTimeout(150); await page.keyboard.press('v', { delay: 60 }); await until(page, moved, 'a tap does not step'); log.push('step');
    await field(page); await page.waitForTimeout(100); await page.evaluate(() => { MVX.input.mouse.used = false; MVX.G.player.fx = 1; MVX.G.player.fy = 0; }); await page.keyboard.down('v'); await until(page, () => WOLF.away > 0, 'holding it does not fold anybody'); await page.keyboard.up('v'); need(!(await page.evaluate(moved)), 'it stepped as well'); await until(page, () => WOLF.away <= 0 && !WOLF.hidden, 'the wolf never came back'); log.push('fold');
  } },
  /** A blow goes where the right hand is: on the mouse, towards the pointer; on J, K and L, at whoever’s there. */
  hands: { opt: {}, async f(page, log) {
    const { width: w, height: t } = page.viewportSize(), idle = () => until(page, () => MVX.G.player.act === 'idle' && MVX.G.combatT >= 0, 'never finished the swing'), put = () => page.evaluate(() => { const { G } = MVX; WOLF.x = G.player.x + 60; WOLF.y = G.player.y; G.player.fx = 1; G.player.fy = 0; });
    await field(page); await until(page, () => /^J or left click$/.test(document.querySelector('#lesson.on b')?.textContent ?? ''), 'nobody mentions the mouse'); log.push('told');
    await put(); await page.mouse.move(w * 0.2, t * 0.46); await page.mouse.down(); await page.waitForTimeout(50); await page.mouse.up(); await until(page, () => MVX.G.player.act === 'light' && MVX.G.player.fx < -0.7, 'a click doesn’t swing at the pointer'); await idle();
    await put(); await page.keyboard.press('j', { delay: 50 }); await until(page, () => MVX.G.player.act === 'light' && MVX.G.player.fx > 0.7, 'J swings at the pointer'); await idle(); log.push('both hands');
    await page.mouse.move(w * 0.3, t * 0.5); need(!(await page.evaluate(() => document.body.classList.contains('nomouse'))), 'the pointer’s gone'); await until(page, () => document.body.classList.contains('nomouse'), 'the pointer’s in the way'); log.push('pointer');
  } },
  /** Any of it can go on another key, and it’s still there tomorrow. */
  remap: { opt: {}, async f(page, log) {
    const cap = (t) => page.locator('.keys .key').filter({ hasText: new RegExp(`^${t}$`) }), options = async () => { await page.evaluate(() => void MVX.ui.open('menu', 7)); await page.waitForSelector('.keys summary'); if (!(await page.evaluate(() => document.querySelector('.keys').open))) await page.locator('.keys summary').click(); }, keys = () => page.evaluate(() => JSON.stringify(MVX.G.set.keys)), still = () => until(page, () => MVX.G.player.act === 'idle' && !MVX.G.busy, 'never stood still'), shut = async () => { await page.keyboard.press('Escape'); await until(page, () => !MVX.ui.modal(), 'the page won’t shut'); };
    await field(page); await options(); await cap('Space').click(); await page.keyboard.press('Escape'); await page.waitForTimeout(80); need(await keys() === '{}' && await page.evaluate(() => !!MVX.ui.modal()), 'Escape did more than leave it alone'); await cap('Space').click(); await page.keyboard.press('F5'); await page.keyboard.press('g'); await page.waitForTimeout(80); need(await keys() === '{"dodge":"KeyG"}', `roll didn’t move: ${await keys()}`); await cap('J').click(); await page.keyboard.press('f'); await page.waitForTimeout(80); need(await cap('J').count() === 1 && await keys() === '{"light":"KeyF","dodge":"KeyG","item":"KeyJ"}', `they didn’t change places: ${await keys()}`); await shut(); log.push('moved');
    await still(); await page.keyboard.press('Space', { delay: 60 }); await page.waitForTimeout(120); need(await page.evaluate(() => MVX.G.player.act === 'idle'), 'the space bar still rolls'); await page.keyboard.press('g', { delay: 60 }); await until(page, () => MVX.G.player.act === 'dodge', 'G doesn’t roll'); await still(); await page.keyboard.press('f', { delay: 60 }); await until(page, () => MVX.G.player.act === 'light', 'F doesn’t swing'); await still(); log.push('used');
    await pages(page); need(await keys() === '{"light":"KeyF","dodge":"KeyG","item":"KeyJ"}', 'forgotten by morning'); await field(page); await still(); await page.keyboard.press('g', { delay: 60 }); await until(page, () => MVX.G.player.act === 'dodge', 'G doesn’t roll the next day'); await still(); await options(); await page.getByRole('button', { name: 'Put every key back' }).click(); need(await keys() === '{}' && await cap('Space').count() === 1, 'they don’t go back'); await shut(); await page.keyboard.press('Space', { delay: 60 }); await until(page, () => MVX.G.player.act === 'dodge', 'the space bar’s forgotten how to roll'); log.push('put back');
  } },
  pad: { opt: {}, async f(page, log) {
    await page.evaluate(() => { const p = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; window.PAD = p; navigator.getGamepads = () => [p]; });
    const down = (i, on) => page.evaluate(([k, v]) => { PAD.buttons[k].pressed = v; }, [i, on]); await field(page); await down(4, true); await page.waitForTimeout(60); await down(4, false); await page.waitForTimeout(100);
    await field(page); await down(6, true); await down(2, true); await page.waitForTimeout(70); await down(2, false); await until(page, moved, 'no step on the controller'); await field(page); await page.waitForTimeout(100); await page.evaluate(() => { MVX.G.player.fx = 1; MVX.G.player.fy = 0; }); await down(2, true); await until(page, () => WOLF.away > 0, 'no fold on the controller'); await down(2, false); log.push('step and fold');
    const told = (t, id) => page.evaluate((q) => { PAD.id = q; MVX.G.set.hints = true; for (const k of Object.keys(MVX.G.save.story)) if (k.startsWith('h_l_')) delete MVX.G.save.story[k]; }, id).then(() => down(6, true)).then(() => page.waitForTimeout(60)).then(() => down(6, false)).then(() => until(page, (w) => document.querySelector('#lesson.on b')?.textContent === w, `${id} isn’t told to press ${t}`, t));
    await field(page); await told('X', 'Xbox Wireless Controller'); await told('Square', 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'); await told('Y', 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)'); log.push('names');
    // A big knock is felt in the hands, unless they’d rather it wasn’t.
    const felt = (on) => page.evaluate((v) => { let n = 0; PAD.vibrationActuator = { playEffect: (k, o) => { n += k === 'dual-rumble' && o.duration > 70 && o.strongMagnitude > 0 ? 1 : 0; return Promise.resolve('complete'); } }; MVX.G.set.haptics = v; MVX.G.shake(6); return n; }, on); need(await felt(true) === 1 && await felt(false) === 0, 'the controller doesn’t rumble when it should'); log.push('rumble');
  } },
  touch: { opt: glass(844, 390), async f(page, log) {
    for (const [w, h] of [[844, 390], [390, 844], [884, 1104], [667, 375], [360, 640]]) {
      await page.setViewportSize({ width: w, height: h }); await page.touchscreen.tap(Math.round(w * 0.2), Math.round(h * 0.6)); await field(page); await page.waitForTimeout(350);
      const r = await page.evaluate(() => { const B = [...document.querySelectorAll('.tb')].filter((e) => e.offsetParent && getComputedStyle(e).display !== 'none').map((e) => { const q = e.getBoundingClientRect(); return { k: e.className, x: q.left + q.width / 2, y: q.top + q.height / 2, r: q.width / 2 }; }), a = B.find((q) => /\brift\b/.test(q.k)); return { a, bad: a && B.filter((q) => q !== a && Math.hypot(q.x - a.x, q.y - a.y) < (q.r + a.r) * 0.96).map((q) => q.k), off: a && (a.x - a.r < 0 || a.y - a.r < 0 || a.x + a.r > innerWidth || a.y + a.r > innerHeight) }; });
      need(r.a, `no gun button at ${w}x${h}`); need(!r.bad.length && !r.off, `crowded at ${w}x${h}: ${JSON.stringify(r)}`); need(r.a.r * 2 >= 36, 'too small for a thumb'); await field(page); await page.touchscreen.tap(r.a.x, r.a.y); await until(page, moved, `a tap does nothing at ${w}x${h}`); log.push(`${w}x${h}`);
    }
  } },
  menus: { opt: {}, async f(page, log) {
    await page.evaluate(() => { const { G, S } = MVX, s = G.save; s.story.gun = 1; for (const w of ['wrench', 'blade', 'rail']) S.addWeapon(s, w, 2); s.hands = ['wrench', 'blade', null]; s.hand = 0; for (const [k, n] of [['scrap', 5], ['medgel', 2], ['copper', 4], ['scrap', 3]]) S.give(s, k, n); s.bag.reverse(); s.quick = 'medgel'; Object.assign(s.codex.kills, { wolf: 9 }); s.codex.read = ['wolf']; });
    await page.evaluate(() => void MVX.ui.open('menu', 0)); await page.waitForSelector('.panel'); const at = await page.evaluate(() => MVX.G.save.bag.findIndex((x) => x?.id === 'medgel')); await reach(page, 'Sort'); await page.keyboard.press('Enter'); await page.waitForTimeout(200); const b = await page.evaluate(() => MVX.G.save.bag.map((x) => x && [x.id, x.n])); need(b[at]?.[0] === 'medgel' && b[0][0] === 'scrap' && b[0][1] === 8, 'the bag: ' + JSON.stringify(b)); await page.keyboard.press('Escape'); await page.waitForTimeout(200); log.push('sorted');
    await page.evaluate(() => void MVX.ui.open('menu', 6)); await page.waitForSelector('.beasts'); await reach(page, 'Snow Wolf'); await page.keyboard.press('Enter'); await page.waitForTimeout(200); need(await page.evaluate(() => { const t = document.querySelector('.leaf').innerText; return /Attacks/.test(t) && /Resists/.test(t) && /Juno/.test(t); }), 'the page is empty'); await page.keyboard.press('Escape'); await page.waitForTimeout(200); log.push('read');
    await page.evaluate(() => void MVX.ui.open('case')); await page.waitForSelector('.panel .wpn'); await reach(page, 'Rail Lens'); await page.keyboard.press('Enter'); await page.waitForTimeout(200); need(await page.evaluate(() => /Pipe Wrench/.test(document.querySelector('.than')?.textContent) && document.querySelectorAll('.vs.gain').length && document.querySelectorAll('.vs.loss').length && getComputedStyle(document.querySelector('.vs.gain')).opacity === '1'), 'nothing to compare it with'); await page.keyboard.press('Escape'); log.push('compared');
  } },
  /** Out through the dial, there, back, with the page closed in the middle of it. */
  letters: { opt: {}, async f(page, log) {
    const n = await page.evaluate(() => { const { G, S, myst } = MVX, s = G.save; Object.assign(s.story, { gun: 1, dead: 1, wire: 1, visits: 1, citadel: 1, nine: 1, ixi: 1, vial: 1 }); s.act = 6; S.addWeapon(s, 'saw', 3); let n = 2001; const M = myst.MYSTERY.post; while (!M.fits(G.profile(n)) || G.profile(n).rare) n++; myst.follow(s, { m: M, seed: n }); return n; });
    const rec = () => page.evaluate(() => MVX.G.save.myst.post); await page.evaluate(() => void MVX.places.enterWorld(1017)); await page.waitForTimeout(500); await dial(page, n); await label(page, 'Post box, nailed shut'); await use(page, 'aurel', ['What did she say']); const b = await page.evaluate(() => Object.keys(MVX.G.save.marks).map(Number).find((k) => k !== MVX.G.seed)); need((await rec()).at === 1 && b, 'no second number'); log.push('out');
    await pages(page); need((await rec()).at === 1, 'forgotten by Continue'); await dial(page, b); await use(page, 'bettany'); await use(page, 'bettany', ['an Aurel who']); await pages(page); await dial(page, n); await use(page, 'aurel', ['a Bettany who', 'cup of tea']); await use(page, 'aurel', ['cup of tea']).catch(() => {}); const r = await rec(); need(r.done === 'met', 'not finished: ' + JSON.stringify(r)); log.push('back');
    await page.evaluate(() => void MVX.places.enterCitadel()); await page.waitForTimeout(500); await talk(page); await use(page, 'aurel'); await use(page, 'bettany'); await page.evaluate(() => { if (!MVX.ui.modal()) void MVX.ui.open('menu', 1); }); await page.waitForSelector('.panel'); need(await page.locator('.myst.done').count(), 'not in the journal'); log.push('in the journal');
  } },
  /** The one that starts and ends at home. */
  home: { opt: glass(390, 844), async f(page, log) {
    await page.evaluate(() => { const { G, S, places, myst } = MVX, s = G.save; Object.assign(s.story, { gun: 1, dead: 1, wire: 1, visits: 1 }); s.act = 2; myst.follow(s, { m: myst.MYSTERY.ines }); s.story.message = 0; s.story.inbox = ''; places.enterGarage(); });
    for (let i = 1; i <= 3; i++) { await use(page, 'machine'); need((await page.evaluate(() => MVX.G.save.myst.ines.at)) === i, `call ${i}`); await page.evaluate(() => { MVX.G.save.clock += 2880; MVX.places.enterGarage(); }); await page.waitForTimeout(200); await talk(page); if (i === 2) await pages(page); }
    await page.evaluate(() => { const { S, G } = MVX; S.give(G.save, 'battery', 1); S.give(G.save, 'copper', 2); MVX.places.enterWorld(6107); }); await page.waitForTimeout(400); await talk(page); await page.evaluate(() => { for (const a of MVX.G.actors) if (a.team === 'foe') a.gone = true; MVX.G.map.groups.length = 0; }); await label(page, 'Broken radio', ['Mend it', 'Ring any time']); need((await page.evaluate(() => MVX.G.save.myst.ines.at)) === 4, 'not mended');
    await page.evaluate(() => MVX.places.enterGarage()); await page.waitForTimeout(2200); await use(page, 'machine', ['Hello, Ines', 'I am now']); need(await page.evaluate(() => MVX.G.save.story.setradio === 1 && !!MVX.G.map.byTag.get('setradio')), 'no radio'); await use(page, 'setradio'); log.push('picked up');
  } },
  rare: { opt: glass(844, 390), async f(page, log) {
    for (const kind of ['midnight', 'mirror', 'sleeping']) for (const [w, h] of [[844, 390], [390, 844], [884, 1104]]) {
      await page.setViewportSize({ width: w, height: h }); const n = await page.evaluate((k) => { const { G, S, places } = MVX, s = G.save; Object.assign(s.story, { gun: 1, dead: 1, wire: 1 }); s.act = 3; let n = 1000; while (G.profile(n).rare !== k || s.worlds[n]) n++; s.clock = 20 * S.DAY + 720; places.enterWorld(n); return n; }, kind);
      await page.waitForTimeout(500); await talk(page); for (const k of ['ArrowRight', 'ArrowDown', 'ArrowLeft']) { await page.keyboard.down(k); await page.waitForTimeout(350); await page.keyboard.up(k); } const r = await page.evaluate(() => ({ codex: MVX.G.save.codex.rare, dead: MVX.G.dead, at: MVX.G.seed })); need(r.codex.includes(kind) && !r.dead && r.at === n, `${kind} ${w}x${h}: ${JSON.stringify(r)}`); if (w === 844) await pages(page); await page.waitForTimeout(200);
      const f = await page.evaluate(() => { const t = performance.now(); for (let i = 0; i < 120; i++) { MVX.step(1 / 60); MVX.view?.(); } return (performance.now() - t) / 120; }); need(f < 16, `${kind}: ${f.toFixed(1)} ms a frame`); } log.push('midnight, mirror, sleeping');
  } },
  legends: { opt: {}, async f(page, log) {
    for (const id of ['yesterday', 'argument', 'unfinished']) { await field(page); await page.evaluate((w) => { const { G, S } = MVX, s = G.save; s.weapons = []; s.hands = [null, null, null]; S.addWeapon(s, w, 3); s.hands[0] = w; s.hand = 0; if (w === 'unfinished') s.story.sword = 5; WOLF.x = G.player.x + 30; }, id); await page.waitForTimeout(150);
      const hp = () => page.evaluate(() => WOLF.hp); const a = await hp(); for (const k of ['j', 'k', 'l']) { await page.evaluate(() => { const { G } = MVX; G.save.energy = 100; WOLF.x = G.player.x + 34; WOLF.y = G.player.y; G.player.fx = 1; G.player.fy = 0; }); await page.keyboard.press(k, { delay: 60 }); await page.waitForTimeout(900); } await page.waitForTimeout(700); const b = await hp(); need(b < a, `${id} does nothing`); log.push(`${id} ${Math.round(a - b)}`); }
  } },
};
const list = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(RUN); let good = true;
for (const k of list) {
  const log = [], { opt, f } = RUN[k], g = await open(opt);
  try { await begin(g.page); await g.page.evaluate(() => { MVX.G.set.textSpeed = 80; }); await talk(g.page); await f(g.page, log); need(!g.errors.length, [...new Set(g.errors)].join('\n')); console.log(`PASS ${k} · ${log.join(', ')}`); } catch (e) { good = false; console.log(`FAIL ${k} · ${log.join(', ')} · ${e.stack?.slice(0, 700)}`); }
  await g.close();
}
process.exit(good ? 0 : 1);
