// Being talked to by the people you live with, on a keyboard, a controller and glass. And hearing them talk to each other.
import { open, begin, talk, few, wreck } from './lib.mjs';
const need = (ok, what) => { if (!ok) throw new Error(what); };
const glass = (w, h) => ({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const HOME = { runa: 3, sable: 47, thessaly: 112, juno: 2600 };
/** A save far enough along that everybody has moved in. */
const crew = (page, who, story = {}, said) => page.evaluate(([who, story, said, HOME]) => {
  const { G, S, places } = MVX, s = G.save; s.story = { gun: 1, dead: 1, intro: 1, wire: 1, dotHere: 1, route: 1, ...story }; s.act = 4; s.said = said; s.crew = []; s.dog = !!story.walkies; s.worlds = {}; if (!s.weapons.length) S.addWeapon(s, 'saw', 1);
  for (const id of who) { const p = places.buildWorld(HOME[id]).people.find((q) => q.id === id); s.crew.push({ seed: HOME[id], id, name: p.name, sprite: p.sprite, portrait: p.portrait, danger: p.danger, species: p.species, traits: p.traits, job: p.job, mood: 60, story: p.story, pitch: p.pitch }); }
  for (const c of s.crew) S.mem(S.delta(s, c.seed), c.id).away = true;
  s.active = `${HOME[who[0]]}:${who[0]}`; s.clock = Math.floor(s.clock / S.DAY) * S.DAY + 14 * 60;
}, [who, story, said, HOME]);
const go = (page, seed) => page.evaluate((seed) => { const { G, places } = MVX; if (seed < 0) places.enterGarage(260, 300); else { places.enterWorld(seed); G.map.groups.length = 0; } }, seed);
const until = (page, f, what, arg, ms = 25000) => page.waitForFunction(f, arg, { timeout: ms }).catch(() => { throw new Error(what); });
/** Stand next to whoever has the mark, and look at them. */
const near = async (page) => { for (let i = 0; i < 40 && !(await page.evaluate(() => MVX.G.actors.some((a) => MVX.co.asks(a)))); i++) { await page.waitForTimeout(400); await talk(page); } need(await page.evaluate(() => MVX.G.actors.some((a) => MVX.co.asks(a))), 'nobody wants a word: ' + JSON.stringify(await page.evaluate(() => [MVX.G.busy, MVX.co.company.state()]))); await page.evaluate(() => { const { G } = MVX, a = G.actors.find((q) => MVX.co.asks(q)); G.player.x = a.x + 26; G.player.y = a.y + 8; G.player.face(a.x, a.y); }); await until(page, () => MVX.co.asks(MVX.G.target?.actor ?? {}), 'cannot get at them', null, 6000); };
const lines = async (page, press) => { const out = []; for (let i = 0; i < 24; i++) { const q = await page.evaluate(() => { const c = [...document.querySelectorAll('#ui .opt')].filter((e) => e.offsetParent).map((e) => e.textContent), t = document.querySelector('#ui .say .text, #ui .say p, #ui .say')?.textContent ?? ''; return { c, t }; }); if (q.c.length) return { out, c: q.c }; if (q.t) out.push(q.t); await press(); await page.waitForTimeout(140); } return { out, c: [] }; };
const RUN = {
  keys: { opt: {}, async f(page, log) {
    await crew(page, ['sable'], { vanceDead: 1, digit2: 1 }); await go(page, 47); await talk(page); await near(page); await page.keyboard.press('e'); await page.waitForTimeout(250); const a = await lines(page, () => page.keyboard.press('e'));
    need(a.out.some((t) => t.includes('pay my mooring')), `she did not say it: ${a.out}`); need(a.c.length === 2 && a.c[0].includes('What did you do with it'), `${a.c}`); await page.keyboard.press('Enter'); await page.waitForTimeout(250); await talk(page); await until(page, () => !MVX.G.busy, 'stuck in conversation', null, 9000);
    need(await page.evaluate(() => MVX.G.save.said['sable.mooring'] > 0 && !MVX.G.actors.some((q) => MVX.co.asks(q))), 'the mark is still there'); log.push('a word at Cinder Key');
    // Something that has only just happened, in passing. You can keep walking.
    await page.evaluate(() => { MVX.co.company.ready(); MVX.co.happen('dispute', 'well:third'); }); await until(page, () => MVX.G.actors.some((q) => q.ally && q.bubble?.text.includes('harbourmaster')), 'no remark'); need(await page.evaluate(() => !MVX.G.busy), 'it stopped you'); log.push('a remark on the road');
  } },
  pad: { opt: {}, async f(page, log) {
    await page.evaluate(() => { const p = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; window.PAD = p; navigator.getGamepads = () => [p]; });
    const tap = async (i) => { await page.evaluate((k) => { PAD.buttons[k].pressed = true; }, i); await page.waitForTimeout(80); await page.evaluate((k) => { PAD.buttons[k].pressed = false; }, i); await page.waitForTimeout(80); };
    await crew(page, ['runa'], { quietDone: 1, call: 1, rime: 1, boiler: 1, doorLost: 1 }); await go(page, 3); await talk(page); await near(page); await tap(0); await page.waitForTimeout(250); const a = await lines(page, () => tap(0));
    need(a.out.some((t) => t.includes('New planks')), `${a.out}`); need(a.c.length === 2, `${a.c}`); await tap(13); await tap(0); await page.waitForTimeout(300); const b = await page.evaluate(() => document.querySelector('#ui .say')?.textContent ?? ''); need(b.includes('They say you did'), `the second answer: ${b}`); await talk(page); await until(page, () => !MVX.G.busy, 'stuck', null, 9000); log.push('the clinic door, by controller');
  } },
  home: { opt: {}, async f(page, log) {
    await crew(page, ['runa', 'sable']); await go(page, -1); const heard = []; await until(page, () => MVX.co.company.state().talk?.i >= 1, 'they have nothing to say to each other');
    for (let i = 0; i < 160 && await page.evaluate(() => !!MVX.co.company.state().talk); i++) { const l = await page.evaluate(() => { const all = MVX.co.company.pairs['runa+sable'].flatMap((b) => b.say.map((x) => x[1])); return MVX.G.actors.filter((a) => all.includes(a.bubble?.text)).map((a) => a.bubble.text); }); need(l.length <= 1, `talking over each other: ${l.join(' / ')}`); if (l[0] && !heard.includes(l[0])) heard.push(l[0]); await page.waitForTimeout(120); }
    need(heard.length === 6 && heard[5] === 'Yours.', `${heard}`); log.push('six lines, one at a time');
    // Next day the mug has moved, and it is there to be looked at.
    await page.evaluate(() => { MVX.G.save.clock += 1440; MVX.G.save.said['runa+sable.1'] = MVX.G.save.clock / 1440 + 1; }); await go(page, 42); await page.waitForTimeout(200); await go(page, -1); need(await page.evaluate(() => MVX.G.map.byTag.get('corner:runa').over.some((o) => o.s === 'keep_14')), 'no mug on her side'); need(await page.evaluate(() => !MVX.G.map.byTag.get('corner:sable').over?.some((o) => o.s === 'keep_14')), 'two mugs');
    await page.evaluate(() => { const p = MVX.G.map.byTag.get('corner:runa'); MVX.G.player.x = p.x - 24; MVX.G.player.y = p.y + 14; MVX.G.player.face(p.x, p.y); }); await until(page, () => MVX.G.target?.prop?.tag === 'corner:runa', 'cannot reach it', null, 5000); await page.keyboard.press('e'); await page.waitForTimeout(250); const a = await lines(page, () => page.keyboard.press('e')); need(a.out.some((t) => t.includes('full of nails')), `${a.out}`); log.push('the mug');
  } },
  touch: { opt: glass(390, 844), async f(page, log) {
    for (const [w, h] of [[390, 844], [844, 390], [884, 1104]]) {
      await page.setViewportSize({ width: w, height: h }); await page.touchscreen.tap(Math.round(w * 0.2), Math.round(h * 0.6)); await crew(page, ['juno', 'sable'], { ending: 'walk', endCrew: 'juno' }, { 'sable+juno.0': 99999, 'sable+juno.1': 99999, 'sable+juno.2': 99999, 'sable+juno.3': 99999 }); await go(page, 42); await page.waitForTimeout(150); await go(page, -1); await talk(page); await page.evaluate(() => MVX.co.company.ready()); await near(page);
      const b = await page.evaluate(() => { const e = [...document.querySelectorAll('.tb')].find((q) => /\binteract\b/.test(q.className)), r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await page.touchscreen.tap(...b); await page.waitForTimeout(300);
      const a = await lines(page, async () => { const q = await page.evaluate(() => { const r = document.querySelector('#ui .say')?.getBoundingClientRect(); return r && [r.left + r.width / 2, r.top + r.height / 2]; }); if (q) await page.touchscreen.tap(...q); }); need(a.out.some((t) => t.includes('took the handle')), `${w}x${h}: ${a.out}`); need(a.c.length === 2, `${w}x${h} no answer to give: ${a.out.join(' | ')}`);
      const box = await page.evaluate(() => [...document.querySelectorAll('#ui .opt')].filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return { h: r.height, in: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight }; })); need(box.every((q) => q.in && q.h >= 32), `${w}x${h}: ${JSON.stringify(box)}`);
      await talk(page); await until(page, () => !MVX.G.busy, 'stuck', null, 9000); log.push(`${w}x${h}`);
    }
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
