// A Thousand Lights, with real buttons, on a save somebody has been playing for forty days.
//   node tests/e2e/lights.mjs [map|life|square|hunts|secret]
import { readFileSync } from 'node:fs';
import { open, talk, use, beat, picked } from './lib.mjs';
const need = (ok, what) => { if (!ok) throw new Error(what); };
const glass = (w, h) => ({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const until = (page, f, what, arg = null, ms = 8000) => page.waitForFunction(f, arg, { timeout: ms }).catch(() => { throw new Error(what); });
/** The save from before the update, opened the way its owner would. */
async function old(page) {
  await page.evaluate((t) => { const { S, G } = MVX, s = S.decode(t); G.slot = 0; s.slot = 0; localStorage.setItem('mvx.save0', S.encode(s)); }, readFileSync(new URL('../fixtures/save-1.3.0.json', import.meta.url), 'utf8'));
  await again(page, false);
}
async function again(page, save = true) {
  if (save) await page.evaluate(() => MVX.G.persist());
  await page.reload(); await page.waitForFunction(() => window.MVX && document.querySelector('.title [data-f]')); await page.getByRole('button', { name: /Continue as/ }).click();
  await until(page, () => MVX.G.map && MVX.G.player && !MVX.G.busy, 'Continue did nothing', null, 12000); await page.evaluate(() => { MVX.G.set.textSpeed = 80; }); await page.waitForTimeout(300); await talk(page);
}
const day = (page, n = 1) => page.evaluate((k) => { MVX.G.save.clock += k * MVX.S.DAY; }, n);
const go = async (page, f, a) => { await page.evaluate(f, a); await page.waitForTimeout(500); await talk(page); };
/** Moves about a panel with the arrows until this is the thing that is lit. */
async function reach(page, what, max = 140) {
  for (let i = 0; i < max; i++) {
    const r = await page.evaluate((w) => {
      const want = [...document.querySelectorAll('#ui [data-f]')].filter((b) => !b.disabled && b.offsetParent && (b.title || b.textContent).includes(w)).pop(), on = document.activeElement; if (!want) return 'none'; if (on === want) return 'here';
      const a = want.getBoundingClientRect(), b = on.getBoundingClientRect(), dx = a.left + a.width / 2 - b.left - b.width / 2, dy = a.top + a.height / 2 - b.top - b.height / 2;
      const across = dx > 0 ? 'ArrowRight' : 'ArrowLeft', along = dy > 0 ? 'ArrowDown' : 'ArrowUp', way = Math.abs(dx) > a.width / 2 + 10 ? [across, along] : [along, across];
      // Been here before: that arrow led round in a circle, so try the other one, as anybody would.
      const n = Number(on.dataset.seen ?? 0); on.dataset.seen = String(n + 1); return way[n % 2];
    }, what);
    if (r === 'here') return; need(r !== 'none', `nothing called ${what} on the screen`); await page.keyboard.press(r); await page.waitForTimeout(25);
  }
  throw new Error(`the arrows never get to ${what}`);
}
/** Nothing sticks out of the panel, and the panel is on the screen. */
const fits = (page) => page.evaluate(() => {
  const p = document.querySelector('.panel').getBoundingClientRect(); if (p.left < -1 || p.right > innerWidth + 1 || p.top < -1 || p.bottom > innerHeight + 1) return 'the panel is off the screen';
  for (const b of document.querySelectorAll('.panel .body *')) { const r = b.getBoundingClientRect(); if (r.width && (r.right > p.right + 2 || r.left < p.left - 2)) return `${b.className || b.tagName} sticks out sideways`; }
  return '';
});
const GLASS = [[1280, 720], [390, 844], [844, 390], [884, 1104]];
const fitsAll = async (page) => { for (const [w, h] of GLASS) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(150); const f = await fits(page); need(!f, `${w}×${h}: ${f}`); } };
const RUN = {
  /** They ring, you build it, two towns meet, and it is all there tomorrow. */
  map: { async f(page, log) {
    await go(page, () => MVX.places.enterGarage()); await until(page, () => MVX.G.save.story.lines === 1, 'nobody asked if they were alone'); await use(page, 'machine');
    await until(page, () => MVX.G.save.story.lines === 3 && !!MVX.G.map.byTag.get('mapoflights'), 'never built', null, 12000); await talk(page); log.push('built');
    const [a, b] = await page.evaluate(() => MVX.G.save.lit.slice(-2).map((n) => MVX.G.profile(n).name));
    await page.evaluate(() => { const G = MVX.G, p = G.map.byTag.get('mapoflights'), q = G.map.nearestFree(p.x, p.y - 34, 8); G.player.x = q.x; G.player.y = q.y; G.player.face(p.x, p.y); }); await page.waitForTimeout(150); await page.keyboard.press('e');
    for (let i = 0; i < 60 && !(await page.$('.lightbox')); i++) { await page.evaluate(() => document.querySelector('#ui .say')?.click()); await page.waitForTimeout(60); }
    await until(page, () => document.querySelector('.lightbox'), 'no map'); await reach(page, a); await page.keyboard.press('Enter'); await until(page, () => !document.querySelector('.lightbox'), 'choosing a town did nothing');
    for (let i = 0; i < 90 && !(await page.$('.lightbox')); i++) { await page.evaluate(() => document.querySelector('#ui .say')?.click()); await page.waitForTimeout(60); }
    need(await page.evaluate(() => MVX.G.save.links?.length === 1), 'not joined'); need((await page.textContent('.panel')).includes('Unplug'), 'the map does not show it'); log.push(`${b} to ${a}`);
    await fitsAll(page); await page.keyboard.press('Escape'); await until(page, () => !document.querySelector('.panel') && !MVX.G.busy, 'cannot close it');
    await again(page); need(await page.evaluate(() => MVX.G.save.links.length === 1 && !!MVX.G.map.byTag.get('mapoflights')), 'forgotten by Continue'); log.push('kept');
    const rung = () => page.evaluate(() => /(^|,)n\|/.test(MVX.G.save.story.inbox ?? '')); for (let i = 0; i < 6 && !(await rung()); i++) { await day(page, 4); await page.waitForTimeout(2300); } need(await rung(), 'nobody on the line ever rings'); await use(page, 'machine'); log.push('rings');
  } },
  /** Whatever they happen to need first, begun by thumb on a phone. */
  life: { opt: glass(390, 844), async f(page, log) {
    await go(page, () => MVX.places.enterGarage()); await until(page, () => Object.keys(MVX.G.save.lives ?? {}).length === 1, 'no town rang');
    const [n, id, a] = await page.evaluate(() => { const [k, r] = Object.entries(MVX.G.save.lives)[0]; return [Number(k), r.id, r.d.a]; }), at = () => page.evaluate((k) => MVX.G.save.lives[k].at, n);
    await use(page, 'machine'); await page.waitForTimeout(400); await until(page, () => !MVX.G.busy || document.querySelector('#ui .say'), 'stuck'); await talk(page);
    await page.evaluate((k) => void MVX.places.travel(k), n); await page.waitForTimeout(1300); await talk(page); await page.evaluate(() => { while (MVX.G.night) MVX.G.save.clock += 60; }); await page.waitForTimeout(600);
    await use(page, a, ['You rang']); need(picked.some((t) => t.includes('You rang')), 'they did not remember ringing'); need((await at()) === 1, 'not begun'); await again(page); need((await at()) === 1, 'forgotten'); log.push(`${id} in ${n}`);
    await page.evaluate(() => void MVX.ui.open('menu', 0)); await page.waitForSelector('.panel'); let seen = false;
    for (const t of await page.$$('.tab')) { await t.tap(); await page.waitForTimeout(80); if ((await page.textContent('.panel')).includes(`· ${n}`)) { seen = true; break; } }
    need(seen, 'not in the journal'); log.push('in the journal');
  } },
  /** A sale, a case and the board, the first two with the keys. */
  square: { async f(page, log) {
    await page.evaluate(() => { const s = MVX.G.save; Object.assign(s.story, { waitTold: 1, hallTold: 1, passed: 1 }); s.credits = 5000; s.codex.bosses.rimeback = 1; while ((Math.floor(s.clock / 1440) + (s.born >>> 3)) % 4) s.clock += 1440; }); await go(page, () => MVX.places.enterCitadel());
    await use(page, 'hall:wait'); need(await page.evaluate(() => MVX.G.map.hall === 'wait'), 'the door did not open'); await talk(page); await use(page, 'toll', ['Start the sale', 'Bid ']);
    const lots = await page.evaluate(() => MVX.G.save.lots); need(Object.keys(lots).length === 2 && Object.values(lots).some((q) => q.w === 'me'), 'the sale came to nothing'); log.push('sold');
    await use(page, 'wait:sit', ['Listen']).catch(() => {}); await page.evaluate(() => { MVX.places.leaveRoom(); }); await page.waitForTimeout(300); need(await page.evaluate(() => MVX.G.map.kind === 'citadel'), 'cannot get out');
    await use(page, 'hall:museum'); await use(page, 'pell', ['I’ve brought you something']); need(await page.evaluate(() => MVX.G.save.museum?.length > 0), 'Pell wrote nothing'); log.push('a card');
    await page.evaluate(() => void MVX.ui.open('museum', { id: 'great' })); await page.waitForSelector('.plinth'); need((await page.textContent('.panel')).includes('Rimeback'), 'the case is empty'); await reach(page, 'An empty plinth'); await page.keyboard.press('Enter'); await page.waitForTimeout(80); need((await page.textContent('.panel .detail')).includes('An empty plinth'), 'the empty one says nothing'); await fitsAll(page); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    await page.evaluate(() => MVX.places.leaveRoom()); await page.waitForTimeout(300); await page.evaluate(() => void MVX.ui.open('cards')); await page.waitForSelector('.slip'); await fitsAll(page); const had = await page.evaluate(() => MVX.G.save.dialled.length); await reach(page, 'Copy the number'); await page.keyboard.press('Enter'); await page.waitForTimeout(100); need((await page.evaluate(() => MVX.G.save.dialled.length)) > had, 'the number was not kept'); await page.keyboard.press('Escape'); log.push('the board');
    await again(page); need(await page.evaluate(() => MVX.G.kind === 'citadel' && Object.keys(MVX.G.save.lots).length === 2 && MVX.G.save.museum.length > 0), 'forgotten by Continue'); log.push('kept');
  } },
  /** A name off the board, a table, a fight with three of him, and Ott at the end of it. */
  hunts: { async f(page, log) {
    const tag = (l) => page.evaluate((x) => MVX.G.map.props.find((p) => p.label === x && !p.gone)?.tag ?? `no ${x}`, l), rec = () => page.evaluate(() => MVX.G.save.hunts?.quill);
    await page.evaluate(() => { const s = MVX.G.save; Object.assign(s.story, { waitTold: 1, hallTold: 1, passed: 1, waitSeen: 1 }); }); await go(page, () => MVX.places.enterCitadel());
    await use(page, 'bounty', [], 1200).catch(() => {}); await page.waitForSelector('.panel'); need((await page.textContent('.panel')).includes('Vacant Possession'), 'no name on the board'); await fitsAll(page); await reach(page, 'Take it down'); await page.keyboard.press('Enter'); await page.waitForTimeout(120); const r = await rec(); need(r, 'not taken'); await page.keyboard.press('Escape'); log.push('taken');
    await page.evaluate((k) => void MVX.places.travel(k), r.d.a); await page.waitForTimeout(1300); await talk(page); await page.evaluate(() => { while (MVX.G.night) MVX.G.save.clock += 60; }); await page.waitForTimeout(500);
    await use(page, await tag('A folding table')); await use(page, await tag('His other shoes')); const who = await page.evaluate(() => MVX.hunts.folk()[0].id); await use(page, who, ['Ask about Ambrose Quill'], 2500).catch(() => {}); await talk(page); need((await rec()).found.length >= 3, 'nothing was written down'); log.push('asked about');
    await again(page); need((await rec()).found.length >= 3, 'forgotten'); await page.evaluate(() => void MVX.ui.open('menu', 1)); await page.waitForSelector('.panel'); need((await page.textContent('.panel')).includes('The numbers:'), 'not in the journal'); await fitsAll(page); await page.keyboard.press('Escape'); await page.waitForTimeout(200); log.push('in the journal');
    await page.evaluate((k) => void MVX.places.travel(k), r.d.t); await page.waitForTimeout(1300); await talk(page); await use(page, 'quill', ['Show him the receipt']); await until(page, () => MVX.G.actors.some((a) => a.tag === 'wanted'), 'he would not fight');
    await until(page, () => MVX.G.actors.some((a) => a.tag === 'paper'), 'there is only one of him', null, 12000); await beat(page, 'wanted', ['You’re coming with me']); await until(page, () => MVX.G.save.hunts.quill.done === 'jail', 'it never ended'); await talk(page); need(!(await page.evaluate(() => MVX.G.actors.some((a) => a.tag === 'paper' || a.tag === 'wanted'))), 'some of him is still here'); log.push('caught');
    await go(page, () => MVX.places.enterCitadel()); const cr = await page.evaluate(() => MVX.G.save.credits); await use(page, 'ott', ['About Ambrose Quill', 'Goodbye', 'See you']); need((await page.evaluate(() => MVX.G.save.credits)) > cr, 'nobody paid'); await again(page); need((await rec()).d.paid === 1, 'he pays twice'); log.push('paid');
  } },
  secret: { opt: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, async f(page, log) {
    const flag = (k) => page.evaluate((x) => Number(MVX.G.d?.flags[x] ?? 0), k), at = (l) => page.evaluate((x) => MVX.G.map.props.find((p) => p.label === x && !p.gone)?.tag ?? `no ${x}`, l), alone = () => page.evaluate(() => { MVX.G.save.plain = []; MVX.G.set.textSpeed = 90; MVX.G.forget(); });
    await alone(); await go(page, () => MVX.places.travel(111111)); await page.waitForTimeout(900); need((await page.evaluate(() => MVX.G.people.length)) === 0, 'somebody else is here');
    const stone = (i) => page.evaluate((k) => { const q = MVX.G.map.props.filter((p) => p.label === 'Stacked stones')[k]; MVX.G.player.x = q.x; MVX.G.player.y = q.y + 16; return q.tag; }, i);
    await stone(0); const order = []; const t0 = Date.now(); while (order.length < 4 && Date.now() - t0 < 25000) { const k = await page.evaluate(() => MVX.G.map.props.filter((p) => p.label === 'Stacked stones').findIndex((p) => p.light)); if (k >= 0 && order[order.length - 1] !== k) order.push(k); await page.waitForTimeout(60); }
    need(order.length === 4, 'you cannot see it sing'); for (const i of order) await use(page, await stone(i), []); await until(page, () => MVX.G.d.flags.song === 1, 'it did not wake up'); await talk(page); await page.waitForTimeout(300);
    await use(page, await stone(2), []); await until(page, () => MVX.G.d.flags.song === 2, 'it did not keep the note'); await talk(page); await until(page, () => MVX.G.d.flags.sdone === 1, 'not finished'); await again(page); need((await flag('note')) === 3, 'it forgot'); log.push('a song');
    await alone(); await page.setViewportSize({ width: 844, height: 390 }); await go(page, () => MVX.places.travel(2468)); await page.waitForTimeout(900); await use(page, await at('A gnome')); need(await flag('key'), 'no key');
    await go(page, () => MVX.places.enterRoom(MVX.G.map.buildings[4])); for (const l of ['A big saucepan', 'A ladder', 'The good hammer', 'A library book']) await use(page, await at(l)); await go(page, () => MVX.places.leaveRoom()); await again(page);
    for (const [who, what] of [['maureen', 'saucepan'], ['derek', 'ladder'], ['geoff', 'hammer'], ['priya', 'library']]) await use(page, who, ['Give back the ' + what, 'Give back the big ' + what, 'Give back the good ' + what, 'Give back the ' + what + ' book', 'Goodbye']);
    await use(page, 'derek', ['Something smells good', 'Goodbye']); need(await flag('bbq'), 'no tea'); await go(page, () => MVX.places.enterRoom(MVX.G.map.buildings[4])); await use(page, await at('Something under a sheet'), ['Fed the fish']); need(await flag('sdone'), 'not finished'); log.push('nothing happened');
    await page.evaluate(() => { MVX.G.save.clock += 5000; }); await go(page, () => MVX.places.enterGarage()); await until(page, () => String(MVX.G.save.story.inbox ?? '').includes('sec:street') || String(MVX.G.save.story.heard ?? '').includes('sec:street'), 'they never rang'); log.push('rang');
  } },
};
const list = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(RUN); let good = true;
for (const k of list) {
  const log = [], { opt, f } = RUN[k], g = await open(opt);
  try { await old(g.page); await f(g.page, log); need(!g.errors.length, [...new Set(g.errors)].join('\n')); console.log(`PASS ${k} · ${log.join(', ')}`); } catch (e) { good = false; console.log(`FAIL ${k} · ${log.join(', ')}\n${e.stack ?? e}`); if (process.env.SHOT) await g.page.screenshot({ path: `${process.env.SHOT}/${k}.png` }); }
  await g.close();
}
process.exit(good ? 0 : 1);
