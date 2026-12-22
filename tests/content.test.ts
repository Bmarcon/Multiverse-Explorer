// Everything written by hand must point at things that exist.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FAVOURS } from '../src/content/favours.ts';
import { RELIC } from '../src/content/relics.ts';
import { DISPUTES, TRAITS } from '../src/content/voices.ts';
import { BIOME_TALK, LAW_TALK } from '../src/content/talk.ts';
import { BIOME_INFO, findSeed, matches, profile } from '../src/world/profile.ts';
import { Rng } from '../src/engine/rng.ts';

test('every temperament has a story, a real place for it, and a real gift', () => {
  for (const t of TRAITS) {
    const f = FAVOURS[t];
    assert.ok(f, t); assert.ok(RELIC[f.gift], `${t}: ${f.gift}`);
    for (let k = 0; k < 6; k++) { const n = findSeed(new Rng(k * 77 + 5), f.want); assert.ok(matches(profile(n), f.want), `${t}: ${n}`); }
  }
});
test('disagreements are unique and complete', () => {
  assert.equal(new Set(DISPUTES.map((d) => d.id)).size, DISPUTES.length);
  for (const d of DISPUTES) for (const [k, v] of Object.entries(d)) assert.ok(typeof v === 'string' && v.length > 1, `${d.id}.${k}`);
});
test('every country has something to say about itself', () => {
  for (const b of Object.keys(BIOME_INFO)) assert.ok((BIOME_TALK[b]?.length ?? 0) >= 3, b);
  assert.ok(Object.keys(LAW_TALK).length >= 10);
});
