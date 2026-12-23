// What companions do when you ask, what big enemies think of it, and what Crumb knows about holes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, clicks, finish, heard, reload, start, tick, toasts } from './help/play.ts';
import { ABILITY } from '../src/content/abilities.ts';
import * as aid from '../src/game/aid.ts';
import { clearTimers, hurt, later, updatePlayer, updateShots } from '../src/game/combat.ts';
import { enlist } from '../src/game/crew.ts';
import { edges, point } from '../src/game/edges.ts';
import { interrupt, makeFoe, updateFoes } from '../src/game/foes.ts';
import { activeCompanion, dog, makeDog, provoke, checkYield, updateFolk } from '../src/game/folk.ts';
import { propHooks } from '../src/game/interact.ts';
import { input } from '../src/engine/input.ts';
import { profile } from '../src/world/profile.ts';
import type { Actor } from '../src/game/actor.ts';
import type { Person } from '../src/world/people.ts';

const HOME: Record<string, [number, string]> = { runa: [3, 'runa'], sable: [47, 'sable'], thessaly: [112, 'thessaly'], juno: [2600, 'juno'] };
const D = 1 / 30;
/** The whole fight, as the game runs it, without a screen. Nobody dies of it. */
function run(secs: number, each?: () => void): void { for (let t = 0; t < secs; t += D) { G.player.hp = G.player.maxHp = 1e6; G.time += D; updatePlayer(D, () => false); updateFoes(D); updateFolk(D); updateShots(D); tick(D); each?.(); } }
/** Out in the open somewhere, with somebody beside you and nobody else for miles. */
function with_(id: string, better = false): { s: S.Save; a: Actor; c: S.Companion } {
  const s = start(42), [seed, who] = HOME[id]!, p = P.buildWorld(seed).people.find((q) => q.id === who) as Person;
  assert.ok(p, id); const c = enlist(s, { seed, id: who }, p); if (better) c.gift = 'gavel';
  P.enterWorld(42); clear(); const a = activeCompanion()!; a.x = G.player.x - 40; a.y = G.player.y; a.maxHp = a.hp = 1e6; G.cds.aid = 0; clearTimers();
  return { s, a, c };
}
function clear(): void { G.map.groups.length = 0; for (const p of [...G.map.props]) if (Math.hypot(p.x - G.map.centre.x, p.y - G.map.centre.y) < 520) G.map.removeProp(p); G.map.buildings.length = 0; G.map.rebuildSolid(); G.people = []; G.actors = G.actors.filter((a) => a === G.player || a.ally || a.pet); G.player.x = G.map.centre.x; G.player.y = G.map.centre.y; }
const foe = (dx: number, dy = 0, id = 'raider', o = {}) => { const f = makeFoe(id, G.player.x + dx, G.player.y + dy, o); f.aggro = true; f.cd = 9; f.maxHp = f.hp = 1e5; G.combatT = 5; return f; };
const far = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

test('the button is there when it would do something, and not before', () => {
  start(42); assert.equal(aid.view(), null, 'alone');
  const { a } = with_('runa'); assert.equal(aid.view(), null, 'nothing going on');
  const f = foe(90); assert.equal(aid.view()?.id, 'runa'); assert.equal(aid.view()?.left, 0);
  a.downT = 5; assert.equal(aid.view(), null, 'she is on the floor'); a.downT = 0;
  G.busy = 1; assert.equal(aid.view(), null, 'in the middle of a scene'); G.busy = 0;
  f.held = true; assert.equal(aid.view(), null, 'that fight has already ended in words'); f.held = false;
  a.x += 900; assert.equal(aid.view(), null, 'too far off to hear'); a.x -= 900;
  G.save.active = null; assert.equal(aid.view(), null, 'somebody who only came to help hold a door');
});
test('somebody without a story does what they always did', () => {
  const s = start(42), p = G.people.find((q) => q.canJoin && !q.story) ?? G.people[0]!; enlist(s, { seed: 42, id: p.id }, p); P.enterWorld(7); clear(); foe(80); assert.ok(activeCompanion()); assert.equal(aid.view(), null); assert.equal(aid.ask(), false);
});
test('Runa stops the worst of them and takes the rest', () => {
  const { a } = with_('runa'), brute = foe(150, 0, 'bruiser'), x = foe(130, 90), y = foe(120, -90); a.x = G.player.x - 180;
  assert.equal(aid.ask(), true); assert.ok(a.bubble && ABILITY.runa!.lines.includes(a.bubble.text)); assert.equal(aid.ask(), false, 'she needs a minute');
  run(0.8); assert.ok(brute.pin > 0); assert.equal(brute.lure, undefined); const at = { x: brute.x, y: brute.y }; assert.equal(x.lure?.at, a); assert.equal(y.lure?.at, a);
  run(2.4); assert.ok(far(brute, at) < 14, 'it has not moved ' + far(brute, at)); assert.ok(far(x, a) < far(x, G.player), 'they went to her');
  run(4); assert.equal(x.lure, undefined, 'and only for so long'); assert.equal(brute.pin, 0);
  const l = with_('runa', true); const p = [foe(100), foe(120, 60), foe(130, -60)]; l.a.x = G.player.x - 60; aid.ask(); run(0.8); assert.equal(p.filter((f) => f.pin > 0).length, 2, 'two, after the chalk ring');
});
test('being shouted at does not make anybody forget where they live, or whose turn it is', () => {
  const { a } = with_('runa'), l = [70, 100, 130, 160, 190, 220].map((d, i) => foe(d, i * 22 - 60)); for (const f of l) f.cd = 0; aid.ask(); let most = 0;
  run(5, () => { most = Math.max(most, l.filter((f) => f.act === 'wind').length); }); assert.ok(most > 0 && most <= 2, `never more than two at once: ${most}`);
  const w = with_('runa'), f = foe(80); f.lure = { at: w.a, t: 60 }; G.player.x += 600; run(3.2); assert.equal(f.aggro, false, 'you left, so they went home'); void a;
});
test('Sable’s crab is more interesting than you are', () => {
  let { a } = with_('sable'); const l = [foe(90, 30), foe(100, -40), foe(140)]; aid.ask(); run(0.6); const q = aid.decoy!; assert.ok(q); assert.ok(far(q.a, G.player) > 60, 'not at your feet'); assert.ok(!G.map.blocked(q.a.x, q.a.y, 6)); for (const f of l) assert.equal(f.lure?.at, q.a);
  run(3); for (const f of l) assert.ok(far(f, q.a) < far(f, G.player), 'they went to look'); run(2.4); assert.equal(aid.decoy, null); run(0.1); assert.ok(l.every((f) => !f.lure && f.act !== 'stun'), 'it ran down');
  ({ a } = with_('sable', true)); const k = foe(100); k.maxHp = k.hp = 1e5; aid.ask(); run(5.5); assert.ok(aid.decoy, 'it goes on longer'); run(2.6); assert.equal(aid.decoy, null); assert.ok(k.hp < 1e5 && k.act === 'stun', 'and goes off'); void a;
});
test('a crab gets you past people who have not seen you, and guards go back to guarding', () => {
  with_('sable'); const f = foe(190); f.aggro = false; G.combatT = 0; f.guardX = f.x; f.guardY = f.y; f.lostT = 999; assert.equal(aid.view()?.id, 'sable'); aid.ask(); run(3); assert.equal(f.aggro, false); assert.ok(aid.decoy && far(f, aid.decoy.a) < 60, 'gone to see what it is'); assert.deepEqual([f.guardX !== undefined, f.lostT > 900], [true, true], 'the errand is only put down');
  G.player.x -= 400; activeCompanion()!.x -= 400; run(6); assert.equal(aid.decoy, null); assert.ok(far(f, { x: f.guardX!, y: f.guardY! }) < 40, 'and picked up again');
});
test('Thessaly stops what has not landed', () => {
  const { a } = with_('thessaly'), f = foe(40); a.x = G.player.x - 30; f.cd = 0; let t = 0; while (f.act !== 'wind' && t++ < 60) run(D); assert.equal(f.act, 'wind'); assert.ok(G.teles.some((q) => q.by === f)); aid.ask(); assert.equal(f.act, 'stun'); assert.equal(G.teles.some((q) => q.by === f), false, 'the mark goes with it');
  let hit = false; const hp = G.player.hp; run(0.9, () => { hit ||= G.player.hurtT > 0.3; }); assert.equal(hit, false, 'nothing arrives'); void hp;
  const w = with_('thessaly', true), g = foe(120, 0, 'gunner'); G.shots.push({ x: G.player.x + 50, y: G.player.y, vx: -100, vy: 0, life: 2, dmg: 5, team: 'foe', sprite: 9, r: 5, pierce: 0, hit: new Set(), t: 0, z: 16 }); aid.ask(); assert.equal(G.shots[0]!.team, 'player'); assert.ok(G.shots[0]!.vx > 0); void g; void w;
  with_('thessaly'); foe(120); G.shots.push({ x: G.player.x + 50, y: G.player.y, vx: -100, vy: 0, life: 2, dmg: 5, team: 'foe', sprite: 9, r: 5, pierce: 0, hit: new Set(), t: 0, z: 16 }); aid.ask(); assert.equal(G.shots[0]!.team, 'foe', 'not until you have counted to four with her');
});
test('Juno’s mark is worth a third, and wears off', () => {
  const keep = Math.random; Math.random = () => 0.5; try {
    with_('juno'); const f = foe(60), g = foe(140, 40), dmg = (q: Actor) => { const h = q.hp; hurt(q, 100, { from: G.player }); return h - q.hp; }, plain = dmg(f); aid.ask(); assert.ok(f.expose > 0); assert.equal(g.expose, 0); assert.ok(G.save.codex.read.includes(f.def!.id), 'and it’s in the codex'); assert.equal(dmg(f), Math.round(plain * 1.35)); hurt(f, 1); run(6.2); assert.equal(f.expose, 0); assert.equal(dmg(f), plain);
    with_('juno', true); const l = [foe(60), foe(140, 40), foe(-90)]; aid.ask(); assert.ok(l.every((q) => q.expose > 0), 'all of them, once she has the street names');
  } finally { Math.random = keep; }
});
test('big ones mind less', () => {
  const keep = Math.random; let w = with_('runa'), b = foe(120, 0, 'colossus'); const add = foe(140, 80); aid.ask(); run(0.7); assert.ok(b.pin > 0, 'the worst of them is him'); b.cd = 99; const x0 = far(b, G.player); run(1.2); assert.ok(far(b, G.player) < x0 - 4, 'he keeps coming, slower'); assert.ok(add.lure);
  w = with_('runa', true); b = foe(120, 0, 'colossus'); foe(100); foe(90); aid.ask(); run(0.8); assert.ok((b.lure?.t ?? 0) <= 1.5);
  w = with_('sable'); b = foe(120, 0, 'colossus'); b.cd = 99; aid.ask(); run(0.5); assert.ok(b.lure && b.lure.t <= 1.2); run(1.4); assert.equal(b.lure, undefined, 'he has seen a crab before'); assert.ok(aid.decoy);
  with_('thessaly'); b = foe(120, 0, 'colossus'); b.def = { ...b.def! }; b.start('wind', 1); b.actT = 0.2; assert.equal(interrupt(b, 1.2), true); assert.ok(b.act === 'stun' && b.actDur <= 0.6, 'early, and not for long'); b.start('wind', 1); b.actT = 0.7; assert.equal(interrupt(b, 1.2), false, 'too late'); b.actT = 0.1; b.steady = true; assert.equal(interrupt(b, 1.2), false, 'some things cannot be called back');
  Math.random = () => 0.5; try { with_('juno'); b = foe(120, 0, 'colossus'); let h = b.hp; hurt(b, 100, { from: G.player }); const plain = h - b.hp; aid.ask(); h = b.hp; hurt(b, 100, { from: G.player }); assert.ok(Math.abs(h - b.hp - plain * 1.2) <= 1.2, 'rounded once at each end'); } finally { Math.random = keep; } void w;
});
test('fights that end in words are left to end in words', () => {
  for (const id of Object.keys(HOME)) {
    with_(id, true); const f = foe(80, 0, 'grey', { tag: 'greyboss' }); f.stop = 0.4; f.hp = f.maxHp * 0.41; const o = foe(110, 40); aid.ask(); hurt(f, 99999, { from: G.player }); assert.equal(f.held, true); G.cds.aid = 0; aid.ask(); run(1); assert.deepEqual([f.held, f.pin, f.expose, f.lure, f.dead], [true, 0, 0, undefined, false], id); void o;
    const n = foe(60); n.person = { danger: 3, id: 'x', name: 'X' } as Person; n.mem = S.mem(G.d!, 'x'); n.lure = { at: G.player, t: 9 }; n.pin = n.expose = 9; n.hp = 1; checkYield(n); assert.deepEqual([n.pin, n.expose, n.lure, n.yielded], [0, 0, undefined, true], 'hands up');
  } void provoke;
});
test('they step in when you plainly will not, once, and not over a conversation', () => {
  const { a } = with_('thessaly'), go = (secs: number, hp: number) => { for (let t = 0; t < secs; t += D) { G.player.maxHp = 100; G.player.hp = hp; G.combatT = 5; tick(D); } }; const w = foe(70); go(3, 90); assert.equal(G.cds.aid, 0, 'you are doing fine'); go(2, 20); assert.equal(G.cds.aid, 0, 'nobody has raised an arm yet'); go(0.1, 90); w.start('wind', 1); go(0.5, 20); assert.equal(G.cds.aid, 0, 'give you a chance'); go(0.6, 20); assert.ok(G.cds.aid > ABILITY.thessaly!.cd, 'longer, when it was not your idea'); assert.ok(ABILITY.thessaly!.unasked.includes(a.bubble!.text));
  G.cds.aid = 0; G.busy = 1; go(3, 10); assert.equal(G.cds.aid, 0); G.busy = 0; const b = with_('juno'); foe(50); foe(60, 40); foe(-60, 30); go(1.2, 100); assert.ok(G.cds.aid > 0, 'three at once'); void b;
});
test('one press does it, on whatever you are holding', () => {
  with_('juno'); foe(80); (input as unknown as { gameplay: boolean }).gameplay = true; input.tap('aid'); input.poll(); tick(D); assert.ok(G.cds.aid > 0); input.poll(); G.cds.aid = 0; tick(D); assert.equal(G.cds.aid, 0, 'one press, one time');
});
test('leaving puts the crab away, and closing the game puts everything away', async () => {
  with_('sable'); foe(80); aid.ask(); run(0.6); assert.ok(aid.decoy); P.enterWorld(7); tick(D); assert.equal(aid.decoy, null);
  with_('sable'); foe(80); aid.ask(); run(0.6); G.busy = 1; tick(D); assert.equal(aid.decoy, null, 'a scene'); G.busy = 0; with_('sable'); foe(80); aid.ask(); point('growl', 1, 1, 52, 9); await reload(); assert.deepEqual([aid.decoy, G.cds.aid, edges.length], [null, 0, 0]);
  with_('sable'); foe(80); aid.ask(); const m = G.map; P.enterWorld(7); later(0, () => {}); run(0.6); assert.notEqual(G.map, m); assert.equal(aid.decoy, null, 'thrown in one world does not land in another');
});
test('Juno cannot be asked along before her tapes', () => { const s = start(2600); assert.ok(!s.story.route); assert.equal(aid.mate(), undefined); assert.equal(S.crewAt(s, { seed: 2600, id: 'juno' }), undefined); });

// ---- Crumb -------------------------------------------------------------------------------------------------------------------
const walkies = (seed: number, dug = 0) => { const s = start(seed); s.dog = true; s.story.walkies = 1; if (dug) s.story.crumbDug = dug; P.enterWorld(seed); return s; };
test('there is one in nearly every world, always in the same place, and you can walk to it', () => {
  let n = 0; const S0 = [5, 42, 77, 140, 256, 300, 411, 512, 600, 733, 808, 901, 1017, 1500, 2000, 3333]; for (const seed of S0) { start(seed); const a = aid.cacheSpot(G.map, seed), b = aid.cacheSpot(P.buildWorld(seed).map, seed); if (!a) continue; n++; assert.deepEqual(a, aid.cacheSpot(G.map, seed)); assert.ok(b && far(a, b) < 1 || profile(seed).authored, String(seed)); assert.ok(!G.map.blocked(a.x, a.y, 10, false)); assert.ok(G.map.buildings.every((q) => far(q, a) > 130)); } assert.ok(n >= S0.length - 1, String(n));
});
test('nobody without Crumb would ever know, and she takes you there', async () => {
  start(42); tick(1); assert.equal(aid.caches().cache, null, 'you walk straight over it'); const s = walkies(42), c = aid.caches().cache!; assert.ok(c); G.map.groups.length = 0; G.actors = G.actors.filter((a) => a === G.player || a.pet); G.combatT = 0;
  const p0 = G.map.nearestFree(c.x + 240, c.y + 60, 8); G.player.x = p0.x; G.player.y = p0.y; const d = dog()!; d.x = p0.x + 10; d.y = p0.y; toasts.length = 0; for (let i = 0; i < 90; i++) tick(D); assert.equal(aid.caches().scent, true); assert.equal(aid.view()?.id, 'crumb'); assert.equal(toasts.filter((t) => t.includes('Crumb')).length, 1, 'said once');
  assert.equal(aid.ask(), true); assert.equal(aid.caches().leading, true); let t = 0; const x0 = far(d, c); for (; t < 3; t += D) { updateFolk(D); tick(D); } assert.ok(far(d, c) < x0 - 60 || !!G.map.byTag.get('crumbcache')); assert.ok(far(d, G.player) < 175, 'she waits for you'); G.player.x = c.x + 40; G.player.y = c.y; for (t = 0; t < 25 && !G.map.byTag.get('crumbcache'); t += D) { updateFolk(D); tick(D); }
  const q = G.map.byTag.get('crumbcache')!; assert.ok(q, 'dug up'); const money = G.pickups.length; heard.length = 0; for (const f of propHooks) if (await finish(f(q))) break; assert.equal(heard.length, 1); assert.ok(G.pickups.length > money); assert.deepEqual([s.story.crumbDug, G.d!.flags.cache], [1, 1]);
  await reload(); assert.equal(aid.caches().cache, null, 'one is all there was'); assert.equal(G.save.story.crumbDug, 1);
});
test('a fight comes first, and she never goes to Seed Zero for biscuits', () => {
  walkies(42); const c = aid.caches().cache!; G.actors = G.actors.filter((a) => a === G.player || a.pet); G.player.x = c.x + 200; G.player.y = c.y; const d = dog()!; d.x = G.player.x; d.y = G.player.y; tick(1); aid.ask(); assert.ok(aid.caches().leading); G.combatT = 5; updateFolk(D); assert.equal(aid.caches().leading, false); const s = walkies(42); P.enterWorld(s.zero); assert.equal(aid.caches().cache, null);
});
test('her nose gets better with practice', () => { walkies(42, 0); const c = aid.caches().cache!; const at = () => { G.player.x = c.x + 850; G.player.y = c.y; G.combatT = 0; tick(D); return aid.caches().scent; }; assert.equal(at(), false); G.save.story.crumbDug = 3; assert.equal(at(), true); });
test('she growls at trouble once, and points', () => {
  walkies(42); G.map.groups = [{ i: 90, enemy: 'colossus', n: 1, x: G.player.x + 420, y: G.player.y, r: 10, tag: 'apex' }, { i: 91, enemy: 'wolf', n: 3, x: G.player.x - 300, y: G.player.y, r: 60 }]; for (let i = 0; i < 260; i++) { G.combatT = 0; tick(D); } assert.deepEqual(edges.map((e) => [e.id, e.icon]), [['growl', 52]]); edges.length = 0; for (let i = 0; i < 700; i++) { G.combatT = 0; tick(D); } assert.equal(edges.length, 0, 'you heard her the first time');
  walkies(42); G.d!.cleared[90] = -1; G.map.groups = [{ i: 90, enemy: 'colossus', n: 1, x: G.player.x + 420, y: G.player.y, r: 10, tag: 'apex' }]; assert.equal(aid.danger(), undefined, 'there is nobody there any more'); G.map.groups = [{ i: 92, enemy: 'shade', n: 2, x: G.player.x + 400, y: G.player.y, r: 10 }]; assert.equal(aid.danger()?.icon, 49);
});
test('nothing in any universe goes for Crumb', () => {
  walkies(42); clear(); const d = dog()!; const f = foe(60); f.cd = 0; d.x = f.x - 16; d.y = f.y; const hp = d.hp; run(6, () => { d.x = f.x - 16; d.y = f.y; d.cd = 9; }); assert.equal(d.hp, hp); assert.equal(d.downT, 0); const c = makeDog('rabbit', f.x, f.y); void c; void clicks;
});
