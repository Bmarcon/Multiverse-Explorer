// Townspeople come in different colours. It’s their clothes that change, and never their skin.
import test from 'node:test';
import assert from 'node:assert/strict';
import { recolour } from '../src/engine/hue.ts';

const W = 16, row = (...c: number[][]): Uint8ClampedArray => new Uint8ClampedArray(Array.from({ length: W * W }, (_, i) => { const q = c[Math.floor(i / W / (W / c.length))]!; return [...q, q[3] ?? 255].slice(0, 4); }).flat());
const at = (a: Uint8ClampedArray, x: number, y: number) => [...a.slice((y * W + x) * 4, (y * W + x) * 4 + 3)];
const SKIN = [231, 170, 128], RED = [180, 40, 46], GREY = [120, 118, 122];

test('a red shirt turns blue, and the face above it stays as it was', () => {
  for (const least of [0, 14]) { const a = row(SKIN, RED); recolour(a, W, 220, least); assert.deepEqual(at(a, 3, 3), SKIN); const [r, g, b] = at(a, 3, 12); assert.ok(b! > r! && b! > g!, `${r} ${g} ${b}`); }
});
test('grey hair stays grey, and what isn’t there stays not there', () => {
  const a = row(GREY, [200, 30, 30, 0]); recolour(a, W, 160); assert.deepEqual(at(a, 3, 3), GREY); assert.deepEqual(at(a, 3, 12), [200, 30, 30]);
});
test('a pair of lips isn’t clothing', () => {
  const lips = () => { const a = row(SKIN); for (const x of [6, 7, 8, 9]) a.set([200, 60, 70, 255], (10 * W + x) * 4); return a; };
  const a = lips(); recolour(a, W, 160, 14); assert.deepEqual(at(a, 7, 10), [200, 60, 70]);
  const b = lips(); recolour(b, W, 160); assert.notDeepEqual(at(b, 7, 10), [200, 60, 70]);
});
test('all the way round is where it started', () => {
  const a = row(RED, [40, 90, 160]), was = [...a]; recolour(a, W, 360); assert.ok([...a].every((v, i) => Math.abs(v - was[i]!) <= 1));
  const b = row(RED), c = row(RED); recolour(b, W, -30); recolour(c, W, 330); assert.deepEqual([...b], [...c]);
});
