// Saves must never be lost, mixed up between slots, or taken for something they are not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, clicks, disk, fillDisk, finish, fullBag, fullShelves, reload, stand, start, tick } from './help/play.ts';
import { store } from '../src/engine/storage.ts';
import { useItem } from '../src/game/combat.ts';
import { endSession } from '../src/game/session.ts';

test('A1 · a write that fails says so and leaves the older save readable', () => {
  const s = start(P.GARAGE); s.credits = 17; assert.equal(G.persist(), true); assert.equal(G.unsaved, false);
  const at = disk.get('mvx.at0');
  s.credits = 917; fillDisk(true);
  try { assert.equal(G.persist(), false); assert.equal(G.unsaved, true); assert.equal(G.loadSlot(0)!.credits, 17); assert.equal(disk.get('mvx.at0'), at, 'the "last played" mark must not move'); } finally { fillDisk(false); }
  assert.equal(G.persist(), true); assert.equal(G.unsaved, false); assert.equal(G.loadSlot(0)!.credits, 917);
});
test('A1 · a page that may not store files says it only keeps this visit', () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')!;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
  try { assert.equal(store.lasting(), false); assert.equal(store.write('x', '1'), true); assert.equal(store.read('x'), '1'); assert.equal(store.remove('x'), true); assert.equal(store.read('x'), null); } finally { Object.defineProperty(globalThis, 'localStorage', was); }
  assert.equal(store.lasting(), true);
});
test('A1 · the phone and the desktop say no when they mean no', () => {
  const w = globalThis as { window?: unknown }, files = new Map<string, string>([['save0', '']]);
  try {
    w.window = { MVXNative: { read: (k: string) => files.get(k) ?? '', has: (k: string) => files.has(k), write: () => false, remove: () => false } };
    assert.equal(store.write('save1', 'x'), false); assert.deepEqual(store.look('save0'), { state: 'unreadable' }); assert.deepEqual(store.look('save1'), { state: 'empty' }); assert.equal(store.remove('save0'), false, 'the file is still there');
    w.window = { mvxDesktop: { read: () => null, has: (k: string) => k === 'save2', write: () => null, remove: () => {} } };
    assert.equal(store.write('save1', 'x'), false); assert.deepEqual(store.look('save2'), { state: 'unreadable' }); assert.deepEqual(store.look('save1'), { state: 'empty' });
  } finally { delete w.window; }
});
test('A2 · empty, damaged, newer and good saves are told apart', () => {
  disk.clear();
  const s = S.newSave(1, 'Ann', 'hero', 5), put = (t: string) => { disk.set('mvx.save1', t); return G.slot(1).state; }, without = (k: string) => { const o = JSON.parse(S.encode(s)); delete o[k]; return JSON.stringify(o); };
  assert.equal(G.slot(1).state, 'empty'); assert.equal(put(S.encode(s)), 'ok'); assert.equal(put(S.encode(s).slice(0, 200)), 'corrupt'); assert.equal(put('{"v":1,"bag":[],"worlds":{}}'), 'corrupt'); assert.equal(put('{"v":2}'), 'newer'); assert.equal(put('null'), 'corrupt');
  for (const k of ['where', 'story', 'zero', 'digits', 'bag', 'worlds', 'act', 'clock']) assert.equal(put(without(k)), 'corrupt', k);
  assert.equal(put(S.encode({ ...s, where: { kind: 'moon' as never, seed: 0 } })), 'corrupt');
});
test('A2 · small damage is mended without taking anything else', () => {
  const s = S.newSave(0, 'Ann', 'hero', 5); S.give(s, 'screws', 7); s.bag[4] = { id: 'warpcore', n: 2 }; s.bag[5] = { id: 'herb', n: -3 }; s.credits = null as never; s.hp = null as never; s.quick = 'medgel'; s.hands = ['ghostblade', null, null];
  const m = S.mem(S.delta(s, 42), 'p0'); m.card = '{oops'; m.moved = '{oops'; m.rel = 40;
  const t = S.decode(S.encode(s), 2)!;
  assert.equal(t.slot, 2, 'a save belongs to the slot it was read from'); assert.equal(S.count(t, 'screws'), 7); assert.equal(t.bag[4], null); assert.deepEqual(t.unknown, [{ id: 'warpcore', n: 2 }]); assert.equal(t.bag[5], null); assert.equal(t.credits, 0); assert.ok(t.hp >= 1); assert.equal(t.quick, null); assert.equal(t.hands[0], null);
  assert.deepEqual([t.worlds[42]!.people.p0!.card, t.worlds[42]!.people.p0!.moved, t.worlds[42]!.people.p0!.rel], [undefined, undefined, 40]);
  assert.deepEqual(S.decode(S.encode(t), 2), t, 'a second load changes nothing');
});
test('A2 · a good copy is kept and can be put back; the damaged text is kept too', () => {
  disk.clear(); const s = start(P.GARAGE, 1); s.credits = 55; G.persist(); G.backUp(1);
  disk.set('mvx.save1', '{"v":1,"na'); const q = G.slot(1); assert.equal(q.state, 'corrupt'); assert.equal(q.backup?.credits, 55);
  assert.equal(G.restore(1), true); assert.equal(G.loadSlot(1)!.credits, 55); assert.equal(disk.get('mvx.bad1'), '{"v":1,"na');
  disk.set('mvx.save1', '{"v":7}'); assert.equal(G.restore(1), false, 'a save from a newer version is never "repaired"'); assert.equal(disk.get('mvx.save1'), '{"v":7}');
});
const besiege = (o: { cork?: boolean } = {}) => {
  const s = start(404); s.act = 6; s.story.relight = 1; if (o.cork !== undefined) s.worn = ['cork']; stand(G.map.centre); S.give(s, 'anchor', 1);
  const r = Math.random; Math.random = () => (o.cork ? 0.01 : 0.99); try { assert.ok(useItem('anchor')); } finally { Math.random = r; }
  return s;
};
test('A3 · nothing from one save reaches the next', () => {
  const s = besiege(); G.cds.special = 6; G.cds.item = 0.5; G.buffs.stim = 5; G.hitstop = 1; G.slow = 2; G.recallT = 1; let late = 0; G.waits.push({ t: 1, ok: () => late++ });
  for (const go of [() => P.enterGarage(), () => P.enterCitadel(), () => P.enterWorld(42), () => P.enterWorld(404)]) {
    endSession(); assert.equal(S.countAll(s, 'anchor'), 0, 'the save on file already remembers the kit');
    G.save = S.newSave(1, 'Other', 'hero', 6789); go(); tick();
    assert.deepEqual([G.cds.special, G.cds.item, G.buffs.stim, G.hitstop, G.slow, G.recallT, G.waits.length, late, S.countAll(G.save, 'anchor'), G.meter], [0, 0, 0, 0, 0, -1, 0, 0, 0, null]);
  }
});
test('A3 · a siege never pays a save that did not plant it, even without a clean end', () => {
  besiege(); G.save = S.newSave(1, 'Other', 'hero', 6789); P.enterGarage(); tick(); assert.equal(S.countAll(G.save, 'anchor'), 0);
});
test('D1 · quitting in the middle of a defence gives the kit back once', async () => {
  for (const at of ['full', 'room'] as const) {
    besiege(); if (at === 'full') { fullBag(G.save); fullShelves(G.save); }
    for (let i = 0; i < 3; i++) { const s = await reload(); tick(); assert.equal(S.countAll(s, 'anchor') + S.owed(s, 'anchor'), 1, `${at} load ${i}`); assert.ok(!G.d!.flags.siege && !G.d!.flags.norecall); }
  }
});
test('D1 · the same file loaded twice gives the same bag', () => { const t = S.encode(besiege()); for (let i = 0; i < 2; i++) assert.equal(S.countAll(S.decode(t)!, 'anchor'), 1); });
test('D1 · a defence left pending by the old version is made good once', () => {
  const s = start(404); S.delta(s, 404).flags.siege = 1; S.delta(s, 404).flags.norecall = 1; S.delta(s, s.zero).flags.norecall = 1;
  const t = S.decode(S.encode(s))!; assert.equal(S.countAll(t, 'anchor'), 1); assert.ok(!t.worlds[404]!.flags.siege && !t.worlds[404]!.flags.norecall); assert.equal(t.worlds[t.zero]!.flags.norecall, 1, 'only the lock the defence put on');
  assert.equal(S.countAll(S.decode(S.encode(t))!, 'anchor'), 1);
});
test('D2 · the Cork never makes a second kit', async () => {
  for (const cork of [true, false]) {
    let s = besiege({ cork }); assert.equal(S.count(s, 'anchor'), 0, 'planted means spent'); G.dead = true; tick(); G.dead = false; tick(); assert.equal(S.countAll(s, 'anchor'), 1, 'falling');
    s = besiege({ cork }); s = await reload(); assert.equal(S.countAll(s, 'anchor'), 1, 'reloading');
    s = besiege({ cork }); endSession(); G.save = S.decode(S.encode(s))!; P.enterGarage(); tick(); assert.equal(S.countAll(G.save, 'anchor'), 1, 'going back to the title');
  }
});
void clicks; void finish;
