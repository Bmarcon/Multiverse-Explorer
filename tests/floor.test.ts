// The ground is only paint, but it has to be paint that exists: every country’s, its water’s and its paths’.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FLOOR } from '../src/game/floor.ts';
import { BIOME_INFO } from '../src/world/profile.ts';
import { THEMES } from '../src/world/themes.ts';

const { s } = JSON.parse(readFileSync('web/assets/atlas.json', 'utf8')) as { s: Record<string, number[]> }, hex = /^#[0-9a-f]{6}$/;
test('every country has a floor of its own, and so has everywhere underneath', () => {
  for (const b of Object.keys(BIOME_INFO)) assert.ok(FLOOR[b], b);
  for (const t of Object.keys(THEMES)) if (s['tiles_' + t]) assert.ok(FLOOR[t], t);
  for (const k of Object.keys(FLOOR)) { const own = k.replace(/[~-]$/, ''); assert.ok(!own || s['tiles_' + own], `there are no ${own} tiles`); }
  assert.ok(FLOOR['~'] && FLOOR['-'], 'and there’s something for any water or path that has nothing of its own');
});
test('nothing on it is a colour that isn’t there, or too big to be small', () => {
  for (const [k, f] of Object.entries(FLOOR)) {
    const [mid, top] = f.calm; assert.ok(mid >= 0 && mid <= top && top < 1, `${k}: some of the pattern always shows`); if (f.tone) assert.match(f.tone, hex, k);
    for (const b of f.bits ?? []) {
      const most = Math.max(...b.art.join('').replace(/\./g, '').split('').map((c) => c.charCodeAt(0) - 97)); assert.ok(b.odds > 0 && b.odds <= 60 && b.n > 0, k);
      assert.ok(b.art.length <= 7 && b.art.every((l) => l.length <= 16), `${k}: ${b.art[0]}`); for (const ink of b.ink) { assert.ok(ink.length > most, `${k} is out of ink: ${ink.join()}`); for (const c of ink) assert.match(c, hex, k); }
    }
  }
});
