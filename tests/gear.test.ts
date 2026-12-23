// Weapons side by side, a tidy bag, and what is written about each creature.
import test from 'node:test';
import assert from 'node:assert/strict';
import { P, S, start } from './help/play.ts';
import { figures, held, signed, sortBag, sortShelves, versus } from '../src/game/gear.ts';
import { DEALS, LEARN, LOOKS, page, shrugs } from '../src/content/bestiary.ts';
import { ENEMIES } from '../src/content/enemies.ts';
import { ITEMS } from '../src/content/items.ts';
import { RELICS, GIVEN } from '../src/content/relics.ts';
import { WEAPON_LIST } from '../src/content/weapons.ts';
import { DECK } from '../src/game/foes.ts';
import { Rng } from '../src/engine/rng.ts';

const tally = (l: (S.Slot | null)[]) => { const n: Record<string, number> = {}; for (const x of l) if (x) n[x.id] = (n[x.id] ?? 0) + x.n; return n; };
test('a weapon is compared with the one in your hand, and never with itself', () => {
  const s = start(P.GARAGE); assert.equal(versus(s, 'blade', 1), undefined); S.addWeapon(s, 'wrench'); s.hands = ['wrench', null, null]; s.hand = 0;
  assert.equal(held(s)!.id, 'wrench'); assert.equal(versus(s, 'wrench', 1), undefined); const v = versus(s, 'blade', 1)!; assert.equal(v.than, 'Pipe Wrench'); assert.equal(v.by[0]!.diff, 6); assert.ok(v.by[0]!.good);
  const r = versus(s, 'rail', 1)!.by.find((q) => q.name === 'Energy')!; assert.equal(r.diff, 9); assert.equal(r.good, false, 'costing more is not better');
  s.weapons[0]!.mk = 5; assert.ok(versus(s, 'blade', 1)!.by[0]!.diff < 0, 'marks count'); assert.equal(signed(-3), '−3'); assert.equal(signed(3), '+3'); assert.equal(signed(0), 'same');
  for (const w of WEAPON_LIST) for (const f of figures(w.id, 3)) assert.ok(Number.isFinite(f.value) && f.show, w.id);
});
test('sorting loses nothing, joins part stacks and leaves the quick item where it was', () => {
  const ids = Object.keys(ITEMS).filter((id) => ITEMS[id]!.kind !== 'key'), r = new Rng(5);
  for (let i = 0; i < 300; i++) {
    const s = start(P.GARAGE); s.bag = s.bag.map(() => { if (r.chance(0.3)) return null; const id = r.pick(ids.slice(0, 14)); return { id, n: r.int(1, ITEMS[id]!.stack) }; }); s.locker = Array.from({ length: r.int(0, 24) }, () => { const id = r.pick(ids); return { id, n: r.int(1, ITEMS[id]!.stack * 4) }; });
    const use = s.bag.find((x) => x && ITEMS[x.id]!.kind === 'use'); s.quick = use?.id ?? null; const at = s.bag.findIndex((x) => x && x.id === s.quick), a = tally(s.bag), b = tally(s.locker), q = s.quick;
    sortBag(s); sortShelves(s); assert.deepEqual(tally(s.bag), a); assert.deepEqual(tally(s.locker), b); assert.equal(s.bag.length, S.BAG); assert.equal(s.quick, q); if (at >= 0) assert.equal(s.bag[at]!.id, q);
    for (const x of s.bag) if (x) assert.ok(x.n > 0 && x.n <= ITEMS[x.id]!.stack); const once = JSON.stringify([s.bag, s.locker]); sortBag(s); sortShelves(s); assert.equal(JSON.stringify([s.bag, s.locker]), once, 'twice is the same as once');
  }
});
test('every creature has a page, it fills in as you go, and it only says what is so', () => {
  const l = Object.values(ENEMIES).filter((e) => !e.human && !['grey', 'quiet'].includes(e.id));
  for (const e of l) {
    assert.ok(LOOKS[e.id], `nothing written about ${e.name}`); assert.equal(page(e.id, 0, false, DECK[e.id]), undefined); const one = page(e.id, 1, false, DECK[e.id])!; assert.ok(one.look && one.comes); if (e.status) assert.ok(one.leaves);
    if (e.boss) { assert.ok(one.works && one.carries); assert.ok(!/undefined/.test(one.comes)); } else { assert.equal(one.carries, undefined); assert.equal(one.works, undefined); assert.ok(page(e.id, LEARN.carries, false)!.carries); assert.ok(page(e.id, LEARN.shrugs, false)!.works); }
    assert.ok(page(e.id, 0, true)!.reading, 'a reading is worth something before you have beaten one'); assert.ok(shrugs(e));
  }
  assert.equal(new Set(Object.values(LOOKS)).size, l.length); for (const d of Object.values(DECK)) for (const k of [...d.near, ...d.far, ...d.rage]) assert.ok(DEALS[k], `no words for ${k}`);
});
test('Juno’s reading is kept with the save', () => { const s = start(P.GARAGE); assert.ok(S.note(s, 'read', 'wolf')); assert.ok(!S.note(s, 'read', 'wolf')); assert.deepEqual(S.decode(S.encode(s))!.codex.read, ['wolf']); });
test('no two relics share a name or an id', () => { const l = [...RELICS, ...GIVEN]; assert.equal(new Set(l.map((r) => r.id)).size, l.length); assert.equal(new Set(l.map((r) => r.name)).size, l.length); });
