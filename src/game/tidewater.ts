// The sea, drawn over the bottom of itself. What’s under it gets painted once, with the water out. This is only ever the water, so bringing it in costs next to nothing.
import { rect } from '../engine/gfx.ts';
import { noise2 } from '../engine/rng.ts';
import { TILE } from '../world/map.ts';
import { lay, wash } from './floor.ts';

/** Two pixels to every one that’s worked out. Nobody can see the difference, and it’s a quarter of the work. */
const K = 2, FINE = 160, FROM = 0.2;
/** Heights are kept as whole numbers, a hundred and sixty to the whole of the tide, starting a little below low water. */
const step = (h: number): number => Math.max(0, Math.min(255, Math.round((h + FROM) * FINE)));
export interface Sheet { size: number; tex: HTMLCanvasElement; out: HTMLCanvasElement; h: Uint8Array; lo: number; hi: number; at: number; seen?: number }
const canvas = (n: number): HTMLCanvasElement => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
const rgba = (r: number, g: number, b: number, a: number): number => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
/** Gets a square of it ready: how high the ground is everywhere in it, and what the water looks like when it’s there. It stops for breath, like all the painting does. */
export function* sheet(page: (i: number) => CanvasImageSource, size: number, X0: number, Y0: number, high: (x: number, y: number) => number, tiles: string, seed: number, tint: number, shade?: (x: CanvasRenderingContext2D) => void): Generator<undefined, Sheet, void> {
  const n = size / K, h = new Uint8Array(n * n), s = (seed & 0xffff) + 31; let lo = 255, hi = 0;
  for (let b = 0; b < n; b++) { if (b % 24 === 0) yield; for (let a = 0; a < n; a++) { const X = X0 + a * K + 1, Y = Y0 + b * K + 1, v = step(high(X, Y) + (noise2(s, X / 11, Y / 10) - 0.5) * 0.045); h[b * n + a] = v; if (v < lo) lo = v; if (v > hi) hi = v; } }
  const tex = canvas(size), out = canvas(size), r = rect('tiles_' + tiles)!, raw = canvas(size), x = tex.getContext('2d')!; lay(raw.getContext('2d')!, tiles, '~', page(r[0]), r[1] + 15 * TILE, r[2], seed, X0, Y0, size); yield;
  if (tint) x.filter = `hue-rotate(${tint}deg)`; x.drawImage(raw, 0, 0); x.filter = 'none'; if (shade) shade(x); yield;
  return { size, tex, out, h, lo, hi, at: -1 };
}
let mask: HTMLCanvasElement | null = null, ids: ImageData | null = null, rims: ImageData | null = null;
/** Is there anything to do to bring this one up to date? If it’s all high and dry, or deep already, it’s nothing anybody could see. */
export const stale = (q: Sheet, lv: number): boolean => { const k = step(lv); return q.at !== k && !(k <= q.lo - 9 && q.at <= q.lo - 9) && !(k > q.hi + 38 && q.at > q.hi + 38); };
/** Brings it up to date. Water’s thin at the edge and thick in the middle, there’s a line of foam where it stops, and it leaves the sand dark. */
export function fill(q: Sheet, lv: number, foam: [number, number, number], bank: [number, number, number]): void {
  const at = step(lv); if (q.at === at || q.at >= 0 && !stale(q, lv)) return; q.at = at; const n = q.size / K, x = q.out.getContext('2d')!; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, q.size, q.size); if (at <= q.lo - 9) return;
  if (!mask || mask.width !== n) { mask = canvas(n); const m = mask.getContext('2d', { willReadFrequently: true })!; ids = m.createImageData(n, n); rims = m.createImageData(n, n); }
  const water = new Uint32Array(256), edge = new Uint32Array(256), [r, g, b] = foam, [u, v, w] = bank;
  for (let i = 0; i < 256; i++) { const d = at - i; if (d > 0) water[i] = rgba(255, 255, 255, Math.round(255 * Math.min(0.97, 0.46 + d / 74))); edge[i] = d > 0 && d < 4 ? rgba(r, g, b, 205) : d >= 4 && d < 8 ? rgba(r, g, b, 92) : d >= 19 && d < 22 ? rgba(r, g, b, 58) : d <= 0 && d > -9 ? rgba(u, v, w, 74 + d * 7) : 0; }
  const m = mask.getContext('2d')!, A = new Uint32Array(ids!.data.buffer), B = new Uint32Array(rims!.data.buffer), h = q.h; for (let i = 0; i < h.length; i++) { const k = h[i]!; A[i] = water[k]!; B[i] = edge[k]!; }
  x.imageSmoothingEnabled = false; m.putImageData(ids!, 0, 0); x.drawImage(mask, 0, 0, q.size, q.size); x.globalCompositeOperation = 'source-in'; x.drawImage(q.tex, 0, 0); x.globalCompositeOperation = 'source-over'; m.putImageData(rims!, 0, 0); x.drawImage(mask, 0, 0, q.size, q.size);
}
/** The same light and dark patches as the land’s got, so that it’s all one place. */
export const patches = (s: number, X0: number, Y0: number, size: number) => (x: CanvasRenderingContext2D): void => wash(x, X0, Y0, size, (X, Y) => { const v = noise2(s, X / 150, Y / 130) * 0.65 + noise2(s + 5, X / 46, Y / 40) * 0.35 - 0.5, a = Math.min(0.15, Math.abs(v) * 0.3); return v < 0 ? [28, 18, 51, a] : [255, 243, 208, a]; });
