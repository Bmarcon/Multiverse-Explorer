// Things that must work with nothing but real buttons: no shortcuts into the rules.
//   node tests/e2e/real.mjs [grey|touch|tasks|friends|light ...]
import { open, begin, talk } from './lib.mjs';
const ok = (c, t) => { if (!c) throw new Error(t); };
const ready = async (o) => { const g = await open(o); await begin(g.page); await g.page.evaluate(() => { MVX.G.set.textSpeed = 80; }); await talk(g.page); return g; };
/** At his bench, as the story leaves you there. */
const bench = (page) => page.evaluate(() => { const { G, S } = MVX, s = G.save; S.addWeapon(s, 'saw', 3); s.up.suit1 = s.up.cap1 = true; s.act = 3; for (const k of ['wire', 'coil', 'dead', 'gun', 'pip', 'ilse', 'boiler', 'citadel', 'nine', 'ixi', 'digit2', 'digit3', 'digit4', 'blood']) s.story[k] = 1; void MVX.places.travel(-1); });
const foes = (page) => page.evaluate(() => MVX.G.hostiles().map((a) => ({ hp: Math.round((a.hp / a.maxHp) * 100), tag: a.tag })));
const T = {
  /** The man in grey, in the garage, with the keyboard. Losing once must not leave two of him. */
  async grey() {
    const { page, errors, close } = await ready(); await bench(page); await page.waitForTimeout(1500); await talk(page); await page.waitForTimeout(300);
    ok((await foes(page)).length === 1, 'he is not there');
    await page.evaluate(() => { const { G, hurt } = MVX; G.player.hurtT = 0; hurt(G.player, 9999, { pure: true }); }); await page.waitForTimeout(3200); await talk(page); await page.waitForTimeout(400);
    const again = await foes(page); ok(again.length === 1 && again[0].hp === 100, 'after losing once: ' + JSON.stringify(again));
    const r = await page.evaluate(() => { const { G, input: I } = MVX, K = I.keysDown, P = G.player; let t = 0, k = 0; const f = G.hostiles()[0]; while (t < 200 && G.save.story.greyFight) { t += 1 / 60; P.hp = P.maxHp; K.clear(); const dx = f.x - P.x, dy = f.y - P.y, d = Math.hypot(dx, dy); if (d > 40) { if (Math.abs(dx) > 8) K.add(dx > 0 ? 'KeyD' : 'KeyA'); if (Math.abs(dy) > 8) K.add(dy > 0 ? 'KeyS' : 'KeyW'); } else if (++k % 14 === 0) K.add('KeyJ'); MVX.step(1 / 60); } K.clear(); return { t: Math.round(t), left: Math.round((f.hp / f.maxHp) * 100), on: G.save.story.greyFight }; });
    ok(!r.on, 'he cannot be beaten with the keyboard: ' + JSON.stringify(r)); await talk(page);
    ok(await page.evaluate(() => MVX.G.save.story.call === 1 && MVX.G.hostiles().length === 0), 'the story did not go on'); return [errors, close, `beaten in ${r.t}s`];
  },
  /** The same fight on a phone: the buttons have to be there. */
  async touch() {
    const { page, errors, close } = await ready({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    const shown = () => page.evaluate(() => ['light', 'heavy', 'shield', 'special'].filter((k) => getComputedStyle(document.querySelector('.tb.' + k)).display !== 'none'));
    await page.evaluate(() => { MVX.input.source = 'touch'; }); await bench(page); await page.waitForTimeout(1500); await talk(page); await page.evaluate(() => { MVX.input.source = 'touch'; }); await page.waitForTimeout(500);
    ok((await shown()).length === 4, 'fight buttons missing: ' + (await shown())); const a = (await foes(page))[0].hp;
    for (let i = 0; i < 60 && (await foes(page))[0]?.hp > a - 8; i++) { await page.evaluate(() => { const { G } = MVX, f = G.hostiles()[0]; if (!f) return; G.player.hp = G.player.maxHp; const q = G.map.nearestFree(f.x + 26, f.y + 6, 8); G.player.x = q.x; G.player.y = q.y; G.player.face(f.x, f.y); }); const b = await page.locator('.tb.light').boundingBox(); if (!b) break; await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(120); }
    ok((await foes(page))[0].hp < a, 'the Hit button does nothing to him'); return [errors, close, ''];
  },
  /** Tasks end one way or another, and cannot be cashed in for nothing. */
  async tasks() {
    const { page, errors, close } = await ready();
    const r = await page.evaluate(() => { const { G, S, quests: Q } = MVX, s = G.save, out = []; s.act = 6; s.story.gun = 1; MVX.places.enterWorld(3); const p = G.people.find((q) => q.id === 'edda');
      const q = Q.offer(p).q; Q.accept(q); S.give(s, 'herb', 4); Q.refreshFetch(); out.push(q.state); S.take(s, 'herb', 4); Q.refreshFetch(); out.push(q.state);
      const osk = G.people.find((x) => x.id === 'osk'), d = Q.offer(osk).q; Q.accept(d); out.push(S.count(s, 'parcel')); G.d.people.linnea = { ...(G.d.people.linnea ?? { rel: 0, fear: 0 }), dead: true }; Q.closeFor('linnea'); out.push(d.state, S.count(s, 'parcel'));
      MVX.places.enterWorld(47); const daro = G.people.find((x) => x.id === 'daro'), poi = G.map.pois.find((x) => x.tag === daro.quest.poi); out.push(poi.kind); for (const g of G.map.groups) if (g.tag === 'camp') G.d.cleared[g.i] = -1; const c = Q.offer(daro).q; Q.accept(c); out.push(c.state); return out; });
    ok(r.join() === 'ready,active,1,failed,0,camp,ready', 'tasks: ' + r.join()); return [errors, close, ''];
  },
  /** Ids repeat between worlds. A friend from elsewhere must not hand in, or be offered, a stranger's task. */
  async friends() {
    const { page, errors, close } = await ready();
    const r = await page.evaluate(() => { const { G, S, quests: Q } = MVX, s = G.save, out = []; s.act = 6; s.story.gun = 1; MVX.places.enterWorld(3); const p = G.people.find((q) => q.id === 'edda'), a = G.person('edda'); Q.accept(Q.offer(p).q);
      s.crew.push({ seed: 47, id: 'edda', name: 'Somebody Else', sprite: p.sprite, portrait: p.portrait, danger: 3, species: p.species, traits: p.traits, job: p.job, mood: 60, pitch: 1 }); s.active = '47:edda'; MVX.places.enterWorld(3); const f = G.actors.find((x) => x.ally && x.person?.name === 'Somebody Else'); out.push(!!f, f && Q.local(f), Q.local(G.actors.find((x) => x.person?.id === 'edda' && !x.ally)));
      const b = G.map.buildings[0]; const near = () => { G.player.x = b.doorX; G.player.y = b.doorY + 4; for (const x of G.actors) if (x !== G.player) { x.x = 0; x.y = 0; } MVX.step(1 / 60); return !!G.target?.building; }; out.push(near()); s.story.siege = 1; out.push(near()); s.story.siege = 0; return out; });
    ok(r.join() === 'true,false,true,true,false', 'friends: ' + r.join()); return [errors, close, ''];
  },
  /** Stepping indoors while holding a light must not eat the kit. */
  async light() {
    const { page, errors, close } = await ready();
    const r = await page.evaluate(async () => { const { G, S } = MVX, s = G.save; s.act = 6; s.story.gun = s.story.relight = 1; s.story.ending = 'answered'; let n = 1; while (!(G.profile(n).state === 'lonely' && !G.profile(n).authored && MVX.G.profile(n).danger < 5)) n++; MVX.places.enterWorld(n); if (!G.map.buildings.length) return ['no house']; const c = G.map.nearestFree(G.map.centre.x, G.map.centre.y + 60, 10); G.player.x = c.x; G.player.y = c.y; S.give(s, 'anchor', 1); s.quick = 'anchor'; MVX.input.tap('item'); MVX.step(1 / 60); const on = !!G.d.flags.siege, had = S.count(s, 'anchor'); for (let i = 0; i < 30; i++) MVX.step(1 / 60); const m = !!G.meter; MVX.places.enterRoom(G.map.buildings[0]); for (let i = 0; i < 5; i++) MVX.step(1 / 60); return [on, had, m, S.count(s, 'anchor'), !!G.meter, !!G.d.flags.norecall]; });
    ok(r.join() === 'true,0,true,1,false,false', 'the light: ' + r.join()); return [errors, close, ''];
  },
};
const list = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(T);
let good = true;
await Promise.all(list.map(async (k) => { try { const [e, close, t] = await T[k](); await close(); ok(!e.length, [...new Set(e)].join('\n')); console.log(`PASS ${k} ${t}`); } catch (e) { good = false; console.log(`FAIL ${k}: ${e.stack?.slice(0, 500)}`); } }));
process.exit(good ? 0 : 1);
