// Fights every big enemy fairly: an ordinary player with ordinary reactions and the gear they would have by then.
// It is a measuring tool. WITH=runa brings a companion after their favour; ASK=0 stops them doing anything special, for comparing. A fight should be winnable, should hurt, and should not drag.   node tests/e2e/fights.mjs [boss ...]
import { open, begin, talk } from './lib.mjs';
const N = Number(process.env.N ?? 5);
// boss: [danger level, weapon, mark, upgrades, medgels]
const T = {
  rimeback: [2, 'wrench', 1, [], 2], choirmother: [4, 'saw', 2, ['suit1'], 4], vance: [5, 'baton', 2, ['suit1'], 4], colossus: [3, 'nailer', 2, ['suit1'], 3], slagking: [4, 'saw', 2, ['suit1'], 3], anchorcrab: [4, 'ember', 2, ['suit1'], 3], mascot: [4, 'fists', 3, ['suit1'], 3], stormroc: [5, 'whip', 2, ['suit1', 'cap1'], 4], honeyqueen: [4, 'spear', 2, ['suit1'], 3], leviathan: [5, 'spear', 3, ['suit1', 'cap1'], 4], onilord: [6, 'katana', 3, ['suit1', 'suit2', 'cap1'], 4], ossuary: [6, 'hammer', 3, ['suit1', 'suit2', 'cap1'], 4],
  grey: [4, 'saw', 3, ['suit1', 'cap1'], 4], warden: [6, 'tesla', 3, ['suit1', 'suit2', 'cap1'], 4], wyrm: [6, 'blade', 3, ['suit1', 'suit2', 'cap1'], 5], clockwork: [7, 'scythe', 3, ['suit1', 'suit2', 'cap1'], 5], mirror: [7, 'parasol', 3, ['suit1', 'suit2', 'cap1'], 5], quiet: [6, 'cleaver', 4, ['suit1', 'suit2', 'suit3', 'cap1', 'cap2'], 6],
  // The ones with their names on the board. Each has a trick to it, and the player here half knows it.
  quill: [4, 'saw', 2, ['suit1'], 3], marrow: [4, 'saw', 2, ['suit1'], 3], gale: [4, 'baton', 2, ['suit1'], 3], bigmoth: [4, 'saw', 2, ['suit1'], 3], sabine: [5, 'baton', 2, ['suit1'], 3], eleven: [5, 'saw', 3, ['suit1'], 3], teague: [6, 'saw', 3, ['suit1', 'cap1'], 4],
};
const NAMED = ['quill', 'marrow', 'gale', 'bigmoth', 'sabine', 'eleven', 'teague'];
const pick = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(T);
const HOME = { runa: 3, sable: 47, thessaly: 112, juno: 2600 }, WITH = process.env.WITH ?? '', ASK = process.env.ASK !== '0';
const fight = (page, id, t, seed) => page.evaluate(([id, [danger, weapon, mark, ups, gels], seed, HX, DX, who, home, asks, named]) => {
  const { G, S, input: I } = MVX, s = G.save, K = I.keysDown, dt = 1 / 60;
  let rs = seed * 7919 + 13; const rnd = () => ((rs = (rs * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  s.up = Object.fromEntries(ups.map((u) => [u, true])); s.weapons = []; s.hands = [null, null, null]; S.addWeapon(s, weapon, mark); s.hand = 0; s.fame = 0; s.worn = []; s.active = null; s.crew = []; if (who) { const p = MVX.places.buildWorld(home).people.find((q) => q.id === who); s.crew.push({ seed: home, id: who, name: p.name, sprite: p.sprite, portrait: p.portrait, danger: p.danger, species: p.species, traits: p.traits, job: p.job, mood: 60, story: p.story, pitch: p.pitch, gift: 'gavel' }); s.active = `${home}:${who}`; } s.dog = false; s.bag = s.bag.map(() => null); S.give(s, 'medgel', gels); s.quick = 'medgel';
  MVX.places.enterWorld(1017); const c = G.map.centre; for (const a of G.actors) if (a !== G.player && !a.ally) a.gone = true; for (const p of [...G.map.props]) if (Math.hypot(p.x - c.x, p.y - c.y) < 420) G.map.removeProp(p);
  G.map.groups.length = 0; const P = G.player; P.x = c.x; P.y = c.y + 110; const MAX = S.maxHp(s), BIG = 1e6; P.maxHp = P.hp = BIG; let V = MAX, left = gels; s.energy = S.maxEnergy(s);
  const lamps = id === 'bigmoth' ? [[-110, -60], [110, -60], [-110, 60], [110, 60]].map(([x, y]) => { const q = G.map.add({ sprite: 'pr_crystal_12', x: c.x + x, y: c.y + y, bw: 10, bh: 8, kind: 'use' }); MVX.hunts.shine(q, true); return q; }) : [];
  if (id === 'marrow') { for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; G.map.add({ sprite: 'pr_deep_1', x: c.x + Math.cos(a) * 190, y: c.y + Math.sin(a) * 150, bw: 44, bh: 22, kind: 'deco' }); } G.map.rebuildSolid(); }
  const B = named ? MVX.hunts.begin(id, c.x, c.y - 60, { danger, lamps }) : MVX.foe(id, c.x, c.y - 60, { danger }); B.aggro = true; B.cd = 1; B.maxHp *= HX; B.hp = B.maxHp; if (!named) G.actors.push(B); G.boss = B; G.busy = 0;
  const W = S.weaponOf(s), RANGED = ['nailer', 'ember', 'tesla', 'rang', 'scatter', 'disc'].includes(weapon), reach = { wrench: 44, saw: 46, baton: 42, fists: 36, whip: 84, spear: 74, katana: 54, hammer: 50, blade: 50, scythe: 62, parasol: 52, cleaver: 56 }[weapon] ?? 40;
  let time = 0, low = 1, dodgeCd = 0, react = 0, plan = null, hits = 0, think = 0, other = false; void W;
  const inside = (q) => { const dx = P.x - q.x, dy = P.y - q.y, d = Math.hypot(dx, dy); if (q.shape === 'circle') return d < q.r + 9; const a = Math.atan2(dy, dx) - q.ang, al = d * Math.cos(a), ac = Math.abs(d * Math.sin(a)); return q.shape === 'line' ? al > -8 && al < q.r + 9 && ac < q.w / 2 + 9 : d < q.r + 9 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < q.w / 2 + 0.15; };
  while (time < 240 && !B.dead && !B.held && V > 0) {
    if (lamps.length && Math.floor(time / 9) !== Math.floor((time - dt) / 9)) { const q = lamps.find((l) => !l.n); if (q) MVX.hunts.shine(q, true); }
    time += dt; dodgeCd -= dt; think -= dt; K.clear();
    let mx = 0, my = 0; const dx = B.x - P.x, dy = B.y - P.y, d = Math.hypot(dx, dy) || 1;
    // Ordinary people notice about a quarter of a second late, and one time in five they do not notice at all.
    const bad = G.teles.find((q) => q.foe && q.t > 0.2 && inside(q)), shot = G.shots.find((q) => q.team === 'foe' && Math.hypot(q.x - P.x, q.y - P.y) < 60 && (q.vx * (P.x - q.x) + q.vy * (P.y - q.y)) > 0);
    if (bad && bad !== plan) { plan = bad; react = rnd() < 0.2 ? 9 : rnd() * 0.12; }
    react -= dt; let away = false;
    if (bad && react <= 0) { const ax = P.x - bad.x, ay = P.y - bad.y, k = Math.hypot(ax, ay) || 1; if (bad.shape === 'circle') { mx = ax / k; my = ay / k; } else { const side = Math.sin(Math.atan2(ay, ax) - bad.ang) >= 0 ? 1 : -1; mx = -Math.sin(bad.ang) * side; my = Math.cos(bad.ang) * side; } away = true; if (dodgeCd <= 0) { K.add('Space'); dodgeCd = 0.75; } }
    else if (shot && rnd() < 0.5) { mx = -shot.vy; my = shot.vx; const k = Math.hypot(mx, my) || 1; mx /= k; my /= k; }
    else if (RANGED ? d > 120 : d > reach + B.r * 0.6 - 4) { mx = dx / d; my = dy / d; }
    else if (RANGED && d < 80) { mx = -dx / d; my = -dy / d; }
    if (Math.abs(mx) > 0.35) K.add(mx > 0 ? 'KeyD' : 'KeyA'); if (Math.abs(my) > 0.35) K.add(my > 0 ? 'KeyS' : 'KeyW');
    if (RANGED && !away && d < 190 && s.energy > 14) { P.face(B.x, B.y); K.add('KeyJ'); }
    else if (!away && !RANGED && d < reach + B.r + 4) { if (think <= 0) { think = 0.16 + rnd() * 0.12; if (id === 'eleven' && B.guard && rnd() < 0.6) other = !other; K.add(rnd() < 0.12 || other ? (other && rnd() < 0.88 ? 'KeyK' : 'KeyL') : 'KeyJ'); } }
    if (!asks) G.cds.aid = 99; else if (who && MVX.aid.view()?.left === 0 && rnd() < 0.05) MVX.aid.ask();
    MVX.step(dt);
    // Health is counted here, so that losing does not send the game off to its own scene about it.
    if (B.dead || B.held) break; if (P.hp < BIG - 1) hits++; V = Math.min(MAX, V - (BIG - P.hp) * DX); P.maxHp = P.hp = BIG; if (V > 0 && V < MAX * 0.38 && left && rnd() < 0.03) { V = Math.min(MAX, V + 45); left--; } low = Math.min(low, Math.max(0, V) / MAX); if (G.busy) break;
  }
  K.clear(); const won = B.dead || B.held || B.hp <= 0; const r = { won, time: Math.round(time), hits, low: Math.round(low * 100), gels: gels - left, left: Math.round((B.hp / B.maxHp) * 100) };
  B.gone = true; G.boss = null; P.maxHp = P.hp = MAX; return r;
}, [id, t, seed, Number(process.env.HX ?? 1), Number(process.env.DX ?? 1), WITH, HOME[WITH], ASK, NAMED.includes(id)]);
const run = async (list) => {
  const { page, errors, close } = await open(); await begin(page); await page.evaluate(() => { MVX.G.set.textSpeed = 80; }); await talk(page); let out = [];
  await page.evaluate(() => { MVX.G.save.act = 2; for (const k of ['hintMove', 'hintUse']) MVX.G.save.story[k] = 1; });
  for (const id of list) { const R = []; for (let i = 0; i < N; i++) { R.push(await fight(page, id, T[id], i + 1)); await page.waitForTimeout(30); } const w = R.filter((r) => r.won), m = (k, L = R) => Math.round(L.reduce((a, r) => a + r[k], 0) / Math.max(1, L.length)); out.push({ id, wins: `${w.length}/${N}`, time: m('time', w.length ? w : R), hits: m('hits'), low: m('low'), gels: m('gels'), left: m('left', R.filter((r) => !r.won)) }); console.log(JSON.stringify(out.at(-1))); }
  if (errors.length) { console.log('errors', [...new Set(errors)].slice(0, 3)); process.exitCode = 1; } await close(); return out;
};
const k = Math.min(3, pick.length, Number(process.env.MVX_JOBS) || 3); await Promise.all(Array.from({ length: k }, (_, i) => run(pick.filter((_x, j) => j % k === i))));
