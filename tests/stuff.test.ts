// What the bag tells you about a thing: what it’s for, where to get more, and whether any of that is true.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, RECIPES } from '../src/content/items.ts';
import { UPGRADES, WEAPON_LIST, mkCost } from '../src/content/weapons.ts';
import { ENEMIES } from '../src/content/enemies.ts';
import { findLine, knownFor, landsOf, useLine, usesOf } from '../src/game/stuff.ts';
import { profile } from '../src/world/profile.ts';
import { G, P, S, start } from './help/play.ts';

const mats = [...new Set([...RECIPES.map((r) => r.cost), ...UPGRADES.map((u) => u.cost), ...WEAPON_LIST.map((w) => w.cost)].flatMap((c) => Object.keys(c)))];
test('everything the bench asks for says where to get it, in a sentence', () => {
  const s = start(P.GARAGE); assert.ok(mats.length > 15);
  for (const id of mats) { const t = findLine(s, id); assert.match(t, /^[A-Z].*\.$/, `${id}: ${t}`); assert.ok(!/undefined|NaN|\s{2}|\.\./.test(t), t); assert.ok(t.length < 150, `${id}: ${t.length} letters`); }
  assert.equal(findLine(s, 'scrap'), 'Nearly every world.');
});
test('it names somewhere you’ve been, and that place really has it', () => {
  const s = start(1004); for (const n of [1000, 1006, 1007, 1011, 1015]) P.enterWorld(n);
  let named = 0; for (const id of mats) { const k = knownFor(s, id); if (!k) continue; named++; const p = profile(k.seed); assert.ok(s.worlds[k.seed]!.visits > 0); assert.ok(p.res.includes(id as never) || landsOf(id).includes(p.biome), `${id} in ${k.seed}`); assert.ok(findLine(s, id).includes(`${k.name}, ${k.seed}`)); }
  assert.ok(named >= 6, `${named}`);
});
test('it only mentions a monster once you’ve met it, and says what a thing is good for as you go', () => {
  const s = start(P.GARAGE), id = 'chitin', e = Object.values(ENEMIES).find((q) => !q.boss && q.drops.some(([k, p]) => k === id && p >= 0.3))!; assert.ok(e);
  assert.ok(!/dropped/i.test(findLine(s, id))); s.codex.kills[e.id] = 1; assert.match(findLine(s, id), /dropped by /i);
  assert.ok(usesOf(s, 'scrap').includes('Pipe Wrench')); S.addWeapon(s, 'wrench'); assert.ok(!usesOf(s, 'scrap').includes('Pipe Wrench')); const better = Object.keys(mkCost('wrench', 1))[0]!; assert.equal(usesOf(s, better)[0], 'Pipe Wrench Mark 2');
  for (const k of Object.keys(ITEMS)) assert.ok(!/undefined|, $|and $/.test(useLine(s, k)), k); void G;
});
