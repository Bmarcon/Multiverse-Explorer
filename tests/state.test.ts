import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/game/state.ts';
import { ITEMS, RECIPES } from '../src/content/items.ts';
import { UPGRADES, WEAPON_LIST, mkCost } from '../src/content/weapons.ts';
import { ENEMIES, APEX } from '../src/content/enemies.ts';
import { BIOMES, BIOME_INFO } from '../src/world/profile.ts';
import { JOBS } from '../src/content/voices.ts';
import { left } from '../src/game/route.ts';

const fresh = () => S.newSave(0, 'Test', 'hero', 123);
test('ten slots, stacking, overflow is reported and nothing vanishes', () => {
  const s = fresh();
  assert.equal(s.bag.length, 10);
  assert.equal(S.give(s, 'screws', 120), 0);
  assert.equal(S.count(s, 'screws'), 120);
  assert.equal(s.bag.filter(Boolean).length, 3);
  assert.equal(S.give(s, 'null', 1000), 1000 - 70);
  assert.equal(S.give(s, 'herb', 1), 1);
  assert.ok(S.take(s, 'screws', 60));
  assert.equal(S.count(s, 'screws'), 60);
  assert.ok(!S.take(s, 'screws', 61));
  assert.equal(S.count(s, 'screws'), 60);
});
test('crafting draws from bag and locker together', () => {
  const s = fresh();
  S.give(s, 'screws', 2); S.stash(s, 'screws', 10); S.stash(s, 'scrap', 2);
  assert.equal(S.craftWeapon(s, 'wrench'), null);
  assert.equal(S.countAll(s, 'screws'), 6);
  assert.equal(S.weaponOf(s)?.id, 'wrench');
  assert.equal(S.craftWeapon(s, 'wrench'), 'Already in the case');
});
test('every cost and drop names a real item', () => {
  for (const c of [...WEAPON_LIST.map((w) => w.cost), ...UPGRADES.map((u) => u.cost), ...RECIPES.map((r) => r.cost), ...WEAPON_LIST.flatMap((w) => [1, 2, 3, 4].map((k) => mkCost(w.id, k)))]) for (const id of Object.keys(c)) assert.ok(ITEMS[id], id);
  for (const e of Object.values(ENEMIES)) for (const [id] of e.drops) assert.ok(ITEMS[id], `${e.id} drops ${id}`);
  for (const b of BIOMES) { assert.ok(ENEMIES[APEX[b]!]); BIOME_INFO[b].wild.forEach((w) => assert.ok(ENEMIES[w], w)); BIOME_INFO[b].res.forEach((w) => assert.ok(ITEMS[w], w)); }
});
test('every material can be found or made somewhere', () => {
  const nodes = ['fish', 'frost', 'ember', 'resin', 'gel', 'lens', 'chitin', 'rift', 'circuit', 'herb', 'scrap', 'screws', 'copper'];
  const got = new Set([...left(9, 5).map((x) => x.id), ...nodes, ...BIOMES.map((b) => 'sv_' + b), ...Object.values(JOBS).flatMap((j) => j.sells), ...Object.values(ENEMIES).flatMap((e) => e.drops.map((d) => d[0])), ...RECIPES.map((r) => r.out)]);
  for (const c of [...WEAPON_LIST.map((w) => w.cost), ...UPGRADES.map((u) => u.cost), ...RECIPES.map((r) => r.cost)]) for (const id of Object.keys(c)) assert.ok(got.has(id), `${id} has no source`);
});
test('upgrades respect order, bench and credits', () => {
  const s = fresh();
  assert.match(S.buyUpgrade(s, 'scan2')!, /Spectrometer/);
  s.credits = 40; S.give(s, 'lens', 2); S.give(s, 'copper', 3);
  assert.equal(S.buyUpgrade(s, 'scan1'), null);
  assert.equal(S.scanLevel(s), 1); assert.equal(s.credits, 0);
  assert.equal(S.buyUpgrade(s, 'null'), 'Design not yet learned');
});
test('fear needs fame, grudges slow forgiveness, tiers are ordered', () => {
  const s = fresh();
  assert.ok(S.canFrighten(s, 1)); assert.ok(!S.canFrighten(s, 2));
  s.fame = 1300; assert.equal(S.renown(s), 10); assert.ok(S.canFrighten(s, 10));
  const m = { rel: -40, fear: 0, grudge: true };
  S.addRel(m, 20); assert.equal(m.rel, -30); assert.equal(S.tier(m), 'hostile');
  for (let i = 0; i < 6; i++) S.addRel(m, 20);
  assert.equal(m.grudge, false);
});
test('the five digits always spell the hidden seed', () => {
  for (let i = 0; i < 200; i++) {
    const s = S.newSave(0, 'x', 'hero', i * 991);
    for (let k = 0; k < 5; k++) S.learnDigit(s, k);
    assert.equal(Number(s.digits.join('')), s.zero);
    assert.ok(s.zero >= 10000 && s.zero <= 99999);
  }
});
test('saves survive a round trip and reject damage', () => {
  const s = fresh(); S.give(s, 'herb', 4); const d = S.delta(s, 3); S.mem(d, 'ilse').rel = 44; S.markSeen(d, 5, 5);
  const t = S.decode(S.encode(s))!;
  assert.deepEqual(t, JSON.parse(S.encode(s)));
  assert.ok(S.isSeen(t.worlds[3]!, 5, 5)); assert.ok(!S.isSeen(t.worlds[3]!, 20, 20));
  assert.equal(S.decode('{nope'), null); assert.equal(S.decode('{"v":9}'), null); assert.equal(S.decode(null), null);
});
