// What comes through a door that’s been left ajar: a rule for every sort of world, the same for whoever’s standing in it, and never quite enough to win a guardian’s fight for you.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, finish, heard, start, tick } from './help/play.ts';
import { input } from '../src/engine/input.ts';
import { ENEMIES } from '../src/content/enemies.ts';
import { ITEMS } from '../src/content/items.ts';
import { BIOMES, BIOME_INFO, LAWS, type WorldProfile } from '../src/world/profile.ts';
import { BEYOND, SAYS, hintOf, wedgeOf, type Does } from '../src/world/wedges.ts';
import { sealsOf } from '../src/world/sealed.ts';
import { hurt, kill, playerState, shoot, updatePlayer, updateShots } from '../src/game/combat.ts';
import { dmgOf, makeFoe, updateFoes } from '../src/game/foes.ts';
import { makeCompanion, makeDog, makeFolk, updateFolk } from '../src/game/folk.ts';
import { across, ajarAt, drift, fleet, flung, given, holds, hourAt, leaks, murk, nightAt, pushed, rained, sideOf, taken, within } from '../src/game/ground.ts';
import { harm } from '../src/game/leaks.ts';
import { wet } from '../src/game/match.ts';
import { GOES, OPENS, costOf, leaveAjar, leftOf, shutAll } from '../src/game/wedge.ts';
import { useProp } from '../src/game/interact.ts';
import type { Actor } from '../src/game/actor.ts';
import type { Person } from '../src/world/people.ts';

const plain = (n: number) => { const p = G.profile(n); return !p.rare && !p.secret && !p.authored ? p : null; };
const some = (from: number, f: (p: WorldProfile) => boolean): number => { for (let n = from; n < from + 400000; n++) { const p = plain(n); if (p && f(p)) return n; } throw new Error('nowhere'); };
start(42);
/** An ordinary dry field with nothing going on, and another where something is. */
const FIELD = some(2000, (p) => p.biome === 'meadow' && !p.second && p.weather === 'clear' && !p.law && p.landform === 'plain');
/** Somewhere that does this and nothing else, mild or fierce. */
const place = (d: Does, bad = false): number => some(1000, (p) => { const w = wedgeOf(p); return w.does.join() === d && !w.other && (bad ? p.danger >= 8 : p.danger <= 3) && p.seed !== FIELD; });
const alone = () => { G.map.groups.length = 0; G.actors = [G.player]; };
const w = () => G.ajar[0]!;
/** Stood in a field with a door open on somewhere that does this, and nobody about. */
function out(d: Does | number, seed = FIELD, bad = false): S.Save {
  const n = typeof d === 'number' ? d : place(d, bad), s = start(seed); s.up.wedge = true; S.delta(s, n).visits = 1; S.give(s, 'rift', 10); alone(); const p = G.player, m = G.map;
  let at = { x: 0, y: 0 }, bs = -1; for (let i = 0; i < 260; i++) { const x = m.pw * (0.2 + 0.6 * ((i * 0.618) % 1)), y = m.ph * (0.2 + 0.6 * (i / 260)); let ok = 0; for (let j = 0; j < 40; j++) { const a = j * 2.4, r = Math.sqrt(j / 40) * 150; if (!m.blocked(x + Math.cos(a) * r, y - 90 + Math.sin(a) * r, 9)) ok++; } if (!m.blocked(x, y, 9) && ok > bs) { bs = ok; at = { x, y }; } }
  Object.assign(p, at); p.fx = 0; p.fy = -1; assert.ok(leaveAjar(n)); p.kx = p.ky = 0; pass(OPENS + 0.05); p.maxHp = p.hp = 500; return s;
}
function pass(secs: number, f?: () => void): void { for (let t = 0; t < secs - 1e-6; t += 0.05) { tick(0.05); f?.(); } }
/** Everything runs, the way it does when you’re playing, with your hands off the keys. */
/** Whatever wanders out of a ring has tests of its own, and it bites. It’s sent home before it can join in. */
const unbidden = () => { G.actors = G.actors.filter((a) => a.stray === undefined); };
const run = (secs: number, f?: () => void) => { for (let t = 0; t < secs - 1e-6; t += 1 / 30) { updatePlayer(1 / 30, () => false); updateFoes(1 / 30); updateFolk(1 / 30); updateShots(1 / 30); tick(1 / 30); G.time += 1 / 30; unbidden(); f?.(); } };
const spot = (dx = 0, dy = 0) => G.map.nearestFree(w().x + dx, w().y + dy, 9);
const foe = (id = 'boar', dx = 0, dy = 0): Actor => { const q = spot(dx, dy), a = makeFoe(id, q.x, q.y); a.cd = 99; return a; };
/** Keeps them where they are, however hard they lunge, since a rule stops at the edge. */
const rooted = (...l: Actor[]) => { const at = l.map((a) => ({ x: a.x, y: a.y })); return () => l.forEach((a, i) => Object.assign(a, at[i])); };
const BO: S.Companion = { seed: 1, id: 'p0', name: 'Bo', sprite: 'scholar', portrait: 'scholar', danger: 3, species: 'human', traits: [], job: 'guard', mood: 50, pitch: 1 };
const stand = (dx = 0, dy = 0) => Object.assign(G.player, spot(dx, dy));
/** The middle of a lot of goes, since a blow’s never the same twice. */
const usual = (f: () => number, n = 60): number => { const l = Array.from({ length: n }, f).sort((a, b) => a - b); return l[n >> 1]!; };
const blow = (a: Actor, n = 40): number => usual(() => { a.hp = a.maxHp = 1e5; a.aggro = true; a.st = {}; a.expose = 0; hurt(a, n, { from: G.player }); return 1e5 - a.hp; });

test('every world does something, and says so in a sentence', () => {
  const seen = new Set<string>(); for (let k = 1000; k < 9000; k++) { const p = G.profile(k), q = wedgeOf(p); assert.deepEqual(q, wedgeOf(p)); assert.ok(q.does.length); for (const d of [...q.does, ...(q.other?.does ?? [])]) seen.add(d); assert.match(q.line, /^[A-Z][^{}]*\.$/); assert.ok(q.line.length < 170 && !/undefined|\d/.test(q.line + q.name), q.line); assert.ok(q.name.length < 28, q.name); assert.ok(q.icon >= 0); }
  // Two of them only ever come from somewhere strange, and those have to be earned.
  assert.deepEqual([...seen, ...Object.values(BEYOND)].sort(), Object.keys(SAYS).sort(), 'and every one of them turns up');
  // A law’s the first thing you’d notice about anywhere, so it’s never left out.
  for (const l of Object.keys(LAWS)) { const n = some(1000, (p) => p.law === l); assert.ok(wedgeOf(G.profile(n)).does.includes((l === 'garden' ? 'mend' : l) as Does), l); }
  for (const b of BIOMES) assert.ok(some(1000, (p) => p.biome === b && !p.law && !p.second));
  // Rain’s rain wherever it falls.
  assert.deepEqual(wedgeOf(G.profile(some(1000, (p) => p.weather === 'rain' && !p.law && !p.second && p.biome === 'autumn'))).does, ['wet']);
});
test('the scanner gives you a rough idea, and a better one gives you its name', () => {
  for (let k = 1000; k < 1300; k++) { const p = G.profile(k); assert.match(hintOf(p, 1), /^Something /); assert.equal(hintOf(p, 3), wedgeOf(p).name); assert.ok(!hintOf(p, 1).includes(wedgeOf(p).name)); }
});
test('the ring wins inside it, and the world you’re in wins outside', () => {
  const NIGHT = some(3000, (p) => p.law === 'storm' && p.landform === 'plain' && !p.second); out('brittle', NIGHT); const p = G.player; stand();
  assert.ok(holds('brittle', p)); assert.ok(!holds('storm', p), 'their sky’s over there'); assert.ok(!rained(p)); const off = { x: w().x + w().r * 2, y: w().y };
  assert.ok(holds('storm', off)); assert.ok(!holds('brittle', off)); assert.ok(rained(off)); assert.equal(leaks(off.x, off.y), undefined); G.ajar = []; assert.ok(holds('storm', p));
});
test('with no door open, every rule’s the one there always was', () => {
  for (const l of ['brittle', 'lowgrav', 'swift', 'storm', 'gentle', 'bounty', 'night', 'noon', 'giants', 'tiny'] as const) {
    start(some(3000, (p) => p.law === l)); alone(); const a = makeFoe('boar', G.player.x + 40, G.player.y), p = G.player;
    assert.equal(taken(a), l === 'brittle' ? 1.4 : 1); assert.equal(taken(p), l === 'brittle' ? 1.25 : 1); assert.equal(flung(a), l === 'lowgrav' ? 1.9 : 1); assert.equal(fleet(a), l === 'swift' ? 1.2 : 1); assert.equal(fleet(p), l === 'swift' ? 1.15 : 1);
    assert.equal(given(a), 1); assert.equal(drift(a), null); assert.equal(murk(p), false); assert.equal(hourAt(p), G.hour); assert.equal(nightAt(p), G.night); assert.equal(pushed('storm', p), 0); assert.equal(a.size, 1);
  }
});
test('a world stitched out of two comes through with the seam in it', () => {
  const n = some(1000, (p) => { const q = wedgeOf(p); return q.does[0] === 'ice' && q.other?.does[0] === 'embers'; }); out(n); const q = w(); let l = 0, r = 0;
  for (const c of q.cells) { const s = sideOf(q, c.x, c.y), right = across(q, c.x, c.y) > 0; assert.equal(s.biome, right ? q.other!.biome : q.biome); assert.equal(c.ice, !right); if (right) r++; else l++; if (G.map.wet(c.x, c.y)) assert.equal(G.map.icedAt(c.x, c.y), !right); }
  assert.ok(l > 60 && r > 60 && Math.abs(l - r) < (l + r) * 0.25, `${l} and ${r}`);
  // Fired straight up the screen, the first of the two’s on your left.
  assert.deepEqual(leaks(q.x - 50, q.y)!.does, ['ice']); assert.deepEqual(leaks(q.x + 50, q.y)!.does, ['embers']); assert.match(q.line, /on the left .* on the right /);
});
test('brittle: everybody breaks easier, and a guardian not so much', () => {
  out('brittle'); const a = foe('boar', 20, 0), b = foe('rimeback', -20, 0), out_ = makeFoe('boar', w().x, w().y + w().r + 60); G.player.x = w().x; G.player.y = w().y + w().r + 90;
  assert.ok(blow(a) > blow(out_) * 1.2); assert.ok(taken(b) > 1 && taken(b) < 1.2); const p = G.player, was = () => usual(() => { p.hp = 500; p.hurtT = 0; hurt(p, 40, {}); return 500 - p.hp; }, 5), far = was(); stand(); assert.ok(was() > far * 1.1, 'you as well');
});
test('low gravity: a knock carries, for you and for them', () => {
  out('lowgrav'); const p = G.player, a = foe('boar'), b = makeFoe('boar', w().x, w().y + w().r + 60), push = (q: Actor) => { q.hp = q.maxHp = 1e4; q.kx = q.ky = 0; hurt(q, 5, { from: p, kx: 100 }); return q.kx; }; assert.ok(push(a) > push(b) * 1.9); stand(); p.kx = 0; p.hurtT = 0; hurt(p, 5, { kx: 100 }); assert.ok(p.kx >= 200);
});
test('a truce: they lose interest at the edge, and one blow’s the end of it', () => {
  out('gentle'); stand(); const a = foe('wolf', 60, 0), man = foe('gunner', -70, 0); a.aggro = man.aggro = true; pass(0.2); assert.equal(a.aggro, false); assert.equal(man.aggro, true, 'people don’t'); a.cd = man.cd = 0; man.gone = true; const still = rooted(a); run(3, still); assert.equal(a.aggro, false); assert.equal(G.player.hp, 500);
  hurt(a, 1, { from: G.player }); pass(0.3); assert.ok(a.aggro && a.sore);
});
test('plenty: twice as much of nearly everything, and never the crystals it cost', () => {
  const loot = (ring: boolean, id: string, n = 1200): Map<string, number> => { out('bounty'); const got = new Map<string, number>(); G.pickups.length = 0; for (let i = 0; i < n; i++) { const q = ring ? spot() : G.map.nearestFree(w().x, w().y + w().r + 60, 9), a = makeFoe(id, q.x, q.y); kill(a, G.player); } for (const k of G.pickups) got.set(k.id, (got.get(k.id) ?? 0) + k.n); return got; };
  const a = loot(true, 'sentinel'), b = loot(false, 'sentinel'); assert.ok(a.get('lens')! > b.get('lens')! * 1.5, `${a.get('lens')} and ${b.get('lens')}`); assert.ok(a.get('rift')! < b.get('rift')! * 1.4, `${a.get('rift')} and ${b.get('rift')}`);
  // One creature’s second helping’s never worth the crystal, so it’s only good for a proper fight.
  for (const e of BIOMES.flatMap((q) => BIOME_INFO[q].wild)) assert.ok(ENEMIES[e]!.drops.reduce((n, [i, c, lo, hi]) => n + (i === 'rift' || i === 'null' || i === 'watch' ? 0 : c * ((lo + hi) / 2) * ITEMS[i]!.price), 0) < ITEMS.rift!.price, e);
  const at = (d: Does) => costOf(wedgeOf(G.profile(place(d)))); assert.equal(at('bounty'), at('storm') + 1);
});
test('lightning: it finds them and it finds you, it’s marked first, and your own lot step out of it', () => {
  out('storm', FIELD, true); stand(0, 20); const p = G.player, foes = [foe('boar', 50, -20), foe('boar', -50, -20), foe('boar', 0, -60)]; for (const a of foes) { a.hp = a.maxHp = 1e5; a.pin = 1e3; } p.maxHp = p.hp = 1e5; assert.ok(wet(foes[0]!), 'and it’s raining');
  const at = spot(10, 0), mate = makeCompanion(BO, at.x, at.y), dog = makeDog('biscuit', at.x + 10, at.y); G.actors.push(mate, dog); mate.hp = dog.hp = 60; const still = rooted(...foes);
  let marks = 0, least = 9; for (let i = 0; i < 40 || (i < 240 && (p.hp === 1e5 || foes.every((a) => a.hp === 1e5))); i++) { w().t = Math.min(w().t, w().life - 12); run(1, () => { still(); for (const t of G.teles) if (t.t < 0.04) { marks++; least = Math.min(least, t.dur); } mate.hp = Math.min(mate.hp, 60); dog.hp = Math.min(dog.hp, 60); }); }
  assert.ok(marks > 8, `${marks} strikes`); assert.ok(least >= 0.85); assert.ok(foes.some((a) => a.hp < 1e5)); assert.ok(p.hp < 1e5); assert.ok(mate.hp >= 60 && dog.hp >= 60 && !mate.downT && !dog.downT, 'never them');
});
test('a storm ring is somewhere to shelter from nothing, and any other ring’s somewhere to shelter from a storm', () => {
  const STORM = some(3000, (p) => p.law === 'storm' && p.landform === 'plain' && !p.second); out('mend', STORM); stand(); let hit = 0; for (let i = 0; i < 40; i++) { w().t = 2; run(1, () => { for (const t of G.teles) if (ajarAt(t.x, t.y)) hit++; }); } assert.equal(hit, 0);
});
test('embers: the ground burns them and you, and not on water', () => {
  out('embers', FIELD, true); stand(); const p = G.player, a = foe('boar', 30, 0), dog = makeDog('biscuit', p.x, p.y); a.hp = a.maxHp = 1e5; a.pin = 1e3; p.maxHp = p.hp = 1e5; G.actors.push(dog); dog.hp = 50; const still = rooted(a); let burnt = false, fires = 0;
  for (let i = 0; i < 20 || (i < 200 && (!burnt || p.hp === 1e5)); i++) { w().t = 2; run(1, () => { still(); if (a.st.burn) burnt = true; fires = Math.max(fires, G.zones.length); }); } assert.ok(burnt); assert.ok(fires > 0 && fires < 14, String(fires)); assert.ok(p.hp < 1e5 && a.hp < 1e5); assert.ok(dog.hp >= 50 && !dog.st.burn); for (const z of G.zones) assert.notEqual(G.map.solidAt(z.x, z.y), 2);
});
test('spores: anything that breathes, sooner or later, and machines don’t', () => {
  out('spores'); stand(); const p = G.player, a = foe('boar', 30, 0), m = foe('drone', -30, 0), q = foe('puffer', 0, 30); let who = ''; pass(1.2); assert.ok(!p.st.poison && !a.st.poison, 'you can run through it'); pass(5, () => { if (!who) who = a.st.poison ? 'them' : p.st.poison ? 'you' : ''; }); assert.equal(who, 'them'); assert.ok(p.st.poison); assert.ok(!m.st.poison && !q.st.poison);
});
test('roots: nothing charges, nobody sprints, and a charge that comes in ends on its face', () => {
  out('roots'); stand(0, -30); const p = G.player, a = foe('boar', 0, 60); a.aggro = true; a.cd = 0; let tripped = false; run(4, () => { if (a.act === 'stun') tripped = true; }); assert.ok(tripped); assert.ok(fleet(p) < 1 && fleet(a) < 1); input.move = { x: 1, y: 0 }; const held = input.held; input.held = ((b: string) => b === 'dodge') as typeof input.held; try { updatePlayer(1 / 60, () => false); assert.equal(playerState.sprint, false); } finally { input.held = held; input.move = { x: 0, y: 0 }; }
});
test('soaked: one shock goes a long way, and it puts you out', () => {
  out('wet'); stand(); const p = G.player, l = [foe('boar', 40, 0), foe('boar', 70, 20), foe('boar', 60, -30), foe('boar', 20, 40)]; for (const a of l) a.hp = a.maxHp = 1e4; assert.ok(l.every(wet)); p.st.burn = 3; pass(0.1); assert.ok(!p.st.burn); hurt(l[0]!, 5, { from: p, status: ['shock', 1] }); assert.ok(l.filter((a) => a.st.shock).length >= 4);
});
test('dark: they can’t find you across it, they go and look, and the first blow’s worth more', () => {
  for (const d of ['night', 'fog'] as const) { out(d); stand(); const a = foe('boar', 0, -20); a.x = w().x + w().r + 40; a.y = w().y; a.pin = 1e3; a.aggro = true; run(2.4); assert.equal(a.aggro, false, d); const b = foe('boar', 20, 0); b.hp = b.maxHp = 1e4; const first = usual(() => { b.hp = 1e4; b.aggro = false; hurt(b, 40, { from: G.player }); return 1e4 - b.hp; }), then = blow(b); assert.ok(first > then * 1.4, d); }
  out('night'); stand(); assert.ok(nightAt(G.player)); G.boss = null; const big = foe('rimeback', 0, 0); big.x = w().x + w().r + 60; big.aggro = true; run(2.4); assert.ok(big.aggro, 'you can’t fool a guardian');
});
test('noon: shadows burn up, and you fill up', () => {
  const s = out('noon'); stand(); const a = foe('shade', 40, 0), b = foe('boar', -40, 0); a.pin = 1e3; b.hp = b.maxHp; const was = b.hp; pass(6); assert.ok(a.hp < a.maxHp * 0.9 || a.dead); assert.equal(b.hp, was); const fill = (): number => { s.energy = 0; for (let i = 0; i < 90; i++) updatePlayer(1 / 60, () => false); return s.energy; }, hot = fill(); G.ajar = []; assert.ok(hot > fill() * 1.3); assert.equal(Math.floor(hourAt(G.player)), Math.floor(G.hour));
});
test('giants and small things: it’s the feet that count, and it wears off', () => {
  out('giants'); stand(); const p = G.player, a = foe('boar', 30, 0); pass(1); assert.ok(a.size > 1.3 && p.size > 1.3); assert.ok(dmgOf(a) > a.def!.dmg * 1.1); p.y = a.y = w().y + w().r + 60; pass(1.5); assert.equal(p.size, 1); assert.equal(a.size, 1);
  out('tiny'); const b = foe('boar', 0, 0), dog = makeDog('biscuit', w().x, w().y); G.actors.push(dog); G.player.y = w().y + w().r + 40; pass(1); assert.ok(b.size < 0.7); assert.equal(G.player.size, 1); assert.equal(dog.size, 1, 'nobody treads on the dog'); const small = blow(b); G.ajar = []; assert.ok(small > blow(b) * 1.2); pass(1.5); assert.equal(b.size, 1);
});
test('quick time, and everything twice', () => {
  out('swift'); stand(); assert.ok(fleet(G.player) > 1.15); assert.equal(fleet(G.player), fleet(foe('boar'))); out('doubles'); stand(); const a = foe('boar', 30, 0); a.hp = a.maxHp = 1e4; a.aggro = true; hurt(a, 100, { from: G.player }); const one = 1e4 - a.hp; run(0.6); const two = 1e4 - a.hp; assert.ok(two > one * 1.25 && two < one * 1.8, `${one} then ${two}`); const p = G.player; p.hurtT = 0; hurt(p, 50, {}); const h = p.hp; run(0.6); assert.ok(p.hp < h, 'theirs as well'); const last = 1e4 - a.hp; run(2); assert.equal(1e4 - a.hp, last, 'twice, not for ever');
});
test('split light and thick water: a shot changes as it crosses the edge', () => {
  const fire = (team: 'player' | 'foe') => { const y = w().y + w().r + 40; return shoot({ x: w().x, y, ang: -Math.PI / 2, speed: 200, life: 3, dmg: 10, team, sprite: 9 }); };
  for (const team of ['player', 'foe'] as const) { out('split'); G.player.x = w().x + w().r + 80; G.shots.length = 0; fire(team); updateShots(0.02); assert.equal(G.shots.length, 1); for (let i = 0; i < 40; i++) updateShots(0.02); assert.equal(G.shots.length, 3, team); assert.ok(G.shots.every((s) => s.dmg === 6)); }
  out('thick'); G.player.x = w().x + w().r + 80; G.shots.length = 0; const s = fire('foe'); let y = s.y; updateShots(0.02); const out_ = y - s.y; for (let i = 0; i < 30; i++) updateShots(0.02); y = s.y; updateShots(0.02); assert.ok(within(w(), s.x, s.y)); assert.ok(y - s.y < out_ * 0.5); assert.ok(wet(foe('boar')));
  out('embers'); G.player.x = w().x + w().r + 80; G.shots.length = 0; const f = fire('player'); for (let i = 0; i < 40; i++) updateShots(0.02); assert.equal(f.status?.[0], 'burn', 'and one that goes through fire comes out lit');
});
test('live ground, thirsty flowers, letting go and close to the bone', () => {
  out('live', FIELD, true); stand(); const p = G.player, a = foe('boar', 30, 0); let n = 0; for (let i = 0; i < 60; i++) { a.hp = a.maxHp = 1e4; a.st = {}; a.jolt = 0; hurt(a, 5, { from: p }); if (a.st.shock) n++; } assert.ok(n > 15 && n < 50, String(n));
  out('thirst'); stand(); p.hp = 100; const me = G.player; me.maxHp = 500; me.hp = 100; const b = foe('boar', 30, 0); b.hp = b.maxHp = 1e4; hurt(b, 60, { from: me }); assert.ok(me.hp > 100 && me.hp < 130); const h = b.hp; me.hurtT = 0; hurt(me, 40, { from: b }); assert.ok(b.hp > h, 'them as well');
  out('loose'); stand(); const c = foe('boar', 30, 0); c.hp = c.maxHp = 1e4; c.start('wind', 1); hurt(c, 5, { from: G.player, heavy: true }); assert.equal(c.act, 'stun');
  out('finish'); stand(); const d = foe('boar', 30, 0); d.maxHp = 1e5; d.aggro = true; const near = usual(() => { d.hp = 2e4; hurt(d, 40, { from: G.player }); return 2e4 - d.hp; }), fine = usual(() => { d.hp = 9e4; hurt(d, 40, { from: G.player }); return 9e4 - d.hp; }); assert.ok(near > fine * 1.3);
});
test('somebody who’s given up is left alone, whatever’s coming down', () => {
  for (const d of ['storm', 'embers', 'spores', 'doubles'] as const) {
    out(d, FIELD, true); stand(0, 30); const p = G.player; p.maxHp = p.hp = 1e5; const at = spot(20, 0), q = { id: 'p1', name: 'Al', species: 'human', sprite: 'guard', portrait: 'guard', job: 'guard', traits: [], danger: 3, home: 0, x: at.x, y: at.y, ties: [], likes: [], pitch: 1, tip: { kind: 'lore', text: '', need: 0, price: 0 }, trades: false, canJoin: false } as unknown as Person;
    const a = foe('gunner', 20, 0); a.person = q; a.mem = S.mem(G.d!, 'p1'); a.maxHp = 400; a.hp = 110; a.pin = 1e3; const still = rooted(a); hurt(a, 20, { from: p }); run(0.2, still); assert.ok(a.yielded, `${d}: hands up`); const hp = a.hp; run(d === 'doubles' ? 2 : 30, () => { still(); w().t = 2; }); assert.ok(a.yielded && !a.dead && a.hp >= hp, `${d}: ${hp} to ${a.hp}`); assert.ok(!a.st.burn && !a.st.poison);
  }
});
test('townspeople are never hurt by it, never burnt and never blame you', () => {
  for (const d of ['storm', 'embers', 'spores', 'wet', 'split', 'wind', 'doubles', 'brittle'] as const) {
    const s = out(d, FIELD, true); stand(0, 30); const p = G.player; p.maxHp = p.hp = 1e5; const at = spot(20, 0), a = makeFolk({ id: 'p1', name: 'Al', species: 'human', sprite: 'guard', portrait: 'guard', job: 'guard', traits: [], danger: 3, home: 0, x: at.x, y: at.y, ties: [], likes: [], pitch: 1, tip: { kind: 'lore', text: '', need: 0, price: 0 }, trades: false, canJoin: false } as unknown as Person); G.actors.push(a); Object.assign(a, at); const hp = a.hp, rel = a.mem!.rel, still = rooted(a), b = foe('boar', 35, 5); b.hp = b.maxHp = 1e5; b.pin = 1e3; const stay = rooted(b);
    for (let i = 0; i < 24; i++) { w().t = 2; if (i % 3 === 0) { shoot({ x: p.x, y: p.y - 8, ang: Math.atan2(a.y - p.y, a.x - p.x), speed: 260, life: 1, dmg: 10, team: 'player', sprite: 9, from: p } as Parameters<typeof shoot>[0]); hurt(b, 10, { from: p, status: ['shock', 1] }); } run(1, () => { still(); stay(); }); }
    assert.equal(a.hp, hp, d); assert.deepEqual(Object.keys(a.st).filter((k) => (a.st as Record<string, number>)[k]! > 0), [], d); assert.equal(a.team, 'folk', d); assert.ok(a.mem!.rel >= rel && !a.mem!.grudge, d); assert.equal(s.fame >= 0, true);
  }
});
test('long grass: everybody mends, slowly, and a guardian doesn’t', () => {
  out('mend'); stand(); const p = G.player, a = foe('boar', 30, 0), big = foe('rimeback', -30, 0); p.maxHp = 100; p.hp = 20; a.maxHp = 100; a.hp = 20; const was = (big.hp = big.maxHp / 2); pass(10); assert.ok(p.hp > 30 && p.hp < 60, String(p.hp)); assert.ok(a.hp > 21 && a.hp < p.hp); assert.equal(big.hp, was);
});
test('a high wind takes everybody the same way, and never into the water', () => {
  out('wind'); stand(); const p = G.player, a = foe('boar', 40, 0), y = p.y, z = a.y; a.pin = 1e3; run(1.2); assert.ok(p.y < y - 15 && a.y < z - 15, `${y - p.y} and ${z - a.y}`); assert.ok(!G.map.blocked(p.x, p.y, 6)); const s = shoot({ x: w().x, y: w().y, ang: 0, speed: 200, life: 3, dmg: 1, team: 'foe', sprite: 9 }); for (let i = 0; i < 15; i++) updateShots(0.02); assert.ok(s.vy < -40);
});
test('it’ll help you with a guardian and it’ll never finish one', () => {
  for (const d of ['storm', 'embers', 'noon', 'spores'] as const) { out(d, FIELD, true); stand(0, 30); const b = foe(d === 'noon' ? 'leviathan' : 'rimeback', 0, 0); if (d === 'noon') b.def = { ...b.def!, hush: true }; b.pin = 1e3; const all = b.maxHp; for (let i = 0; i < 200; i++) harm(w(), b, all); assert.ok(b.hp >= all * 0.9, `${d}: ${b.hp} of ${all}`); b.hp = 3; for (let i = 0; i < 20; i++) harm(w(), b, 50); assert.ok(b.hp >= 1 && !b.dead); }
});
test('it goes from the far side, and whatever it was doing goes with it', () => {
  out('brittle'); const q = w(), far = { x: q.x, y: q.y - q.r * 0.8 }, near = { x: q.x, y: q.y + q.r * 0.7 }; assert.ok(holds('brittle', far) && holds('brittle', near)); q.t = q.life - GOES * 0.5; pass(0.05); assert.ok(leftOf(q) < GOES); assert.ok(!holds('brittle', far)); assert.ok(holds('brittle', near)); pass(3); assert.equal(G.ajar.length, 0); assert.ok(!holds('brittle', near));
});
test('nothing it does is written down, and leaving in the middle of it leaves nothing behind', () => {
  for (const d of ['storm', 'embers', 'giants', 'spores'] as const) { const s = out(d); stand(); foe('boar', 30, 0); run(2.5); assert.ok(!('ajar' in s) && !('wedged' in s)); assert.ok(!/"(does|cells|air|blind)":/.test(JSON.stringify(s))); P.enterWorld(42); assert.equal(G.ajar.length, 0); assert.equal(G.zones.length, 0); assert.equal(G.teles.length, 0); run(2); assert.equal(G.player.size, 1); assert.equal(G.player.hp > 0, true); }
  // And if something shuts it while you’re still stood there.
  out('giants'); stand(); pass(1); assert.ok(G.player.size > 1.3); G.player.air = 3; shutAll(); assert.equal(G.player.size, 1); assert.equal(G.player.air, 0);
});
test('something shut gives way to the right sort of ground, once you know what it wants', async () => {
  for (const [kind, plan, d] of [['ice', 'coil', 'embers'], ['crystal', 'fork', 'brittle']] as const) {
    const k = some(2000, (p) => sealsOf(p).includes(kind) && !p.law && !p.second && p.biome !== 'frost'), n = place(d), s = start(k); alone(); S.delta(s, n).visits = 1; S.give(s, 'rift', 9); const site = G.map.sites.find((q) => q.kind === kind)!, seal = G.map.byTag.get(site.tag)!; Object.assign(G.player, G.map.nearestFree(seal.x, seal.y + 16, 7)); G.player.face(seal.x, seal.y);
    assert.ok(leaveAjar(n)); pass(OPENS + 0.1); heard.length = 0; await finish(useProp(seal)); assert.ok(!G.d!.opened[site.tag], 'not till you’ve seen the drawing'); s.story['plan_' + plan] = 1; await finish(useProp(seal)); assert.ok(G.d!.opened[site.tag], kind);
  }
});
