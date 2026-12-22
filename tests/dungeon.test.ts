import test from 'node:test';
import assert from 'node:assert/strict';
import { bossOf, dungeon } from '../src/world/dungeon.ts';
import { profile } from '../src/world/profile.ts';
import { FlowField, TILE } from '../src/world/map.ts';
import { ENEMIES } from '../src/content/enemies.ts';

const CASES = Array.from({ length: 40 }, (_, i) => ({ seed: 1000 + i * 97, poi: i % 6, depth: 1 + (i % 9) }));

test('a floor under the ruins is the same every time you go down', () => {
  for (const c of CASES.slice(0, 12)) {
    const a = dungeon(profile(c.seed), c.poi, c.depth), b = dungeon(profile(c.seed), c.poi, c.depth);
    assert.deepEqual(a.map.props, b.map.props); assert.deepEqual(a.map.terr, b.map.terr); assert.deepEqual(a.order, b.order);
  }
});

test('every room can be reached, and the last one only once the gate is open', () => {
  for (const c of CASES) {
    const d = dungeon(profile(c.seed), c.poi, c.depth), m = d.map, id = JSON.stringify(c), boss = d.rooms.find((r) => r.kind === 'boss')!;
    let f = new FlowField(m); f.compute(m.spawn.x, m.spawn.y, 5000);
    const at = (r: { cx: number; cy: number }) => { const q = m.nearestFree(r.cx * TILE, r.cy * TILE + 40, 7); return f.reach(q.x, q.y); };
    for (const r of d.rooms) if (r !== boss) assert.ok(at(r) < 65535, `${id}: ${r.kind} room is cut off`);
    assert.ok(at(boss) >= 65535, `${id}: you can walk round the gate`);
    assert.equal(m.props.filter((p) => /^lever/.test(p.tag ?? '')).length, d.levers, `${id}: wrong number of stones`);
    for (const p of m.props.filter((q) => /^gate/.test(q.tag ?? ''))) m.removeProp(p);
    f = new FlowField(m); f.compute(m.spawn.x, m.spawn.y, 5000);
    assert.ok(at(boss) < 65535, `${id}: the last room stays shut`);
    assert.ok(ENEMIES[bossOf(profile(c.seed), c.poi, c.depth)]!.boss);
  }
});
