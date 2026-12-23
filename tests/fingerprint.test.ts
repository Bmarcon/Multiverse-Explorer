// A number always opens the same world. These prints were taken from version 1.1.0, before anything else was changed.
// If one of them moves, somebody's saved world has moved with it: put the generator back rather than the print.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { Rng } from '../src/engine/rng.ts';
import { generate } from '../src/world/gen.ts';
import { makePeople } from '../src/world/people.ts';
import { MAX_SEED, profile } from '../src/world/profile.ts';

const FILE = new URL('./fixtures/worlds-1.1.0.json', import.meta.url);
const SEEDS = [3, 47, 112, 808, 2600, 0, 1, 7, 42, 88, 404, 412, 777, 1337, 12345, MAX_SEED, ...Array.from({ length: 300 }, (_, i) => new Rng(i * 131 + 9).int(1, i % 3 ? 9999 : MAX_SEED))];
const print = (x: unknown) => createHash('sha1').update(JSON.stringify(x, (_k, v) => (ArrayBuffer.isView(v) ? Buffer.from((v as Uint8Array).buffer, (v as Uint8Array).byteOffset, (v as Uint8Array).byteLength).toString('base64') : v instanceof Map ? [...v.keys()] : v instanceof Set ? [...v] : v))).digest('hex').slice(0, 12);
const take = (n: number) => {
  const p = profile(n, 54321), was = print(p), m = generate(p);
  return [was, print([m.w, m.h, m.terr, m.solid, m.spawn, m.centre, m.buildings, m.groups, m.pois, m.passive]), print(m.props), print(p.authored ? [] : makePeople(p, m))].join(' ');
};
test('every world is the one it was before the universe started remembering', () => {
  // Prints made today would only say that today is like today. If the file is lost, bring it back from the history of this repository.
  assert.ok(existsSync(FILE), 'the prints from 1.1.0 are missing: git checkout -- tests/fixtures/worlds-1.1.0.json');
  const now = Object.fromEntries(SEEDS.map((n) => [n, take(n)]));
  const was = JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, string>, moved = Object.keys(was).filter((n) => now[n] !== was[n]);
  assert.equal(Object.keys(was).length, 315); assert.deepEqual(Object.keys(was).sort(), Object.keys(now).sort()); assert.deepEqual(moved.slice(0, 10), [], `${moved.length} worlds have moved`);
});
