// What a thing looks like ought to say what state it’s in, and still say it when you come back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Rng } from '../src/engine/rng.ts';
import { useProp } from '../src/game/interact.ts';
import { findSeed } from '../src/world/profile.ts';
import { G, finish, heard, reload, stand, start } from './help/play.ts';

const read = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');
const atlas = JSON.parse(read('../web/assets/atlas.json')) as { s: Record<string, number[]>; f: Record<string, unknown> };

test('a vault shows how many of its pylons are awake, opens, and is still open when you come back', async () => {
  // Some vaults are the numbered sort, or were left ajar. This is about the ones with pylons.
  const r = new Rng(5); for (let i = 0; i < 30; i++) { start(findSeed(r, { poi: 'vault', maxDanger: 3 })); if (G.map.props.some((q) => q.sprite === 'lm_vault')) break; }
  const vault = () => G.map.props.find((q) => q.sprite.startsWith('lm_vault'))!, pylons = () => G.map.props.filter((q) => q.tag?.startsWith(vault().tag + 'p'));
  const use = async (q: ReturnType<typeof vault>) => { stand(q); heard.length = 0; await finish(useProp(q)); };
  assert.equal(vault().sprite, 'lm_vault'); assert.equal(pylons().length, 3); assert.ok(!vault().light);
  await use(vault()); assert.match(heard.join(' '), /0\/3/);
  const seen: string[] = []; let glow = 0;
  for (const q of pylons()) { await use(q); seen.push(vault().sprite); assert.equal(q.sprite, 'lm_pylon1'); assert.ok(vault().light!.r > glow, 'it ought to get brighter'); glow = vault().light!.r; }
  assert.deepEqual(seen, ['lm_vaultlit1', 'lm_vaultlit2', 'lm_vaultlit3']);
  await reload(); assert.equal(vault().sprite, 'lm_vaultlit3', 'the lamps went out while you were away'); assert.ok(pylons().every((q) => q.light && q.sprite === 'lm_pylon1'));
  await use(vault()); assert.equal(vault().sprite, 'lm_vaultopen'); assert.ok(G.pickups.length > 1, 'nothing in it');
  await reload(); assert.equal(vault().sprite, 'lm_vaultopen'); await use(vault()); assert.match(heard.join(' '), /Bare shelves/);
  for (const k of [...seen, 'lm_vault', 'lm_vaultopen', 'lm_pylon1']) assert.ok(atlas.s[k], k);
});

test('whatever is drawn with a light in it is really there, and the light is inside the picture', () => {
  const src = read('../src/game/render.ts'), table = src.slice(src.indexOf('export const GLOWS'), src.indexOf('let glowMap')); let n = 0;
  for (const [, k, r, , dy] of table.matchAll(/(\w+): \[(\d+), '(#[0-9a-f]{6})', (-\d+)\]/g)) { n++; const s = atlas.s[k!]; assert.ok(s, `${k} isn’t in the art`); assert.ok(Number(r) >= 20 && Number(r) <= 90, k); assert.ok(-Number(dy) <= s[6]! + 4, `${k}: the light is ${-Number(dy)} up a picture ${s[6]} tall`); }
  assert.ok(n >= 19, `only read ${n} of them`);
});
