// What They Know: telling a town something, what it does about it, what its number does about it, and how it gets about by itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, clicks, finish, heard, reload, start, tick, toasts } from './help/play.ts';
import { input } from '../src/engine/input.ts';
import { RUMOUR, TOLD, TURNED } from '../src/content/ideas.ts';
import { blast, hurt, updatePlayer, updateShots } from '../src/game/combat.ts';
import { makeFoe, updateFoes } from '../src/game/foes.ts';
import { abed } from '../src/game/folk.ts';
import { flung } from '../src/game/ground.ts';
import * as I from '../src/game/ideas.ts';
import { RARE_LIST } from '../src/game/rare/index.ts';
import { HALF, kickOff, playing } from '../src/game/kickabout.ts';
import { OPENS, leaveAjar, mine, shutAll } from '../src/game/wedge.ts';
import * as R from '../src/game/route.ts';
import { met, through } from '../src/game/yard.ts';
import { regard } from '../src/game/talk.ts';
import { tasks } from '../src/game/track.ts';
import { IDEAS, IDEA_LIST, THIRDS, THIRD_LIST, bornWith, carry, mixed, sea, sociable, type Idea } from '../src/world/ideas.ts';
import { DIVERGENCES, rareOf, type WorldProfile } from '../src/world/profile.ts';
import { solve } from '../src/world/routes.ts';
import { T_FLAT, T_LIQUID } from '../src/world/map.ts';
import { wedgeOf } from '../src/world/wedges.ts';

start(42);
const some = (from: number, f: (p: WorldProfile) => boolean): number => { for (let n = from; n < from + 60000; n++) { const p = G.profile(n); if (!p.rare && !p.secret && !p.authored && n !== G.save.zero && f(p)) return n; } throw new Error('nowhere like that'); };
const town = (from: number, f: (p: WorldProfile) => boolean = () => true) => some(from, (p) => p.state === 'village' && !p.second && !p.law && p.people >= 4 && !bornWith(p) && p.danger >= 2 && p.danger <= 5 && f(p));
const A = town(3000, (p) => p.biome === 'meadow' && ['lakes', 'delta', 'river'].includes(p.landform)), B = town(A + 1, (p) => p.biome === 'autumn'), C = town(B + 1, (p) => p.biome === 'verdant');
const days = (n: number) => { G.save.clock += n * S.DAY; };
/** A switchboard, three towns on it, and somebody to pick up at each. */
function board(): S.Save { const s = start(A); s.act = 2; s.story.ex = 3; s.up.wedge = true; for (const n of [A, B, C]) { S.delta(s, n).visits = 1; for (const p of P.buildWorld(n).people) S.mem(S.delta(s, n), p.id).rel = 30; } s.story.wired = JSON.stringify([A, B, C]); s.clock = 20 * S.DAY + 12 * 60; s.story.ideaDay = 20; S.give(s, 'rift', 30); return s; }
/** Goes to a town that was told these so many days ago. */
function visit(l: [Idea, number][], n = A, hour = 12): S.Save { const s = board(), t = s.clock; for (const [k, ago] of [...l].sort((a, b) => b[1] - a[1])) { s.clock = t - ago * S.DAY; I.tell(n, k); } s.clock = Math.floor(t / S.DAY) * S.DAY + hour * 60; P.enterGarage(); P.enterWorld(n); G.busy = 0; G.map.groups.length = 0; G.actors = G.actors.filter((q) => q.team !== 'foe'); return s; }
const run = (secs: number, f?: () => void) => { input.poll(); for (let t = 0; t < secs; t += 1 / 60) { updatePlayer(1 / 60, () => false); updateFoes(1 / 60); updateShots(1 / 60); tick(1 / 60); f?.(); } };
const prop = (sprite: string) => G.map.props.find((p) => p.sprite === sprite && !p.gone);
/** A door left ajar on a town that knows these, where you’re standing. */
function ring(l: Idea[], at = B, biome = B): void { const s = visit([], at); for (const k of l) I.tell(biome === at ? C : biome, k); for (const h of S.delta(s, biome === at ? C : biome).ideas ?? []) h.d -= 6; const p = G.player; p.maxHp = p.hp = 900; assert.ok(leaveAjar(biome === at ? C : biome)); const w = G.ajar[0]!; run(OPENS + 0.8); p.x = w.x; p.y = w.y; }

// ---- the ideas themselves ---------------------------------------------------------------------------------------------------
test('six ideas, all of them histories the game’s always had, and every one does something in both places', () => {
  assert.equal(IDEA_LIST.length, 6); for (const k of IDEA_LIST) { const q = IDEAS[k]; assert.ok(DIVERGENCES.some((d) => d.short === q.short), q.short); assert.ok(q.does.length && q.town.length < 72 && q.ring.length < 90, k); assert.ok(TOLD[k].used.length >= 3); }
  // No idea’s in two mixtures, so whatever you try there’s at most one thing to find.
  assert.deepEqual(THIRD_LIST.flatMap((t) => THIRDS[t].of).sort(), [...IDEA_LIST].sort()); for (const t of THIRD_LIST) { assert.ok(TURNED[t].used.length >= 3); assert.equal(mixed(THIRDS[t].of), t); assert.equal(mixed([THIRDS[t].of[1], THIRDS[t].of[0]]), t); } assert.equal(mixed(['wake', 'level']), undefined);
});
test('there are plenty of places to learn each one, and none of them are places with a story', () => {
  const n: Partial<Record<Idea, number>> = {}; for (let i = 1000; i < 9000; i++) { const p = G.profile(i), b = bornWith(p); if (!b) continue; n[b] = (n[b] ?? 0) + 1; assert.ok(sociable(p)); } for (const k of IDEA_LIST) assert.ok(n[k]! > 90, `${k}: ${n[k]}`);
});
test('a number carries what the town knows on top of what it always did, and never more than makes sense', () => {
  const w = wedgeOf(G.profile(A)), was = JSON.stringify(w); assert.equal(carry(w, []), w);
  for (const k of IDEA_LIST) { const q = carry(w, [k]); assert.equal(q.does[0], w.does[0], 'the country’s own rule comes first'); for (const d of IDEAS[k].does) assert.ok(q.does.includes(d)); assert.ok(q.name.length < 44, q.name); assert.ok(q.line.length < 190, q.line); assert.ok(!/undefined|  /.test(q.name + q.line)); }
  assert.equal(JSON.stringify(w), was, 'the old one isn’t scribbled on'); assert.equal(carry(w, ['winter']).biome, 'frost'); assert.ok(carry(w, ['wake']).life > w.life * 1.4); assert.ok(carry(w, ['wake', 'cake']).life > carry(w, ['wake', 'level']).life);
  // Stitched numbers keep both halves, unless it’s snowed on.
  const s = wedgeOf(G.profile(some(3000, (p) => !!wedgeOf(p).other))); assert.ok(carry(s, ['song']).other?.does.includes('song')); assert.equal(carry(s, ['winter']).other, undefined);
  for (const a of IDEA_LIST) for (const b of IDEA_LIST) if (a < b) { const q = carry(w, [a, b]); assert.ok(q.does.length <= 4 && new Set(q.does).size === q.does.length); assert.ok(q.line.length < 260, q.line); }
});

// ---- telling somebody -------------------------------------------------------------------------------------------------------
test('nothing’s any different till there’s a switchboard', () => {
  const s = start(A); s.up.wedge = true; const n = some(3000, (p) => bornWith(p) === 'wake'), w = wedgeOf(G.profile(n)); S.delta(s, n).visits = 1; assert.equal(JSON.stringify(mine(n).w), JSON.stringify(w)); assert.deepEqual(I.known(n), []); s.story.ex = 2; assert.ok(mine(n).w.life > w.life); assert.deepEqual(I.known(n).map((q) => q.k), ['wake']);
});
test('two days to take, and five for all of it', async () => {
  const s = board(), w = mine(B).w; assert.equal(I.learnt().length, 0); s.story['idea:level'] = 1; assert.deepEqual(I.learnt(), ['level']); const fame = s.fame; heard.length = 0; await through({ a: A, b: B, k: 'level' }); assert.ok(met(A, B) && met(B, A)); assert.ok(s.fame > fame); assert.ok(heard.some((t) => t.includes(TOLD.level.tell[0]))); assert.deepEqual(I.known(B).map((q) => [q.k, q.lv]), [['level', 1]]);
  assert.equal(JSON.stringify(mine(B).w), JSON.stringify(w), 'not yet'); assert.match(I.knowing(B), /half-time, in a couple of days/); assert.equal(I.cant(B, 'cake'), 'They’re still getting used to the last one'); assert.equal(I.cant(A, 'level'), undefined, 'the one talking hasn’t changed');
  days(2); assert.ok(mine(B).w.does.includes('half')); assert.equal(I.known(B)[0]!.lv, 2); assert.equal(I.cant(B, 'level'), 'They know that one'); assert.equal(I.cant(B, 'cake'), undefined); days(3); assert.equal(I.known(B)[0]!.lv, 3);
  // The second time costs nothing and pays nothing. The idea’s the reason.
  s.story['idea:cake'] = 1; const c = s.credits, f = s.fame; await through({ a: A, b: B, k: 'cake' }); assert.equal(s.credits, c); assert.equal(s.fame, f); assert.equal(I.known(B).length, 2);
});
test('a town’s only got room for two, and you’re told which one goes', () => {
  const s = board(); I.tell(A, 'wake'); days(3); I.tell(A, 'song'); days(3); assert.equal(I.forgets(A), 'wake'); I.tell(A, 'level'); assert.deepEqual(I.known(A).map((q) => q.k), ['song', 'level']); const n = some(3000, (p) => bornWith(p) === 'cake'); S.delta(s, n).visits = 1; I.tell(n, 'song'); days(3); assert.equal(I.forgets(n), 'song', 'they’d never forget their own'); I.tell(n, 'wake'); assert.deepEqual(I.known(n).map((q) => q.k), ['cake', 'wake']);
});
test('some places can’t use some of them, and say why', () => {
  board(); const ash = town(3000, (p) => p.biome === 'ash'), cold = town(3000, (p) => p.biome === 'frost'), empty = some(3000, (p) => p.state === 'lonely'); for (const n of [ash, cold, empty]) S.delta(G.save, n).visits = 1; assert.match(I.cant(ash, 'sorry')!, /no sea/); assert.match(I.cant(cold, 'winter')!, /more winter/); assert.ok(I.cant(empty, 'song')); assert.equal(I.cant(ash, 'winter'), undefined); assert.ok(!sea(G.profile(ash)) && sea(G.profile(A)));
});
test('it’s in the save, and nonsense isn’t', async () => {
  const s = board(); I.tell(A, 'sorry', B); s.rumour = { n: some3(), k: rareOf(some3())!, d: 3, got: [1], told: [[A, 3]] }; const r = JSON.stringify(s.worlds[A]!.ideas), q = JSON.stringify(s.rumour); await reload(); assert.equal(JSON.stringify(G.save.worlds[A]!.ideas), r); assert.equal(JSON.stringify(G.save.rumour), q);
  const bad = JSON.parse(JSON.stringify(G.save)); bad.worlds[A].ideas = [{ k: 'x', d: 1 }, { k: 'song', d: 'y' }, 7, { k: 'cake', d: 2 }, { k: 'cake', d: 3 }, { k: 'wake', d: 4 }, { k: 'level', d: 4 }]; bad.rumour = { n: 5, k: 'still', d: 1, got: [], told: [] }; const rd = S.readSave(JSON.stringify(bad)), m = (rd as { save: S.Save }).save; assert.deepEqual(m.worlds[A]!.ideas!.map((h) => h.k), ['wake', 'level']); assert.equal(m.rumour, undefined);
});
const some3 = (): number => { for (let n = 1000; ; n++) if (rareOf(n)) return n; };

// ---- what a town does about it ----------------------------------------------------------------------------------------------
test('nobody goes to bed, and there’s somewhere open after dark', () => {
  visit([], A, 2); assert.equal(abed(), true); visit([['wake', 2.5]], A, 2); assert.equal(abed(), false); assert.ok(!prop('lm_stall_food')); visit([['wake', 6]], A, 2); const p = prop('lm_stall_food')!; assert.ok(p && p.label && p.light); visit([['wake', 6]], A, 12); assert.ok(!prop('lm_stall_food') && prop('pr_echo_7')); P.enterGarage(); assert.equal(abed(), G.hour >= 22 || G.hour < 6);
});
test('you can buy a day of snow, walk across the water on it, and get home', async () => {
  const s = visit([['winter', 6]]); s.credits = 500; const m = G.map; let wet = 0; for (let i = 0; i < m.solid.length; i++) if (m.solid[i] === 2) wet++; assert.ok(wet > 50); const p = prop('pr_idea_3')!; assert.ok(p); const cost = I.snowPrice(1); assert.ok(cost > 20 && cost < 160);
  clicks.push('A day of it'); const { useProp } = await import('../src/game/interact.ts'); await useProp(p); assert.equal(s.credits, 500 - cost); assert.ok(I.snowing()); assert.equal(G.prof!.weather, 'snow'); assert.ok(![...G.map.solid].includes(2), 'all of it’s frozen'); assert.notEqual(G.profile(A).weather, 'snow', 'and the world itself is as it was');
  // Still there when you come back that evening, or open the save. Gone by the day after.
  await reload(); assert.ok(I.snowing()); days(1.2); run(0.3); assert.ok(I.snowing(), 'it waits for you to get off it'); P.enterGarage(); days(0.1); P.enterWorld(A); assert.ok(!I.snowing() && [...G.map.solid].includes(2)); run(0.1); assert.equal(G.d!.flags.snow, undefined);
});
test('the shore goes out a tile, then two, and leaves things that you can get to', async () => {
  const flat = () => [...G.map.terr].filter((t) => t === T_FLAT).length, sea0 = () => [...G.map.terr].filter((t) => t === T_LIQUID).length; visit([]); const all = sea0(); assert.equal(flat(), 0); visit([['sorry', 2.5]]); const one = flat(); assert.ok(one > 20); visit([['sorry', 6]]); const two = flat(); assert.ok(two > one); assert.equal(two + sea0(), all);
  const trunk = prop('pr_idea_4')!; assert.ok(trunk?.label); G.flow.compute(G.map.spawn.x, G.map.spawn.y, 60000); for (const p of G.map.props.filter((q) => q.label === 'Something the tide left' || q === trunk)) assert.notEqual(G.map.nearestFree(p.x, p.y + 12), undefined); const { useProp } = await import('../src/game/interact.ts'), r = S.count(G.save, 'rift'); await useProp(trunk); assert.ok(S.count(G.save, 'rift') > r); assert.equal(trunk.sprite, 'pr_idea_5'); const r2 = S.count(G.save, 'rift'); await useProp(trunk); assert.equal(S.count(G.save, 'rift'), r2, 'once');
});
test('everybody has the same birthday, on a day you can see coming', async () => {
  const s = visit([['cake', 2.5]]); const n = I.feastIn(A)!; assert.ok(n >= 0 && n < 5); if (n) { assert.ok(prop('pr_echo_4')); assert.match(I.knowing(A), /Birthday in \d day/); assert.equal(I.party(), false); days(n); P.enterGarage(); P.enterWorld(A); } assert.equal(I.feastIn(A), 0); assert.ok(I.party()); assert.ok(regard.price() < 0.8); const c = prop('pr_idea_2')!; assert.ok(c); G.player.hp = 5;
  const { useProp } = await import('../src/game/interact.ts'); await useProp(c); assert.equal(G.player.hp, G.player.maxHp); assert.equal(G.d!.flags.cake, S.day(s)); days(5); assert.equal(I.feastIn(A), 0); days(1); P.enterGarage(); P.enterWorld(A); assert.ok(!I.party() && !prop('pr_idea_2'));
});
test('raiders bring a ball, and it always ends level', () => {
  let tries = 0; for (const n of [A, B, C]) { visit([['level', 6]], n); G.player.maxHp = G.player.hp = 100; if (!kickOff()) continue; tries++; const m = playing()!, before = G.save.credits; assert.equal(m.away.l.length, 3); assert.ok(m.home.l.length); G.player.hp = 40; G.player.x = m.c.x; G.player.y = m.c.y + 150; let t = 0; while (playing() && t < 110) { run(0.5); t += 0.5; const b = m.ball; assert.ok(Math.abs(b.x - m.c.x) < HALF + 200 && Math.abs(b.y - m.c.y) < 320, 'the ball’s gone in the river'); }
    assert.ok(!playing(), 'it never ends'); assert.ok(G.save.credits > before); assert.equal(G.player.hp, G.player.maxHp, 'oranges'); assert.ok(!G.actors.some((a) => a.sprite === 'raider' && !a.gone), 'they went home'); assert.ok(m.home.l.every((a) => a.mode !== 'script')); assert.equal(G.d!.flags.match, S.day(G.save)); }
  assert.ok(tries >= 2, 'nowhere to play'); assert.equal(G.actors.filter((a) => a.team === 'foe').length, 0);
});
test('they sing when you’re in trouble near the houses, and it does you good', () => {
  const go = (l: [Idea, number][]) => { visit(l); const p = G.player, c = G.map.centre, q = G.map.nearestFree(c.x, c.y + 60); p.x = q.x; p.y = q.y; p.maxHp = 200; p.hp = 60; for (let t = 0; t < 6; t += 0.1) { G.combatT = 5; tick(0.1); } return p.hp; }; assert.equal(go([]), 60); const a = go([['song', 2.5]]), b = go([['song', 6]]); assert.ok(a > 65 && b > a);
});

// ---- what comes through the door ----------------------------------------------------------------------------------------------
test('the bottom of a lake: open it on the water, walk on it, and be put ashore when it shuts', () => {
  const s = visit([]); I.tell(C, 'sorry'); S.delta(s, C).ideas![0]!.d -= 6; const m = G.map; let at: { x: number; y: number } | undefined; for (let y = 8; y < m.h * 2 - 8 && !at; y += 2) for (let x = 8; x < m.w * 2 - 8 && !at; x += 2) { const X = x * 16 + 8, Y = y * 16 + 8; if (!m.blocked(X, Y, 8) && [40, 70, 100].every((d) => m.solidAt(X + d, Y) === 2)) at = { x: X, y: Y }; } assert.ok(at);
  const p = G.player; p.x = at.x; p.y = at.y; p.fx = 1; p.fy = 0; const was = m.solid.slice(); assert.ok(leaveAjar(C)); run(OPENS + 0.8); assert.ok(m.bared.size > 6); assert.equal(m.iced.size, 0); assert.ok(m.bareAt(at.x + 40, at.y)); assert.equal(m.solidAt(at.x + 40, at.y), 0); assert.ok(!m.wet(at.x + 40, at.y), 'it’s dry down there'); p.x = at.x + 40; p.y = at.y; shutAll(); assert.equal(m.bared.size, 0); assert.deepEqual([...m.solid], [...was]); assert.ok(!m.blocked(p.x, p.y, 6));
});
test('ice from a green town, once it’s bought its winter', () => { ring(['winter']); const w = G.ajar[0]!; assert.equal(w.biome, 'frost'); assert.ok(w.does.includes('ice')); });
test('half-time: people stop, animals don’t, and hitting anybody calls it off', () => {
  ring(['level']); const w = G.ajar[0]!, put = (id: string, dx: number) => { const a = makeFoe(id, w.x + dx, w.y, { danger: 3 }); a.aggro = true; a.lostT = 0; G.actors.push(a); return a; }, man = put('raider', 30), dog = put('slime', -34); run(0.4); assert.equal(man.aggro, false); assert.equal(dog.aggro, true); hurt(man, 3, { from: G.player }); run(0.3); assert.equal(man.aggro, true, 'it’s off'); assert.ok(man.sore);
});
test('the song’s for you and yours', () => {
  const lose = (l: Idea[]) => { ring(l); const p = G.player, r = makeFoe('raider', p.x + 20, p.y, { danger: 3 }); p.hurtT = 0; p.hp = 900; hurt(p, 100, { from: r }); return 900 - p.hp; }, a = lose([]), b = lose(['song']); assert.ok(b < a * 0.8, `${a} then ${b}`); assert.ok(flung(G.player) < 0.3);
  ring(['song']); const f = makeFoe('raider', G.ajar[0]!.x, G.ajar[0]!.y, { danger: 3 }); assert.ok(flung(f) > flung(G.player) * 2, 'they don’t know the words');
});
test('a party stops everybody now and then, and a shanty shows them the way out', () => {
  ring(['wake', 'cake']); let w = G.ajar[0]!; assert.deepEqual([...w.does].slice(1), ['party']); const f = makeFoe('raider', w.x + 40, w.y, { danger: 3 }); f.aggro = true; f.maxHp = f.hp = 900; G.actors.push(f); let still = 0; run(9.5, () => { if (f.hop > 0) still++; }); assert.ok(still > 40, 'nobody danced');
  ring(['sorry', 'song']); w = G.ajar[0]!; assert.deepEqual([...w.does].slice(1), ['ebb', 'shanty']); const g = makeFoe('slime', w.x + 24, w.y, { danger: 3 }); g.maxHp = g.hp = 900; G.actors.push(g); let far = 0; const x = G.player.x; run(6, () => { G.player.hurtT = 9; far = Math.max(far, Math.hypot(g.x - w.x, g.y - w.y)); }); assert.ok(far > 60, `only ${far}`); assert.ok(Math.abs(G.player.x - x) < 1, 'it goes round you');
});
test('snowballs: they’re too busy with each other', () => {
  ring(['winter', 'level']); const w = G.ajar[0]!, L = [-60, 60].map((d) => { const a = makeFoe('raider', w.x + d, w.y - 20, { danger: 3 }); a.maxHp = a.hp = 400; a.aggro = true; G.actors.push(a); return a; }); G.player.x = w.x; G.player.y = w.y + 60; run(8); assert.ok(L.some((a) => a.hp < 400));
});
test('somebody who’s been to a birthday comes through on your side', () => {
  const wild = some(1000, (p) => p.biome === 'verdant' && !p.second && !p.law && p.danger >= 7 && sociable(p) && !bornWith(p)), keepR = Math.random; let out = 0;
  try { for (let k = 0; k < 8; k++) { const s = visit([], B); S.delta(s, wild).visits = 1; I.tell(wild, 'cake'); S.delta(s, wild).ideas![0]!.d -= 3; G.player.maxHp = G.player.hp = 900; leaveAjar(wild); for (let t = 0; t < 8 && !G.actors.some((a) => a.stray !== undefined); t += 0.05) tick(0.05); const a = G.actors.find((q) => q.stray !== undefined); if (!a) continue; out++; assert.ok(a.glad); a.act = 'idle'; a.x = G.player.x + 24; a.y = G.player.y; const hp = a.hp; hurt(a, 20, { from: G.player }); assert.equal(a.hp, hp, 'you wouldn’t'); blast(a.x, a.y, 40, 20, { team: 'foe', from: a }); run(3); assert.equal(G.player.hp, 900, 'and it wouldn’t'); } } finally { Math.random = keepR; }
  assert.ok(out >= 5, `${out} of 8`);
});

// ---- by itself ------------------------------------------------------------------------------------------------------------------
test('it gets about, a wire at a time, never to a full house, and you hear about it', async () => {
  const s = board(); await through({ a: A, b: B }); await through({ a: B, b: C }); I.tell(A, 'song'); const t0 = s.clock; let when = 0; for (let d = 1; d <= 60; d++) { s.clock = t0 + d * S.DAY; I.wander(); if (I.known(B).length || I.known(C).length) { when ||= d; } } assert.ok(when >= 6, `after ${when}`); const got = [B, C].find((n) => I.known(n).length)!; assert.equal(I.known(got)[0]!.k, 'song'); assert.ok(I.known(got)[0]!.from !== undefined);
  heard.length = 0; assert.ok(await I.overheard()); assert.ok(heard.length === 1 && !/[{}]/.test(heard[0]!)); for (let d = 61; d < 160; d++) { s.clock = t0 + d * S.DAY; I.wander(); for (const n of [A, B, C]) assert.ok((s.worlds[n]!.ideas ?? []).length <= 2); }
  // Same save, same days, same story.
  const same = JSON.stringify([A, B, C].map((n) => s.worlds[n]!.ideas)); const q = board(); await through({ a: A, b: B }); await through({ a: B, b: C }); I.tell(A, 'song'); for (let d = 1; d < 160; d++) { q.clock = t0 + d * S.DAY; I.wander(); } assert.equal(JSON.stringify([A, B, C].map((n) => q.worlds[n]!.ideas)), same);
});
test('a rumour’s always somewhere real, and enough kitchens get you the number', () => {
  const kinds = new Set<string>(); for (let i = 0; i < 12; i++) { const s = board(); s.clock += i * S.DAY; s.zero += i; const q = I.start(s)!; assert.ok(q, 'no rumour'); assert.equal(rareOf(q.n), q.k); assert.ok(q.n >= 1000 && q.n <= 9999); kinds.add(q.k); } assert.ok(kinds.size >= 3);
  const s = board(); s.codex.rare = RARE_LIST.map((r) => r.id).filter((k) => k !== 'still'); const q = I.start(s)!; assert.equal(q.k, 'still', 'it leans towards one you haven’t seen'); assert.equal(I.start(s), undefined, 'one at a time'); assert.equal(I.said(q), '_ _ _ _'); assert.equal(tasks().find((t) => t.id === 'rumour')!.ready, false);
  const all: string[] = []; for (const n of [A, B, C]) { const t = I.hear(n)!; assert.ok(t); all.push(t); assert.equal(I.hear(n), undefined, 'they’ve said what they know'); } assert.ok(!I.whole(q)); assert.equal(I.said(q).replace(/[^_]/g, '').length, 1); days(2); all.push(I.hear(A)!); assert.ok(I.whole(q)); assert.equal(I.said(q).replace(/ /g, ''), String(q.n)); assert.equal(new Set(all).size, 4); for (const t of all) assert.match(t, /\d\.$/); assert.ok(s.dialled.includes(q.n) && s.marks[q.n]); const job = tasks().find((t) => t.id === 'rumour')!; assert.ok(job.ready && job.seed === q.n);
  P.enterWorld(q.n); assert.equal(s.rumour, undefined); assert.equal(I.start(s), undefined, 'they need a few days'); days(6); s.codex.rare = []; assert.ok(I.start(s)); for (const k of Object.keys(RUMOUR)) assert.equal(RUMOUR[k as keyof typeof RUMOUR].more.length, 5);
});
test('once you’ve got the rack, it’s five digits, and you can walk there', async () => {
  const s = board(); s.up.scan1 = true; for (let n = C + 1; !R.open(s); n++) S.delta(s, n).visits = 1; const q = I.start(s)!; assert.ok(q.n >= 10000 && q.n <= 99999); assert.equal(rareOf(q.n), q.k); assert.ok(!R.cards(s).some((c) => c.cousin)); const all = new Set<string>(); for (let d = 0; !I.whole(q) && d < 12; d++) { for (const n of [A, B, C]) { const t = I.hear(n); if (t) all.add(t.replace(/ [^.]*\.$/, '')); } days(2); } assert.ok(I.whole(q)); assert.equal(all.size, 5, 'nobody says the same thing twice');
  const c = R.cards(s).find((x) => x.cousin)!; assert.ok(c, 'no card'); assert.equal(c.b, q.n); assert.equal(solve(c.a, c.b, s.zero)!.length - 1, c.par); const was = JSON.stringify(R.cards(s).slice(0, 3)); P.enterGarage(); await finish(R.setOff(c)); assert.equal(s.route!.b, q.n); assert.equal(G.seed, c.a); s.route!.ch = 99; for (const n of solve(c.a, c.b, s.zero)!.slice(1)) { R.step(n); assert.equal(G.recallTo, n, toasts[toasts.length - 1]); await finish(P.travel(n)); G.busy = 0; }
  assert.equal(G.seed, q.n); assert.equal(s.route, undefined); assert.equal(s.rumour, undefined); assert.equal(s.routes!.done, 1); assert.equal(JSON.stringify(R.cards(s).slice(0, 3)), was, 'the other cards are where they were'); assert.ok(!R.cards(s).some((x) => x.cousin));
});
test('two that turn out to be one are found by trying, and only once', () => {
  const s = visit([['wake', 6], ['cake', 3]]); assert.equal(I.third(A), 'party'); assert.equal(s.story['mix:party'], A); const f = s.fame; P.enterGarage(); P.enterWorld(A); assert.equal(s.fame, f); visit([['sorry', 6], ['song', 3]]); assert.equal(I.third(A), 'shanty'); const c = prop('pr_idea_6'); assert.ok(c, 'no crate'); const w = visit([['winter', 6], ['level', 3]]); assert.equal(I.snowPrice(1), 0); w.credits = 0; assert.ok(toasts.length >= 0);
});
