// Everything written by hand must point at things that exist.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FAVOURS } from '../src/content/favours.ts';
import { RELIC } from '../src/content/relics.ts';
import { DISPUTES, TRAITS } from '../src/content/voices.ts';
import { BIOME_TALK, LAW_TALK } from '../src/content/talk.ts';
import { BIOME_INFO, findSeed, matches, profile } from '../src/world/profile.ts';
import { Rng } from '../src/engine/rng.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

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

test('every picture and sprite that the code names is really there', () => {
  const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : e.name.endsWith('.ts') ? [join(d, e.name)] : []));
  const src = files(join(ROOT, 'src')).map((f) => [f, readFileSync(f, 'utf8')] as const), bg = new Set(readdirSync(join(ROOT, 'web/assets/bg')).map((f) => f.replace('.png', '')));
  const atlas = JSON.stringify(JSON.parse(readFileSync(join(ROOT, 'web/assets/atlas.json'), 'utf8'))), bad: string[] = [];
  let seen = 0;
  for (const [f, s] of src) {
    for (const m of s.matchAll(/'(c_[a-z0-9_]+|in_[a-z0-9]+)'/g)) { seen++; if (!bg.has(m[1]!)) bad.push(`${f}: ${m[1]}`); }
    for (const m of s.matchAll(/interior: '([a-z0-9]+)'/g)) { seen++; if (!bg.has('in_' + m[1])) bad.push(`${f}: in_${m[1]}`); }
    for (const m of s.matchAll(/'((?:bd|lm|cr|tr|fx|po|ch|wk|pr)_[a-z0-9_]*[a-z0-9])'/g)) { seen++; if (!atlas.includes(`"${m[1]}"`) && !atlas.includes(`"${m[1]}_`)) bad.push(`${f}: ${m[1]}`); }
  }
  assert.ok(seen > 150, `only ${seen} names found`);
  assert.deepEqual([...new Set(bad)], []);
});

test('everybody’s other faces belong to somebody, and the hero has a full set either way', () => {
  const s = (JSON.parse(readFileSync(join(ROOT, 'web/assets/atlas.json'), 'utf8')) as { s: Record<string, number[]> }).s;
  const moods = Object.keys(s).filter((k) => /^po_.+_(glad|smile|sad|angry|shock|worry|scared)$/.test(k));
  assert.ok(moods.length >= 95, `only ${moods.length} found`);
  // The same size as the face it stands in for, or the head would jump when the mood changes.
  for (const k of moods) { const base = s[k.replace(/_[a-z]+$/, '')]; assert.ok(base, `${k} belongs to nobody`); assert.deepEqual(s[k]!.slice(3), base.slice(3), k); }
  for (const who of ['hero', 'herof']) for (const m of ['sad', 'angry', 'smile', 'shock']) assert.ok(s[`po_${who}_${m}`], `${who} ${m}`);
  for (const who of ['ilse', 'pip', 'juno', 'bram', 'thessaly', 'oom', 'dot', 'greyopen']) assert.ok(moods.filter((k) => k.startsWith(`po_${who}_`)).length >= 1, who);
});
