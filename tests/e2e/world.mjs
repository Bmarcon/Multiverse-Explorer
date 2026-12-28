// Walks through the parts of the game that strangers' worlds are made of: every strange place, every event,
// a whole dungeon floor, the relighting endgame, the panels. Usage: node tests/e2e/world.mjs [part ...]
import { open, begin, talk, use, beat, travel, few, wreck } from './lib.mjs';
const PARTS = process.argv.slice(2).length ? process.argv.slice(2) : ['sights1', 'sights2', 'events', 'deep', 'relight', 'panels'];
const ready = (page) => page.evaluate(() => { const G = MVX.G, s = G.save; G.set.textSpeed = 80; s.story.wire = s.story.coil = s.story.dead = s.story.gun = s.story.nine = s.story.ixi = s.story.citadel = 1; s.act = 2; s.credits = 5000; for (const [k, n] of [['rift', 5], ['circuit', 3], ['battery', 3], ['herb', 5], ['tea', 2], ['null', 1]]) MVX.S.give(s, k, n); s.up.rod = 1; });
/** Presses the needle whenever one is on screen. */
const needle = (page) => page.evaluate(() => { const b = document.querySelector('.needle .btn'); if (b) b.click(); return !!b; });
async function settle(page, picks, ms = 20000) {
  const t0 = Date.now();
  for (;;) {
    if (Date.now() - t0 > ms) throw new Error('stuck: ' + (await page.evaluate(() => document.getElementById('ui').innerText.slice(0, 200))));
    if (await needle(page)) { await page.waitForTimeout(300); continue; }
    const shop = await page.evaluate(() => { const c = document.querySelector('.panel .close'); if (c) c.click(); return !!c; });
    if (shop) { await page.waitForTimeout(80); continue; }
    try { await talk(page, picks, 900); return; } catch { /* something is still open */ }
  }
}
async function visit(page, kind, picks, log) {
  const seed = await page.evaluate((k) => MVX.find({ poi: k, maxDanger: 5 }, 7), kind);
  await travel(page, seed);
  await page.evaluate(() => { const G = MVX.G; G.player.hp = G.player.maxHp = 9999; });
  for (const pick of picks) {
    const at = await page.evaluate(() => MVX.G.seed); if (at !== seed || (await page.evaluate(() => MVX.G.kind)) !== 'world') await travel(page, seed);
    const tag = await page.evaluate(({ k, s }) => { const G = MVX.G, p = G.map.pois.find((q) => q.kind === k); if (s) return p.tag + s; delete G.d.opened[p.tag]; delete G.d.opened[p.tag + 'f']; delete G.d.opened[p.tag + 'g']; return p.tag; }, { k: kind, s: pick[0]?.startsWith('+') ? pick[0].slice(1) : '' });
    const go = pick.filter((q) => !q.startsWith('+'));
    await page.waitForFunction(() => !MVX.G.busy && !MVX.ui.modal(), null, { timeout: 15000 });
    await page.evaluate((w) => { const G = MVX.G, t = G.map.byTag.get(w); for (const f of G.actors) if (f.team === 'foe') f.gone = true; const q = G.map.nearestFree(t.x, t.y + 22, 8); G.player.x = q.x; G.player.y = q.y; G.player.face(t.x, t.y); G.snapCam(); G.combatT = 0; }, tag);
    await page.waitForTimeout(150);
    const label = await page.evaluate(() => MVX.G.target?.label ?? null);
    if (!label) throw new Error(`${kind} in seed ${seed}: nothing to use`);
    await page.keyboard.press('e'); await page.waitForTimeout(120);
    await settle(page, go);
    log.push(`${kind}: ${go[0] ?? 'look'}`);
  }
}
const S1 = { arena: [['Three rounds']], balloon: [['Rise and map'], ['Fly to town']], statue: [['Leave 1 healing']], skull: [['Climb through'], ['Listen at']], wreck: [['Force the']], circus: [['Find the pea', 'Left cup', 'Bank'], ['Watch the'], ['+f', 'Feed in'], ['+s', 'Take a swing']], observatory: [[' · ']], clock: [['Midnight']] };
const S2 = { train: [['Get off now'], ['Ride to']], treehouse: [['Ask for a bed'], ['Ask to trade'], ['Ask about']], dish: [[]], arch: [['Cross to seed']], fireside: [['Take a seat']], market: [['Browse'], ['Buy the hidden box']], hand: [['Offer your cheapest'], ['Give about 40%'], ['Offer 1 null']] };
const RUN = {
  async sights1(page, log) { for (const [k, v] of Object.entries(S1)) await visit(page, k, v, log); },
  async sights2(page, log) { for (const [k, v] of Object.entries(S2)) await visit(page, k, v, log); },
  async events(page, log) {
    const seed = await page.evaluate(() => MVX.find({ state: 'thriving', maxDanger: 5, minDanger: 2 }, 3)); await travel(page, seed);
    for (const id of ['meteors', 'raid', 'rift', 'herd', 'golden', 'echo', 'peddler', 'dog', 'gloom']) {
      await page.evaluate((i) => { const G = MVX.G; G.player.hp = G.player.maxHp = 9999; MVX.startEvent(i); }, id); await page.waitForTimeout(id === 'meteors' ? 2600 : 700);
      if (id === 'raid') { await beat(page, 'raid'); await page.waitForTimeout(400); }
      if (id === 'rift') { await page.waitForTimeout(2500); await beat(page, 'rift'); await page.waitForTimeout(300); }
      if (id === 'echo') { await page.evaluate(() => { const G = MVX.G, a = G.actors.find((q) => q.tag === 'echo'); G.player.x = a.x; G.player.y = a.y + 26; G.player.face(a.x, a.y); for (const f of G.actors) if (f.team === 'foe') f.gone = true; }); await page.waitForTimeout(120); await page.keyboard.press('e'); await page.waitForTimeout(200); await settle(page, ['Show me how']); await beat(page, 'duel'); }
      if (id === 'peddler') { await page.evaluate(() => { const G = MVX.G, a = G.actors.find((q) => q.tag === 'peddler'); G.player.x = a.x; G.player.y = a.y + 26; G.player.face(a.x, a.y); }); await page.waitForTimeout(120); await page.keyboard.press('e'); await page.waitForTimeout(250); await settle(page, []); }
      log.push(id);
    }
    const ways = await page.evaluate(() => MVX.G.map.props.filter((p) => /^way/.test(p.tag ?? '') && p.label && !p.gone).map((p) => p.tag));
    // Stars fall close together, so reaching for one may pick up the one beside it. Every one of them has to be taken in the end.
    const left = (w) => page.evaluate((k) => { const q = MVX.G.map.byTag.get(k); return !!q && !q.gone && !!q.label; }, w);
    for (let i = 0; i < 3; i++) for (const w of ways) if (await left(w)) { await use(page, w, ['Repair', 'Lift', 'Share lunch', 'Sit a minute']); if (!log.includes(w)) log.push(w); }
    for (const w of ways) if (/meteor/.test(w) && (await left(w))) throw new Error(`${w} is still there`);
  },
  async deep(page, log) {
    const seed = await page.evaluate(() => MVX.find({ poi: 'ruins', maxDanger: 4 }, 5)); await travel(page, seed);
    await use(page, await page.evaluate(() => MVX.G.map.pois.find((q) => q.kind === 'ruins').tag), ['Descend to floor']); await page.waitForTimeout(500);
    for (let floor = 1; floor <= 2; floor++) {
      const at = await page.evaluate(() => ({ kind: MVX.G.kind, depth: MVX.G.deep?.depth, levers: MVX.G.deep?.levers, order: MVX.G.deep?.order })); if (at.kind !== 'under' || at.depth !== floor) throw new Error('not on floor ' + floor + ' ' + JSON.stringify(at));
      const tags = await page.evaluate(() => MVX.G.map.props.filter((p) => p.tag && p.label).map((p) => p.tag));
      for (let i = 0; i < at.levers; i++) await use(page, 'lever' + i);
      if (await page.evaluate(() => MVX.G.map.props.some((p) => /^gate/.test(p.tag ?? '') && !p.gone))) throw new Error('the gate did not open');
      if (tags.includes('brazier0')) { for (const i of at.order) await use(page, 'brazier' + i); if (!(await page.evaluate(() => Object.keys(MVX.G.d.opened).some((k) => k.endsWith('sealed'))))) throw new Error('the braziers did not open the chest'); log.push('braziers'); }
      for (const t of tags.filter((q) => /^(lore|rest)|hoard/.test(q))) { await use(page, t); log.push(t); }
      await page.evaluate(() => { const G = MVX.G; G.player.hp = G.player.maxHp = 99999; const q = G.map.nearestFree(G.map.centre.x, G.map.centre.y + 90, 9); G.player.x = q.x; G.player.y = q.y; }); await page.waitForTimeout(700);
      if (!(await page.evaluate(() => !!MVX.G.boss))) throw new Error('no guardian on floor ' + floor);
      await beat(page, 'deepboss'); await page.waitForTimeout(1500);
      const before = await page.evaluate(() => MVX.G.save.relics.length), rel = await page.evaluate(() => MVX.G.map.props.find((p) => /reliquary$/.test(p.tag ?? '')).tag);
      await use(page, rel); if ((await page.evaluate(() => MVX.G.save.relics.length)) !== before + 1) throw new Error('no relic in the reliquary');
      log.push('floor ' + floor); if (floor === 1) { await use(page, 'down'); await page.waitForTimeout(500); }
    }
    await page.evaluate(() => { const G = MVX.G, u = G.map.props.filter((p) => p.tag === 'up' && !p.gone).pop(); G.map.byTag.set('up', u); }); await use(page, 'up'); await page.waitForTimeout(500);
    const end = await page.evaluate(() => [MVX.G.kind, MVX.G.save.deep]); if (end[0] !== 'world' || end[1] !== 2) throw new Error('did not come back up: ' + end);
  },
  async relight(page, log) {
    await page.evaluate(() => { const s = MVX.G.save; s.act = 6; s.story.relight = 1; s.story.ending = 'answered'; MVX.S.give(s, 'anchor', 1); });
    await page.waitForTimeout(300); const goal = await page.evaluate(() => document.getElementById('goal').textContent), seed = await page.evaluate(() => Number(MVX.G.save.story.ringing)); log.push(goal);
    await travel(page, seed); await page.evaluate(() => { const G = MVX.G, q = G.map.nearestFree(G.map.centre.x, G.map.centre.y + 40, 9); G.player.x = q.x; G.player.y = q.y; G.player.hp = G.player.maxHp = 99999; });
    if (!(await page.evaluate(() => { for (const f of MVX.G.actors) if (f.team === 'foe') f.gone = true; return MVX.item('anchor'); }))) throw new Error('could not plant the anchor');
    for (let i = 0; i < 260; i++) { const r = await page.evaluate(() => { const G = MVX.G; G.player.hp = G.player.maxHp; for (const f of G.actors) if (f.tag === 'relight' && !f.dead) MVX.hurt(f, 9999, { from: G.player }); if (!G.busy) for (let k = 0; k < 24; k++) MVX.step(0.016); return G.save.lit.length; }); if (r) break; await page.waitForTimeout(60); }
    await talk(page, [], 40000); const r = await page.evaluate(() => [MVX.G.save.lit.length, MVX.G.people.length, MVX.G.prof.state, MVX.G.prof.law]);
    // Six, and in a world where people come in twos, three of them bring somebody.
    if (r[0] !== 1 || r[1] !== (r[3] === 'doubles' ? 9 : 6)) throw new Error('nobody answered: ' + r);
    await travel(page, seed); const back = await page.evaluate(() => MVX.G.actors.filter((a) => a.person).length); if (back < 6) throw new Error('they left again: ' + back); log.push('six people came back');
  },
  async company(page, log) {
    // Make a friend, travel with them, hear what they want, take them there, and get something back.
    const seed = await page.evaluate(() => MVX.find({ state: 'thriving', maxDanger: 4 }, 11)); await travel(page, seed);
    const who = await page.evaluate(() => { const G = MVX.G, p = G.people.find((q) => q.canJoin && !q.story); MVX.S.mem(G.d, p.id).rel = 100; return p.id; });
    await use(page, who, ['Come with me', 'Goodbye']);
    const key = await page.evaluate(() => MVX.G.save.active); if (!key?.endsWith(who)) throw new Error('they did not join: ' + key);
    for (const q of [{ biome: 'meadow', maxDanger: 3 }, { biome: 'verdant', maxDanger: 3 }]) await travel(page, await page.evaluate((k) => MVX.find(k, 3), q));
    await travel(page, -1); await page.waitForTimeout(300);
    const opener = await page.evaluate(() => MVX.favour(MVX.G.save.crew[0]).opener); await use(page, who, [opener, 'Tell me the number', 'Goodbye']);
    const to = await page.evaluate(() => MVX.G.save.crew[0].favour); if (!to) throw new Error('they did not ask'); log.push(opener, 'seed ' + to);
    await travel(page, to);
    await page.evaluate(() => { const G = MVX.G, k = MVX.favour(G.save.crew[0]).want.poi, p = G.map.pois.find((q) => q.kind === k), f = G.map.nearestFree(p.x + 20, p.y + 60, 9); for (const a of G.actors) if (a.team === 'foe') a.gone = true; G.player.x = f.x; G.player.y = f.y; for (const a of G.actors) if (a.ally) { a.x = f.x - 26; a.y = f.y; } G.snapCam(); });
    await page.waitForFunction(() => { const G = MVX.G; for (const a of G.actors) if (a.team === 'foe') a.gone = true; if (!G.busy) G.combatT = 0; return G.busy > 0; }, null, { timeout: 8000 }); await talk(page); await page.waitForTimeout(400);
    const r = await page.evaluate(() => { const G = MVX.G, c = G.save.crew[0]; return { gift: c.gift, told: c.told, on: G.wears(c.gift) }; }); if (!r.gift || !r.on) throw new Error('nothing came of it: ' + JSON.stringify(r)); log.push(JSON.stringify(r));
    // A Citadel with bells in it.
    await page.evaluate(() => { const G = MVX.G; G.save.lit = [1020, 1023, 1034, 1010, 1003, 1008]; for (const n of G.save.lit) G.save.story['guest:' + n] = JSON.stringify(MVX.places.buildWorld(n).people.find((q) => q.job !== 'child')); });
    await travel(page, -2); await use(page, 'bell:1020'); await use(page, 'lights'); const g = await page.evaluate(() => MVX.G.actors.filter((a) => a.person?.id.startsWith('guest')).map((a) => a.person.id)); if (g.length !== 6) throw new Error('visitors: ' + g); await use(page, g[0], ['Goodbye']); log.push('six visitors');
  },
  async door(page, log) {
    // The one door that asks twice: backing out costs nothing, going through happens once, and nobody is asked again.
    await page.evaluate(() => { const s = MVX.G.save; s.act = 4; s.digits = String(s.zero).padStart(5, '0').split('').map(Number); s.up.null = true; Object.assign(s.story, { gun: 1, dead: 1, citadel: 1, route: 1, design: 1, quietDone: 1 }); for (const n of [3, 47, 112]) MVX.S.mem(MVX.S.delta(s, n), 'x').anchor = true; });
    const zero = await page.evaluate(() => MVX.G.save.zero), look = () => page.evaluate(() => JSON.stringify([MVX.G.kind, MVX.G.save.where, MVX.G.save.credits, MVX.G.save.bag, MVX.G.save.worlds[MVX.G.save.zero]?.visits ?? 0]));
    const ask = async (want) => {
      await page.evaluate(() => { const G = MVX.G, r = G.map.byTag.get('ring'), q = G.map.nearestFree(r.x, r.y + 30, 8); G.player.x = q.x; G.player.y = q.y; G.player.face(r.x, r.y); }); await page.waitForTimeout(150); await page.keyboard.press('e'); await page.waitForSelector('.dial .pad');
      for (let i = 0; i < 9; i++) await page.keyboard.press('Backspace'); for (const d of String(zero)) await page.keyboard.press(d);
      const note = await page.evaluate(() => document.querySelector('.read').innerText); if (!note.includes('Lines held in 3/6 worlds')) throw new Error('no warning on the dial: ' + note);
      await page.evaluate(() => document.querySelector('.dial .go').click()); await page.waitForTimeout(300);
      const o = await page.evaluate(() => [...document.querySelectorAll('#ui .opt')].map((b) => b.textContent)); if (o.length !== 2) throw new Error('not asked: ' + o); await page.locator('#ui .opt', { hasText: want }).click(); await page.waitForTimeout(400);
    };
    const was = await look(); await ask('Keep preparing'); if ((await look()) !== was) throw new Error('backing out changed something: ' + (await look())); if (await page.evaluate(() => MVX.G.busy)) throw new Error('left busy'); log.push('stayed');
    await ask('Enter Seed Zero'); await page.waitForFunction(() => MVX.G.seed === MVX.G.save.zero, null, { timeout: 8000 }); log.push('went');
  },
  async panels(page, log) {
    await page.evaluate(() => { const s = MVX.G.save; s.relics = ['tooth', 'boots', 'globe', 'coin']; s.worn = ['tooth']; s.codex.kills.boar = 30; s.codex.kills.shade = 2; s.codex.biomes = ['frost', 'reef']; s.codex.fish.fish = 3; s.codex.peoples = ['human', 'vulpin']; s.story.dead = 1; });
    for (let i = 0; i < 8; i++) { await page.evaluate((k) => void MVX.ui.open('menu', k), i); await page.waitForTimeout(150); const t = await page.evaluate(() => document.querySelector('.tab.on')?.innerText); await page.evaluate(() => { const b = [...document.querySelectorAll('.panel .body .btn')].find((q) => /Wear it|Take it off/.test(q.textContent)); b?.click(); }); await page.evaluate(() => document.querySelector('.panel .close').click()); log.push(t); }
    await page.evaluate(() => void MVX.ui.open('bench')); for (let i = 0; i < 5; i++) { await page.evaluate((k) => document.querySelectorAll('.tab')[k].click(), i); await page.waitForTimeout(80); } await page.evaluate(() => document.querySelector('.panel .close').click());
    await page.evaluate(() => void MVX.ui.open('dial')); await page.waitForTimeout(100); for (const d of '1060') await page.keyboard.press(d); log.push(await page.evaluate(() => document.querySelector('.read').innerText.replace(/\n/g, ' ').slice(0, 90))); await page.evaluate(() => document.querySelector('.panel .close').click());
  },
};
const one = async (part) => {
  const t0 = Date.now(), log = [], { page, errors, close } = await open(); let bad = '';
  try { await begin(page); await page.evaluate(() => { MVX.G.set.textSpeed = 80; }); await talk(page); await ready(page); await RUN[part](page, log); } catch (e) { bad = String(e.stack ?? e).slice(0, 1200) + (await wreck()); await page.screenshot({ path: `${process.env.SHOTS ?? '/tmp'}/fail-${part}.png` }).catch(() => {}); }
  await close(); const ok = !bad && !errors.length;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${part} (${((Date.now() - t0) / 1000).toFixed(0)} s)\n  did: ${log.join(' | ')}${bad ? '\n  ' + bad : ''}${errors.length ? '\n  errors: ' + [...new Set(errors)].slice(0, 5).join('\n  ') : ''}`);
  return ok;
};
const res = await few(PARTS, one);
process.exit(res.every(Boolean) ? 0 : 1);
