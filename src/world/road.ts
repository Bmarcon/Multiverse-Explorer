// The Endless Road. One street, laid by hand, and the same one whatever number you came in by. It goes round: the far end’s been joined to the near end, and nobody’s ever found the place.
import { Rng } from '../engine/rng.ts';
import { GameMap, T_GROUND, T_PATH, TILE } from './map.ts';
import type { WorldProfile } from './profile.ts';

/** Once round, in pixels, and how much more of it’s laid at either end, so that you never see where it stops. The ground’s painted in squares, and once round’s a whole number of them. */
export const ROUND = 1536, SPARE = 768;
/** The middle of the road, and the top and the bottom of what you can walk on. */
export const MIDDLE = 544, TOP = 456, FOOT = 664;
/** Everywhere this bit of the street comes up. */
export function copies(u: number, m: { pw: number }): number[] { const l: number[] = []; for (let x = ((SPARE + u) % ROUND) - ROUND; x < m.pw + 100; x += ROUND) if (x > -100) l.push(x); return l; }
/** How far along the street this is. */
export const along = (x: number): number => (((x - SPARE) % ROUND) + ROUND) % ROUND;
/** What the number’s like for as long as you’re on the road, which is what the road’s like. */
export const roadside = (p: WorldProfile): WorldProfile => ({ ...p, name: 'The Endless Road', biome: 'meadow', second: undefined, weather: 'fog', tint: 0 });

export const COTTAGE = 288, CAFE = 864;
export function street(p: WorldProfile): GameMap {
  const W = (ROUND + SPARE * 2) / TILE, m = new GameMap('world', W, 32, 'meadow'), r = new Rng(0x40ad); m.profile = roadside(p); m.loop = ROUND; m.terr.fill(T_GROUND);
  const path = (X: number, Y: number) => { for (let x = ((X % (ROUND / TILE)) + ROUND / TILE) % (ROUND / TILE); x <= W; x += ROUND / TILE) m.setC(x, Y, T_PATH); };
  for (let x = 0; x < ROUND / TILE; x++) for (let y = 16; y <= 18; y++) path(x, y);
  for (const u of [COTTAGE, CAFE]) for (const k of [0, 1]) for (let y = 14; y < 16; y++) path((SPARE + u) / TILE + k - (u === COTTAGE ? 1 : 0), y);
  const all = (sprite: string, u: number, y: number, o: object = {}) => { for (const x of copies(u, m)) m.add({ sprite, x, y, bw: 0, bh: 0, kind: 'deco', ...o }); };
  // The houses, and a hedge between them. Nobody’s ever in, and there’s nothing behind it but grass.
  all('bd_meadow_0', COTTAGE, 446, { light: { r: 90, c: '#ffbd66', dy: -34 } }); all('bd_meadow_2', CAFE, 446, { light: { r: 120, c: '#ffbd66', dy: -34 } });
  for (let u = 0; u < ROUND; u += 48) if (Math.abs(u - COTTAGE) > 110 && Math.abs(u - CAFE) > 110) all('pr_verdant_2', u, 452 + (u % 96 ? 3 : 0));
  for (let u = 24; u < ROUND; u += 48) all('pr_meadow_11', u, 676);
  const grown: [number, number][] = [], room = (u: number, y: number, d: number) => grown.every(([a, b]) => Math.hypot(Math.min(Math.abs(a - u), ROUND - Math.abs(a - u)), (b - y) * 1.4) > d);
  const grow = (n: number, from: number, to: number, d: number, l: string[], o: object = {}) => { for (let i = 0, t = 0; i < n && t < 4000; t++) { const u = r.int(0, ROUND - 1), y = r.int(from, to); if (!room(u, y, d) || y < 440 && (Math.abs(u - COTTAGE) < 150 || Math.abs(u - CAFE) < 150)) continue; grown.push([u, y]); all(r.pick(l), u, y, { wild: true, ...o }); i++; } };
  all('tr_meadow_1', 1176, 444); grown.push([1176, 444]);
  grow(13, 250, 425, 96, ['tr_meadow_2', 'tr_verdant_0', 'tr_meadow_1']); grow(12, 800, 990, 112, ['tr_meadow_2', 'tr_verdant_0', 'tr_meadow_0']);
  grow(26, 700, 980, 42, ['pr_meadow_3', 'pr_meadow_5', 'pr_meadow_4', 'pr_meadow_8']); grow(16, 604, 654, 60, ['pr_verdant_4', 'pr_verdant_5', 'pr_meadow_5']); grow(9, 474, 488, 90, ['pr_verdant_4', 'pr_verdant_5']);
  for (const [y, h] of [[TOP, TOP], [32 * TILE, 32 * TILE - FOOT]] as const) m.add({ sprite: '', x: m.pw / 2, y, bw: m.pw, bh: h, kind: 'deco' });
  m.spawn = { x: SPARE + 128, y: MIDDLE }; m.centre = { x: SPARE + CAFE, y: MIDDLE - 30 }; m.rebuildSolid(); return m;
}
