import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { ENEMIES } from '../src/content/enemies.ts';
import { BIOMES, LAWS, profile, findSeed, matches, MAX_SEED } from '../src/world/profile.ts';
import { generate } from '../src/world/gen.ts';
import { FlowField, T_LIQUID, T_PATH } from '../src/world/map.ts';
import { Rng } from '../src/engine/rng.ts';

const SEEDS = [3, 47, 112, 808, 2600, 0, 42, 404, 777, 1337, 12345, MAX_SEED, ...Array.from({ length: 48 }, (_, i) => new Rng(i * 7 + 1).int(1, MAX_SEED))];

test('the same seed always gives the same world', () => {
  for (const s of SEEDS.slice(0, 20)) {
    const a = generate(profile(s)), b = generate(profile(s));
    assert.deepEqual(a.props, b.props, `props differ for ${s}`);
    assert.deepEqual(a.terr, b.terr);
    assert.deepEqual(a.groups, b.groups);
  }
});

test('every place that matters can be reached on foot from the arrival point', () => {
  for (const s of SEEDS) {
    const p = profile(s, s === 404 ? 404 : -1), m = generate(p), f = new FlowField(m);
    f.compute(m.spawn.x, m.spawn.y, 5000);
    for (const b of m.buildings) assert.ok(f.reach(b.doorX, b.doorY) < 65535, `seed ${s}: door ${b.i} (${b.role}) unreachable`);
    for (const q of m.pois) {
      const at = m.nearestFree(q.x, q.y + 26, 7);
      assert.ok(f.reach(at.x, at.y) < 65535, `seed ${s}: ${q.kind} unreachable (${p.landform})`);
    }
  }
});

test('no tile mixes water and path, which the art cannot join', () => {
  for (const s of SEEDS) {
    const m = generate(profile(s));
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const t = new Set([m.c(x, y), m.c(x + 1, y), m.c(x, y + 1), m.c(x + 1, y + 1)]);
      assert.ok(!(t.has(T_LIQUID) && t.has(T_PATH)), `seed ${s} at ${x},${y}`);
    }
  }
});

test('worlds are varied and tips tell the truth', () => {
  const ps = Array.from({ length: 400 }, (_, i) => profile(5000 + i * 37));
  assert.equal(new Set(ps.map((p) => p.biome)).size, BIOMES.length);
  assert.equal(new Set(ps.map((p) => p.law).filter(Boolean)).size, Object.keys(LAWS).length);
  assert.ok(ps.filter((p) => p.second).length > 50, 'stitched worlds are too rare');
  assert.equal(new Set(ps.map((p) => p.state)).size, 7);
  assert.ok(ps.filter((p) => p.state === 'lonely').length > 20);
  for (const q of [{ poi: 'vault' as const }, { biome: 'crystal' as const, minRich: 1.3 }, { state: 'lonely' as const, hush: true }]) assert.ok(matches(profile(findSeed(new Rng(5), q)), q));
});

import { makePeople } from '../src/world/people.ts';
import { DISPUTES } from '../src/content/voices.ts';
test('people are deterministic, tied to each other, and stand on free ground', () => {
  let disputes = 0, quests = 0, joiners = 0;
  for (const s of SEEDS) {
    const p = profile(s), m = generate(p), a = makePeople(p, m);
    assert.deepEqual(a, makePeople(p, generate(p)));
    if (p.state === 'lonely') assert.equal(a.length, 0);
    for (const q of a) {
      assert.ok(q.danger >= 1 && q.danger <= 10);
      assert.ok(!m.blocked(q.x, q.y, 7), `seed ${s}: ${q.name} is stuck`);
      if (a.length > 1) assert.ok(q.ties.length > 0);
      if (q.dispute) { disputes++; assert.ok(DISPUTES.some((d) => d.id === q.dispute!.id)); assert.equal(a.find((o) => o.id === q.dispute!.other)!.dispute!.other, q.id); }
      if (q.quest) quests++;
      if (q.canJoin) joiners++;
      if (q.tip.kind === 'seed') assert.ok(q.tip.seed! > 0);
    }
  }
  assert.ok(disputes > 10 && quests > 30 && joiners > 20, `${disputes} ${quests} ${joiners}`);
});
test('everything a world puts on the ground has a picture', () => {
  const atlas = JSON.parse(readFileSync(new URL('../web/assets/atlas.json', import.meta.url), 'utf8')) as { s: Record<string, unknown>; f: Record<string, unknown> };
  const rooms = new Set(readdirSync(new URL('../web/assets/bg/', import.meta.url)).map((f) => f.replace('.png', ''))), bad = new Set<string>();
  for (const s of SEEDS) {
    const m = generate(profile(s));
    for (const p of m.props) if (p.sprite && !atlas.s[p.sprite] && !atlas.f[p.sprite]) bad.add(`${s}: ${p.sprite}`);
    for (const b of m.buildings) { if (!atlas.s[b.sprite]) bad.add(`${s}: ${b.sprite}`); if (b.interior && !rooms.has('in_' + b.interior)) bad.add(`${s}: in_${b.interior}`); }
    for (const g of m.groups) if (!ENEMIES[g.enemy]) bad.add(`${s}: ${g.enemy}`);
  }
  assert.deepEqual([...bad].slice(0, 20), []);
});
