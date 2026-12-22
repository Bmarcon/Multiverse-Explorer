// Side work: every task can be finished, and only by finishing it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, reload, start, talk } from './help/play.ts';
import { accept, bounties, closeFor, huntable, offer, quarry, swapBounty, takeBounty, checkClears, complete } from '../src/game/quests.ts';
import { makeFoe } from '../src/game/foes.ts';
import { kill } from '../src/game/combat.ts';
import type { SpawnGroup } from '../src/world/map.ts';

const holds = (poi: { x: number; y: number }) => G.map.groups.filter((g) => g.tag === 'camp' && Math.hypot(g.x - poi.x, g.y - poi.y) < 320);
const beat = (g: SpawnGroup) => { const l = Array.from({ length: g.n }, () => makeFoe(g.enemy, g.x, g.y, { group: g.i, tag: g.tag, elite: g.elite })); for (const a of l) kill(a, G.player); };
const take = (kind: string, from = 1) => { for (let seed = from; ; seed++) { if (G.profile(seed).authored) continue; P.enterWorld(seed); const p = G.people.find((q) => q.quest?.kind === kind); if (p) { G.save.worlds = { [seed]: G.save.worlds[seed]! }; return { seed, p }; } } };
const Q = (o: Partial<S.Quest>): S.Quest => ({ id: 'x', seed: 42, who: 'p0', whoName: 'A', kind: 'courier', title: 'T', text: '', goal: '', need: 1, have: 0, state: 'active', reward: { credits: 0, items: [], rel: 0, fame: 0 }, ...o });

test('F1 · only the right camp counts, and all of it', async () => {
  let s = start(13); const p2 = G.people.find((p) => p.id === 'p2')!; accept(offer(p2)!.q); const q = s.quests[0]!, poi = G.map.pois.find((p) => p.tag === q.poi)!, mine = holds(poi), other = G.map.groups.find((g) => g.tag === 'camp' && !mine.includes(g))!;
  beat(other); assert.equal(q.state, 'active', 'another camp'); assert.equal(G.d!.cleared[other.i], -1);
  for (const [i, g] of mine.entries()) { if (i === mine.length - 1) { const one = makeFoe(g.enemy, g.x, g.y, { group: g.i, tag: g.tag }), two = makeFoe(g.enemy, g.x, g.y, { group: g.i, tag: g.tag }); kill(one, G.player); assert.equal(s.quests[0]!.state, 'active'); kill(two, G.player); } else { beat(g); assert.equal(s.quests[0]!.state, 'active', 'part of it'); s = await reload(); } }
  assert.equal(s.quests[0]!.state, 'ready');
});
test('F1 · a camp that was beaten first counts at once, even asked for indoors', () => {
  start(13); const poi = G.map.pois.find((p) => p.tag === G.people.find((q) => q.id === 'p2')!.quest!.poi)!; holds(poi).forEach(beat); P.enterRoom(G.map.buildings[0]!); accept(offer(G.people.find((p) => p.id === 'p2')!)!.q); assert.equal(G.save.quests[0]!.state, 'ready');
});
test('F2 · asked indoors or out, it is the same task and it is there when you leave', async () => {
  const s = start(42), { seed, p } = take('find'); const outside = offer(p)!; P.enterRoom(G.map.buildings[0]!); const inside = offer(p)!; assert.deepEqual(inside, outside); assert.doesNotMatch(inside.q.goal, /the $/);
  accept(inside.q); assert.equal(G.map.byTag.get('find:' + p.id), undefined); P.leaveRoom(); assert.ok(G.map.byTag.get('find:' + p.id)); const n = G.map.props.length; P.enterRoom(G.map.buildings[0]!); P.leaveRoom(); assert.equal(G.map.props.length, n);
  const q = s.quests[0]!, goal = q.goal; q.goal = goal.replace(/the .*$/, 'the '); q.text = q.text.replace(/the (\w+ ?)+/, 'the '); const t = await reload(); assert.equal(t.quests[0]!.goal, goal); void seed;
});
test('F3 · one closed delivery never takes another one’s letter', async () => {
  for (const [kind, item] of [['courier', 'letter'], ['deliver', 'parcel']] as const) {
    let s = start(42); s.quests.push(Q({ id: '42:p0', kind, state: 'ready', to: 'p2' }), Q({ id: '42:p1', who: 'p1', kind, to: 'p3', toSeed: 7 })); S.give(s, item, 1); closeFor({ seed: 42, id: 'p0' }); assert.equal(s.quests[0]!.state, 'failed'); assert.equal(S.countAll(s, item), 1);
    closeFor({ seed: 42, id: 'p1' }); assert.equal(S.countAll(s, item), 0); s.quests[1]!.state = 'active'; s = await reload(); assert.equal(S.countAll(s, item), 1, 'found again'); s = await reload(); assert.equal(S.countAll(s, item), 1);
    if (kind === 'deliver') { closeFor({ seed: 42, id: 'p3' }); assert.equal(s.quests[1]!.state, 'failed'); assert.equal(S.countAll(s, item), 0); }
  }
});
test('F3 · a letter for a town where nobody is left is closed, and one for a town that moved away is not', async () => {
  const s = start(42); s.quests.push(Q({ id: '42:p0', toSeed: 7 })); S.give(s, 'letter', 1); P.enterWorld(7); const l = G.people; for (const p of l.slice(1)) S.mem(G.d!, p.id).dead = true; closeFor({ seed: 7, id: l[1]!.id }); assert.equal(s.quests[0]!.state, 'active');
  S.mem(G.d!, l[0]!.id).dead = true; closeFor({ seed: 7, id: l[0]!.id }); assert.equal(s.quests[0]!.state, 'failed'); assert.equal(S.countAll(s, 'letter'), 0);
});
test('F4 · the board never sells a quarry that is already gone', () => {
  const s = start(P.GARAGE); s.fame = 0; const l = bounties(), b = l[2]!; assert.ok(l.every(huntable)); const same = JSON.stringify(l);
  assert.equal(JSON.stringify(bounties()), same); const first = JSON.stringify(l[0]);
  P.enterWorld(b.toSeed!); for (const g of G.map.groups) if (g.enemy === b.enemy) G.d!.cleared[g.i] = -1; assert.equal(takeBounty(b), false, 'gone while the board was open');
  const again = bounties(); assert.notEqual(again[2]!.toSeed, b.toSeed); assert.ok(huntable(again[2]!)); assert.equal(JSON.stringify(again[0]), first); s.bounty = undefined; assert.equal(JSON.stringify(bounties()[2]), JSON.stringify(again[2])); assert.equal(takeBounty(again[2]!), true); assert.equal(takeBounty(again[2]!), false);
});
test('F4 · one that was accepted and cannot be done is swapped for free', () => {
  const s = start(P.GARAGE), b = bounties()[2]!; takeBounty(b); s.marks[5] = 'mine'; const q = s.quests[0]!; assert.equal(swapBounty(q), undefined, 'not while it can be done'); assert.equal(s.quests.length, 1);
  P.enterWorld(b.toSeed!); for (const g of G.map.groups) if (g.enemy === b.enemy) G.d!.cleared[g.i] = -1; const c = s.credits, f = s.fame, n = swapBounty(q)!; assert.ok(huntable(n)); assert.equal(s.quests.length, 1); assert.equal(s.marks[b.toSeed!], undefined); assert.equal(s.marks[5], 'mine'); assert.deepEqual([s.credits, s.fame], [c, f]); assert.ok(s.marks[n.toSeed!]);
});
test('F4 · the board says when a small herd will be back', () => {
  const s = start(P.GARAGE), b = bounties()[0]!; P.enterWorld(b.toSeed!); const g = G.map.groups.filter((x) => x.enemy === b.enemy); for (const x of g) G.d!.cleared[x.i] = 2; const k = quarry(b); assert.deepEqual([k.now, k.day], [0, 2]); assert.ok(k.ever > 0); s.clock += 2 * 24 * 60; assert.ok(quarry(b).now > 0);
});
void talk; void checkClears; void complete;
