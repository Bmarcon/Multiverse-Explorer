// Flooded: where the water goes and where it never does, what it does with whoever’s stood in it, and who’s been doing it all this time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, heard, reload, start, talk } from './help/play.ts';
import { frame, frames, settle, use } from './help/walk.ts';
import { Rng } from '../src/engine/rng.ts';
import { hurt } from '../src/game/combat.ts';
import { makeFoe } from '../src/game/foes.ts';
import { makeCompanion } from '../src/game/folk.ts';
import { rim } from '../src/game/ground.ts';
import { levelAt, seaside, shore, TIMES } from '../src/game/rare/flooded.ts';
import { adrift, dips, dryland, stays } from '../src/game/swept.ts';
import { leaveAjar, levelOf, offer, OPENS, SEA, shutAll } from '../src/game/wedge.ts';
import { earned } from '../src/story/square/museum.ts';
import { CELL, FlowField } from '../src/world/map.ts';
import { DRY } from '../src/world/tide.ts';
import { findRare, profile, rareOf } from '../src/world/profile.ts';
import { wedgeOf } from '../src/world/wedges.ts';

const of = (n = 0) => findRare(new Rng(277 + n), 'flooded', (p) => p.danger <= 5), ALL = TIMES.high + TIMES.out + TIMES.low + TIMES.in;
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const quiet = () => { G.map.groups.length = 0; for (const a of G.actors) if (a.team === 'foe') a.gone = true; G.actors = G.actors.filter((a) => !a.gone); };
/** The water at this point in its round, straight away. */
const at = (clock: number) => { shore().clock = clock; frame(); };
const LOW = TIMES.high + TIMES.out + 1, HIGH = 1;
const wetFeet = () => G.actors.filter((a) => !a.gone && !a.hidden && !a.hover && !adrift(a) && dips(a)).length;

test('it’s rare, it’s always by the sea, and it hasn’t moved anybody else', () => {
  const n: Record<string, number> = {}; for (let i = 1000; i < 61000; i++) { const r = rareOf(i); if (r) n[r] = (n[r] ?? 0) + 1; } assert.ok(n.flooded! > 25 && n.flooded! < 90, `${n.flooded}`); assert.ok(n.flooded! < n.sleeping! * 0.75);
  for (let i = 0; i < 8; i++) { const p = profile(of(i)); assert.ok(p.people >= 4 && !p.law && !p.second); assert.ok(['lakes', 'archipelago', 'causeway', 'spiral', 'island', 'valley'].includes(p.landform)); }
});
test('at low water you can walk to everything, and at high water you can still get into town', () => {
  for (let i = 0; i < 7; i++) {
    start(of(i)); const m = G.map, q = shore(), T = q.sea!, f = new FlowField(m), can = (o: { x: number; y: number }) => { f.compute(m.spawn.x, m.spawn.y, 60000); return [[0, 0], [0, 34], [30, 0], [-30, 0], [0, -30]].some(([x, y]) => f.reach(o.x + x!, o.y + y!) !== 65535); };
    T.to(0); for (const o of [q.quay, q.way, q.boat, m.centre]) assert.ok(can(o), `${G.seed}: low, ${JSON.stringify(o)}`); for (const p of m.props) if (p.tag?.startsWith('tide') && !p.gone) assert.ok(can(p), 'a chest nobody could get to');
    T.to(1); assert.ok(can(m.centre) && can(q.quay), `${G.seed}: high`); for (const o of [q.way, q.boat]) assert.ok(m.underAt(o.x, o.y), 'it’s meant to go under'); for (const b of m.buildings) assert.ok(!m.underAt(b.doorX, b.doorY), 'somebody’s doorstep’s wet'); assert.ok(!m.underAt(m.spawn.x, m.spawn.y));
    for (const o of m.props) if (o.label === 'A door') for (const d of [28, 36, 44]) { T.to(0); assert.equal(m.solidAt(o.x, o.y + d), 0, `${G.seed}: nowhere to stand`); }
  }
});
test('it comes and goes as often as you like, and it’s the same ground every time', () => {
  start(of(1)); const m = G.map, T = shore().sea!; T.to(0); const low = [...m.solid]; T.to(1); const high = [...m.solid]; assert.ok(high.filter((v) => v === 2).length > low.filter((v) => v === 2).length + 400); for (const k of [0.3, 0.8, 0.1, 0.55, 1, 0.5, 0]) T.to(k); assert.deepEqual([...m.solid], low); T.to(0.62); T.to(1); assert.deepEqual([...m.solid], high);
  m.rebuildSolid(); assert.deepEqual([...m.solid], high, 'and somebody rebuilding the map doesn’t lose it'); start(of(1)); shore().sea!.to(1); assert.deepEqual([...G.map.solid], high, 'same number, same sea');
  assert.equal(levelAt(0), 1); assert.equal(levelAt(TIMES.high + TIMES.out + 5), 0); assert.equal(levelAt(ALL + 3), 1); for (let t = 0; t < ALL * 2; t += 0.1) { const v = levelAt(t); assert.ok(v >= 0 && v <= 1 && Math.abs(levelAt(t + 0.1) - v) < 0.03); }
});
test('it waits while you’re talking, and warns you, and says which way it’s going', () => {
  start(of()); quiet(); at(HIGH); G.busy = 1; const c = shore().clock; frames(1); assert.equal(shore().clock, c); G.busy = 0; frames(1); assert.ok(shore().clock > c + 0.9); assert.equal(shore().phase, 'in'); assert.equal(G.meter, null); at(TIMES.high + 2); frame(); assert.match(G.meter!.label, /going out/); at(LOW); frame(); assert.equal(G.meter, null); at(LOW + TIMES.low); frame(); assert.match(G.meter!.label, /coming in/);
  const a = G.actors.find((q) => q.person && !q.person.story && q.team === 'folk')!; assert.ok(seaside(a)!.length > 5); assert.notEqual(seaside(a), (at(LOW), seaside(a)));
});
test('you’re carried ashore, and you’re cold, and that’s the whole of it', () => {
  start(of(2)); quiet(); const p = G.player, q = shore(); at(LOW); G.actors.push(makeCompanion({ seed: 1, id: 'x', name: 'Ada', sprite: 'man', portrait: '', danger: 3, species: 'human', traits: [], job: 'guard', mood: 70, pitch: 1, hue: 0 } as never, p.x, p.y)); const c = G.actors[G.actors.length - 1]!;
  Object.assign(p, G.map.nearestFree(q.way.x, q.way.y + 36, 8)); Object.assign(c, G.map.nearestFree(p.x + 24, p.y, 8)); G.pickups.push({ id: 'scrap', n: 1, x: p.x + 8, y: p.y, z: 0, vx: 0, vy: 0, vz: 0, t: 1 } as never); p.hp = 61; assert.ok(!stays(p.x, p.y)); shore().clock = LOW + TIMES.low - 1.5; let was = false; frames(TIMES.in + 3, () => { p.hurtT = Math.max(p.hurtT, 0); was ||= adrift(p); });
  assert.ok(was, 'it went round'); assert.ok(p.hp >= 61, 'it doesn’t hurt'); assert.ok(p.soak > 0); assert.ok(!dips(p) && !dips(c) && !G.map.underAt(p.x, p.y) && !G.map.underAt(c.x, c.y), 'everybody’s on the dry'); assert.ok(dist(p, c) < 150, 'and together'); assert.equal(wetFeet(), 0); for (const k of G.pickups) assert.notEqual(G.map.solidAt(k.x, k.y), 2, 'it floats');
});
test('nobody’s ever left standing in it, all the way round, twice', () => { start(of(3)); quiet(); for (let i = 0; i < 6; i++) { const q = G.map.nearestFree(shore().way.x + i * 40 - 100, shore().way.y + 40, 9); makeFoe('wolf', q.x, q.y, { danger: 3 }); } G.player.maxHp = G.player.hp = 9999; let worst = 0; frames(ALL * 2, () => { worst = Math.max(worst, wetFeet()); }); assert.ok(worst <= 1, `${worst} at once`); assert.equal(wetFeet(), 0); });

test('closing the game with the water halfway up puts you back somewhere dry', async () => {
  start(of(2)); quiet(); at(TIMES.high + TIMES.out + TIMES.low + 4); assert.ok(shore().sea!.lv > 0.1 && shore().sea!.lv < 0.9); G.d!.flags.letter = 1; G.persist(); await reload(); assert.equal(G.d!.flags.letter, 1); assert.notEqual(G.map.solidAt(G.player.x, G.player.y), 2); quiet(); frames(ALL); assert.equal(wetFeet(), 0);
});

// ---- who does it --------------------------------------------------------------------------------------------------------------------------------
async function asLongAsItTakes(end: string): Promise<number> {
  const n = of(), s = start(n); quiet(); at(HIGH); const h = () => G.person('fl_hester')!; assert.ok(h()); heard.length = 0; await use('A door', 'Knock'); assert.ok(heard.some((t) => t === 'No.')); assert.ok(!G.d!.flags.asked);
  await talk(h(), 'Is it ever late'); assert.equal(G.d!.flags.letter, 1); assert.ok(heard.some((t) => t.includes('red buoy'))); await use('A boat'); assert.ok(!G.d!.flags.handle, 'nobody’s asked you to'); at(LOW); await use('A door', 'Post the letter', 'All by yourself'); assert.equal(G.d!.flags.asked, 1); assert.equal(G.person('fl_wyn'), undefined, 'she’s gone back in'); await use('A door'); assert.ok(!G.d!.flags.won); await use('A boat', 'Take the handle'); assert.equal(G.d!.flags.handle, 1); assert.ok(!earned(s, 'p.flooded')); assert.ok(offer(n).more);
  heard.length = 0; await use('A door', 'lovely', end); await settle(); assert.ok(heard.some((t) => t.includes('get my coat on'))); assert.equal(G.d!.flags.won, 1); assert.ok(earned(s, 'p.flooded')); assert.ok(!offer(n).more); assert.ok(offer(n).w!.does.includes('tide')); assert.equal(G.busy, 0); assert.equal(G.meter, null); assert.ok(!G.player.hidden && stays(G.player.x, G.player.y)); return n;
}
test('she goes and looks at it, and there’s a list', async () => {
  const n = await asLongAsItTakes('Go and look'); assert.ok(heard.some((t) => t.includes('put himself down twice'))); assert.ok(G.map.tide && shore().sea); assert.ok(stays(G.person('fl_wyn')!.x, G.person('fl_wyn')!.y)); frames(ALL); G.save.clock += S.DAY * 3; P.enterGarage(); P.enterWorld(n); quiet(); assert.ok(G.person('fl_wyn') && G.person('fl_hester')); assert.ok(shore().sea, 'and it still goes in and out'); await talk(G.person('fl_wyn')!, 'What did you do with the letters'); assert.ok(heard.some((t) => t.includes('in my coat'))); await use('A door'); assert.ok(heard.some((t) => t.includes('a list on the door')));
});
test('or she stops, and it finds its own level, and nobody ever has to again', async () => {
  const n = await asLongAsItTakes('What if you stopped'); assert.ok(heard.some((t) => t === 'It’s stopped.')); assert.equal(shore().sea!.lv, 0.5); frames(ALL); assert.equal(shore().sea!.lv, 0.5); assert.equal(wetFeet(), 0); G.save.clock += S.DAY * 3; P.enterGarage(); P.enterWorld(n); assert.equal(G.map.tide, undefined); assert.equal(shore().sea, null); assert.ok(G.person('fl_wyn') && G.person('fl_hester')); frames(3); assert.equal(G.meter, null); await talk(G.person('fl_hester')!, 'Do you still write'); assert.ok(heard.some((t) => t.includes('all one arm')));
});
test('anywhere else like it only wants its handle back', async () => {
  const s = start(of()); S.note(s, 'rare', 'flooded'); const n = of(4); s.story['rare:flooded'] ??= of(); P.enterWorld(n); quiet(); if (G.person('fl_hester')) return; at(LOW); await use('A boat'); assert.ok(!G.d!.flags.handle); await use('A door'); assert.ok(heard.some((t) => t.includes('GONE AGAIN'))); await use('A boat', 'Take the handle'); await use('A door', 'Post it through'); assert.equal(G.d!.flags.won, 1); assert.ok(offer(n).w!.does.includes('tide'));
});

// ---- a door on it ------------------------------------------------------------------------------------------------------------------------------------
/** A lake, or a field, with the door open on Flooded in the middle of it. */
function ring(form: 'lakes' | 'plain'): S.Save {
  start(42); let n = 2000; for (; ; n++) { const p = G.profile(n); if (!p.rare && !p.secret && !p.authored && p.biome === 'meadow' && !p.second && p.weather === 'clear' && !p.law && p.landform === form) break; }
  const w = of(), s = start(n), m = G.map, p = G.player; quiet(); s.up.wedge = true; S.delta(s, w).visits = 1; s.worlds[w]!.flags.won = 1; S.give(s, 'rift', 12); let at = m.nearestFree(m.centre.x + 260, m.centre.y + 200, 9); for (let i = 0; form === 'plain' && i < 900; i++) { const x = m.pw * ((i * 0.618) % 0.7 + 0.15), y = m.ph * ((i * 0.383) % 0.7 + 0.15); if (!m.blocked(x, y, 40) && !m.blocked(x + 128, y, 40) && !m.buildings.some((b) => dist(b, { x, y }) < 420)) { at = { x, y }; break; } }
  if (form === 'lakes') for (let i = 0; i < 6000; i++) { const x = m.centre.x + Math.sin(i * 1.7) * i * 0.3, y = m.centre.y + Math.cos(i * 1.7) * i * 0.3; if (!m.blocked(x, y, 12) && [70, 110, 150, 190].every((d) => m.wet(x + d, y))) { at = { x, y }; break; } }
  Object.assign(p, at); p.fx = 1; p.fy = 0; p.maxHp = p.hp = 9999; assert.ok(leaveAjar(w)); return s;
}
test('you can walk across a lake on the bottom, and then you can’t', () => {
  ring('lakes'); const m = G.map, w = G.ajar[0]!, was = [...m.solid], lake = w.cells.filter((c) => c.lake); assert.ok(lake.length > 20); frames(OPENS + 0.3); assert.ok(lake.every((c) => m.solid[c.i] !== 2), 'the bottom’s dry'); assert.equal(levelOf(w), 0); frames(SEA.low + SEA.in); assert.ok(levelOf(w) > 0.9); assert.ok(lake.every((c) => m.solid[c.i] === 2)); assert.ok(w.cells.filter((c) => !c.lake && m.solid[c.i] === 2).length > 40, 'and over the grass as well');
  let lows = 0, last = 1; frames(w.life - w.t + 0.5, () => { if (!G.ajar.length) return; const v = levelOf(w); if (v === 0 && last > 0) lows++; last = v; }); assert.ok(lows >= 3); assert.equal(G.ajar.length, 0); assert.deepEqual([...m.solid], was, 'everything’s where it was'); assert.equal(m.flooded.size + m.bared.size, 0); assert.equal(wetFeet(), 0);
});
test('whatever was chasing you ends up on the other side of it', () => {
  ring('plain'); const w = G.ajar[0]!, p = G.player; frames(OPENS + 0.2); const q = G.map.nearestFree(w.x, w.y, 9), f = makeFoe('wolf', q.x, q.y, { danger: 3 }), b = makeFoe('rimeback', q.x + 20, q.y + 6, { danger: 3 }), hp = [f.hp, b.hp], x0 = f.x, y0 = f.y; Object.assign(p, G.map.nearestFree(w.x, w.y + w.r + 40, 9)); let went = false; frames(SEA.low + SEA.in + 1.3, () => { went ||= adrift(f); f.cd = b.cd = 9; if (!went) { Object.assign(f, { x: x0, y: y0 }); Object.assign(b, { x: x0 + 20, y: y0 + 6 }); } });
  assert.ok(went); assert.ok(dist(f, w) > rim(w, Math.atan2(f.y - w.y, f.x - w.x)) - 4, 'it’s out of the ring'); assert.ok(dist(f, p) > dist(w, p), 'and it’s on the far side'); assert.ok(f.hp < hp[0]! && !f.dead); assert.ok(b.hp < hp[1]! && b.hp > hp[1]! * 0.85, 'a guardian hardly notices'); assert.equal(wetFeet(), 0); hurt(f, 1, { from: p });
});
test('a ring that’s shut in the middle of it leaves nobody in the lake, and nor does going home', async () => {
  for (const how of ['shut', 'home', 'save'] as const) { ring('lakes'); const m = G.map, was = [...m.solid], p = G.player, w = G.ajar[0]!; frames(OPENS + 0.3); const c = w.cells.filter((q) => q.lake && q.d < w.r * 0.5)[0] ?? w.cells.find((q) => q.lake)!; Object.assign(p, { x: c.x, y: c.y }); frame(); if (how === 'shut') { shutAll(); frame(); assert.notEqual(m.solidAt(p.x, p.y), 2); assert.deepEqual([...m.solid], was); } else if (how === 'home') P.enterGarage(); else { G.persist(); const n = G.seed; await reload(); assert.equal(G.seed, n); assert.notEqual(G.map.solidAt(G.player.x, G.player.y), 2); } }
});
test('in Flooded, a door on anywhere ordinary keeps the sea out of it', () => {
  const s = start(of(2)); quiet(); let o = 1200; for (; ; o++) { const p = G.profile(o); if (!p.rare && !p.secret && !p.authored && wedgeOf(p).does.join() === 'gentle') break; } s.up.wedge = true; S.delta(s, o).visits = 1; S.give(s, 'rift', 9); const q = shore(), p = G.player, m = G.map; at(LOW); Object.assign(p, G.map.nearestFree(q.way.x, q.way.y + 40, 9)); p.maxHp = p.hp = 9999; p.fx = 0; p.fy = -1; assert.ok(leaveAjar(o)); const w = G.ajar[0]!; frames(OPENS + 0.2);
  Object.assign(p, G.map.nearestFree(w.x, w.y, 9)); shore().clock = LOW + TIMES.low - 0.5; frames(TIMES.in + 2); assert.equal(shore().sea!.lv, 1); assert.ok(!adrift(p) && dist(p, w) < 60, 'you’re stood on the bottom with the sea all round you'); assert.ok(!m.underAt(p.x, p.y)); shutAll(); frames(2); assert.ok(m.underAt(w.x, w.y) || shore().sea!.at(w.x, w.y) >= 1); assert.ok(!dips(p)); assert.equal(m.held.size, 0);
});
test('dry land’s dry land', () => { start(of(5)); shore().sea!.to(0.4); for (const q of [shore().way, shore().boat, shore().quay]) { const d = dryland(q.x, q.y); assert.ok(shore().sea!.h[Math.floor(d.y / CELL) * G.map.w * 2 + Math.floor(d.x / CELL)]! >= 1 && !G.map.blocked(d.x, d.y, 7)); } assert.ok(DRY > 1); });
