// Does things in a world, goes away, lets the days pass and goes back to look. Usage: node tests/e2e/echoes.mjs [part ...]
import { open, begin, talk, use, beat, travel, enter, leave } from './lib.mjs';
const PARTS = process.argv.slice(2).length ? process.argv.slice(2) : ['hollow', 'town', 'fear'];
const need = (ok, what) => { if (!ok) throw new Error(what); };
const ready = (page) => page.evaluate(() => { const G = MVX.G, s = G.save; G.set.textSpeed = 80; for (const k of ['wire', 'coil', 'dead', 'gun']) s.story[k] = 1; s.act = 2; s.credits = 500; });
/** Home, then so many days, then back at about midday where you are going. */
async function away(page, seed, days) {
  await page.evaluate(({ seed, days }) => { const { G, S, places } = MVX; places.enterGarage(); G.save.clock += days * S.DAY; const n = G.profile(seed).night ?? 0, h = (((G.save.clock / 60 + n - 19) % 24) + 24) % 24; G.save.clock += ((36 - h + 12) % 24 - 12) * 60; }, { seed, days });
  await page.waitForTimeout(200); await talk(page);
  await travel(page, seed);
}
const labels = (page) => page.evaluate(() => MVX.G.map.props.filter((p) => !p.gone && p.label).map((p) => p.label));
const sees = async (page, l) => { const L = await labels(page); need(L.includes(l), `no “${l}”`); };
/** Walks up to something with a name on it and uses it with a real key press. */
async function look(page, label) {
  await page.evaluate((l) => { const G = MVX.G, p = G.map.props.find((q) => q.label === l && !q.gone); for (const f of G.actors) if (f.team === 'foe') f.gone = true; const q = G.map.nearestFree(p.x, p.y + 20, 8); G.player.x = q.x; G.player.y = q.y; G.player.face(p.x, p.y); G.snapCam(); G.combatT = 0; }, label);
  await page.waitForFunction((l) => MVX.G.target?.label === l, label, { timeout: 5000 }).catch(async () => { throw new Error(`“${label}” cannot be used; got ${await page.evaluate(() => MVX.G.target?.label)}`); });
  await page.keyboard.press('e'); await talk(page);
}
const RUN = {
  async hollow(page, log) {
    await page.evaluate(() => { const s = MVX.G.save; s.act = 1; s.story.pip = 1; s.story.pipHow = 'truth'; s.story.bramEmber = 'gift'; });
    await travel(page, 3); await enter(page, 'clinic'); await page.evaluate(() => { MVX.G.save.story.ilse = 1; MVX.S.give(MVX.G.save, 'ember', 3); }); await use(page, 'ilse', ['Give her three']);
    await page.waitForTimeout(1500); await talk(page, ['Side with Bram']); await page.evaluate(() => { if (MVX.G.kind === 'interior') MVX.places.leaveRoom(); }); await page.waitForTimeout(1500); await talk(page, ['Side with Bram']);
    need(await page.evaluate(() => !!MVX.G.save.story.fuel), 'the argument never happened'); log.push('boiler lit');
    await page.evaluate(() => { MVX.places.enterGarage(); MVX.G.save.clock += 3 * MVX.S.DAY; }); await page.waitForFunction(() => MVX.G.save.story.message, null, { timeout: 15000 }); await use(page, 'machine'); need(await page.evaluate(() => !MVX.G.save.story.message && String(MVX.G.save.story.heard).includes('w|3|ilse')), 'nobody rang about Tam'); log.push('Dr. Maren rang');
    await away(page, 3, 0); await sees(page, 'Most of a snowman'); await sees(page, 'Mitten'); await use(page, 'tam'); need(await page.evaluate(() => MVX.G.save.story.tam), 'Tam had nothing to say'); log.push('Tam is up');
    await away(page, 3, 3); await sees(page, 'Dog made of snow'); await look(page, 'Snowman'); await use(page, 'pip'); need(await page.evaluate(() => MVX.G.save.story.pipSnow), 'Pip has not noticed you');
    const moved = await page.evaluate(async () => { const t = MVX.G.person('tam'), x = t.x, y = t.y; let far = 0; for (let i = 0; i < 40; i++) { await new Promise((r) => setTimeout(r, 100)); far = Math.max(far, Math.hypot(t.x - x, t.y - y)); } return far; }); need(moved > 12, `they are not playing: ${moved}`); log.push('they are playing');
    // Close the game in the middle of it and come back through the title screen.
    await page.evaluate(() => MVX.G.persist()); await page.reload(); await page.waitForFunction(() => window.MVX && document.querySelector('.title [data-f]'), null, { timeout: 20000 }); await page.getByRole('button', { name: /Continue/ }).click(); await page.waitForFunction(() => MVX.G.kind === 'world', null, { timeout: 15000 }); await sees(page, 'Dog made of snow'); log.push('still there after a reload');
  },
  async town(page, log) {
    await travel(page, 1060); await page.evaluate(() => { const G = MVX.G; G.player.x = G.map.centre.x; G.player.y = G.map.centre.y + 40; MVX.startEvent('raid'); }); await page.waitForTimeout(500); await beat(page, 'raid'); await page.waitForTimeout(400);
    need(await page.evaluate(() => MVX.G.d.deeds.some((q) => q.k === 'raid')), 'the raid was not remembered');
    await page.evaluate(() => { const { G, deeds } = MVX; deeds.did(G.save, 1060, 'cart'); for (const p of G.people.slice(0, 2)) deeds.did(G.save, 1060, 'task', p.id); });
    await away(page, 1060, 3); await look(page, 'Barricade'); await look(page, 'Chalked rota'); const h = await page.evaluate(() => MVX.S.count(MVX.G.save, 'herb')); await look(page, 'Basket'); need(await page.evaluate((h) => MVX.S.count(MVX.G.save, 'herb') === h + 2, h), 'the basket was empty'); log.push('a basket');
    await away(page, 1060, 3); await look(page, 'Painted sign'); await look(page, 'Painted hoop'); need(await page.evaluate(() => MVX.G.save.journal.some((j) => j.text.includes('sign with my name'))), 'the sign was not written down'); log.push('a sign and somebody being you');
    // The carter trades from his own pitch.
    await page.evaluate(() => { const G = MVX.G, a = G.actors.find((q) => q.sprite === 'farmerm' && q.tag === 'echo'); G.player.x = a.x; G.player.y = a.y + 24; G.snapCam(); }); await page.waitForFunction(() => MVX.G.target?.label === 'The carter', null, { timeout: 4000 }); await page.keyboard.press('e'); await page.waitForSelector('.panel .close'); await page.click('.panel .close'); await page.waitForFunction(() => !MVX.G.busy); log.push('the carter');
    const seed = await page.evaluate(() => { for (const k of [1000, 1111, 1148]) { const p = MVX.places.roster(k).find((q) => q.dispute); if (p) return k; } }); await travel(page, seed);
    await page.evaluate(() => { const { G, deeds } = MVX, p = G.people.find((q) => q.dispute); G.d.disputes[p.dispute.id] = 'third'; deeds.did(G.save, G.seed, 'dispute', p.dispute.id + ':third'); }); await away(page, seed, 6); await look(page, 'A place laid'); log.push('supper');
  },
  async fear(page, log) {
    await travel(page, 1000); await page.evaluate(() => { const { G, S, deeds } = MVX, L = G.people.filter((p) => p.job !== 'child'); for (const p of L.slice(0, 3)) { S.mem(G.d, p.id).rel = -30; deeds.did(G.save, 1000, 'attack', p.id); } }); await away(page, 1000, 1);
    await page.evaluate(() => { const { G, deeds } = MVX; deeds.did(G.save, 1000, 'theft', G.people[0].id); }); await away(page, 1000, 6);
    const b = await page.evaluate(() => MVX.G.map.props.reduce((n, p) => n + (p.over?.filter((o) => o.s !== 'keep_3').length ?? 0), 0)); need(b > 2, 'nothing is boarded up'); await look(page, 'Shutters'); log.push(`${b} boards`);
    // The watch warns first, and only then.
    const at = await page.evaluate(() => { const G = MVX.G, g = G.actors.find((a) => a.sprite === 'guard' && a.tag === 'echo'); G.player.x = g.x + 150; G.player.y = g.y; G.snapCam(); return !!g; }); need(at, 'nobody is on watch');
    await page.evaluate(() => { const G = MVX.G, g = G.actors.find((a) => a.sprite === 'guard' && a.tag === 'echo'); G.player.x = g.x + 60; G.player.y = g.y; }); await page.waitForFunction(() => MVX.G.actors.some((a) => a.sprite === 'guard' && a.bubble?.text.includes('close enough')), null, { timeout: 4000 }); need(await page.evaluate(() => !MVX.G.actors.some((a) => a.tag === 'watch')), 'they fired first'); log.push('a warning');
    await page.waitForFunction(() => MVX.G.actors.some((a) => a.tag === 'watch'), null, { timeout: 15000 }); log.push('and then no more warnings'); await page.evaluate(() => { for (const a of MVX.G.actors) if (a.tag === 'watch') a.gone = true; });
    // Making it up to them takes as long as it takes. (keep_3 is a note somebody has pasted up, and has nothing to do with it.)
    await page.evaluate(() => { const { G, deeds } = MVX; for (const p of G.people.slice(0, 4)) { deeds.did(G.save, 1000, 'amend', p.id); deeds.did(G.save, 1000, 'task', p.id); } }); await away(page, 1000, 1); need(await page.evaluate(() => MVX.G.map.props.some((p) => p.over?.some((o) => o.s !== 'keep_3'))), 'the boards came down overnight'); await away(page, 1000, 8); need(await page.evaluate(() => !MVX.G.map.props.some((p) => p.over?.some((o) => o.s !== 'keep_3'))), 'the boards never came down'); log.push('forgiven');
  },
};
void leave;
let bad = 0;
for (const part of PARTS) {
  const log = [], g = await open();
  try { await begin(g.page); await talk(g.page); await ready(g.page); await RUN[part](g.page, log); if (g.errors.length) throw new Error(g.errors.join('\n')); console.log(`${part} ok · ${log.join(', ')}`); } catch (e) { bad++; console.log(`${part} FAILED after ${log.join(', ')}\n${e.stack ?? e}\n${g.errors.join('\n')}`); }
  await g.close();
}
process.exit(bad ? 1 : 0);
