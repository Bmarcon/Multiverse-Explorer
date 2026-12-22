// Nothing you made, paid for or were given may vanish, and nothing may appear twice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, STORY, finish, fullBag, fullShelves, reload, start, talk, tick, toasts } from './help/play.ts';
import { RECIPES } from '../src/content/items.ts';
import { complete } from '../src/game/quests.ts';
import { updatePickups, findTarget } from '../src/game/interact.ts';
import { quietSeed, canRing } from '../src/game/relight.ts';

const medgel = RECIPES.find((r) => r.out === 'medgel')!, stock = (s: S.Save) => JSON.stringify([s.bag, s.locker, s.quick, s.story]);
void STORY;
test('C1 · crafting is all or nothing, and counts the slots it frees', () => {
  const s = start(P.GARAGE); fullBag(s); fullShelves(s); s.bag[0] = { id: 'cloth', n: 5 }; s.bag[1] = { id: 'herb', n: 5 };
  const was = stock(s); assert.deepEqual(S.craft(s, medgel, 1), { err: 'Make room first' }); assert.equal(stock(s), was);
  s.bag[0]!.n = 1; assert.deepEqual(S.craft(s, medgel, 1), { bag: 2, shelves: 0 }); assert.equal(S.count(s, 'medgel'), 2, 'the cloth slot was free by then'); assert.equal(S.count(s, 'cloth'), 0);
  assert.deepEqual(S.craft(s, medgel, 1), { err: 'Parts missing' });
});
test('C1 · five at once either all fit or none do, and part stacks are used first', () => {
  const s = start(P.GARAGE); fullBag(s); fullShelves(s); s.bag[0] = { id: 'cloth', n: 9 }; s.bag[1] = { id: 'herb', n: 20 }; const max = 10; s.bag[2] = { id: 'medgel', n: max - 4 };
  s.bag[2]!.n = 1; const room = (() => { let k = 0; const t = S.decode(S.encode(s))!; while (S.give(t, 'medgel', 1) === 0) k++; return k; })();
  s.bag[2]!.n += room - 6; const was = stock(s); assert.deepEqual(S.craft(s, medgel, 5), { err: 'Make room first' }); assert.equal(stock(s), was);
  assert.deepEqual(S.craft(s, medgel, 3), { bag: 6, shelves: 0 }); s.locker.pop(); assert.deepEqual(S.craft(s, medgel, 2), { bag: 0, shelves: 4 }); assert.equal(S.count(s, 'cloth'), 4); assert.equal(S.count(s, 'herb'), 10);
});
test('C2 · Bram’s crystals reach you with a full bag, wherever you go next', async () => {
  for (const shelves of [false, true]) {
    let s = start(3); Object.assign(s.story, { ilse: 1 }); s.credits = 100; fullBag(s); if (shelves) fullShelves(s);
    P.enterRoom(G.map.buildings[G.people.find((p) => p.id === 'bram')!.home]!); const bram = G.person('bram') ?? (await import('../src/game/folk.ts')).makeFolk(G.people.find((p) => p.id === 'bram')!, 150, 150);
    await talk(bram, 'Will you spare', 'Buy all three'); P.leaveRoom(); s = await reload(); assert.equal(s.credits, 40); assert.equal(S.countAll(s, 'ember') + S.owed(s, 'ember'), 3);
    P.enterGarage(); if (shelves) { tick(2); assert.equal(S.countAll(s, 'ember'), 0); s.locker.pop(); } tick(2); tick(2); assert.equal(S.countAll(s, 'ember'), 3); assert.equal(S.owed(s, 'ember'), 0); tick(2); assert.equal(S.countAll(s, 'ember'), 3);
  }
});
test('C2 · a quest reward with a full bag goes to the shelves, and says so', () => {
  const s = start(42); fullBag(s); const q = { id: 'x:1', seed: 42, who: 'p0', whoName: 'A', kind: 'fetch', title: '', text: '', goal: '', need: 1, have: 1, state: 'ready', reward: { credits: 0, items: [{ id: 'alloy', n: 3 }], rel: 0, fame: 0 } } as unknown as S.Quest; s.quests.push(q);
  toasts.length = 0; complete(q); assert.equal(S.countAll(s, 'alloy'), 3); assert.ok(toasts.some((t) => /shelves/.test(t)), toasts.join()); assert.equal(G.pickups.length, 0);
});
test('C2 · things on the floor come out of the door with you', () => {
  const s = start(42); G.drop('screws', 4, G.player.x + 200, G.player.y); fullBag(s); P.enterRoom(G.map.buildings[0]!); G.drop('alloy', 3, 150, 150); P.leaveRoom();
  assert.deepEqual(G.pickups.map((k) => k.id + k.n).sort(), ['alloy3', 'screws4']);
});
test('C3 · the quick slot only holds what is in the bag', async () => {
  let s = start(42); fullBag(s); const left = S.give(s, 'medgel', 2); S.stash(s, 'medgel', left); assert.equal(s.quick, null);
  s.bag[0] = null; S.give(s, 'medgel', 1); assert.equal(s.quick, 'medgel'); s.bag[0] = null; S.fixQuick(s); assert.equal(s.quick, null);
  s.quick = 'stim'; s = await reload(); assert.equal(s.quick, null);
});
test('C4 · what you put down stays down until you walk away and come back', () => {
  for (const magnet of [false, true]) {
    const s = start(42); if (magnet) s.worn = ['magnet']; S.give(s, 'scrap', 2); G.discard(s.bag.findIndex((b) => b?.id === 'scrap')); assert.equal(S.count(s, 'scrap'), 0);
    for (let i = 0; i < 300; i++) updatePickups(0.016); assert.equal(S.count(s, 'scrap'), 0, 'came straight back');
    const k = G.pickups[0]!; findTarget(); if (G.target?.run && !G.target.actor) { /* can be taken back by hand */ }
    const at = { x: G.player.x, y: G.player.y }; G.player.x += 600; updatePickups(0.016); Object.assign(G.player, at); for (let i = 0; i < 300; i++) updatePickups(0.016); assert.equal(S.count(s, 'scrap'), 2); assert.equal(G.pickups.includes(k), false);
  }
});
test('C4 · it can be taken back by hand', () => {
  const s = start(404); S.give(s, 'scrap', 2); G.actors = [G.player]; G.map.props = []; G.discard(s.bag.findIndex((b) => b?.id === 'scrap')); for (let i = 0; i < 60; i++) updatePickups(0.016); findTarget(); assert.match(G.target!.label, /Pick up/); G.target!.run!(); assert.equal(S.count(s, 'scrap'), 2); updatePickups(0.016); assert.equal(G.pickups.length, 0);
});
test('D3 · a hundred answered lines, never the same number twice', () => {
  const s = start(P.GARAGE); s.story.relight = 1; const seen = new Set<number>();
  for (let i = 0; i < 100; i++) { const n = quietSeed(); assert.ok(n > 0 && canRing(n) && !seen.has(n), `${i}: ${n}`); assert.equal(quietSeed(), n); seen.add(n); s.lit.push(n); }
});
void finish;
