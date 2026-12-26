// The name goes with the face, and nobody you already know is called something else in the morning.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G, P, S, start } from './help/play.ts';
import { generate } from '../src/world/gen.ts';
import { makePeople, steady, suit, suits, type Person } from '../src/world/people.ts';
import { profile } from '../src/world/profile.ts';

const art = (JSON.parse(readFileSync(new URL('../web/assets/atlas.json', import.meta.url), 'utf8')) as { s: Record<string, unknown> }).s;
const town = (n: number): Person[] => { const p = profile(n); return steady(makePeople(p, generate(p))); };
const TOWNS = Array.from({ length: 90 }, (_, i) => i * 611 + 5);

test('nobody has a name that goes with somebody else’s face', () => {
  let was = 0, now = 0, all = 0; const seen = new Set<string>();
  for (const n of TOWNS) { was += town(n).filter((p) => !suits(p.name, p.sprite)).length; for (const p of suit(town(n))) { all++; seen.add(p.sprite); if (!suits(p.name, p.sprite)) now++; } }
  assert.ok(all > 500 && was > 80, `${was} of ${all} to start with`); assert.equal(now, 0, `${now} of ${all}`);
  for (const k of ['sister', 'reader', 'guardw', 'nomadw']) assert.ok(seen.has(k), `nobody looks like ${k}`);
  for (const k of seen) for (const d of ['s', 'n', 'e', 'w', 'se', 'sw', 'ne', 'nw']) assert.ok(art[`ch_${k}_${d}`] && art['po_' + k], `${k} ${d}`);
});
test('it changes who they are and nothing they do', () => {
  for (const n of TOWNS) {
    const a = town(n), b = suit(town(n)), same = (p: Person) => JSON.stringify({ ...p, name: 0, sprite: 0, portrait: 0, pitch: 0 });
    assert.deepEqual(b.map(same), a.map(same)); assert.equal(new Set(b.map((p) => p.name)).size, b.length, `${n}: two people with one name: ${b.map((p) => p.name)}`);
    assert.deepEqual(suit(town(n)), b); for (const p of b) { assert.equal(p.sprite, p.portrait); assert.ok(p.pitch > 0.4 && p.pitch < 2.1, `${p.name} ${p.pitch}`); }
  }
});
test('where everybody comes in twos, the other one is still the other one', () => {
  let pairs = 0;
  for (let n = 1; n < 9000 && pairs < 12; n++) { if (profile(n).law !== 'doubles') continue; for (const l = suit(town(n)), t = l.filter((p) => p.name.startsWith('Other ')); t.length;) { const p = t.pop()!, q = l.find((x) => x !== p && x.sprite === p.sprite && p.name.endsWith(x.name.replace(/^(Old|Lady|Sir|Mister|Captain|Brother) /, ''))); assert.ok(q, `${n}: ${p.name} of ${l.map((x) => x.name)}`); pairs++; } }
  assert.ok(pairs >= 12);
});
test('people you’d met keep the name you know them by, and new towns get the better ones', () => {
  const odd = TOWNS.find((n) => town(n).some((p) => !suits(p.name, p.sprite)))!, first = TOWNS.filter((n) => n !== odd && town(n).some((p) => !suits(p.name, p.sprite)))[0]!, names = (l: Person[]) => l.map((p) => p.name + p.sprite);
  let s = start(P.CITADEL); P.enterWorld(odd); assert.deepEqual(names(G.people), names(suit(town(odd)))); assert.ok(!s.worlds[odd]!.flags.named);
  // The same save, as the last version would have left it.
  delete s.story.v16; const old = S.decode(S.encode(s))!; assert.equal(old.worlds[odd]!.flags.named, 1); assert.equal(old.story.v16, 1);
  G.save = s = old; P.enterWorld(odd); assert.deepEqual(names(G.people), names(town(odd))); P.enterWorld(first); assert.deepEqual(names(G.people), names(suit(town(first))));
  assert.deepEqual(names(P.roster(odd)), names(town(odd)));
});
