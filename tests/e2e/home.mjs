// The garage from bare to lived in, by keyboard. Everything is built, used, put away and still there after Continue.
import { open, begin, talk } from './lib.mjs';
const need = (ok, what) => { if (!ok) throw new Error(what); };
const g = await open(), { page } = g, log = [];
const labels = () => page.evaluate(() => MVX.G.map.props.filter((p) => p.label).map((p) => p.label));
async function look(label, choices = [], open = false) {
  await page.evaluate((l) => { const G = MVX.G, p = G.map.props.find((q) => q.label === l); if (!p) throw new Error('no ' + l); G.actors = G.actors.filter((a) => a === G.player); const q = G.map.nearestFree(p.x, p.y + 14, 6); G.player.x = q.x; G.player.y = q.y; G.player.face(p.x, p.y); G.snapCam(); }, label);
  await page.waitForFunction((l) => MVX.G.target?.label === l, label, { timeout: 5000 }).catch(async () => { throw new Error(`“${label}” cannot be used; got ${await page.evaluate(() => MVX.G.target?.label)}`); });
  await page.keyboard.press('e'); if (open) { for (let i = 0; i < 40 && !(await page.locator('#ui .panel').count()); i++) { await page.evaluate(() => document.querySelector('#ui .say')?.click()); await page.waitForTimeout(80); } need(await page.locator('#ui .panel').count(), `${label} did not open`); await page.waitForTimeout(150); } else await talk(page, choices);
}
const shut = async () => { await page.keyboard.press('Escape'); await page.waitForFunction(() => !MVX.ui.modal() && !MVX.G.busy, null, { timeout: 5000 }); };
try {
  await begin(page); await talk(page);
  const bare = await labels(); need(!bare.includes('Window') && !bare.includes('Photographs'), 'a new garage already has things in it'); log.push(`${bare.length} things to begin with`);
  await page.evaluate(() => {
    const { G, S, places } = MVX, s = G.save; G.set.textSpeed = 80; for (const k of ['wire', 'coil', 'dead', 'gun', 'dotHere', 'tape', 'pip', 'boiler', 'blood', 'benchTalk']) s.story[k] = 1; s.story.pipHow = 'bread'; s.act = 4; s.dog = true; s.credits = 900; s.relics = ['tooth', 'globe']; s.up.rod = true; s.up.bench1 = true; s.up.bench = true;
    for (const [k, n] of Object.entries({ lens: 9, resin: 9, scrap: 40, screws: 40, circuit: 9, battery: 6, record: 1 })) S.deliver(s, k, n); s.codex.fish = { fish: 2, boot: 1 };
    for (const n of [1000, 1060, 1111]) { const w = S.delta(s, n); w.visits = 2; const m = S.mem(w, 'p1'); m.met = true; m.rel = 30; m.card = JSON.stringify({ n: 'Wren', p: 'farmerw', d: 2, j: 'Baker', t: [] }); }
    places.enterGarage();
  });
  await page.waitForTimeout(300); const now = await labels(); for (const l of ['Window', 'Photographs', 'Kettle', 'Fridge', 'Biscuit’s things']) need(now.includes(l), `no “${l}”`); need(!now.includes('Aquarium'), 'the aquarium built itself');
  await look('Window'); await look('Kettle'); await look('Fridge', ['Listen to the radio']); await look('Fridge', ['Turn the radio off']); need(await page.evaluate(() => MVX.G.save.story.radioOff === 1), 'the radio is still on');
  // Build all three at the bench, through the bench.
  await look('Workbench', [], true);
  for (const n of ['Aquarium', 'Display Cabinet', 'Jukebox']) {
    for (let i = 0; i < await page.locator('#ui .tab').count(); i++) { await page.locator('#ui .tab').nth(i).click(); if (await page.locator('#ui .rowb', { hasText: n }).count()) break; }
    await page.locator('#ui .rowb', { hasText: n }).first().click(); await page.locator('#ui .right .btn').first().click(); await page.waitForTimeout(120);
  }
  need(await page.evaluate(() => ['tank', 'cabinet', 'jukebox'].every((k) => MVX.G.save.up[k])), 'not everything was built'); await shut(); await page.waitForTimeout(300);
  const built = await labels(); for (const l of ['Aquarium', 'Display cabinet', 'Jukebox']) need(built.includes(l), `${l} was built and is not in the room`); log.push('three built');
  // By keyboard alone: put something in the cabinet, feed the fish, look at somebody, change the tune.
  await look('Display cabinet', [], true); await page.evaluate(() => { const c = [...document.querySelectorAll('#ui .grid.five .cell')]; c[c.length - 1].focus(); }); await page.keyboard.press('Enter'); await page.waitForTimeout(80);
  await page.evaluate(() => document.querySelector('#ui .acts .btn').focus()); await page.keyboard.press('Enter'); await page.waitForTimeout(80); need(await page.evaluate(() => MVX.G.save.show?.length === 1), 'nothing went into the cabinet'); await shut();
  need(await page.evaluate(() => MVX.home.room.show.length === 1), 'the cabinet looks empty from outside');
  await look('Aquarium', [], true); await page.keyboard.press('Enter'); await page.waitForTimeout(400); need(await page.evaluate(() => MVX.home.room.feed > 0), 'the fish were not fed'); await shut();
  await look('Photographs', [], true); need(await page.locator('#ui .shot').count() >= 3, 'photographs are missing'); await shut();
  await look('Jukebox', [], true); await page.locator('#ui .rowb', { hasText: '1060' }).click(); need(await page.evaluate(() => MVX.G.save.story.juke === 1060), 'the tune did not change'); await page.getByRole('button', { name: 'Keep it near the front' }).click(); await shut();
  await look('Shelves', [], true); await page.locator('#ui .tab', { hasText: 'Keepsakes' }).click(); need(await page.locator('#ui .cell.keep').count() >= 2, 'no keepsakes'); await shut(); log.push('used all of it');
  // Away and back, and then closed and opened again.
  const tune = () => page.evaluate(() => { const { places, audio } = MVX, was = audio.play; let got; audio.play = (n, s) => { got = `${n}:${s ?? ''}`; was.call(audio, n, s); }; places.enterGarage(); audio.play = was; return got; }); need((await tune()).endsWith(':1060'), 'the jukebox forgot');
  await page.evaluate(() => MVX.G.persist()); await page.reload(); await page.waitForFunction(() => window.MVX && document.querySelector('.title [data-f]')); await page.getByRole('button', { name: /^Continue/ }).click(); await page.waitForFunction(() => MVX.G.map && MVX.G.kind === 'garage'); await page.waitForTimeout(300);
  need(await page.evaluate(() => MVX.G.save.show.length === 1 && MVX.G.save.story.juke === 1060 && MVX.G.save.worlds[1060].fav && MVX.home.room.show.length === 1), 'something was lost overnight'); const back = await labels(); for (const l of built) need(back.includes(l), `${l} was gone after Continue`); log.push('all there next time');
  // Every hour and every sort of weather, drawn without complaint.
  for (let d = 1; d < 13; d++) { await page.evaluate((d) => { const { G, places } = MVX; G.save.clock = (30 + d * 3) * 1440 + d * 118; places.enterGarage(); }, d); await page.waitForTimeout(90); }
  if (g.errors.length) throw new Error(g.errors.join('\n')); console.log(`home ok · ${log.join(', ')}`); await g.close();
} catch (e) { console.log(`FAIL home · ${String(e.stack ?? e).slice(0, 900)}\n${g.errors.join('\n')}`); await g.close(); process.exit(1); }
