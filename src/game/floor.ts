// The floor of a world. One small tile laid in rows for ever looks like wallpaper, so it’s laid in drifts that don’t line up, quieter in some places
// than in others, with small things lying about that belong to that country. It’s only paint: none of it’s in the world, so no world has moved.
import { hash32, noise2 } from '../engine/rng.ts';
import { clamp } from '../engine/math.ts';
import { TILE } from '../world/map.ts';

/** Something too small to pick up. Each letter’s a pixel, and `ink` says what colour. */
interface Bit { art: string[]; ink: string[][]; /** Places out of a hundred that have some. */ odds: number; /** How many lie together. */ n: number }
interface Floor { /** Grass, sand, leaves. Nothing in it has to line up with anything else. */ loose?: true; /** How much of the pattern is rubbed out, on the whole and at the very most. */ calm: [number, number]; /** What the quiet parts look like, if it isn’t simply all of it mixed together. */ tone?: string; bits?: Bit[] }

const ART = {
  daisy: ['.aaa.', 'aabaa', '.aaa.', '..c..', '.dc..', '..cd.'], bud: ['.a.a.', 'aaaaa', 'abaab', '.bbb.', '..c..', '.dc..'], blades: ['...a...a', 'a..a..a.', '.a.ab.a.', '.ab.bab.', '..bbbb..'], tuft: ['a...a..', '.a.a..a', '.ba.ba.', '..bbb..'],
  petal: ['.aab', 'aabb', '.bb.'], pebble: ['.aa..', 'aabb.', 'bbbcc', '.ccc.'], stone: ['..aaa...', '.aabbb..', 'aabbbbcc', 'bbbbcccc', '.cccccc.'], leaf: ['...aab', '.aaabb', 'aabab.', '.bab..', 'c.....'], twig: ['a......aa.', '.aa..aa...', '...bab....', '..b..aa...'],
  crack: ['a...........', '.aa.........', '...aa...a...', '..a..aaa.a..', '.a......a.aa', '.........a..'], drift: ['.....aaaaaaa....', '..aaa.......aa..', 'aa............a.'], shell: ['..a.a..', '.ababa.', 'ababaab', '.abbba.', '..ccc..'], star: ['...a...', '..aba..', 'aabbbaa', '.abbba.', '.ab.ba.', 'a.....a'],
  cap: ['..aaaa..', '.abaaba.', 'aaaaaaba', '.ddccdd.', '...cc...', '...cd...'], shard: ['...a.', '..ab.', '.aab.', '.abbb', 'aabb.', '.bbb.'], bone: ['aa.....aa', '.aaaaaaa.', 'ab.bbb.ab'], spark: ['ab', 'b.'], feather: ['....aa', '..aaab', '.aabb.', 'c.b...'], scrap: ['.aaaa.', 'aaabab', 'abaaaa', '.bbbb.'], weed: ['a..a.', '.a.a.a', '.baba.', '..bb..'], bubble: ['.aa.', 'a..a', 'a..a', '.aa.'],
} satisfies Record<string, string[]>;
const bit = (art: keyof typeof ART, odds: number, n: number, ...ink: string[]): Bit => ({ art: ART[art], ink: ink.map((q) => q.split(' ')), odds, n });
const STEM = '#456229 #5f833a';
export const FLOOR: Record<string, Floor> = {
  frost: { loose: true, calm: [0.2, 0.5], bits: [bit('drift', 40, 2, '#cfdff2'), bit('twig', 9, 1, '#8f7a6a #b7a596'), bit('stone', 7, 2, '#e9f1fa #b9c9de #8c9fbd'), bit('weed', 8, 2, '#b99f6c #8f7a50')] },
  ash: { loose: true, calm: [0.3, 0.62], bits: [bit('spark', 26, 5, '#ff8a3c #a8401f'), bit('pebble', 16, 3, '#8d8384 #5f5657 #2c2628'), bit('stone', 6, 1, '#7d7374 #554c4e #2a2426'), bit('crack', 16, 1, '#251d1c')] },
  verdant: { loose: true, calm: [0.36, 0.7], bits: [bit('blades', 30, 4, '#7ea25a #557538', '#94b56b #64864a'), bit('daisy', 15, 5, '#f6f2e2 #e5b93e '+STEM, '#cfdcf6 #f0d060 '+STEM), bit('bud', 9, 4, '#e88fb0 #b95c80 '+STEM), bit('stone', 5, 1, '#c3c9b0 #929a80 #626b56')] },
  fungal: { loose: true, calm: [0.3, 0.6], bits: [bit('cap', 16, 3, '#a777d6 #e6d2fa #cfc6ae #6d4a94', '#4fc4a4 #c8f6e6 #cfc6ae #2c7f6a'), bit('spark', 24, 5, '#8ff0d4 #4b9c86', '#d3b4f4 #7f62a6'), bit('blades', 18, 3, '#3a7768 #28564d')] },
  glass: { loose: true, calm: [0.42, 0.74], bits: [bit('drift', 44, 3, '#c68b4d', '#f7d6a6'), bit('pebble', 14, 3, '#f3d0a0 #b98352 #865834'), bit('shard', 9, 2, '#d6fff0 #79cdb4')] },
  drowned: { loose: true, calm: [0.4, 0.74], bits: [bit('shell', 13, 2, '#f4e4cf #d3a48a #a47a66', '#eef0f1 #a9b4b8 #7c888c'), bit('pebble', 18, 4, '#c6cbb6 #8a917c #60684f'), bit('blades', 16, 3, '#7c9147 #566a32'), bit('star', 4, 1, '#e59a62 #c9713f')] },
  meadow: { loose: true, calm: [0.42, 0.76], tone: '#808233', bits: [bit('blades', 30, 4, '#777f2a #4f5a18', '#aaa844 #7d802c'), bit('daisy', 16, 6, '#f8f3e0 #e8a02c #465417 #5f6d22', '#f3c33c #a8521a #465417 #5f6d22'), bit('bud', 14, 5, '#e2503a #a22b1c #465417 #5f6d22'), bit('stone', 4, 1, '#c2ba92 #948b68 #625a3a')] },
  crystal: { loose: true, calm: [0.28, 0.6], bits: [bit('shard', 15, 3, '#d6c1ff #9372e0', '#d0fff5 #62cfc0'), bit('pebble', 14, 2, '#efe8fb #b2a4d2 #8576ae'), bit('crack', 9, 1, '#a898cc')] },
  city: { calm: [0.12, 0.42], bits: [bit('weed', 24, 3, '#83a062 #587342'), bit('scrap', 8, 1, '#ded8c8 #a39d8c'), bit('crack', 18, 1, '#4a4a48'), bit('pebble', 14, 3, '#a4a4a0 #7b7b78 #494947'), bit('leaf', 8, 2, '#a88746 #7a5c2c #5a4220')] },
  autumn: { loose: true, calm: [0.46, 0.8], tone: '#a65a2a', bits: [bit('leaf', 46, 5, '#f0b838 #bf7a1e #7a4414', '#9a3218 #6b1f0f #4c160c', '#e0702c #a4441a #6b2c12'), bit('petal', 40, 6, '#eab032 #a8631a', '#8f2c14 #651c0e'), bit('twig', 14, 1, '#5b3219 #7d4a26'), bit('cap', 5, 2, '#c8412a #f7e9d6 #ecdcc0 #7f2417')] },
  bloom: { loose: true, calm: [0.36, 0.7], bits: [bit('petal', 44, 7, '#f7a6d0 #dd7cb0', '#fff3fa #efbcdc'), bit('blades', 20, 3, '#7cc4a0 #57987a'), bit('daisy', 12, 4, '#fff7ea #f0b440 #57987a #7cc4a0', '#f39ac6 #fbe08a #57987a #7cc4a0')] },
  neon: { calm: [0.24, 0.55], bits: [bit('scrap', 8, 1, '#b2a7d2 #6f6394'), bit('spark', 16, 3, '#ff8fde #8f3f8a', '#7deaff #38839c'), bit('pebble', 8, 2, '#8b7db2 #5b4d80 #31274d')] },
  sky: { loose: true, calm: [0.38, 0.72], tone: '#6db25d', bits: [bit('blades', 28, 4, '#8fd070 #4f9343', '#66ab54 #418038'), bit('daisy', 15, 5, '#ffffff #f3cf4e #3f7d38 #5fa04c', '#dfe8ff #f3cf4e #3f7d38 #5fa04c'), bit('feather', 6, 1, '#ffffff #cbd8ee #9fb0cc')] },
  reef: { loose: true, calm: [0.36, 0.7], tone: '#63cbbd', bits: [bit('shell', 15, 2, '#fff2e4 #f0a78c #b9735c', '#ffe6f1 #e88fb4 #ab5c80'), bit('star', 8, 1, '#ff9d6e #e0683f'), bit('bubble', 12, 3, '#d8fff8'), bit('pebble', 10, 3, '#c4f2e8 #6fb3a8 #3f8a82')] },
  bone: { loose: true, calm: [0.24, 0.55], bits: [bit('crack', 24, 1, '#c4b08b'), bit('bone', 11, 2, '#fffef8 #b8a682'), bit('pebble', 14, 3, '#fdf6e6 #cdbd9c #98875f'), bit('stone', 5, 1, '#f8efdb #c6b590 #92815a')] },
  zero: { loose: true, calm: [0.34, 0.66], bits: [bit('crack', 16, 1, '#918e88'), bit('pebble', 12, 2, '#dedbd6 #a7a49e #75726c')] },
  roots: { loose: true, calm: [0.26, 0.56], bits: [bit('twig', 18, 2, '#45361b #6d5833'), bit('cap', 10, 3, '#d8a45c #f9ebc6 #cdbb96 #8a6231'), bit('pebble', 14, 2, '#a89668 #7a693f #473b22')] },
  crypt: { calm: [0.16, 0.4], bits: [bit('bone', 11, 1, '#efeadb #9c9684'), bit('crack', 14, 1, '#626160')] }, deep: { calm: [0.12, 0.36], bits: [bit('weed', 16, 2, '#7a9664 #54703f'), bit('crack', 14, 1, '#564c5d')] },
  water: { calm: [0.14, 0.4], bits: [bit('weed', 24, 3, '#86aa62 #557a40')] }, works: { calm: [0.16, 0.42], bits: [bit('scrap', 8, 1, '#a48f72 #6e5a42'), bit('crack', 10, 1, '#484949')] }, fire: { calm: [0.08, 0.3], bits: [bit('spark', 16, 4, '#ff8a3c #a8401f')] },
  // What’s at the bottom of the sea, when it’s out.
  bed: { loose: true, calm: [0.4, 0.72], bits: [bit('shell', 13, 2, '#f7ead2 #cfa684 #8f6a52', '#e9eef0 #9fb0b8 #6d7d88'), bit('weed', 26, 3, '#6f8f52 #4d6b3c', '#5d8a72 #3f6656'), bit('pebble', 24, 4, '#c9b592 #927a5a #5c4836'), bit('star', 4, 1, '#e08a5a #b8603a'), bit('drift', 22, 2, '#e9d3a8', '#a88a62')] },
  ice: { calm: [0.18, 0.44] }, loft: { calm: [0.16, 0.4] },
  // Water, and whatever a country has instead. Where there’s something floating on it, that’s in drifts as well.
  '~': { loose: true, calm: [0.26, 0.56] }, 'autumn~': { loose: true, calm: [0.6, 0.94], tone: '#0f1a58' }, 'ash~': { loose: true, calm: [0.12, 0.36] }, 'fire~': { loose: true, calm: [0.16, 0.44] }, 'city~': { loose: true, calm: [0.5, 0.86], tone: '#3a5356' },
  'neon~': { loose: true, calm: [0.3, 0.7], tone: '#030818' }, 'frost~': { calm: [0.2, 0.5] }, 'glass~': { calm: [0.12, 0.36] }, 'reef~': { calm: [0.24, 0.55] }, 'sky~': { calm: [0.34, 0.82], tone: '#83cbff' }, 'loft~': { calm: [0.4, 0.9], tone: '#0a8cff' }, 'works~': { calm: [0.3, 0.75], tone: '#1a1a20' }, 'zero~': { calm: [0, 0] },
  // Paths. Most are laid by somebody, and only worn.
  '-': { calm: [0.12, 0.36] }, 'ash-': { loose: true, calm: [0.32, 0.62] }, 'city-': { loose: true, calm: [0.34, 0.66] }, 'fungal-': { loose: true, calm: [0.32, 0.62] }, 'verdant-': { loose: true, calm: [0.34, 0.66], bits: [bit('pebble', 16, 3, '#b98a56 #7a4d1d #56340f'), bit('twig', 8, 1, '#5b3512 #a06a34')] }, 'frost-': { loose: true, calm: [0.24, 0.52] },
};

/** Things that only have to be made once for each kind of tile: it, its reflection, and all of it mixed together. */
interface Kit { plain: HTMLCanvasElement; back: HTMLCanvasElement; tone: [number, number, number] }
const kits = new Map<string, Kit>();
function kit(tiles: string, pg: CanvasImageSource, sx: number, sy: number, own?: string): Kit {
  const hit = kits.get(tiles); if (hit) return hit;
  const make = () => { const c = document.createElement('canvas'); c.width = c.height = TILE; return c; }, plain = make(), back = make(), p = plain.getContext('2d', { willReadFrequently: true })!, b = back.getContext('2d')!;
  p.drawImage(pg, sx, sy, TILE, TILE, 0, 0, TILE, TILE); b.translate(TILE, 0); b.scale(-1, 1); b.drawImage(plain, 0, 0);
  let tone: Kit['tone'] = own ? [1, 3, 5].map((i) => parseInt(own.slice(i, i + 2), 16)) as Kit['tone'] : [128, 128, 128];
  if (!own) try { const d = p.getImageData(0, 0, TILE, TILE).data, q = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) q[j]! += d[i + j]! / (TILE * TILE); tone = q as Kit['tone']; } catch { /* a page that won’t let its pictures be read back */ }
  const k = { plain, back, tone }; kits.set(tiles, k); return k;
}
/** A wash of one colour whose strength changes gently from place to place. It’s worked out for every sixteenth pixel, with one to spare all round so that neighbours meet, and stretched. */
const STEP = 16;
const washes = new Map<number, HTMLCanvasElement>();
export function wash(x: CanvasRenderingContext2D, X0: number, Y0: number, size: number, at: (X: number, Y: number) => [number, number, number, number]): void {
  const n = size / STEP + 2; let c = washes.get(n); if (!c) { c = document.createElement('canvas'); c.width = c.height = n; washes.set(n, c); }
  const q = c.getContext('2d')!, im = q.createImageData(n, n);
  for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const v = at(X0 + (a - 0.5) * STEP, Y0 + (b - 0.5) * STEP), o = (b * n + a) * 4; im.data[o] = v[0]; im.data[o + 1] = v[1]; im.data[o + 2] = v[2]; im.data[o + 3] = v[3] * 255; }
  q.putImageData(im, 0, 0); const was = x.imageSmoothingEnabled; x.imageSmoothingEnabled = true; x.drawImage(c, -STEP, -STEP, n * STEP, n * STEP); x.imageSmoothingEnabled = was;
}
/** Lays one square of floor. `part` is nothing for the land, ~ for the water and - for a path. `X0`, `Y0` is where it is in the world, so that it meets the next. */
export function lay(x: CanvasRenderingContext2D, tiles: string, part: '' | '~' | '-', pg: CanvasImageSource, sx: number, sy: number, seed: number, X0: number, Y0: number, size: number): void {
  const F = FLOOR[tiles + part] ?? FLOOR[part], k = kit(tiles + part, pg, sx, sy, F?.tone), s = hash32(seed, part === '~' ? 0xf2 : part ? 0xf3 : 0xf1), plain = x.createPattern(k.plain, 'repeat')!; x.fillStyle = plain; x.fillRect(0, 0, size, size);
  if (!F) return;
  if (F.loose) {
    // Three more ways of laying the same tile, a few paces across each. Eight pixels at a time: finer than that and nobody could tell.
    const B = 8, back = x.createPattern(k.back, 'repeat')!, ways: Path2D[] = [new Path2D(), new Path2D(), new Path2D()], n = size / B;
    for (let b = 0; b < n; b++) { let from = 0, was = -1; for (let a = 0; a <= n; a++) { const X = X0 + a * B, Y = Y0 + b * B, r = (hash32(s, hash32(X, Y)) % 100) / 700 - 0.07, w = a === n ? -1 : (noise2(s + 1, X / 62, Y / 54) + r > 0.5 ? 1 : 0) + (noise2(s + 2, X / 51, Y / 66) + r > 0.5 ? 2 : 0); if (w === was) continue; if (was > 0) ways[was - 1]!.rect(from * B, b * B, (a - from) * B, B); from = a; was = w; } }
    for (const [i, p, dx, dy] of [[0, plain, 8, 16], [1, back, 16, 8], [2, back, 24, 24]] as const) { x.save(); x.clip(ways[i]!); x.translate(dx - TILE, dy - TILE); x.fillStyle = p; x.fillRect(0, 0, size + TILE * 2, size + TILE * 2); x.restore(); }
  }
  const [mid, top] = F.calm, [r, g, b] = k.tone; wash(x, X0, Y0, size, (X, Y) => [r, g, b, clamp(mid + (noise2(s + 3, X / 118, Y / 96) * 0.6 + noise2(s + 4, X / 44, Y / 38) * 0.4 - 0.5) * 1.9 * (top - mid) + 0.02, 0, top)]);
  // What’s lying about. Each place is dealt out by where it is, and looked at from every square it could reach into.
  const P = 64; if (F.bits) for (let v = Math.floor(Y0 / P) - 1; v <= (Y0 + size) / P; v++) for (let u = Math.floor(X0 / P) - 1; u <= (X0 + size) / P; u++) for (let i = 0; i < F.bits.length; i++) {
    const t = F.bits[i]!; let h = hash32(hash32(s, u * 7 + i), v); const roll = (n: number) => (h = hash32(h, 0x9d)) % n; if (roll(100) >= t.odds) continue;
    const cx = u * P + roll(P), cy = v * P + roll(P), wide = 16 + t.n * 9;
    for (let c = Math.ceil(t.n / 2) + roll(Math.ceil(t.n / 2)); c > 0; c--) { const ink = t.ink[roll(t.ink.length)]!, flip = roll(2), px = cx + roll(wide) - wide / 2 - X0 | 0, py = cy + roll(wide) * 0.7 - wide * 0.35 - Y0 | 0; if (px < -16 || py < -8 || px > size || py > size) continue;
      t.art.forEach((l, dy) => { for (let dx = 0; dx < l.length; dx++) { const q = l.charCodeAt(flip ? l.length - 1 - dx : dx) - 97; if (q >= 0) { x.fillStyle = ink[q] ?? ink[0]!; x.fillRect(px + dx, py + dy, 1, 1); } } }); }
  }
}
