// Draws the world. Reads game state, never changes it.
import { bird } from './birds.ts';
import { clamp, damp, dir8, dist, TAU } from '../engine/math.ts';
import { noise2 } from '../engine/rng.ts';
import { draw, frames, has, image, imageNow, rect, spriteUrl, text, textImg, viewFor, type View } from '../engine/gfx.ts';
import { input } from '../engine/input.ts';
import { keyName } from '../engine/keys.ts';
import { padName } from '../engine/pads.ts';
import { WEAPONS } from '../content/weapons.ts';
import { TILE, T_FLAT, T_LIQUID, T_PATH, type GameMap, type Prop } from '../world/map.ts';
import type { Act, Actor } from './actor.ts';
import { decoy } from './aid.ts';
import { MINUTE, playerState, setMouseWorld } from './combat.ts';
import { edges } from './edges.ts';
import { ROUND, SPARE } from '../world/road.ts';
import { between } from '../world/tide.ts';
import { coming, letGo } from './again.ts';
import { fill, patches, sheet, stale, type Sheet } from './tidewater.ts';
import { lay, wash } from './floor.ts';
import { gust, lean, panes, prints, PRINT_LIFE, star, trail } from './ambient.ts';
import { indoors } from './home.ts';
import { cardRack, homeFlash, homeThing, homeWalls } from './homeart.ts';
import { G, type Ajar, type Fx } from './game.ts';
import { rate, waits, world as slowly } from './pace.ts';
import { ALONE, GROWN, turned } from './wane.ts';
import { rule } from './rare/rules.ts';
import { DOOR, HOLD } from './gun.ts';
import { recallTime } from './places.ts';
import * as S from './state.ts';
import { front, GOES, leftOf, rim as rimOf, sideOf, within } from './ground.ts';
import { glowOf } from './wedge.ts';
import type { Biome, Weather } from '../world/profile.ts';
import type { Does } from '../world/wedges.ts';

const CH = 512, UP = 8;
let cv: HTMLCanvasElement, cx: CanvasRenderingContext2D, lightCv: HTMLCanvasElement, lx: CanvasRenderingContext2D;
let fitted: unknown = null, wasRoom = false;
let view: View = { w: 480, h: 270, scale: 3, css: 3 }, zoom = 1, frameNo = 0;
let atlasPage: (i: number) => HTMLImageElement | HTMLCanvasElement;
const chunks = new Map<string, HTMLCanvasElement>();
let chunkMap: GameMap | null = null;
export const PAL = { ink: '#1a1420', paper: '#f4e3c1', teal: '#4fe8d0', amber: '#ffb45e' };

export function initRender(canvas: HTMLCanvasElement, page: (i: number) => HTMLImageElement | HTMLCanvasElement): void {
  cv = canvas;
  cx = cv.getContext('2d', { alpha: false })!;
  lightCv = document.createElement('canvas');
  lx = lightCv.getContext('2d')!;
  atlasPage = page;
  resize(true);
  setMouseWorld(() => ({ x: input.mouse.x / view.css + G.cam.x - view.w / 2, y: input.mouse.y / view.css + G.cam.y - view.h / 2 }));
}
/** Folding or unfolding changes the window: ease from the old framing to the new one. */
export function resize(now = false): void {
  const v = viewFor(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1, G.map?.kind === 'interior' ? { w: G.map.pw, h: G.map.ph } : undefined), old = view.css * zoom;
  fitted = G.map;
  view = v;
  cv.width = v.w + 2; cv.height = v.h + 2;
  cv.style.width = (v.w + 2) * v.css + 'px'; cv.style.height = (v.h + 2) * v.css + 'px';
  lightCv.width = v.w + 2; lightCv.height = v.h + 2;
  G.view = { w: v.w, h: v.h };
  zoom = now ? 1 : clamp(old / v.css, 0.72, 1.6);
  if (G.map) G.clampCam();
}
export const viewNow = () => view;

// ---- ground ------------------------------------------------------------------------------------
/** The square being painted ahead of time, a little in each frame. They all share the same few sheets of scrap paper, so there’s only ever one on the go. */
let job: { k: string; it: Generator<void, void> } | null = null;
function chunk(m: GameMap, i: number, j: number): HTMLCanvasElement {
  if (chunkMap !== m) { chunks.clear(); seas.clear(); chunkMap = m; job = null; }
  if (m.loop) i = turn(m, i);
  const k = i + ',' + j, hit = chunks.get(k);
  if (hit) return hit;
  // Wanted now. Whatever was half done is finished first.
  if (job) { while (!job.it.next().done); job = null; const done = chunks.get(k); if (done) return done; }
  for (const it = paint(m, i, j); !it.next().done;);
  return chunks.get(k)!;
}
/** Gets on with the nearest square that will be wanted soon, for a few thousandths of a second. */
function ahead(m: GameMap, i0: number, j0: number, i1: number, j1: number): void {
  if (!job) {
    let best = 1e9, at: [number, number] | null = null; const px = G.player.x + G.player.fx * 160, py = G.player.y + G.player.fy * 160;
    for (let j = Math.max(0, j0 - 1); j <= j1 + 1; j++) for (let i = Math.max(0, i0 - 1); i <= i1 + 1; i++) if (i * CH < m.pw && j * CH < m.ph && !chunks.has((m.loop ? turn(m, i) : i) + ',' + j)) { const d = Math.hypot((i + 0.5) * CH - px, (j + 0.5) * CH - py); if (d < best) { best = d; at = [i, j]; } }
    if (!at) return; if (m.loop) at = [turn(m, at[0]), at[1]]; job = { k: at.join(), it: paint(m, at[0], at[1]) };
  }
  for (const until = performance.now() + 3.5; performance.now() < until;) if (job.it.next().done) { job = null; return; }
}
/** Where the road goes round there are only so many squares, and they come up again. */
const turn = (m: GameMap, i: number): number => { const n = m.loop! / CH; return ((i % n) + n) % n; };
/** Paints one square, stopping for breath wherever it says `yield`. */
function* paint(m: GameMap, i: number, j: number): Generator<void, void> {
  const c = yield* square(m, i, j);
  // The first square’s left edge has to meet the last one’s right. So the ground that would have come next is laid over it, and thins out.
  if (m.loop && i === 0) { const o = yield* square(m, m.loop / CH, j), q = o.getContext('2d')!, g = q.createLinearGradient(0, 0, 220, 0); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); q.globalCompositeOperation = 'destination-in'; q.fillStyle = g; q.fillRect(0, 0, CH, CH); c.getContext('2d')!.drawImage(o, 0, 0); }
  if (chunks.size > 26) { const old = chunks.keys().next().value!; chunks.delete(old); seas.delete(old); }
  chunks.set(i + ',' + j, c);
}
function* square(m: GameMap, i: number, j: number): Generator<void, HTMLCanvasElement> {
  const c = document.createElement('canvas'), x = c.getContext('2d')!, r = rect('tiles_' + m.tiles)!, pg = atlasPage(r[0]), n = CH / TILE, raw = m.profile?.tint ?? 0, tint = m.tiles === 'fire' ? clamp(raw, -10, 10) : raw;  // lava is lava, wherever you are
  c.width = c.height = CH;
  if (tint) x.filter = `hue-rotate(${tint}deg)`;
  // Painted first and tinted after, all at once, which is a great deal quicker than tinting every tile.
  if (m.organic) { rawCv ??= scratch(); yield* stitched(m, i, j, rawCv.getContext('2d')!); x.drawImage(rawCv, 0, 0); }
  else for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
    const X = i * n + a, Y = j * n + b, q = [m.c(X, Y), m.c(X + 1, Y), m.c(X, Y + 1), m.c(X + 1, Y + 1)];
    if (X >= m.w || Y >= m.h || X < 0 || Y < 0) { x.fillStyle = '#000'; x.fillRect(a * TILE, b * TILE, TILE, TILE); continue; }
    const liq = q.includes(T_LIQUID), t = liq ? T_LIQUID : T_PATH, id = (q[0] === t ? 8 : 0) + (q[1] === t ? 4 : 0) + (q[2] === t ? 2 : 0) + (q[3] === t ? 1 : 0);
    x.drawImage(pg, r[1] + id * TILE, r[2] + (liq || id === 0 ? 0 : TILE), TILE, TILE, a * TILE, b * TILE, TILE, TILE);
  }
  x.filter = 'none'; yield;
  // Broad light and dark patches stop the ground from reading as a grid.
  const s = (m.profile?.seed ?? 7) & 0xffff;
  wash(x, i * CH, j * CH, CH, (X, Y) => { const v = noise2(s, X / 150, Y / 130) * 0.65 + noise2(s + 5, X / 46, Y / 40) * 0.35 - 0.5, a = Math.min(0.15, Math.abs(v) * 0.3); return v < 0 ? [28, 18, 51, a] : [255, 243, 208, a]; });
  if (m.tide) seas.set(i + ',' + j, yield* sheet(atlasPage, CH, i * CH, j * CH, (X, Y) => m.tide!.at(X, Y), m.tiles, m.profile?.seed ?? 7, tint, patches(s, i * CH, j * CH, CH)));
  return c;
}
/** The water for each square, in a world where it comes and goes. */
const seas = new Map<string, Sheet>();
const shoreOf = (tiles: string): [[number, number, number], [number, number, number]] => [hex(RIM[tiles]?.foam ?? '#e8fbff'), hex(RIM[tiles]?.bank ?? '#2c2430')];
function tideOver(m: GameMap, i0: number, j0: number, i1: number, j1: number): void {
  // It breathes a little even when it’s stopped. There’s only time for one square in each frame, so it’s whichever’s furthest behind.
  const lv = m.tide!.lv, now = lv <= 0.004 ? -0.2 : lv + (G.set.lean ? 0 : Math.sin(G.time * 1.3) * 0.014), [foam, bank] = shoreOf(m.tiles), l: Sheet[] = [];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = seas.get(i + ',' + j); if (!q) continue; if (q.at < 0) fill(q, now, foam, bank); else if (stale(q, now)) l.push(q); }
  l.sort((a, b) => (a.seen ?? 0) - (b.seen ?? 0)); for (const q of l.slice(0, 1)) { fill(q, now, foam, bank); q.seen = frameNo; }
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = seas.get(i + ',' + j); if (q && q.at > q.lo - 9) cx.drawImage(q.out, i * CH - ox, j * CH - oy); }
}
/** How far up something the water’s come. */
function deep(x: number, y: number): number {
  const m = G.map, w = G.ajar.find((q) => q.sea && q.k >= 1 && within(q, x, y)); if (w) { const s = w.sea!; return Math.max(0, s.lv - between(s.h, s.W, s.W, x - s.X0, y - s.Y0)) * 92; }
  return m.tide && !m.held.has(m.cell(x, y)) ? Math.max(0, m.tide.lv - Math.max(0, m.tide.at(x, y))) * 92 : 0;
}
const scratch = () => { const c = document.createElement('canvas'); c.width = c.height = CH; return c; };
const seenCols = new Map<string, [string, string, string] | null>();
/** What colour the ground, the water and the paths really are here, once this world has tinted them. The maps are drawn with these. Null when it cannot be read. */
export function groundColours(m: GameMap): [string, string, string] | null {
  const tint = m.tiles === 'fire' ? clamp(m.profile?.tint ?? 0, -10, 10) : m.profile?.tint ?? 0, k = m.tiles + tint, hit = seenCols.get(k); if (hit !== undefined) return hit;
  let out: [string, string, string] | null = null; const r = rect('tiles_' + m.tiles);
  try {
    if (r) {
      const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = TILE * 3; c.height = TILE; if (tint) x.filter = `hue-rotate(${tint}deg)`;
      for (const [i, sx, sy] of [[0, 0, 0], [1, 15 * TILE, 0], [2, 15 * TILE, TILE]] as const) x.drawImage(atlasPage(r[0]), r[1] + sx, r[2] + sy, TILE, TILE, i * TILE, 0, TILE, TILE);
      const mean = (i: number): [number, number, number] => { const d = x.getImageData(i * TILE, 0, TILE, TILE).data, q: [number, number, number] = [0, 0, 0]; for (let n = 0; n < d.length; n += 4) for (let j = 0; j < 3; j++) q[j] += d[n + j]! / (TILE * TILE); return q; };
      const lum = (q: number[]) => q[0]! * 0.3 + q[1]! * 0.59 + q[2]! * 0.11, move = (q: [number, number, number], by: number): [number, number, number] => [q[0] + by, q[1] + by, q[2] + by];
      const land = mean(0); let wet = mean(1), way = mean(2);
      // Three things that are nearly one colour are no use on a map.
      if (Math.abs(lum(way) - lum(land)) < 20) way = move(way, 26); if (Math.abs(lum(wet) - lum(land)) < 22) wet = move(wet, -34);
      const css = (q: number[]) => `rgb(${q.map((v) => Math.round(clamp(v, 0, 255))).join()})`; out = [css(land), css(wet), css(way)];
    }
  } catch { /* a page that will not let its pictures be read back */ }
  seenCols.set(k, out); return out;
}
let rawCv: HTMLCanvasElement | null = null, maskCv: HTMLCanvasElement | null = null, layCv: HTMLCanvasElement | null = null;
const RIM: Record<string, { foam: string; bank: string }> = {
  frost: { foam: '#ffffff', bank: '#7fa6dc' }, ash: { foam: '#ffe27a', bank: '#1c0a10' }, glass: { foam: '#d8ffe9', bank: '#7c5638' }, fungal: { foam: '#d9b8ff', bank: '#101a2c' },
  drowned: { foam: '#e6fff6', bank: '#2b4038' }, crystal: { foam: '#ffe9ff', bank: '#2c1a44' }, zero: { foam: '#b9c4b4', bank: '#1c1a22' }, neon: { foam: '#7dfcff', bank: '#0c0a1c' },
  bloom: { foam: '#fff2c4', bank: '#7a3d2c' }, sky: { foam: '#ffffff', bank: '#7f6a9c' }, bone: { foam: '#ffb0a0', bank: '#2a1418' }, reef: { foam: '#f2fffb', bank: '#1d4a5c' },
};
const hex = (c: string): [number, number, number] => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
/** Worlds with a seam are painted twice, once per side, and joined along a thin bright thread. */
function* stitched(m: GameMap, i: number, j: number, x: CanvasRenderingContext2D): Generator<void, void> {
  if (!m.tiles2) { yield* organic(m, i * CH, j * CH, x, m.tiles); return; }
  const X0 = i * CH, Y0 = j * CH; let lo = 1e9, hi = -1e9;
  for (let b = 0; b <= CH; b += 32) for (let a = 0; a <= CH; a += 32) { const v = m.side(X0 + a, Y0 + b); lo = Math.min(lo, v); hi = Math.max(hi, v); }
  if (hi < -0.25) { yield* organic(m, i * CH, j * CH, x, m.tiles); return; }
  if (lo > 0.25) { yield* organic(m, i * CH, j * CH, x, m.tiles2); return; }
  yield* organic(m, i * CH, j * CH, x, m.tiles);
  secCv ??= scratch(); seamCv ??= scratch();
  const q = secCv.getContext('2d')!, z = seamCv.getContext('2d')!, mask = z.createImageData(CH, CH), line = z.createImageData(CH, CH), on = new Uint8Array(CH * CH);
  q.globalCompositeOperation = 'copy'; q.fillStyle = '#000'; q.fillRect(0, 0, CH, CH); q.globalCompositeOperation = 'source-over';
  yield* organic(m, i * CH, j * CH, q, m.tiles2); yield;
  for (let y = 0; y < CH; y += 2) for (let a = 0; a < CH; a += 2) if (m.side(X0 + a, Y0 + y) > 0) { const k = y * CH + a; on[k] = on[k + 1] = on[k + CH] = on[k + CH + 1] = 1; }
  yield;
  for (let k = 0; k < CH * CH; k++) {
    if (k % (CH * 64) === 0) yield;
    if (on[k]) mask.data[k * 4 + 3] = 255;
    const edge = on[k] !== on[k + 2] || on[k] !== on[k + CH * 2], near = on[k] !== on[k + 6] || on[k] !== on[k + CH * 6] || on[k] !== on[k - 6] || on[k] !== on[k - CH * 6];
    if (k % CH > CH - 8 || k > CH * (CH - 8) || k % CH < 8 || k < CH * 8) { if (!edge || k % CH > CH - 3 || k > CH * (CH - 3)) continue; }
    if (edge || near) { const o = k * 4; line.data[o] = edge ? 190 : 79; line.data[o + 1] = edge ? 255 : 232; line.data[o + 2] = edge ? 244 : 208; line.data[o + 3] = edge ? 200 : 46; }
  }
  z.putImageData(mask, 0, 0);
  q.globalCompositeOperation = 'destination-in'; q.drawImage(seamCv, 0, 0); q.globalCompositeOperation = 'source-over';
  x.drawImage(secCv, 0, 0);
  z.putImageData(line, 0, 0);
  x.drawImage(seamCv, 0, 0);
}
let secCv: HTMLCanvasElement | null = null, seamCv: HTMLCanvasElement | null = null;
/** What’s at the bottom, once it’s had a look at the sky. */
const SILT: Record<string, string> = { meadow: '182,164,140', verdant: '156,146,121', autumn: '175,151,127', bloom: '204,175,156', reef: '233,218,182', drowned: '145,146,135', fungal: '140,129,151', crystal: '164,151,182', city: '151,148,151', neon: '121,114,140', frost: '202,218,234', ash: '118,103,103', glass: '226,198,154', bone: '212,194,169', sky: '222,226,242', zero: '150,150,145' };
/** Fills a chunk with ground, then lays paths and liquid over it along smooth, slightly ragged edges. */
function* organic(m: GameMap, X0: number, Y0: number, x: CanvasRenderingContext2D, tiles: string, size = CH, seed = m.profile?.seed ?? 7, dry = false): Generator<void, void> {
  const r = rect('tiles_' + tiles)!, pg = atlasPage(r[0]), sx = r[1], sy = r[2], n = size / TILE, W = m.w + 1;
  lay(x, tiles, '', pg, sx, sy, seed, X0, Y0, size); yield;
  maskCv ??= scratch(); layCv ??= scratch();
  const mx = maskCv.getContext('2d')!, l = layCv.getContext('2d')!, R = size + UP * 2;
  // With the water off it, wherever there was water there’s the bottom instead.
  for (const [t, low] of (dry ? [[T_PATH], [T_LIQUID, true]] : m.flats ? [[T_PATH], [T_FLAT, true], [T_LIQUID]] : [[T_PATH], [T_LIQUID]]) as [number, boolean?][]) {
    const f = m.field(t), on = new Uint8Array(R * R), sand = low && !dry && m.tide && tiles === m.tiles ? m.tide : undefined;
    let any = !!sand;
    // Wherever the sea ever gets to looks as if it has. You can tell what’s going under by what you’re standing on.
    if (sand) for (let v = 0; v < R; v++) { if (v % 12 === 0) yield; for (let u = 0; u < R; u++) { const X = X0 + u - UP, Y = Y0 + v - UP; if (sand.at(X, Y) + (m.wobble(X, Y) - 0.02) * 0.2 < 0.95) on[v * R + u] = 1; } }
    else for (let b = -1; b <= n; b++) { if (any) yield; for (let a = -1; a <= n; a++) {
      const tx = X0 / TILE + a, ty = Y0 / TILE + b;
      if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) continue;
      const k = ty * W + tx, q0 = f[k]!, q1 = f[k + 1]!, q2 = f[k + W]!, q3 = f[k + W + 1]!, lo = Math.min(q0, q1, q2, q3), hi = Math.max(q0, q1, q2, q3);
      if (hi <= 0.2) continue;
      any = true;
      for (let v = 0; v < TILE; v++) {
        const py = b * TILE + v + UP; if (py < 0 || py >= R) continue;
        for (let u = 0; u < TILE; u++) {
          const px = a * TILE + u + UP; if (px < 0 || px >= R) continue;
          if (lo >= 0.8) { on[py * R + px] = 1; continue; }
          const fu = u / TILE, fv = v / TILE, q = (q0 * (1 - fu) + q1 * fu) * (1 - fv) + (q2 * (1 - fu) + q3 * fu) * fv;
          if (q >= 0.8 || q > 0.2 && q + m.wobble(tx * TILE + u, ty * TILE + v) > 0.5) on[py * R + px] = 1;
        }
      }
    } }
    if (!any) continue;
    const mask = mx.createImageData(size, size), rim = x.createImageData(size, size), md = mask.data, rd = rim.data, look = RIM[tiles], foam = hex(look?.foam ?? '#e8fbff'), bank = hex(look?.bank ?? '#2c2430'), liq = t === T_LIQUID && !low;
    for (let y = 0; y < size; y++) { if (y % 32 === 0) yield; for (let z = 0; z < size; z++) {
      const p = (y + UP) * R + z + UP, o = (y * size + z) * 4, me = on[p]!;
      if (me) md[o + 3] = 255;
      let c: [number, number, number] | null = null, al = 0;
      if (me) {
        const up = !on[p - R] ? 1 : !on[p - R * 2] ? 2 : !on[p - R * 3] ? 3 : !on[p - R * 4] ? 4 : !on[p - R * 5] ? 5 : !on[p - R * 6] ? 6 : 0, near = !on[p - 1] || !on[p + 1] || !on[p + R], near2 = !on[p - 2] || !on[p + 2] || !on[p + R * 2];
        if (liq) { if (up && up < 5) { c = bank; al = up < 4 ? 215 : 150; } else if (up || near) { c = foam; al = 165; } else if (near2) { c = foam; al = 60; } }
        else if (low) { if (up && up < 6) { c = bank; al = up < 3 ? 190 : 110 - up * 12; } else if (near) { c = bank; al = 90; } }
        else if (up && up < 3 || near) { c = [22, 12, 30]; al = up ? 70 : 38; }
      } else if (on[p - 1] || on[p + 1] || on[p - R] || on[p + R]) { c = liq ? bank : [22, 12, 30]; al = liq ? 120 : 46; }
      else if (liq && on[p + R * 2]) { c = [255, 250, 230]; al = 70; }
      if (c) { rd[o] = c[0]; rd[o + 1] = c[1]; rd[o + 2] = c[2]; rd[o + 3] = al; }
    } }
    yield;
    mx.putImageData(mask, 0, 0);
    l.globalCompositeOperation = 'copy'; l.drawImage(maskCv, 0, 0); l.globalCompositeOperation = 'source-in';
    if (!fillCv) { fillCv = scratch(); }
    const g = fillCv.getContext('2d')!;
    if (low) { const bed = rect('tiles_bed'); if (bed) lay(g, 'bed', '', atlasPage(bed[0]), bed[1], bed[2], seed, X0, Y0, size); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${SILT[tiles] ?? SILT.meadow})`; g.fillRect(0, 0, size, size); g.globalCompositeOperation = 'source-over'; }
    else lay(g, tiles, liq ? '~' : '-', pg, sx + 15 * TILE, sy + (liq ? 0 : TILE), seed, X0, Y0, size); yield;
    l.drawImage(fillCv, 0, 0);
    x.drawImage(layCv, 0, 0);
    mx.putImageData(rim, 0, 0);
    x.drawImage(maskCv, 0, 0);
  }
}
let fillCv: HTMLCanvasElement | null = null;
let ox = 0, oy = 0;
const smudges = new Map<string, HTMLCanvasElement>();
/** A room smaller than the screen sits in the glow of itself, not in a black box. Shrinking the picture to a stamp and stretching it back is the cheapest blur there is. */
function surround(m: GameMap, im: HTMLImageElement): void {
  const w = 32, h = 24; let c = smudges.get(m.bg!);
  if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d')!; q.imageSmoothingQuality = 'high'; q.drawImage(im, 0, 0, w, h); smudges.set(m.bg!, c); }
  const k = Math.max(cv.width / (w - 6), cv.height / (h - 6));
  cx.imageSmoothingEnabled = true; cx.globalAlpha = 0.42; cx.drawImage(c, (cv.width - w * k) / 2, (cv.height - h * k) / 2, w * k, h * k); cx.globalAlpha = 1; cx.imageSmoothingEnabled = false;
  for (const e of [14, 9, 5, 2]) { cx.fillStyle = 'rgba(7,6,11,.3)'; cx.fillRect(-ox - e, -oy - e, m.pw + e * 2, m.ph + e * 2); }
}
function ground(m: GameMap): void {
  if (m.bg) {
    cx.fillStyle = '#07060b'; cx.fillRect(0, 0, cv.width, cv.height);
    const im = imageNow(bgUrl(m.bg));
    if (im) { if (m.pw < cv.width - 4 || m.ph < cv.height - 4) surround(m, im); cx.drawImage(im, -ox, -oy); } else void image(bgUrl(m.bg)).catch(() => {});
    return;
  }
  const i0 = Math.floor(ox / CH), j0 = Math.floor(oy / CH), i1 = Math.floor((ox + cv.width) / CH), j1 = Math.floor((oy + cv.height) / CH);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) cx.drawImage(chunk(m, i, j), i * CH - ox, j * CH - oy);
  if (m.tide) tideOver(m, i0, j0, i1, j1);
  // The ground just out of sight gets painted before anybody’s walked to it, so walking never waits.
  ahead(m, i0, j0, i1, j1);
  // Glints on water, ice, lava, void.
  const t = G.time, col = ({ ash: '#ffcf75', frost: '#ffffff', glass: '#fff6d8', fungal: '#d8b8ff', citadel: '#8fd8ff', zero: '#c8d0c0', neon: '#ff8fe0', reef: '#d6fff6', bloom: '#fff2b0', bone: '#ff9a9a', sky: '#ffffff' } as Record<string, string>)[m.tiles] ?? '#e8fbff';
  cx.fillStyle = col;
  for (let y = Math.floor(oy / TILE); y <= (oy + cv.height) / TILE; y++) for (let x = Math.floor(ox / TILE); x <= (ox + cv.width) / TILE; x++) {
    if ((m.c(x, y) !== T_LIQUID || m.c(x + 1, y + 1) !== T_LIQUID || m.c(x + 1, y) !== T_LIQUID || m.c(x, y + 1) !== T_LIQUID) && !(m.tide && m.underAt(x * TILE + 8, y * TILE + 8) && m.underAt(x * TILE + 24, y * TILE + 24))) continue;
    const h = noise2(77, x * 3.7, y * 5.3), p = (t * (0.24 + h * 0.2) + h * 9) % 1;
    if (h < 0.34 || p > 0.4) continue;
    const a = Math.sin((p / 0.4) * Math.PI);
    cx.globalAlpha = a * 0.6;
    const X = x * TILE + ((h * 97) % 24) - ox + 4, Y = y * TILE + ((h * 53) % 24) - oy + 4, w = m.slick ? 1 : 3 + Math.round(a * 4);
    if (m.slick) { cx.fillRect(X, Y - 2, 1, 5); cx.fillRect(X - 2, Y, 5, 1); } else cx.fillRect(X + Math.round(p * 6), Y, w, 1);
  }
  cx.globalAlpha = 1;
}
// ---- a door left ajar ---------------------------------------------------------------------------------------------
/** The ground on the other side, laid over the shape of the ground on this one: their snow, and their ice wherever there’s water here. */
interface Win { /** Where the middle of it was, the last time anybody looked. */ at: number; sea?: Sheet; c: HTMLCanvasElement; X0: number; Y0: number; done: boolean; flakes: { x: number; y: number; v: number; t: number; s: number }[] }
const wins = new Map<Ajar, Win>();
/** What each country’s air does to the colour of the ground, and the light that comes off it. */
const VEIL: Record<Biome, [number, number, number, number]> = { frost: [206, 230, 255, 0.13], glass: [255, 206, 130, 0.14], ash: [255, 120, 60, 0.12], verdant: [150, 230, 120, 0.1], fungal: [190, 140, 255, 0.14], drowned: [110, 170, 190, 0.16], meadow: [255, 244, 170, 0.12], crystal: [170, 200, 255, 0.14], city: [180, 180, 200, 0.12], neon: [255, 120, 220, 0.12], reef: [80, 220, 230, 0.18], autumn: [255, 170, 80, 0.13], sky: [220, 240, 255, 0.14], bloom: [255, 170, 210, 0.13], bone: [240, 214, 170, 0.14] };
const SKY: Record<Biome, string> = { frost: '#bfe2ff', glass: '#ffdc9e', ash: '#ff9a5a', verdant: '#b8f09a', fungal: '#c8a0ff', drowned: '#9fd0e0', meadow: '#fff0b0', crystal: '#c0d0ff', city: '#d0d4e8', neon: '#ff9ae0', reef: '#8ff0f0', autumn: '#ffc080', sky: '#e0f2ff', bloom: '#ffc0dc', bone: '#f4deb4' };
/** Follows the seam of a ring that came from two countries, and shuts in everything to the right of it. */
function seamed(w: Ajar, x: CanvasRenderingContext2D, X: number, Y: number, line = false): void {
  const u = Math.cos(w.an), v = Math.sin(w.an), R = w.r * 1.25; x.beginPath();
  for (let l = -R; l <= R; l += 4) { const o = -(Math.sin(l / 23 + w.s) * 7 + Math.sin(l / 9 - w.s * 2) * 2.5), a = X + u * l - v * o, b = Y + v * l + u * o; if (l === -R) x.moveTo(a, b); else x.lineTo(a, b); }
  if (!line) { x.lineTo(X + u * R - v * R * 1.2, Y + v * R + u * R * 1.2); x.lineTo(X - u * R - v * R * 1.2, Y - v * R + u * R * 1.2); x.closePath(); }
}
function* paintWin(m: GameMap, w: Ajar, q: Win): Generator<void, void> {
  const x = q.c.getContext('2d')!, size = q.c.width, tint = G.profile(w.seed).tint, s = w.seed & 0xffff;
  for (const f of w.other ? [w, w.other] : [w]) {
    const c = document.createElement('canvas'), z = c.getContext('2d')!; c.width = c.height = size;
    yield* organic(m, q.X0, q.Y0, z, f.biome, size, w.seed & 0xffffff, f.does.includes('ebb') || f.does.includes('tide'));
    const [r, g, b, k] = VEIL[f.biome]; wash(z, q.X0, q.Y0, size, (X, Y) => { const v = noise2(s, X / 90, Y / 80); return [r, g, b, k * (0.5 + v)]; });
    if (w.sea && f.does.includes('tide')) { const h = w.sea; q.sea = yield* sheet(atlasPage, size, q.X0, q.Y0, (X, Y) => between(h.h, h.W, h.W, X - h.X0, Y - h.Y0), f.biome, w.seed & 0xffffff, tint, (z) => { z.fillStyle = `rgba(${r},${g},${b},${k * 0.6})`; z.fillRect(0, 0, size, size); }); }
    x.save(); if (f !== w) { seamed(w, x, w.x - q.X0, w.y - q.Y0); x.clip(); } if (tint) x.filter = `hue-rotate(${tint}deg)`; x.drawImage(c, 0, 0); x.restore(); yield;
  }
  // The stitching.
  if (w.other && w.other.biome !== w.biome) for (const [lw, c, a] of [[9, '#4fe8d0', 0.16], [4, '#7ff5e2', 0.34], [1.5, '#e6fffa', 0.85]] as const) { x.lineWidth = lw; x.strokeStyle = c; x.globalAlpha = a; seamed(w, x, w.x - q.X0, w.y - q.Y0, true); x.stroke(); x.globalAlpha = 1; }
  // A little darker just inside the edge, so it looks like something you’re looking into.
  const e = x.createRadialGradient(w.x - q.X0, w.y - q.Y0, w.r * 0.66, w.x - q.X0, w.y - q.Y0, w.r * 1.04); e.addColorStop(0, 'rgba(16,60,84,0)'); e.addColorStop(1, 'rgba(12,54,78,0.42)'); x.fillStyle = e; x.fillRect(0, 0, size, size);
  q.done = true;
}
/** The edge moves a little all the time, the way a flame does. */
function edge(w: Ajar, grow = 0): void {
  const N = 64, t = G.time; cx.beginPath();
  for (let i = 0; i <= N; i++) { const an = (i / N) * TAU, r = rimOf(w, an) * w.k + Math.sin(an * 4 + t * 2.1) * 1.7 + Math.sin(an * 7 - t * 3.3) * 1.1 + grow, x = w.x - ox + Math.cos(an) * r, y = w.y - oy + Math.sin(an) * r; if (i) cx.lineTo(x, y); else cx.moveTo(x, y); }
}
/** The sea in a ring. If half of it’s from somewhere else, it stops at the seam. */
function waves(w: Ajar, q: Win): void {
  const s = q.sea!, lv = w.sea!.lv; if (lv <= 0.004) { s.at = -1; return; } const tiles = w.does.includes('tide') ? w.biome : w.other!.biome, [foam, bank] = shoreOf(tiles); fill(s, lv + (G.set.lean ? 0 : Math.sin(G.time * 2) * 0.012), foam, bank);
  cx.save(); if (w.other && w.does.includes('tide') !== w.other.does.includes('tide')) { seamed(w, cx, w.x - ox, w.y - oy); if (w.does.includes('tide')) { const R = w.r * 1.5; cx.rect(w.x - ox + R, w.y - oy - R, -R * 2, R * 2); cx.clip('evenodd'); } else cx.clip(); }
  cx.drawImage(s.out, q.X0 - ox, q.Y0 - oy); cx.restore();
}
function windows(m: GameMap): void {
  for (const w of wins.keys()) if (!G.ajar.includes(w)) wins.delete(w);
  for (const w of G.ajar) {
    let q = wins.get(w);
    if (!q) {
      const X0 = Math.floor((w.x - w.r * 1.1 - 6) / TILE) * TILE, Y0 = Math.floor((w.y - w.r * 1.1 - 6) / TILE) * TILE, c = document.createElement('canvas'); c.width = c.height = Math.ceil((w.r * 2.2 + 12) / TILE + 1) * TILE; q = { at: w.x, c, X0, Y0, done: false, flakes: [] }; wins.set(w, q);
      // It goes to the front of the queue for the painter, who only has the one set of paper. Whatever was on it is finished first.
      if (job) while (!job.it.next().done); job = { k: 'win', it: paintWin(m, w, q) };
    }
    if (q.at !== w.x) { q.X0 += w.x - q.at; q.at = w.x; }
    if (!q.done && !job) job = { k: 'win', it: paintWin(m, w, q) };
    if (!q.done && w.k >= 1 && job) { while (!job.it.next().done); job = null; }
    // What’s gone back is broken off a piece at a time, and leaves a white edge on whatever’s still there.
    if (w.lost.length && q.done) {
      const x = q.c.getContext('2d')!, X0 = q.X0, Y0 = q.Y0, bite = (grow: number) => { x.beginPath(); for (const c of w.lost) { const h = (c.x * 7 + c.y * 13) >> 3, X = c.x - X0 + (h % 5) - 2, Y = c.y - Y0 + (h % 7) - 3; for (let i = 0; i <= 7; i++) { const an = ((i + (h % 3) / 3) / 7) * TAU, r = 12 + ((h >> i) & 3) + grow; if (i) x.lineTo(X + Math.cos(an) * r, Y + Math.sin(an) * r); else x.moveTo(X + Math.cos(an) * r, Y + Math.sin(an) * r); } } x.fill('nonzero'); };
      x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,255,255,.85)'; bite(2.5); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; bite(0); x.globalCompositeOperation = 'source-over'; w.lost.length = 0;
    }
    const g = glowOf(w), going = leftOf(w) < GOES, X = w.x - ox, Y = w.y - oy; if (X < -w.r - 30 || Y < -w.r - 30 || X > cv.width + w.r + 30 || Y > cv.height + w.r + 30) continue;
    const half = () => { if (!going) return; const f = front(w), ux = Math.cos(w.an), uy = Math.sin(w.an), R = w.r * 1.4; cx.beginPath(); cx.moveTo(X + ux * f - uy * R, Y + uy * f + ux * R); cx.lineTo(X + ux * f + uy * R, Y + uy * f - ux * R); cx.lineTo(X - ux * R + uy * R, Y - uy * R - ux * R); cx.lineTo(X - ux * R - uy * R, Y - uy * R + ux * R); cx.closePath(); cx.clip(); };
    cx.save(); edge(w); cx.clip();
    if (q.done) { cx.globalAlpha = going ? 1 : 0.72 + 0.28 * g; cx.drawImage(q.c, q.X0 - ox, q.Y0 - oy); if (q.sea) waves(w, q); cx.globalAlpha = 1; } else { cx.fillStyle = SKY[w.biome] ?? '#dff'; cx.globalAlpha = 0.8; cx.fillRect(X - w.r * 1.2, Y - w.r * 1.2, w.r * 2.4, w.r * 2.4); cx.globalAlpha = 1; }
    // Light catching on it, where there’s anything to catch.
    if (!going) { for (let i = 0; i < 14; i++) { const h = noise2(91, i * 3.1 + w.s, 4.7), v = noise2(92, i * 5.3, w.s), p = (G.time * (0.2 + h * 0.2) + h * 9) % 1; if (p > 0.4) continue; const a = h * TAU * 2, d = Math.sqrt(v) * w.r * 0.9, wx = w.x + Math.cos(a) * d, wy = w.y + Math.sin(a) * d, c = GLINT[sideOf(w, wx, wy).does.find((e) => GLINT[e])!]; if (!c || w.sea && !m.underAt(wx, wy)) continue; const sx = Math.round(wx - ox), sy = Math.round(wy - oy); cx.fillStyle = c; cx.globalAlpha = Math.sin((p / 0.4) * Math.PI) * 0.8; cx.fillRect(sx, sy - 2, 1, 5); cx.fillRect(sx - 2, sy, 5, 1); } cx.globalAlpha = 1; }
    cx.restore();
    // The edge itself, in the gun’s own colour.
    cx.save(); half(); cx.lineJoin = 'round';
    for (const [lw, c, a] of [[13, '#4fe8d0', 0.1], [7, '#4fe8d0', 0.2], [3, '#7ff5e2', 0.5], [1.4, '#e6fffa', 0.95]] as const) { if (G.set.lean && lw > 4) continue; cx.lineWidth = lw; cx.strokeStyle = c; cx.globalAlpha = a * g; edge(w); cx.stroke(); }
    // Beads of it, running round.
    cx.globalAlpha = g; for (let i = 0; i < 18; i++) { const an = (i / 18) * TAU * 3 + G.time * (i % 2 ? 0.9 : -0.6) + i, r = rimOf(w, an) * w.k + Math.sin(G.time * 5 + i * 2) * 3; cx.fillStyle = i % 3 ? '#ffffff' : '#9ff5e4'; cx.fillRect(Math.round(X + Math.cos(an) * r) - 1, Math.round(Y + Math.sin(an) * r) - 1, 2, 2); }
    cx.restore(); cx.globalAlpha = 1;
    if (w.does.includes('loop')) round(w, X, Y);
  }
}
/** Where you’d come in if you kept walking, faintly. And the bit of the edge by you going slack, once it’s nearly let go. */
function round(w: Ajar, X: number, Y: number): void {
  const p = G.player, q = coming(), l = within(w, p.x, p.y) ? letGo() : 0;
  if (q) { const x = q.x - ox, y = q.y - oy; cx.save(); shadow(x, y - 1, 10, 4, 0.12 * q.k); draw(cx, `ch_${p.sprite}_${dir8(p.fx, p.fy)}`, x, y, { alpha: 0.42 * q.k * (0.85 + 0.15 * Math.sin(G.time * 5)) }); cx.restore(); }
  if (l > 0.05) { const an = Math.atan2(p.y - w.y, p.x - w.x), h = 0.14 + 0.3 * l; cx.save(); cx.lineCap = 'round'; for (const [lw, c, a] of [[11, '#e6fffa', 0.18], [3.4, '#ffffff', 0.9]] as const) { cx.lineWidth = lw; cx.strokeStyle = c; cx.globalAlpha = a * l; cx.beginPath(); for (let i = 0; i <= 10; i++) { const t = an - h + (h * 2 * i) / 10, r = rimOf(w, t) + 7 * l * Math.cos(((i - 5) / 5) * 1.57); if (i) cx.lineTo(X + Math.cos(t) * r, Y + Math.sin(t) * r); else cx.moveTo(X + Math.cos(t) * r, Y + Math.sin(t) * r); } cx.stroke(); } cx.restore(); }
}
/** What twinkles, and in what colour. */
const GLINT: Partial<Record<Does, string>> = { ice: '#ffffff', bounty: '#ffd75e', split: '#e6d0ff', live: '#fff08a', noon: '#fff6d0', thirst: '#ffc8dc', tide: '#e8fbff' };
/** How each sort of weather moves and what it looks like: how fast it goes, its colour, how strong, and how big a speck. */
type Speck = [vx: number, vy: number, c: string, a: number, w: number, h: number];
const FALLS: Record<Weather, (v: number, t: number, s: number) => Speck> = {
  snow: (v, t, s) => [16 + Math.sin(t * 2 + v * 9) * 18, 30 * v, '#ffffff', 0.9, s, s], dust: (v, t) => [120 * v, Math.sin(t * 5) * 10, '#ffe9b8', 0.6, 3, 1], rain: (v) => [-40, 300 * v, '#d0ebfa', 0.75, 1, 8], neonrain: (v, _t, s) => [-26, 280 * v, s > 1 ? '#ff9ae4' : '#9df6ff', 0.8, 1, 8],
  ashfall: (v, t, s) => [-12 + Math.sin(t) * 14, 24 * v, s > 1 ? '#5a5058' : '#ff9a5a', 0.8, s, s], embers: (v, t, s) => [Math.sin(t * 2) * 18, -20 * v, s > 1 ? '#ff7a4a' : '#ffd08a', 0.7 + Math.sin(t * 5) * 0.3, s + 1, s], spores: (v, t, s) => [Math.sin(t * 1.4) * 14, -9 * v, s > 1 ? '#e0b8ff' : '#9dffe0', 0.7 + Math.sin(t * 2) * 0.3, s + 1, s + 1],
  motes: (v, t) => [Math.sin(t * 0.9 + v * 7) * 12, Math.cos(t * 0.8) * 10, '#d8ecff', 0.5 + Math.sin(t * 2.4) * 0.4, 1, 1], petals: (v, t, s) => [26 + Math.sin(t * 1.3) * 26, 18 * v + Math.sin(t * 2) * 8, s > 1 ? '#ffa0c4' : '#fff0f5', 1, Math.sin(t * 5) > 0 ? 4 : 2, 2], leaves: (v, t, s) => [20 + Math.sin(t * 1.3) * 34, 26 * v + Math.cos(t * 1.7) * 14, s > 1 ? '#e8542c' : '#ffb23e', 1, Math.sin(t * 5) > 0 ? 4 : 2, 3],
  bubbles: (v, t, s) => [Math.sin(t * 1.6) * 14, -24 * v, '#d8fff8', 0.65, s + 1, s + 1], fog: (v) => [10 * v, 0, '#e6ecf4', 0.13, 0, 0], clear: (v, t) => [Math.sin(t * 0.7 + v * 5) * 9, -5 * v, '#fffbe0', 0.3 + Math.sin(t * 2.1) * 0.25, 1, 1],
};
/** Their weather, on this side of the door. It gets about a yard past the edge and remembers itself. */
function spill(dt: number): void {
  for (const [w, q] of wins) {
    const thin = G.set.calm || G.set.lean, all = [...w.does, ...(w.other?.does ?? [])], rains = all.includes('storm') || all.includes('wet'), most = thin ? 18 : rains ? 84 : 44, k = w.k * Math.min(1, leftOf(w) / GOES), still = all.includes('still'), up = all.includes('back') ? -1 : 1, T = Math.min(dt, 0.05) * (still ? rate() : 1), half = (d: Does) => { if (w.other && (w.does.includes(d) !== w.other.does.includes(d))) { seamed(w, cx, w.x - ox, w.y - oy); if (w.does.includes(d)) { const R = w.r * 1.5; cx.rect(w.x - ox + R, w.y - oy - R, -R * 2, R * 2); cx.clip('evenodd'); } else cx.clip(); } };
    // Dark you could trip over, or a sun that has nowhere to be.
    for (const d of ['night', 'noon'] as const) if (all.includes(d)) {
      cx.save(); edge(w); cx.clip(); half(d); const X = w.x - ox, Y = w.y - oy, R = w.r * 1.1, g = cx.createRadialGradient(X, Y, R * 0.2, X, Y, R);
      if (d === 'night') { g.addColorStop(0, 'rgba(8,9,40,0.7)'); g.addColorStop(1, 'rgba(12,14,52,0.5)'); } else { g.addColorStop(0, 'rgba(255,240,180,0.3)'); g.addColorStop(1, 'rgba(255,220,130,0.12)'); cx.globalCompositeOperation = 'lighter'; }
      cx.globalAlpha = k; cx.fillStyle = g; cx.fillRect(X - R, Y - R, R * 2, R * 2); cx.globalCompositeOperation = 'source-over';
      if (d === 'night') { cx.fillStyle = '#e8ecff'; for (let i = 0; i < 12; i++) { const a = noise2(71, i * 2.7, w.s) * TAU * 2, r = Math.sqrt(noise2(72, i * 4.1, w.s)) * w.r; cx.globalAlpha = k * (0.35 + Math.sin(G.time * 2 + i * 2) * 0.25); cx.fillRect(Math.round(X + Math.cos(a) * r), Math.round(Y + Math.sin(a) * r), 1, 1); }
        cx.globalAlpha = k; for (const f of G.actors) if (f.team === 'foe' && !f.dead && !f.gone && !f.hidden && within(w, f.x, f.y) && (G.time * 0.7 + f.t) % 3.1 > 0.12) glint(f); }
      cx.restore(); cx.globalAlpha = 1;
    }
    if (all.includes('wind')) {
      cx.save(); edge(w, 14); cx.clip(); half('wind'); const u = Math.cos(w.an), v = Math.sin(w.an), up = 1 + 0.55 * Math.sin(w.t * 1.9); cx.strokeStyle = '#ffffff'; cx.lineWidth = 1;
      for (let i = 0; i < (thin ? 7 : 15); i++) { const p = (w.t * (0.55 + (i % 4) * 0.12) + i * 0.37) % 1, l = (p * 2.4 - 1.2) * w.r, o = (noise2(61, i * 1.9, w.s) * 2 - 1) * w.r, n = 22 + (i % 3) * 14, X = w.x - ox + u * l - v * o, Y = w.y - oy + v * l + u * o; cx.globalAlpha = k * 0.34 * up * Math.sin(p * Math.PI); cx.beginPath(); cx.moveTo(X, Y); cx.quadraticCurveTo(X + u * n * 0.5 - v * 3, Y + v * n * 0.5 + u * 3, X + u * n, Y + v * n); cx.stroke(); }
      cx.restore();
    }
    // Pebbles that have given up on the ground.
    if (all.includes('lowgrav')) for (let i = 0; i < (thin ? 6 : 12); i++) { const p = (w.t * (0.09 + (i % 3) * 0.03) + i * 0.29) % 1, a = noise2(51, i * 2.3, w.s) * TAU * 2, r = Math.sqrt(noise2(52, i * 3.7, w.s)) * w.r * 0.95, X = Math.round(w.x + Math.cos(a) * r - ox), Y = Math.round(w.y + Math.sin(a) * r - oy), h = Math.round(p * 46); cx.globalAlpha = k * Math.sin(p * Math.PI) * 0.3; cx.fillStyle = '#10101c'; cx.fillRect(X - 1, Y, 4, 1); cx.globalAlpha = k * Math.min(1, Math.sin(p * Math.PI) * 1.6); cx.fillStyle = i % 2 ? '#a89a90' : '#7d7280'; cx.fillRect(X, Y - h - 3, 2 + (i % 2), 2); cx.fillStyle = '#d8ccc0'; cx.fillRect(X, Y - h - 3, 1, 1); }
    while (q.flakes.length < most) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * w.r; q.flakes.push({ x: Math.cos(a) * d, y: Math.sin(a) * d - 20, v: 0.6 + Math.random() * 0.8, t: Math.random() * 3, s: 1 + Math.floor(Math.random() * 2) }); }
    q.flakes.forEach((f, i) => {
      const on = sideOf(w, w.x + f.x, w.y + f.y + 6).air; if ((on === 'clear' || on === 'fog') && i % 2 || on === 'fog' && i % 4) return;
      f.t += T; const [ax, ay, c, al, W, H] = FALLS[on](f.v, f.t, f.s), vx = ax * up, vy = ay * up; f.x += vx * T; f.y += vy * T;
      const d = Math.hypot(f.x, f.y + 6), a = Math.min(1, (w.r + 24 - d) / 34) * k, m = Math.hypot(vx, vy); if (d > w.r + 24 || f.t > (m > 100 ? 3 : 6)) { const back = Math.atan2(-vy, -vx), an = m > 60 ? back + (Math.random() - 0.5) * 2 : Math.random() * TAU, r = w.r * (0.25 + Math.random() * 0.7); f.x = Math.cos(an) * r; f.y = Math.sin(an) * r; f.t = 0; return; }
      if (a <= 0 || al <= 0) return; cx.globalAlpha = Math.min(1, a * Math.min(1, f.t * 3) * al); cx.fillStyle = c; const X = Math.round(w.x + f.x - ox), Y = Math.round(w.y + f.y - oy);
      if (on === 'fog') { cx.beginPath(); cx.ellipse(X, Y, 52 * f.v, 17 * f.v, 0, 0, TAU); cx.fill(); } else if (on === 'bubbles') { cx.fillRect(X + 1, Y, W, 1); cx.fillRect(X, Y + 1, 1, H); cx.fillRect(X + W + 1, Y + 1, 1, H); cx.fillRect(X + 1, Y + H + 1, W, 1); } else cx.fillRect(X, Y, W, H);
    });
    // And where it lands.
    if (rains && !thin) for (let i = 0; i < 16; i++) { const t = w.t * 2.6 + i * 0.37, n = Math.floor(t), f = t - n; if (f > 0.5) continue; const a = noise2(41, n * 1.7 + i * 5.1, w.s) * TAU * 2, r = Math.sqrt(noise2(42, n * 2.3 + i * 3.3, w.s)) * w.r * 0.96, wx = w.x + Math.cos(a) * r, wy = w.y + Math.sin(a) * r, on = sideOf(w, wx, wy).air; if (on !== 'rain' && on !== 'neonrain') continue; const X = Math.round(wx - ox), Y = Math.round(wy - oy), s = 1 + Math.floor(f * 7); cx.globalAlpha = k * (1 - f * 2) * 0.9; cx.fillStyle = '#e4f4ff'; cx.fillRect(X - s, Y, 1, 1); cx.fillRect(X + s, Y, 1, 1); if (f < 0.25) cx.fillRect(X, Y - s, 1, 2); }
    // Under water, or under that sky, the whole ring’s a colour.
    for (const d of ['fog', 'thick', 'storm', 'wet', 'still', 'back'] as const) if (all.includes(d)) { cx.save(); edge(w); cx.clip(); half(d); cx.globalAlpha = k * { fog: 0.32, thick: 0.16, storm: 0.24, wet: 0.13, still: 0.1 + 0.18 * (1 - rate()), back: 0.17 }[d]; cx.fillStyle = { fog: '#dfe6ee', thick: '#48c8dc', storm: '#141a44', wet: '#1c3458', still: '#9cc0ff', back: '#7a48c8' }[d]; cx.fillRect(w.x - ox - w.r * 1.1, w.y - oy - w.r * 1.1, w.r * 2.2, w.r * 2.2); cx.restore(); }
  }
  cx.globalAlpha = 1;
}
export const bgUrl = (n: string) => `${(globalThis as { MVX_BASE?: string }).MVX_BASE ?? 'assets/'}bg/${n}.png`;

// ---- who has been here ------------------------------------------------------------------------------------------
const DENT = { snow: ['#6489bd', '#ffffff', 0.74], sand: ['#7d5231', '#ffeec2', 0.52], ash: ['#120a10', '#8a7a80', 0.4], mud: ['#2a1a12', '#c9a877', 0.85] } as const;
function tracks(): void {
  for (const q of trail.length ? [...prints, ...trail] : prints) {
    const x = Math.round(q.x - ox), y = Math.round(q.y - oy), left = 1 - q.t / PRINT_LIFE; if (left <= 0 || x < -4 || y < -4 || x > cv.width + 4 || y > cv.height + 4 || G.map.underAt(q.x, q.y)) continue;
    const [dark, lip, k] = DENT[q.on], up = Math.abs(Math.sin(q.a)) > 0.7, a = k * Math.min(1, left * 2.2);
    cx.globalAlpha = a; cx.fillStyle = dark;
    if (q.paw) { cx.fillRect(x - 1, y, 2, 2); cx.fillRect(x + (up ? -2 : Math.cos(q.a) > 0 ? 2 : -3), y - 1, 1, 1); cx.fillRect(x + (up ? 1 : Math.cos(q.a) > 0 ? 2 : -3), y + (up ? -1 : 1), 1, 1); }
    else { if (q.on === 'mud') cx.fillRect(x - 2, y - 2, 5, 3); cx.fillRect(x - (up ? 1 : 2), y - (up ? 2 : 1), up ? 3 : 5, up ? 4 : 2); cx.globalAlpha = a * 0.7; cx.fillStyle = lip; cx.fillRect(x - (up ? 1 : 2), y + (up ? 2 : 1), up ? 3 : 5, 1); }
  }
  cx.globalAlpha = 1;
}
// ---- things --------------------------------------------------------------------------------------------
function shadow(x: number, y: number, rx: number, ry: number, a = 0.26): void { cx.globalAlpha = a; cx.fillStyle = '#140c1e'; cx.beginPath(); cx.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, TAU); cx.fill(); cx.globalAlpha = 1; }
const castOf = () => { const t = G.map.profile?.tint ?? 0; return Math.abs(t) > 16 ? t : undefined; };
/** Anything tall goes thin while you, or somebody who is after you, is behind it, and fills in again afterwards. */
const veil = new WeakMap<Prop, number>(); let behind: Actor[] = [], veilDt = 0;
function veiled(p: Prop): number {
  const r = rect(p.sprite), k = p.scale ?? 1; if (!r || r[4] * k < 44) return 1;
  const w = r[3] * k, x0 = p.x - (p.flip ? r[3] - r[5] : r[5]) * k + w * 0.12, top = p.y - r[6] * k, was = veil.get(p) ?? 1, hid = behind.some((a) => a.y < p.y - 4 && a.y - 20 > top && a.x > x0 && a.x < x0 + w * 0.76); if (was === 1 && !hid) return 1;
  const v = damp(was, hid ? 0.42 : 1, 9, veilDt); if (v > 0.99) { veil.delete(p); return 1; } veil.set(p, v); return v;
}
let drowning = false;
function drawProp(p: Prop): void {
  if (!p.sprite) { if (p.tag === 'rack') cardRack(cx, p.x - ox, p.y - oy); return; }
  const x = p.x - ox, y = p.y - oy, v = p.floor ? 1 : veiled(p);
  // Up to its middle in it, or right under. A buoy’s the only thing that comes up with the water.
  const d = drowning || p.kind === 'building' ? 0 : deep(p.x, p.y - 4); if (d > 3) {
    if (p.floor) return; const X = Math.round(x), up = Math.round(d); if (p.sprite === 'pr_tide_6') { draw(cx, p.sprite, X, y - Math.min(up, 34) + 10 + Math.sin(G.time * 2.1) * 1.5, { rot: Math.sin(G.time * 1.4) * 0.09 }); return; }
    const r = rect(p.sprite), tall = (r?.[4] ?? 32) * (p.scale ?? 1), wide = Math.max(8, Math.min((r?.[3] ?? 32) * (p.scale ?? 1) * 0.42, p.kind === 'tree' ? 9 : 60)); if (up >= tall && p.wild) return; drowning = true;
    if (up < tall) { cx.save(); cx.beginPath(); cx.rect(0, 0, cv.width + 2, y - up); cx.clip(); drawProp(p); cx.restore(); } if (!p.wild) { const was = p.alpha; cx.save(); cx.beginPath(); cx.rect(0, y - up, cv.width + 2, cv.height); cx.clip(); p.alpha = 0.2; drawProp(p); p.alpha = was; cx.restore(); } drowning = false;
    if (up < tall) { cx.fillStyle = '#ffffff'; cx.globalAlpha = 0.5 + Math.sin(G.time * 3 + p.x) * 0.2; cx.fillRect(Math.round(X - wide), Math.round(y - up), Math.round(wide * 2), 1); cx.globalAlpha = 1; } return;
  }
  if (p.kind === 'tree') shadow(x, y - 3, 22, 8); else if (p.bw > 20 && p.kind !== 'building') shadow(x, y - 3, p.bw * 0.52, Math.min(12, p.bh * 0.5), 0.2); else if (p.kind === 'building') shadow(x, y - 8, 96, 18, 0.24);
  const sway = p.kind === 'tree' || /_[2345]$/.test(p.sprite) && p.sprite.startsWith('pr_') && p.kind === 'deco' ? Math.round(Math.sin(G.time * 1.3 + p.x * 0.05) * 0.6) : 0;
  const l = lean.get(p);
  if (p.lift !== undefined) shadow(x, y - 1, 7, 3, 0.26);
  draw(cx, p.sprite, x + (p.bh === 0 ? sway : 0), y - (p.lift ?? 0), { rot: l?.k ?? p.rot, flip: p.flip, scale: p.scale, alpha: v < 1 ? v * (p.alpha ?? 1) : p.alpha, hue: p.hue ?? (p.wild ? castOf() : undefined) });
  if (p.over) for (const q of p.over) draw(cx, q.s, x + q.dx, y + q.dy, { scale: q.k, flip: q.flip, ...(v < 1 ? { alpha: v } : {}) });
  if (p.tag && G.kind === 'garage') homeThing(cx, p, x, y);
}
const isChar = (s: string) => has(`ch_${s}_s`);
/** A swing in five poses: back, going, there, past it, and up again. A heavy one hangs back longer, to go with whatever is in the hand. */
const POSE: Partial<Record<Act, number[]>> = { light: [0.1, 0.22, 0.52, 0.76], heavy: [0.4, 0.47, 0.72, 0.88], special: [0.14, 0.28, 0.62, 0.84] };
const pose = (act: Act, t: number): number => { const c = POSE[act]; if (!c) return 0; const i = c.findIndex((v) => t < v); return i < 0 ? c.length : i; };
/** Their own time, for anybody who only goes when you do. Everybody else is on the usual one. */
const clk = (a: Actor): number => (a !== G.player && waits(a) ? a.t : G.time);
function drawActor(a: Actor): void {
  if (a.gone || a.hidden) return;
  let x = Math.round(a.x - ox), y = Math.round(a.y - oy); const S0 = a.scale * a.size * (a.sprite === 'biscuit' || a.sprite === 'crumb' ? 0.8 : 1) * (a.team === 'foe' && a.hp < a.maxHp && a.tag !== GROWN && turned(a) ? 0.72 + (0.28 * Math.max(0, a.hp)) / a.maxHp : 1), me = a === G.player;
  let alpha = a.alpha;
  if (a.dead) alpha *= Math.max(0, 1 - a.modeT * 2.2);
  if (me && a.hurtT > 0) alpha *= G.set.calm ? 0.75 : Math.floor(G.time * 18) % 2 ? 0.55 : 1;
  if (a.downT > 0) alpha *= 0.65;
  if (!a.pale) shadow(x, y - 1, (isChar(a.sprite) ? 11 : a.r * 1.05) * S0, (isChar(a.sprite) ? 4.5 : a.r * 0.4) * S0, 0.28 * alpha);
  if (a.hitT > 0) { const k = a.hitT * (a.def?.boss ? 2 : a.r > 15 ? 3 : 5); x += Math.round(a.hx * k); y += Math.round(a.hy * k * 0.6); }
  const flash = a.flash > 0 ? '#ffffff' : a.st.chill ? '#8fdcff' : a.st.burn ? '#ff9a4a' : a.st.poison ? '#a5e65a' : a.st.hush && !a.def?.hush ? '#6a6a88' : a.guard ? '#ff9ad8' : undefined, flashA = a.flash > 0 ? (G.set.calm ? 0.3 : 0.85) : 0.28;
  if (!isChar(a.sprite)) { creature(a, x, y, S0, alpha, flash, flashA); return; }
  // Where they say hello on the way out, they walk that way as well.
  const rev = rule.back && a.team === 'folk' && a.moving && !a.ally && !a.pet && !a.script && G.prof?.rare === 'backwards' ? -1 : 1, fx = a.fx * rev, fy = a.fy * rev;
  const n = a.sprite, up = Math.abs(fy) > Math.abs(fx) * 1.05, d = dir8(fx, fy);
  let name = `ch_${n}_${d}`, flip = false, by = 0;
  const side = up ? (fy < 0 ? 'n' : 's') : 'e', left = side === 'e' && fx < 0;
  if (a.pet && !a.moving && a.act === 'idle' && frames(`sit_${n}`) && G.kind === 'garage') { name = `sit_${n}#${Math.floor(G.time * 5) % frames(`sit_${n}`)}`; }
  else if ((me || a.tag === 'reflection') && (a.act === 'light' || a.act === 'heavy' || a.act === 'special' || a.act === 'shoot' || a.act === 'charge' && !a.moving)) {
    const w = S.weaponOf(G.save), k = w && WEAPONS[w.id]!.kind === 'ranged' ? 'aim' : 'atk', c = frames(`${k}_${n}_${side}`);
    if (c) { const t = a.act === 'charge' ? 1 : a.actT / a.actDur; name = `${k}_${n}_${side}#${Math.min(c - 1, k === 'aim' ? Math.floor(t * c) : pose(a.act, t))}`; flip = side === 'e' ? left : k === 'atk' && a.act === 'light' && playerState.combo % 2 === 1; }
  } else if (a.moving || (me && a.act === 'dodge')) {
    const dd = me && frames(`wk_${n}_${d.replace('w', 'e')}`) ? d.replace('w', 'e') : side, c = frames(`wk_${n}_${dd}`);
    if (c) { const f = Math.floor(a.moveT * 11) % c; name = `wk_${n}_${dd}#${rev < 0 ? c - 1 - f : f}`; flip = (me && dd === d.replace('w', 'e') ? d.includes('w') : left); }
    else by = -Math.abs(Math.round(Math.sin(a.moveT * 9) * 2));
  }
  let rot = !me && a.hitT > 0 && !a.dead ? a.hx * a.hitT * 0.14 : 0, sy = 1;
  if (a.downT > 0) rot = 1.45;
  if (me && a.act === 'dodge') { rot = (a.actT / a.actDur) * TAU * (a.fx < 0 ? -1 : 1); by = -14; }
  if (a.hop > 0) by = -Math.abs(Math.round(Math.sin(a.hop * 13) * 4));
  if (a.act === 'wind') by = Math.floor(clk(a) * 24) % 2 ? 0 : -1;
  const wpn = me || a.tag === 'reflection' ? weaponArt(a) : null;
  if (wpn && wpn.behind) wpn.draw(x, y);
  if (rot && me) { cx.save(); cx.translate(x, y - 20); cx.rotate(rot); draw(cx, name, 0, 20, { flip, scale: S0 * 0.92, alpha, hue: a.hue }); cx.restore(); }
  else if (!a.moving && a.act === 'idle' && !rot && S0 === 1 && !a.pet) breathe(name, x, y + by, flip, alpha, a.hue, (clk(a) * 1.1 + a.t) % 2 > 1.35, flash, flashA);
  else draw(cx, name, x, y + by, { flip, scale: S0, sy, alpha, rot, hue: a.hue, flash, flashA });
  if (wpn && !wpn.behind) wpn.draw(x, y);
  if (a.pet && a.act === 'light') draw(cx, 'fx_14', x + a.fx * 16, y - 8, { scale: 0.3 });
}
/** Chest rises a pixel, feet stay put. */
function breathe(name: string, x: number, y: number, flip: boolean, alpha: number, hue: number, low: boolean, flash?: string, flashA?: number): void {
  if (!low || hue || flash) { draw(cx, name, x, y, { flip, alpha, hue, flash, flashA }); return; }
  const r = rect(name); if (!r) return;
  const [pg, sx, sy, w, h, ax, ay] = r, cut = Math.round(h * 0.62);
  cx.globalAlpha = alpha;
  if (flip) { cx.save(); cx.translate(x, 0); cx.scale(-1, 1); cx.translate(-x, 0); }
  cx.drawImage(atlasPage(pg), sx, sy + cut, w, h - cut, x - ax, y - ay + cut, w, h - cut);
  cx.drawImage(atlasPage(pg), sx, sy, w, cut, x - ax, y - ay + 1, w, cut);
  if (flip) cx.restore();
  cx.globalAlpha = 1;
}
/** Some weapons were drawn on the diagonal. This turns them level before they are swung. */
const TILT: Record<string, number> = { spear: 0.78, katana: 0.74, scythe: 0.8, tesla: 0.8, parasol: 0.75, scatter: 0.5, paint: 0.85, xbow: 0.1, horn: 0.1, mooring: 0.7 };
function weaponArt(a: Actor): { behind: boolean; draw: (x: number, y: number) => void } | null {
  if (G.kind === 'garage') return null;
  const w = S.weaponOf(G.save);
  if (!w || a.act === 'dodge' || playerState.stow || playerState.shield && a === G.player) return null;
  const def = WEAPONS[w.id]!, busy = a !== G.player || a.act !== 'idle' || G.inCombat() || playerState.charge > 0, art = `weapons_${def.icon}`;
  if (!busy) return null;
  let an = Math.atan2(a.fy, a.fx), r = 13;
  const t = a.actDur ? a.actT / a.actDur : 1;
  if (def.kind === 'melee') {
    const dirn = playerState.combo % 2 ? -1 : 1;
    if (a.act === 'light') an += (Math.min(1, t * 1.8) * 2.4 - 1.2) * dirn;
    else if (a.act === 'heavy') an += t < 0.4 ? -1.9 : -1.9 + Math.min(1, (t - 0.4) * 5) * 2.6;
    else if (a.act === 'charge') { an -= 1.9; r = 11; if (playerState.charge > 0.98) an += (Math.random() - 0.5) * 0.12; }
    else if (a.act === 'special') an += t * 6;
    else { an = a.fx < 0 ? Math.PI - 0.7 : 0.7; r = 9; }
  } else if (a.act === 'idle') { r = 10; }
  const flip = Math.cos(an) < 0;
  return { behind: Math.sin(an) < -0.35, draw: (x, y) => { cx.save(); cx.translate(Math.round(x + Math.cos(an) * r), Math.round(y - 16 + Math.sin(an) * r * 0.8)); cx.rotate(an); if (flip) cx.scale(1, -1); cx.rotate(TILT[w.id] ?? 0); draw(cx, art, 8, TILT[w.id] ? -5 : 0, { scale: 0.52 }); cx.restore(); } };
}
function creature(a: Actor, x: number, y: number, s: number, alpha: number, flash?: string, flashA?: number): void {
  const b = `cr_${a.sprite}`, flip = a.fx < 0, boss = !!a.def?.boss, now = clk(a);
  let n = b, by = 0, sx = 1, sy = 1;
  if (a.hover) by = -a.hover - Math.round(Math.sin(now * 3 + a.t * 5) * 2);
  if (a.act === 'wind' || a.act === 'strike') {
    const c = frames(b + '_at'), k = a.act === 'wind' ? (a.actT / Math.max(0.01, a.actDur)) * 0.55 : 0.55 + (a.actT / Math.max(0.01, a.actDur)) * 0.45;
    if (c) n = `${b}_at#${Math.min(c - 1, Math.floor(k * c))}`;
    else if (a.act === 'wind') { sy = 1 - 0.14 * k * 1.8; sx = 1 + 0.12 * k * 1.8; } else { sy = 1.08; sx = 0.95; }
    if (a.act === 'wind' && !boss) x += Math.floor(now * 30) % 2;
  } else {
    const c = frames(b + '_mv');
    if (c) n = `${b}_mv#${Math.floor((a.moving ? a.moveT * 11 : now * 5 + a.t * 3)) % c}`;
    else if (a.moving) by -= Math.abs(Math.round(Math.sin(a.moveT * 10) * 2.4)); else sy = 1 + Math.sin(now * 2.4 + a.t) * 0.02;
  }
  if (boss && a.enraged && !flash) { flash = a.def!.hush ? '#ffffff' : '#ff5a3a'; flashA = G.set.calm ? 0.12 : 0.1 + Math.sin(G.time * 8) * 0.08; }
  draw(cx, n, x, y + by, { flip, scale: s * (a.passive ? 0.8 : 1), sx, sy, alpha, flash, flashA });
}

const SHOT_ANG = new Set([8, 9, 10, 11, 0]);
function shots(): void {
  for (const s of G.shots) {
    const x = Math.round(s.x - ox), y = Math.round(s.y - s.z - oy), an = Math.atan2(s.vy, s.vx);
    shadow(x, y + s.z, 4, 2, 0.2);
    if (s.proof) { cx.save(); cx.translate(x, y); cx.rotate(s.t * 3); cx.strokeStyle = PAL.ink; cx.lineWidth = 4; cx.strokeRect(-9, -9, 18, 18); cx.strokeStyle = '#fff6e0'; cx.lineWidth = 2; cx.strokeRect(-9, -9, 18, 18); cx.rotate(Math.PI / 4); cx.strokeRect(-9, -9, 18, 18); cx.restore(); }
    if (s.sprite === 16) { const r = s.r > 12 ? 11 : 6 + Math.sin(G.time * 9 + s.vx) * 1; cx.globalAlpha = 0.35; cx.fillStyle = '#a9e9ff'; cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.fill(); cx.globalAlpha = 0.95; cx.strokeStyle = '#e8fbff'; cx.lineWidth = 1; cx.stroke(); cx.fillStyle = '#ffffff'; cx.fillRect(Math.round(x - r * 0.45), Math.round(y - r * 0.5), 2, 2); cx.globalAlpha = 1; }
    else if (s.sprite < 0) draw(cx, `icons_${-s.sprite}`, x, s.back ? y : y - Math.sin(Math.min(1, s.t * 2) * Math.PI) * 18, { rot: s.t * 9, scale: 0.7 });
    else if (s.sprite === 14) { cx.save(); cx.translate(x, y); cx.rotate(an); cx.fillStyle = PAL.ink; cx.fillRect(-6, -2, 13, 4); cx.fillStyle = s.tint ?? '#ffe9b8'; cx.fillRect(-5, -1, 11, 2); cx.restore(); }
    else if (s.sprite === 15) draw(cx, 'weapons_15', x, y + Math.round(Math.sin(s.t * 30) * 2), { scale: 0.32, flip: s.vx < 0 });
    else draw(cx, `fx_${s.sprite}`, x, y, { rot: s.sprite === 3 || s.sprite === 7 ? s.t * 12 : SHOT_ANG.has(s.sprite) ? an : 0, scale: s.sprite === 0 ? 0.8 : s.sprite === 3 ? 0.42 : s.r > 8 ? 0.62 : 0.42, flash: s.team === 'foe' && s.tint ? s.tint : undefined, flashA: 0.4 });
  }
}
/** Danger is striped as well as red. */
let hatched: CanvasPattern | null = null;
function hatch(): CanvasPattern {
  if (hatched) return hatched;
  const c = document.createElement('canvas'), q = c.getContext('2d')!; c.width = c.height = 8; q.fillStyle = 'rgba(255,240,220,0.75)'; for (let i = 0; i < 8; i++) { q.fillRect(i, 7 - i, 1, 1); q.fillRect((i + 1) % 8, 7 - i, 1, 1); }
  return (hatched = cx.createPattern(c, 'repeat')!);
}
/** A ring that closes on whoever is about to strike, and a dotted line to whoever they are aiming at. */
/** On the road you can only see so far, whichever way you look. Once somebody’s stopped, it thins, and there’s a bright place in it at the end. */
function haze(W: number, H: number): void {
  const m = G.map, met = !!G.d?.flags.met, top = met ? 0.3 : 0.74, wide = (x0: number, x1: number, k: number) => { const g = cx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, 'rgba(222,230,236,0)'); g.addColorStop(0.55, `rgba(222,230,236,${k * 0.42})`); g.addColorStop(1, `rgba(222,230,236,${k})`); cx.fillStyle = g; cx.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), H); };
  const mid = G.player.x - ox, half = Math.min(300, W / 2 - 8), from = half * 0.4; wide(mid + from, mid + half + 30, top); wide(mid - from, mid - half - 30, top); cx.fillStyle = `rgba(222,230,236,${top})`; if (mid + half + 30 < W) cx.fillRect(mid + half + 30, 0, W, H); if (mid - half - 30 > 0) cx.fillRect(0, 0, mid - half - 30, H);
  for (const [a, b] of [[430, 270], [690, 860]] as const) { const g = cx.createLinearGradient(0, a - oy, 0, b - oy); g.addColorStop(0, 'rgba(222,230,236,0)'); g.addColorStop(1, `rgba(226,233,238,${met ? 0.5 : 0.92})`); cx.fillStyle = g; if (b < a) cx.fillRect(0, 0, W, a - oy); else cx.fillRect(0, a - oy, W, H); }
  if (met) for (let x = SPARE - ROUND; x < m.pw + 300; x += ROUND) {
    const X = x - ox; if (X < -330 || X > W + 330) continue;
    for (const [w, k, v] of [[300, 0.42, 0.5], [190, 0.6, -0.8], [90, 0.85, 1.1]] as const) { const c = X + Math.sin(G.time * v) * 9, g = cx.createLinearGradient(c - w, 0, c + w, 0); g.addColorStop(0, 'rgba(251,253,246,0)'); g.addColorStop(0.5, `rgba(251,253,246,${k})`); g.addColorStop(1, 'rgba(251,253,246,0)'); cx.fillStyle = g; cx.fillRect(c - w, 0, w * 2, H); }
  }
}
function warnings(): void {
  for (const a of G.actors) {
    if (a.team !== 'foe' || a.dead || a.gone || a.hidden || a.act !== 'wind') continue;
    const k = Math.min(1, a.actT / Math.max(0.01, a.actDur)), x = Math.round(a.x - ox), y = Math.round(a.y - oy - a.hover - (a.def?.boss ? 26 : 16) * a.scale * a.size), r = a.r * a.scale * a.size * 0.6 + 12 + (1 - k) * 22;
    cx.lineWidth = 3; cx.strokeStyle = 'rgba(20,12,30,0.75)'; cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.stroke(); cx.lineWidth = 1.5; cx.strokeStyle = '#fff6e0'; cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.stroke();
    if (a.aims && !a.aims.gone) { const q = a.aims, dx = q.x - a.x, dy = q.y - 10 - (a.y - 12), n = Math.floor(Math.hypot(dx, dy) / 9); cx.fillStyle = '#fff6e0'; for (let i = 2; i < n; i++) { const f = (i + (G.time * 6) % 1) / n; cx.globalAlpha = 0.25 + k * 0.5; cx.fillRect(Math.round(a.x + dx * f - ox), Math.round(a.y - 12 + dy * f - oy), 2, 2); } cx.globalAlpha = 1; }
  }
}
function groundMarks(): void {
  for (const z of G.zones) {
    const x = Math.round(z.x - ox), y = Math.round(z.y - oy), a = Math.min(1, z.life * 1.5) * 0.36, c = { fire: '#ff7a2a', acid: '#8ed83a', frost: '#9fe4ff', hush: '#20182e' }[z.kind];
    cx.globalAlpha = a; cx.fillStyle = c; cx.beginPath(); cx.ellipse(x, y, z.r, z.r * 0.72, 0, 0, TAU); cx.fill();
    cx.globalAlpha = a * 1.5; cx.beginPath(); cx.ellipse(x, y, z.r * 0.66, z.r * 0.46, 0, 0, TAU); cx.fill(); cx.globalAlpha = 1;
    if (z.kind === 'fire') for (let i = 0; i < 3; i++) { const q = (G.time * 1.6 + i * 0.37 + z.x) % 1, an = i * 2.1 + z.x; draw(cx, 'icons_57', x + Math.cos(an) * z.r * 0.5, y + Math.sin(an) * z.r * 0.3 - q * 10, { scale: 0.5, alpha: (1 - q) * a * 2.4 }); }
    else if (Math.random() < 0.2) G.addFx({ x: z.x + (Math.random() - 0.5) * z.r * 1.4, y: z.y + (Math.random() - 0.5) * z.r, vy: -18, dur: 0.5, size: 2, color: c });
  }
  for (const t of G.teles) {
    const x = t.x - ox, y = t.y - oy, k = t.t / t.dur, col = t.foe ? '255,70,60' : '79,232,208';
    cx.fillStyle = `rgba(${col},0.16)`; cx.strokeStyle = `rgba(${col},${0.5 + k * 0.4})`; cx.lineWidth = 1.5;
    const shape = (f: number) => { cx.beginPath(); if (t.shape === 'circle') cx.ellipse(x, y, t.r * f, t.r * 0.82 * f, 0, 0, TAU); else if (t.shape === 'cone') { cx.moveTo(x, y); cx.arc(x, y, t.r * f, t.ang - t.w / 2, t.ang + t.w / 2); cx.closePath(); } else { cx.save(); cx.translate(x, y); cx.rotate(t.ang); cx.rect(0, -t.w / 2, t.r * f, t.w); cx.restore(); } };
    shape(1); cx.fill(); if (t.foe) { cx.save(); shape(1); cx.clip(); cx.fillStyle = hatch(); cx.globalAlpha = 0.5; const R = t.r + 4; cx.fillRect(x - R, y - R, R * 2, R * 2); cx.restore(); shape(1); } cx.stroke(); cx.fillStyle = `rgba(${col},0.24)`; shape(k); cx.fill();
  }
  // Lamps that are looking for somebody, and the tide.
  for (const b of rule.beams) if (b.on) { const x = b.x - ox, y = b.y - oy - 30, g = cx.createRadialGradient(x, y, 4, x, y, b.len), c = b.hot > 0 ? '255,80,60' : '255,226,140'; g.addColorStop(0, `rgba(${c},0.5)`); g.addColorStop(1, `rgba(${c},0)`); cx.fillStyle = g; cx.beginPath(); cx.moveTo(x, y); cx.arc(x, y, b.len, b.ang - b.w / 2, b.ang + b.w / 2); cx.closePath(); cx.fill(); }
  if (rule.tide > 0) {
    cx.fillStyle = `rgba(46,132,168,${0.36 * rule.tide})`; cx.fillRect(0, 0, cv.width, cv.height); cx.fillStyle = `rgba(200,244,255,${0.34 * rule.tide})`;
    for (let i = 0; i < 26; i++) { const X = ((((i * 97 - ox + Math.sin(G.time * 0.5 + i) * 14) % (cv.width + 40)) + cv.width + 40) % (cv.width + 40)) - 20, Y = ((((i * 61 - oy) % (cv.height + 20)) + cv.height + 20) % (cv.height + 20)) - 10; cx.fillRect(Math.round(X), Math.round(Y), 7 + (i % 4) * 3, 1); }
  }
  for (const w of G.waves) { const x = w.x - ox, y = w.y - oy; cx.globalAlpha = 0.85 * (1 - w.r / w.max * 0.6); cx.strokeStyle = w.color; cx.lineWidth = 7; cx.beginPath(); cx.ellipse(x, y, w.r, w.r * 0.86, 0, 0, TAU); cx.stroke(); cx.lineWidth = 2; cx.strokeStyle = '#fff'; cx.beginPath(); cx.ellipse(x, y, w.r + 2, w.r * 0.86 + 2, 0, 0, TAU); cx.stroke(); cx.globalAlpha = 1; }
}
/** What a swing leaves in the air: bright where the edge is now, thin where it was a moment ago, and it goes along with whoever is swinging. */
function sweep(f: Fx, k: number): void {
  const q = f.sweep!, x = q.a.x - ox, y = q.a.y - 15 * q.a.scale - oy, far = 0.84, go = (v: number) => { const c = clamp(v, 0, 1); return 1 - (1 - c) ** 2; }, N = 14, fade = 1 - k * k * k;
  const coats = [[q.w + 3, PAL.ink, 0.4], [q.w, f.color, 0.8], [q.w * 0.42, '#ffffff', 1]] as const;
  if (q.from === q.to) {
    // Straight in, and out at the point.
    const c = Math.cos(q.from), s = Math.sin(q.from) * far, r1 = q.r * (0.45 + 0.55 * go(k * 2.4)), r0 = q.r * (0.12 + 0.75 * go(k * 2 - 0.7));
    for (const [w, colour, al] of coats) { const h = w * 0.32, at = r0 + (r1 - r0) * 0.72; cx.globalAlpha = al * fade; cx.fillStyle = colour; cx.beginPath(); cx.moveTo(x + c * r0, y + s * r0); cx.lineTo(x + c * at - s * h, y + s * at + c * h); cx.lineTo(x + c * (r1 + w * 0.2), y + s * (r1 + w * 0.2)); cx.lineTo(x + c * at + s * h, y + s * at - c * h); cx.fill(); }
  } else {
    const a0 = q.from + (q.to - q.from) * go(k * 1.8 - 0.7), a1 = q.from + (q.to - q.from) * go(k * 2.1 + 0.12), d = a1 - a0; if (Math.abs(d) < 0.04) { cx.globalAlpha = 1; return; }
    for (const [w, colour, al] of coats) {
      const out = q.r + (w - q.w) / 2; cx.globalAlpha = al * fade; cx.fillStyle = colour; cx.beginPath();
      for (let i = 0; i <= N; i++) { const an = a0 + (d * i) / N; cx.lineTo(x + Math.cos(an) * out, y + Math.sin(an) * out * far); }
      for (let i = N; i >= 0; i--) { const u = i / N, an = a0 + d * u, r = out - w * u ** 1.3 * (u > 0.9 ? (1 - u) * 10 : 1); cx.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r * far); }
      cx.fill();
    }
  }
  cx.globalAlpha = 1;
}
function effects(groundOnly: boolean): void {
  for (const f of G.fx) {
    if (!!f.ground !== groundOnly) continue;
    const k = f.t / f.dur, x = f.x - ox, y = f.y - oy;
    if (f.sweep) sweep(f, k);
    else if (f.sprite) draw(cx, f.sprite, x, y, { rot: f.rot, flip: f.flip, scale: Math.max(0.05, (f.scale ?? 1) + (f.grow ?? 0) * k), alpha: k < 0.5 ? 1 : (1 - k) * 2, flash: f.tint, flashA: 0.45 });
    else { const s = Math.max(1, Math.round(f.size * (1 - k * 0.6))); cx.globalAlpha = 1 - k * k; cx.fillStyle = f.color; cx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s); cx.globalAlpha = 1; }
  }
}
/** The gun is holding it open until it stays open by itself. */
function thread(q: { x: number; y: number }): void {
  const p = G.player, x0 = p.x + p.fx * 12, y0 = p.y - 15, x1 = q.x, y1 = q.y - 34, n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4);
  cx.fillStyle = '#9ff5e4'; for (let i = 0; i <= n; i++) { const k = i / n, w = Math.sin(k * 9 + G.time * 22) * 3 * Math.sin(k * Math.PI); cx.globalAlpha = 0.55 + 0.35 * Math.sin(i * 0.9 - G.time * 20); cx.fillRect(Math.round(x0 + (x1 - x0) * k - ox), Math.round(y0 + (y1 - y0) * k + w - oy), 2, 2); } cx.globalAlpha = 1;
}
function portalArt(x: number, y: number, k: number): void {
  const c = frames('portal'); if (!c || k <= 0.02) return;
  draw(cx, `portal#${Math.floor(G.time * 11) % c}`, x - ox, y - 44 - oy, { sx: k, sy: Math.min(1, k * 1.25), scale: 0.98 });
}
let bubbleImg: HTMLCanvasElement | null = null;
function shield(): void {
  const p = G.player; if (!playerState.shield) return;
  bubbleImg ??= document.createElement('canvas');
  const k = Math.min(1, playerState.shieldT * 9), fresh = playerState.shieldT < 0.18;
  draw(cx, 'fx_12', p.x - ox, p.y - 20 - oy, { scale: 0.98 * (0.7 + 0.3 * k), alpha: fresh ? 0.95 : 0.55 + Math.sin(G.time * 9) * 0.08, flash: fresh ? '#ffffff' : G.buffs.cell > 0 ? '#ffd75e' : undefined, flashA: 0.35 });
}

// ---- weather --------------------------------------------------------------------------------------------------
/** How much more of it there can be when it means it. */
const HARD = 2.2;
interface Bit { x: number; y: number; v: number; s: number; p: number }
let bits: Bit[] = [], bitKind = '';
function weather(dt: number): void {
  const w = G.kind === 'world' ? (G.d?.flags.quiet ? 'fog' : gust.v > 0 ? gust.sky : rule.still && G.prof!.weather === 'clear' ? 'motes' : rule.back && G.prof!.weather !== 'snow' ? 'rain' : G.prof!.weather) : G.kind === 'citadel' && !G.map.hall ? 'motes' : 'clear', W = cv.width, H = cv.height;
  const hard = G.kind === 'world' ? gust.v : 0;
  if (w !== bitKind) { bitKind = w; bits = []; const n = { clear: 0, snow: 90, ashfall: 70, rain: 110, spores: 46, dust: 50, fog: 14, motes: 34, petals: 44, leaves: 40, bubbles: 46, neonrain: 90, embers: 40 }[w]; for (let i = 0; i < n * (1 + HARD); i++) bits.push({ x: Math.random() * W, y: Math.random() * H, v: 0.6 + Math.random() * 0.8, s: 1 + Math.floor(Math.random() * 2), p: Math.random() * 9 }); }
  const cxm = G.cam.x, cym = G.cam.y, many = Math.round(bits.length * (1 + hard * HARD) / (1 + HARD));
  for (let i = 0; i < many; i++) {
    const b = bits[i]!;
    const t = G.time + b.p;
    let vx = 0, vy = 0, c = '#fff', a = 0.8;
    if (w === 'snow') { vx = 14 + Math.sin(t) * 16; vy = 34 * b.v; } else if (w === 'ashfall') { vx = -12 + Math.sin(t * 0.8) * 14; vy = 22 * b.v; c = b.s > 1 ? '#5a5058' : '#ff9a5a'; a = 0.7; }
    else if (w === 'rain') { vx = -46; vy = 330 * b.v; c = '#a9d3ee'; a = 0.42; } else if (w === 'spores') { vx = Math.sin(t) * 12; vy = -9 * b.v; c = b.s > 1 ? '#e0b8ff' : '#9dffe0'; a = 0.5 + Math.sin(t * 2) * 0.3; }
    else if (w === 'dust') { vx = 130 * b.v; vy = Math.sin(t) * 8; c = '#f0d29a'; a = 0.4; } else if (w === 'motes') { vx = Math.sin(t * 0.7) * 9; vy = Math.cos(t * 0.6) * 9; c = '#8ff5e2'; a = 0.35 + Math.sin(t * 2.2) * 0.3; }
    else if (w === 'fog') { vx = 9 * b.v; }
    else if (w === 'petals') { vx = 26 + Math.sin(t * 1.1) * 26; vy = 18 * b.v + Math.sin(t * 2) * 8; c = b.p > 5 ? '#ffb7d2' : b.p > 2 ? '#fff0f5' : '#ff8fb4'; a = 0.85; }
    else if (w === 'leaves') { vx = 20 + Math.sin(t * 1.3) * 34; vy = 26 * b.v + Math.cos(t * 1.7) * 14; c = b.p > 6 ? '#ffb23e' : b.p > 3 ? '#e8542c' : '#c9331f'; a = 0.9; }
    else if (w === 'bubbles') { vx = Math.sin(t * 1.6) * 14; vy = -24 * b.v; c = '#d8fff8'; a = 0.45 + Math.sin(t) * 0.2; }
    else if (w === 'neonrain') { vx = -30; vy = 300 * b.v; c = b.p > 6 ? '#ff7ad9' : b.p > 3 ? '#7df3ff' : '#b9c6ff'; a = 0.42; }
    else if (w === 'embers') { vx = Math.sin(t) * 16; vy = -16 * b.v; c = b.s > 1 ? '#ff7a4a' : '#ffd08a'; a = 0.45 + Math.sin(t * 3) * 0.3; }
    if (hard && w !== 'fog' && w !== 'motes') { vx += (w === 'dust' ? 260 : w === 'rain' || w === 'neonrain' ? -120 : -190) * hard * b.v; vy *= 1 + hard * (w === 'snow' || w === 'ashfall' ? 1.6 : 0.5); a = Math.min(0.95, a + hard * 0.2); if (w === 'snow' && b.p > 3) c = b.p > 6 ? '#b9cfee' : '#dbe8fb'; }
    b.x += vx * dt; b.y += vy * dt;
    const X = (((b.x - cxm * 1) % W) + W) % W, Y = (((b.y - cym * 1) % H) + H) % H;
    if (w === 'fog') { cx.globalAlpha = 0.055; cx.fillStyle = '#dfe6ee'; cx.beginPath(); cx.ellipse((((b.x - cxm * 1.1) % (W + 240)) + W + 240) % (W + 240) - 120, Y, 110 * b.v, 30 * b.v, 0, 0, TAU); cx.fill(); continue; }
    cx.globalAlpha = clamp(a, 0, 1); cx.fillStyle = c;
    if (hard > 0.15 && w !== 'motes' && w !== 'leaves') {
      // Drawn along the way it is going, a step at a time, so that it still belongs to the same pixels.
      const L = w === 'rain' || w === 'neonrain' ? 4 : w === 'dust' ? 4 : 3, q = (w === 'snow' || w === 'ashfall' ? 2 : 3) / Math.max(1, Math.hypot(vx, vy)), sx = Math.round(X), sy = Math.round(Y);
      for (let j = 0; j < L; j++) cx.fillRect(Math.round(sx - vx * q * j), Math.round(sy - vy * q * j), w === 'dust' ? 3 : w === 'rain' || w === 'neonrain' ? 1 : Math.max(1, b.s + 1 - (j > 1 ? 1 : 0)), w === 'rain' || w === 'neonrain' ? 3 : w === 'dust' ? 1 : Math.max(1, b.s + (b.v > 1 ? 1 : 0) - (j > 1 ? 1 : 0)));
    } else if (w === 'rain' || w === 'neonrain') cx.fillRect(Math.round(X), Math.round(Y), 1, 7); else if (w === 'petals' || w === 'leaves') cx.fillRect(Math.round(X), Math.round(Y), Math.sin(t * 5) > 0 ? 3 : 2, 2); else if (w === 'bubbles') { cx.fillRect(Math.round(X) + 1, Math.round(Y), b.s + 1, 1); cx.fillRect(Math.round(X), Math.round(Y) + 1, 1, b.s + 1); cx.fillRect(Math.round(X) + b.s + 2, Math.round(Y) + 1, 1, b.s + 1); cx.fillRect(Math.round(X) + 1, Math.round(Y) + b.s + 2, b.s + 1, 1); } else if (w === 'dust') cx.fillRect(Math.round(X), Math.round(Y), 5, 1); else cx.fillRect(Math.round(X), Math.round(Y), b.s, b.s);
  }
  if (hard > 0.15 && w !== 'fog' && w !== 'motes') squall(w, hard, W, H);
  cx.globalAlpha = 1;
}
/** Gusts you can see the edges of, and rain landing. */
function squall(w: string, k: number, W: number, H: number): void {
  const wet = w === 'rain' || w === 'neonrain', way = w === 'dust' ? 1 : -1;
  cx.fillStyle = w === 'dust' ? '#e8c58a' : w === 'ashfall' ? '#4a4048' : wet ? '#9cc3dc' : '#eef4ff';
  for (let i = 0; i < 5; i++) {
    const span = W + 520, x = (((way * G.time * (210 + i * 46) + i * 337 - G.cam.x) % span) + span) % span - 260, y = (((i * 97 + Math.sin(G.time * 0.4 + i) * 20 - G.cam.y) % (H + 80)) + H + 80) % (H + 80) - 40;
    cx.globalAlpha = k * (wet ? 0.05 : 0.15); for (let j = 0; j < 7; j++) cx.fillRect(Math.round(x - 110 + Math.sin(i * 3 + j * 2.3) * 60), Math.round(y + j * 6), Math.round(210 - Math.abs(j - 3) * 46), 2);
  }
  if (!wet) return;
  cx.fillStyle = '#d8efff';
  for (let i = 0; i < 26; i++) {
    const t = G.time * 3.1 + i * 0.37, n = Math.floor(t), f = t - n, r = Math.sin((n * 131 + i * 17) * 12.9898) * 43758.5453, u = r - Math.floor(r), v = (u * 977) % 1, x = Math.round(((u * W * 3 - G.cam.x) % W + W) % W), y = Math.round(((v * H * 3 - G.cam.y) % H + H) % H);
    if (f > 0.55) continue; cx.globalAlpha = k * 0.6 * (1 - f / 0.55); const s = 1 + Math.floor(f * 5); cx.fillRect(x - s, y, 1, 1); cx.fillRect(x + s, y, 1, 1); if (f < 0.25) cx.fillRect(x, y - 1 - s, 1, 1);
  }
}

// ---- light -----------------------------------------------------------------------------------------------------
const glows = new Map<string, HTMLCanvasElement>();
function glow(c: string): HTMLCanvasElement {
  const hit = glows.get(c); if (hit) return hit;
  const g = document.createElement('canvas'), x = g.getContext('2d')!; g.width = g.height = 128;
  // Stepped rings: light that belongs to pixels. Enough of them that you’d have to look for the steps, even on snow.
  for (let i = 0; i < 18; i++) { x.globalAlpha = 0.0835; x.fillStyle = c; x.beginPath(); x.arc(64, 64, 63 * (1 - i / 18), 0, TAU); x.fill(); }
  glows.set(c, g); return g;
}
/** Whatever is out there, you can see it looking. */
function eyes(): void {
  for (const f of G.actors) {
    if (f.team !== 'foe' || f.dead || f.gone || f.hidden || inLight(f)) continue; if ((G.time * 0.7 + f.t) % 3.1 < 0.12) continue;
    glint(f);
  }
}
function glint(f: Actor): void { const x = Math.round(f.x - ox), y = Math.round(f.y - oy - (isChar(f.sprite) ? 34 : f.def?.sprite === 'shadeling' ? 40 : 22) * f.scale * f.size - f.hover); cx.fillStyle = f.aggro ? '#ffb08a' : '#c9d6ff'; cx.fillRect(x - 5, y, 3, 2); cx.fillRect(x + 3, y, 3, 2); }
const inLight = (a: Actor) => Math.hypot(a.x - G.player.x, a.y - G.player.y) < rule.lamp * 0.8 || rule.lights.some((l) => Math.hypot(a.x - l.x, a.y - l.y) < l.r + 24);
/** Too big to belong to the ground, or to be hit from it. */
function overhead(): void {
  for (const q of rule.hang) { const x = Math.round(q.x - ox), y = Math.round(q.y - oy), w = (rect(q.s)?.[3] ?? 20) * 0.32 * (q.k ?? 1); if (x < -90 || x > cv.width + 90 || y < -60 || y - q.h > cv.height + 60) continue; shadow(x, y, w * (1 - Math.min(0.5, q.h / 260)), w * 0.34, 0.26); if (q.wing !== undefined) { cx.save(); cx.translate(x, y - Math.round(q.h)); if (q.flip) cx.scale(-1, 1); cx.drawImage(bird(q.wing), -12, -8); cx.restore(); } else draw(cx, q.s, x, y - Math.round(q.h), { scale: q.k, flip: q.flip, rot: q.rot }); }
  const b = rule.big; if (!b) return; const x = Math.round(b.x - ox), y = Math.round(b.y - oy), k = 1 - Math.min(0.55, b.h / 420), beat = 1 + Math.sin(G.time * 5) * 0.05 * Math.min(1, b.h / 60);
  shadow(x, y, 96 * k, 34 * k, 0.42 * b.a); draw(cx, 'lm_sleeper', x, y - b.h, { scale: b.s * beat, flip: b.flip, alpha: b.a });
}
export function darkness(): { a: number; c: string } {
  const m = G.map;
  if (rule.dark && G.kind === 'world') return rule.dark;
  if (G.kind === 'garage') return indoors();
  if (m.dark >= 0) return { a: m.dark, c: '18,10,34' };
  if (G.kind === 'citadel') return { a: 0.34, c: '14,14,48' };
  const h = G.hour, night = h < 5 || h > 21 ? 1 : h < 7.5 ? (7.5 - h) / 2.5 : h > 18 ? (h - 18) / 3 : 0;
  const dusk = Math.max(0, 1 - Math.abs(h - 18.6) / 1.6), base = G.prof?.hush || G.d?.flags.quiet ? 0.24 : G.prof?.weather === 'fog' || G.prof?.weather === 'rain' ? 0.1 : 0;
  return { a: Math.min(0.66, base + gust.v * 0.22 + night * 0.56 + (G.gloom > 0 ? Math.min(1, G.gloom / 3, 1) * 0.5 : 0)), c: dusk > 0.2 && night < 0.7 ? '58,22,46' : '14,16,52' };
}
/** Things drawn with a light in them, which ought to give some off: how far, what colour, and how high up it is. Only a matter of drawing, so no world is any different for it. */
export const GLOWS: Record<string, [number, string, number]> = {
  tr_neon_1: [50, '#ff8a9a', -84], tr_neon_2: [62, '#ffb07a', -92], tr_ash_1: [52, '#ff8a3a', -14], tr_ash_0: [30, '#ff7a3a', -4], tr_city_1: [84, '#ffe0a0', -110], tr_crystal_1: [58, '#4fe8a8', -78], tr_fungal_1: [66, '#66ffe3', -74],
  tr_verdant_2: [54, '#ffcf75', -54], tr_glass_2: [46, '#5affa0', -48], pr_neon_3: [34, '#4fe8f0', -20], pr_neon_15: [46, '#9ff5ff', -32], pr_fungal_3: [30, '#4fe8d0', -26], pr_fungal_5: [24, '#66ffe3', -8], pr_fungal_8: [34, '#c8fff0', -24],
  pr_bone_15: [46, '#ffc36b', -30], pr_ash_0: [24, '#ff7a3a', -14], pr_works_5: [46, '#8a9aff', -26], pr_myst_2: [50, '#ff9a4a', -18], pr_loft_5: [30, '#ffe9a8', -26],
};
let glowMap: GameMap | null = null, glowers: GameMap['props'] = [];
function lighting(): void {
  const { a, c } = darkness();
  if (a < 0.03) return;
  const W = cv.width, H = cv.height;
  lx.globalCompositeOperation = 'copy'; lx.fillStyle = `rgba(${c},${a})`; lx.fillRect(0, 0, W, H);
  lx.globalCompositeOperation = 'destination-out';
  const list: [number, number, number, string][] = [], add = (x: number, y: number, r: number, col: string) => { const X = x - ox, Y = y - oy; if (X > -r && Y > -r && X < W + r && Y < H + r) list.push([X, Y, r, col]); };
  if (!rule.shut) for (const q of panes) add(q.x, q.y, q.r, '#ffcf75');
  for (const p of G.map.props) if (p.light && !p.gone && !(rule.shut && p.kind === 'building')) add(p.x, p.y + (p.light.dy ?? 0), p.light.r * (p.light.flicker ? 0.95 + Math.sin(G.time * 11 + p.x) * 0.04 + Math.sin(G.time * 23 + p.y) * 0.025 : 1), p.light.c);
  if (glowMap !== G.map) { glowMap = G.map; glowers = G.map.props.filter((p) => !p.light && p.sprite in GLOWS); }
  for (const p of glowers) if (!p.gone && !p.light) { const [r, c2, dy] = GLOWS[p.sprite] ?? [0, '', 0]; if (r) add(p.x, p.y + dy, r + Math.sin(G.time * 1.7 + p.x) * 1.5, c2); }
  add(G.player.x, G.player.y - 16, rule.lamp, '#ffe2b0');
  // In a dark as thick as that one, a light has to be held up twice.
  if (a > 0.7) for (const q of [...list]) list.push(q);
  for (const s of G.shots) add(s.x, s.y - s.z, 30, s.team === 'foe' ? '#ff9a7a' : '#9ff5e4');
  for (const z of G.zones) if (z.kind === 'fire') add(z.x, z.y, z.r * 2, '#ff8a3a');
  if (G.portal) add(G.portal.x, G.portal.y - 40, 130, '#4fe8d0');
  // Whatever time it is over there. A sun’s a sun, and a night only lets you see where the edge is.
  for (const w of G.ajar) { const dark = w.does.includes('night'), sun = w.does.includes('noon'), n = w.r * (dark ? 0.7 : sun ? 1.9 : 1.4) * w.k * (0.75 + 0.25 * glowOf(w)); add(w.x, w.y, n, dark ? '#8a90e0' : SKY[w.biome]); if (sun) { add(w.x, w.y, n, '#ffe9a8'); add(w.x, w.y, n * 0.8, '#ffe9a8'); } }
  if (playerState.shield) add(G.player.x, G.player.y - 18, 70, '#4fe8d0');
  const w = glow('#ffffff');
  for (const [x, y, r] of list) lx.drawImage(w, x - r, y - r, r * 2, r * 2);
  cx.drawImage(lightCv, 0, 0);
  cx.globalCompositeOperation = 'lighter';
  for (const [x, y, r, col] of list) { cx.globalAlpha = 0.13 * Math.min(1, a * 2.4); cx.drawImage(glow(col), x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6); }
  cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
}

// ---- words over heads ---------------------------------------------------------------------------------------------
const wraps = new Map<string, string[]>();
function wrap(t: string, max: number): string[] {
  const k = max + t, hit = wraps.get(k); if (hit) return hit;
  const out: string[] = []; let l = '';
  for (const w of t.split(' ')) { const q = l ? l + ' ' + w : w; if (l && textImg(q, '#2a1c28', 'body', '').width > max) { out.push(l); l = w; } else l = q; }
  if (l) out.push(l);
  if (wraps.size > 300) wraps.clear();
  wraps.set(k, out); return out;
}
let spoken: [number, number, number, number][] = [];
function bubble(a: Actor): void {
  const b = a.bubble!; if (a.hidden || G.busy && a === G.talking) return;
  const k = Math.min(1, b.t * 8, (b.dur - b.t) * 6), top = a.y - oy - (isChar(a.sprite) ? 54 * a.scale * a.size : a.def?.boss ? 118 : 44) - a.hover, x = Math.round(a.x - ox);
  if (k <= 0) return;
  // Talk from somebody you can’t see is just a box on the edge of the screen. Your own lot, and anything trying to kill you, are different.
  const foot = a.y - oy; if ((x < -16 || x > cv.width + 16 || foot < 6 || foot > cv.height + 60) && !a.ally && !a.def?.boss && !G.busy) return;
  if (!b.text) { draw(cx, `icons_${b.emote}`, x, top - 6 - Math.sin(Math.min(1, b.t * 5) * Math.PI) * 5, { scale: 0.62, alpha: k }); return; }
  const ls = wrap(b.text, 128), w = Math.max(...ls.map((l) => textImg(l, '#2a1c28', 'body', '').width)) + 8, h = ls.length * 11 + 5, X = Math.round(clamp(x - w / 2, 3, cv.width - w - 3)), Y = Math.round(Math.max(3, top - h - 4 + (1 - k) * 4));
  const tip = Math.round(clamp(x, X + 6, X + w - 6)); spoken.push([X, Y, w, h]);
  cx.globalAlpha = k;
  cx.fillStyle = PAL.ink; cx.fillRect(X + 1, Y - 1, w - 2, h + 2); cx.fillRect(X - 1, Y + 1, w + 2, h - 2); cx.fillRect(tip - 4, Y + h, 8, 2); cx.fillRect(tip - 2, Y + h + 2, 4, 2);
  cx.fillStyle = a.team === 'foe' ? '#ffd9cf' : PAL.paper; cx.fillRect(X + 1, Y, w - 2, h); cx.fillRect(X, Y + 1, w, h - 2); cx.fillRect(tip - 3, Y + h - 1, 6, 2); cx.fillRect(tip - 1, Y + h + 1, 2, 1);
  ls.forEach((l, i) => cx.drawImage(textImg(l, '#2a1c28', 'body', ''), X + 4, Y + 1 + i * 11));
  if (b.emote) draw(cx, `icons_${b.emote}`, X + w - 1, Y + 1, { scale: 0.5 });
  cx.globalAlpha = 1;
}
function labels(): void {
  for (const a of G.actors) {
    if (a.gone || a.dead || a.hidden) continue;
    if (G.prof?.rare === 'midnight' && rule.dark && a.team === 'foe' && !inLight(a)) continue;
    if (a.team === 'foe' && !a.def?.boss && a.tag !== 'reflection' && (a.hp < a.maxHp || a.aggro)) { const w = a.elite ? 34 : 24, x = Math.round(a.x - ox - w / 2), y = Math.round(a.y - oy - (isChar(a.sprite) ? 52 : 40) * a.scale * a.size - a.hover); cx.fillStyle = PAL.ink; cx.fillRect(x - 1, y - 1, w + 2, 5); cx.fillStyle = '#5a2a34'; cx.fillRect(x, y, w, 3); cx.fillStyle = a.left > ALONE ? '#c8a0ff' : a.elite ? '#ffb45e' : '#ef5b5b'; cx.fillRect(x, y, Math.ceil((w * a.hp) / a.maxHp), 3); }
    if (a.team === 'foe' && (a.expose > 0 || a.pin > 0)) { const top = Math.round(a.y - oy - (a.def?.boss ? 104 : isChar(a.sprite) ? 66 : 54) * a.scale * a.size - a.hover), x = Math.round(a.x - ox); if (a.expose > 0) draw(cx, 'icons_5', x + (a.pin > 0 ? 8 : 0), top + 8, { scale: 0.42 + Math.sin(G.time * 7) * 0.05, alpha: Math.min(1, a.expose) }); if (a.pin > 0) draw(cx, 'weapons_14', x - (a.expose > 0 ? 8 : 0), Math.round(a.y - oy) + 3, { scale: 0.4, rot: 1.1, alpha: Math.min(1, a.pin * 2) }); }
    if (a.ally && G.inCombat()) { const w = 24, x = Math.round(a.x - ox - w / 2), y = Math.round(a.y - oy - 52); cx.fillStyle = PAL.ink; cx.fillRect(x - 1, y - 1, w + 2, 4); cx.fillStyle = '#7de08a'; cx.fillRect(x, y, Math.ceil((w * a.hp) / a.maxHp), 2); }
    if (a.person && (a.team === 'folk' || a.ally) && !a.bubble && !G.inCombat() && a !== G.talking) { const q = marker(a); if (q) draw(cx, `icons_${q}`, a.x - ox, a.y - oy - (G.target?.actor === a && !G.busy ? 82 : 58) + Math.round(Math.sin(G.time * 3) * 2), { scale: 0.6 }); }
  }
  // What people say goes on top of everything that is only happening.
  spoken = [];
  for (const a of G.actors) if (a.bubble && !a.gone && !a.dead && !a.hidden) bubble(a);
  needle();
  const t = G.target;
  if (t && !G.busy) {
    const x = t.actor?.x ?? t.prop?.x ?? t.building?.doorX ?? G.player.x, y = t.actor ? t.actor.y - (t.actor.pet ? 34 : 56) : t.prop ? t.prop.y - Math.min(64, (rect(t.prop.sprite)?.[4] ?? 34) + 6) : t.building ? t.building.doorY - 46 : G.player.y - 58;
    if (!(t.actor?.bubble)) {
      const k = input.source === 'pad' ? padName('interact', input.make) : input.source === 'touch' ? '' : keyName('interact'), cw = k.length > 1 ? Math.ceil(textImg(k, '#2a1c28', 'body', '').width) + 2 : 10, l = textImg(t.label, '#fff3d8', 'body'), kw = k ? cw + 3 : 0, w = l.width + kw + 2, X = Math.round(clamp(x - ox - w / 2, 2, cv.width - w - 2)); let Y = Math.round(Math.max(4, y - oy - 14));
      // Under their feet instead, when somebody else is talking up there.
      if (t.actor && spoken.some(([a, b, c, d]) => X < a + c + 3 && X + w > a - 3 && Y < b + d + 5 && Y + 13 > b - 3)) Y = Math.round(t.actor.y - oy + 7);
      if (k) { cx.fillStyle = PAL.ink; cx.fillRect(X - 1, Y, cw + 2, 13); cx.fillStyle = PAL.amber; cx.fillRect(X, Y + 1, cw, 10); text(cx, k, X + (cw >> 1) + 1, Y + 10, '#2a1c28', { align: 'c', outline: '' }); }
      cx.drawImage(l, X + kw, Y - 2);
    }
  }
  // A number lands a size too big, shrinks to its own, and slows as it rises.
  for (const f of G.texts) { const pop = f.t < 0.075 && /^\+?\d/.test(f.text), k = Math.min(1, f.t / (f.dur ?? 0.95)), up = 1 - (1 - k) ** 3; text(cx, f.text, f.x - ox + (f.dx ?? 0) * up, f.y - oy - up * 26 + (f.big ? 3 : 0), f.color, { align: 'c', font: f.big ? (pop ? 'huge' : 'big') : pop ? 'big' : 'small', alpha: clamp(2.2 - k * 2.3, 0, 1) }); }
  if (G.door && !G.busy) { const q = G.door; text(cx, q.to === -1 ? 'Home' : q.to === -2 ? 'The Citadel' : `World ${q.to}`, q.x - ox, q.y - oy - 92, PAL.teal, { align: 'c', font: 'small' }); }
  if (playerState.rift > 0.1) { const x = Math.round(G.player.x - ox), y = Math.round(G.player.y - oy - 20), k = Math.min(1, playerState.rift / HOLD); cx.lineWidth = 3; cx.strokeStyle = PAL.teal; cx.globalAlpha = 0.9; cx.beginPath(); cx.arc(x, y, 24, -Math.PI / 2, -Math.PI / 2 + TAU * k); cx.stroke(); cx.globalAlpha = 1; }
  if (G.recallT >= 0) { const q = G.door ?? G.player, w = 44, x = Math.round(q.x - ox - w / 2), y = Math.round(q.y - oy + 9); cx.fillStyle = PAL.ink; cx.fillRect(x - 1, y - 1, w + 2, 5); cx.fillStyle = PAL.teal; cx.fillRect(x, y, Math.min(w, (w * G.recallT) / recallTime()), 3); }
  if (G.minute > 0) { const x = Math.round(G.player.x - ox), y = Math.round(G.player.y - oy - 62), k = G.minute / MINUTE; cx.lineWidth = 5; cx.strokeStyle = PAL.ink; cx.beginPath(); cx.arc(x, y, 9, 0, TAU); cx.stroke(); cx.lineWidth = 3; cx.strokeStyle = '#ff5a5a'; cx.beginPath(); cx.arc(x, y, 9, -Math.PI / 2, -Math.PI / 2 + TAU * k); cx.stroke(); text(cx, String(Math.ceil(G.minute)), x, y + 4, '#fff', { align: 'c', font: 'small' }); }
  if (playerState.charge > 0.12) { const w = 26, x = Math.round(G.player.x - ox - w / 2), y = Math.round(G.player.y - oy + 6); cx.fillStyle = PAL.ink; cx.fillRect(x - 1, y - 1, w + 2, 4); cx.fillStyle = playerState.charge >= 1 ? '#ffd75e' : PAL.amber; cx.fillRect(x, y, w * playerState.charge, 2); }
}
/** Marks for what is off the side of the screen. They keep to an oval, clear of the corners and of thumbs. */
function offscreen(): void {
  if (G.busy || !edges.length) return;
  const W = cv.width, H = cv.height, touch = input.source === 'touch', p = G.player;
  for (const e of edges) {
    const x = e.x - ox, y = e.y - oy - 14, away = dist(e.x, e.y, p.x, p.y), k = Math.min(1, e.t * 2) * (e.bad ? 0.85 + Math.sin(G.time * 9) * 0.15 : 1); if (k <= 0) continue;
    if (x > 24 && y > 30 && x < W - 24 && y < H - 20) { if (!e.quiet && (e.bad || away > 70)) draw(cx, `icons_${e.icon}`, x, y - 30 + Math.round(Math.sin(G.time * 4) * 2), { scale: 0.6, alpha: k }); continue; }
    const an = Math.atan2(y - H / 2, x - W / 2), rx = W / 2 - (touch ? 58 : 30), ry = H / 2 - (touch && H > W ? H * 0.2 : 36), X = Math.round(W / 2 + Math.cos(an) * rx * (touch ? 0.86 : 1)), Y = Math.round(Math.max(H / 2 + Math.sin(an) * ry, touch && H > W ? 96 : 62));
    cx.globalAlpha = k; cx.save(); cx.translate(X, Y); cx.rotate(an);
    cx.fillStyle = PAL.ink; cx.beginPath(); cx.moveTo(23, 0); cx.lineTo(11, 9); cx.lineTo(11, -9); cx.fill(); cx.fillStyle = e.bad ? '#ff6b5e' : PAL.amber; cx.beginPath(); cx.moveTo(20, 0); cx.lineTo(12, 6); cx.lineTo(12, -6); cx.fill(); cx.restore();
    cx.fillStyle = PAL.ink; cx.beginPath(); cx.arc(X, Y, 11, 0, TAU); cx.fill(); cx.strokeStyle = e.bad ? '#ff6b5e' : PAL.amber; cx.lineWidth = 1; cx.beginPath(); cx.arc(X, Y, 10, 0, TAU); cx.stroke(); cx.globalAlpha = 1;
    const r = rect(`icons_${e.icon}`); if (r) { const s = 16 / Math.max(r[3], r[4]); draw(cx, `icons_${e.icon}`, X - (r[3] / 2 - r[5]) * s, Y - (r[4] / 2 - r[6]) * s, { scale: s, alpha: k }); cx.globalAlpha = 1; }
    if (e.far) text(cx, String(Math.max(1, Math.round(away / 32))), X, Y + (Math.sin(an) > 0.6 ? -14 : 21), '#fff3d8', { align: 'c' });
  }
}
/** Little Compass: a needle that circles you and points at the nearest landmark nobody has shown you. */
function needle(): void {
  if (G.kind !== 'world' || G.busy || !G.wears('compass')) return;
  const p = G.player; let q: { x: number; y: number } | undefined, d = Infinity;
  for (const o of G.map.pois) if (!G.d!.found.includes(o.tag)) { const k = Math.hypot(o.x - p.x, o.y - p.y); if (k < d) { d = k; q = o; } }
  if (!q || d < 170) return;
  const a = Math.atan2(q.y - p.y, q.x - p.x), r = 32 + Math.sin(G.time * 4) * 1.5, x = p.x - ox + Math.cos(a) * r, y = p.y - oy - 16 + Math.sin(a) * r * 0.8;
  cx.save(); cx.translate(x, y); cx.rotate(a);
  cx.fillStyle = PAL.ink; cx.beginPath(); cx.moveTo(10, 0); cx.lineTo(-6, 6); cx.lineTo(-3, 0); cx.lineTo(-6, -6); cx.fill();
  cx.fillStyle = '#ffd75e'; cx.beginPath(); cx.moveTo(8, 0); cx.lineTo(-4, 4); cx.lineTo(-2, 0); cx.fill();
  cx.fillStyle = '#ef5b5b'; cx.beginPath(); cx.moveTo(8, 0); cx.lineTo(-4, -4); cx.lineTo(-2, 0); cx.fill();
  cx.restore();
}
/** Everything big you have put down hangs from the string lights at home, cut out of cardboard. */
const cuts = new Map<string, HTMLCanvasElement>();
function cutout(id: string): HTMLCanvasElement | null {
  const hit = cuts.get(id); if (hit) return hit;
  const n = has('cr_' + id) ? 'cr_' + id : has(`ch_${id}_s`) ? `ch_${id}_s` : id === 'greyboss' ? 'ch_grey_s' : '', r = n && rect(n);
  if (!r) return null;
  const big = document.createElement('canvas'), b = big.getContext('2d')!; big.width = r[3]; big.height = r[4]; draw(b, n, r[3] / 2, r[4]);
  const k = 24 / Math.max(r[3], r[4]), c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = Math.ceil(r[3] * k) + 4; c.height = Math.ceil(r[4] * k) + 4;
  const put = (dx: number, dy: number) => x.drawImage(big, 2 + dx, 2 + dy, c.width - 4, c.height - 4);
  x.imageSmoothingQuality = 'high';
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]] as const) put(dx, dy);
  x.globalCompositeOperation = 'source-in'; x.fillStyle = '#f4e3c1'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over'; put(0, 0);
  cuts.set(id, c); return c;
}
function trophies(): void {
  const L = Object.keys(G.save.codex.bosses).filter((id) => cutout(id)).slice(0, 18);
  L.forEach((id, i) => {
    const c = cutout(id)!, x = Math.round(20 + ((i * 7) % 18) * 27.5 - ox), y = 14 + ((i * 5) % 3) * 4 - oy, sw = Math.sin(G.time * 1.1 + i * 1.9) * 0.09;
    cx.save(); cx.translate(x, y); cx.rotate(sw); cx.fillStyle = 'rgba(244,227,193,.7)'; cx.fillRect(0, -6, 1, 10); cx.drawImage(c, -Math.round(c.width / 2), 3); cx.restore();
  });
}
/** You see the tail of it, mostly. */
function wish(W: number, H: number): void {
  const k = star.t / 0.9, x = star.x * W + star.dir * (k - 0.5) * 170, y = star.y * H + k * 46, a = Math.sin(Math.min(1, k * 1.15) * Math.PI);
  cx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 18; i++) { cx.globalAlpha = Math.max(0, a * (1 - i / 18) * 0.9); cx.fillStyle = i < 2 ? '#ffffff' : i < 7 ? '#d6f4ff' : '#7fb8e8'; const s = i < 2 ? 2 : 1; cx.fillRect(Math.round(x - star.dir * i * 2.6), Math.round(y - i * 0.72), i < 2 ? 2 : 3, s); }
  cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
}
let marker: (a: Actor) => number = () => 0;
export const setMarker = (f: typeof marker) => { marker = f; };
export const markerOf = (a: Actor): number => marker(a);

// ---- one frame ---------------------------------------------------------------------------------------------------------
export function render(dt: number): void {
  if (!G.map) return;
  frameNo++;
  if (fitted !== G.map && (wasRoom || G.map.kind === 'interior')) { resize(true); G.snapCam(); } wasRoom = G.map.kind === 'interior';
  zoom = damp(zoom, 1, 5, dt); if (Math.abs(zoom - 1) < 0.003) zoom = 1;
  for (const a of G.actors) if (a.hitT > 0) a.hitT = Math.max(0, a.hitT - dt * 7);
  const sh = G.cam.shake * 0.7, qx = G.cam.x + G.cam.kx - view.w / 2 + (sh ? (Math.random() - 0.5) * sh : 0), qy = G.cam.y + G.cam.ky - view.h / 2 + (sh ? (Math.random() - 0.5) * sh : 0);
  ox = Math.floor(qx); oy = Math.floor(qy);
  const px = (qx - ox) * view.css, py = (qy - oy) * view.css;
  cv.style.transform = `translate(${-px}px,${-py}px)${zoom !== 1 ? ` scale(${zoom})` : ''}`;
  cv.style.transformOrigin = `${(view.w / 2) * view.css}px ${(view.h / 2) * view.css}px`;
  cx.imageSmoothingEnabled = false;
  ground(G.map);
  if (G.kind === 'garage') garageExtras();
  if (G.ajar.length || wins.size) windows(G.map);
  if (G.kind === 'world') tracks();
  groundMarks();
  effects(true);
  const W = cv.width, H = cv.height, list: { y: number; f: () => void }[] = [];
  veilDt = dt; behind = [G.player]; for (const a of G.actors) if (a.team === 'foe' && a.aggro && !a.dead && !a.gone && !a.hidden) behind.push(a);
  for (const p of G.map.props) { if (p.gone || !p.sprite && p.tag !== 'rack' || p.x < ox - 130 || p.x > ox + W + 130 || p.y < oy - 20 || p.y > oy + H + 250) continue; if (p.floor) drawProp(p); else list.push({ y: p.y - (p.bw === 0 ? 3 : 0), f: () => drawProp(p) }); }
  for (const a of G.actors) if (a.x > ox - 90 && a.x < ox + W + 90 && a.y > oy - 40 && a.y < oy + H + 130) list.push({ y: a.y, f: () => drawActor(a) });
  for (const k of G.pickups) list.push({ y: k.y, f: () => { shadow(k.x - ox, k.y - oy, 5, 2, 0.25); draw(cx, `icons_${k.id === 'credits' ? 36 : iconOf(k.id)}`, k.x - ox, k.y - oy - 9 - k.z + (k.z ? 0 : Math.round(Math.sin(G.time * 4 + k.x) * 1.4)), { scale: 0.62, alpha: k.t > 230 ? 0.5 : undefined }); } });
  if (decoy) { const q = decoy.a, w = Math.sin(q.t * 26) * 0.14; list.push({ y: q.y, f: () => { shadow(q.x - ox, q.y - oy, 8, 3, 0.3); draw(cx, 'keep_59', q.x - ox + Math.round(Math.sin(q.t * 9) * 3), q.y - oy, { scale: 0.56, rot: w, flip: Math.floor(q.t * 2.2) % 2 === 0 }); } }); }
  if (G.portal) { const q = G.portal; list.push({ y: q.y - 6, f: () => portalArt(q.x, q.y, q.closing ? 1 - clamp((q.t - 0.6) * 1.6, 0, 1) : clamp(q.t * 2.6, 0, 1)) }); }
  if (G.door) { const q = G.door, k = q.open ? 1 + Math.sin(G.time * 5) * 0.02 : clamp(0.12 + 0.88 * (G.recallT / recallTime()), 0, 1), end = q.open ? Math.min(1, (DOOR.life - q.t) / 2.5) : 1; list.push({ y: q.y - 6, f: () => portalArt(q.x, q.y, k * (0.3 + 0.7 * Math.max(0, end))) }); }
  list.sort((a, b) => a.y - b.y);
  for (const l of list) l.f();
  shots();
  shield();
  if (G.door && !G.door.open) thread(G.door);
  overhead();
  if (wins.size) spill(dt);
  effects(false);
  // Ordinary weather is lit like everything else. A squall comes between you and it.
  const blowing = G.kind === 'world' && gust.v > 0.15, sky = rule.back ? -dt : dt * slowly(); if (!blowing) weather(sky);
  // It gets colder to look at, the longer nothing happens.
  if ((rule.still || rule.back) && G.kind === 'world') { cx.globalAlpha = rule.back ? 0.08 : 0.05 + 0.13 * (1 - rate()); cx.fillStyle = rule.back ? '#8a5ad0' : '#8fb6ff'; cx.fillRect(0, 0, W, H); cx.globalAlpha = 1; }
  lighting(); if (rule.dark && G.prof?.rare === 'midnight') eyes(); if (blowing) weather(sky); if (G.map.loop) haze(W, H);
  if (G.kind === 'garage') homeFlash(cx, W, H);
  if (star.t >= 0 && G.kind === 'world') wish(W, H);
  if (G.kind === 'world' && (G.prof?.hush || G.d?.flags.quiet)) { cx.globalCompositeOperation = 'saturation'; cx.globalAlpha = G.d?.flags.quiet ? 0.75 : 0.5; cx.fillStyle = '#808080'; cx.fillRect(0, 0, W, H); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
  if (G.lens) return;
  warnings();
  labels();
  offscreen();
  if (G.player.hp < G.player.maxHp * 0.28 && !G.dead) { cx.globalAlpha = G.set.calm ? 0.2 : 0.18 + Math.sin(G.time * 5) * 0.08; cx.strokeStyle = '#ff3a3a'; cx.lineWidth = 14; cx.strokeRect(0, 0, W, H); cx.globalAlpha = 1; }
}
let iconOf: (id: string) => number = () => 0;
export const setIconOf = (f: typeof iconOf) => { iconOf = f; };
function garageExtras(): void {
  homeWalls(cx, ox, oy);
  trophies();
  // The ring is painted lit. Before the gun works it should be a dark circle of stone.
  const x = 359 - ox, y = 87 - oy, on = !!G.save.story.gun || !!G.save.story.coil;
  if (!on) { cx.fillStyle = 'rgba(12,14,22,0.94)'; cx.beginPath(); cx.ellipse(x, y, 34, 36, 0, 0, TAU); cx.fill(); return; }
  const open = G.busy > 0 && G.ringOpen;
  cx.save(); cx.beginPath(); cx.ellipse(x, y, 33, 35, 0, 0, TAU); cx.clip();
  for (let i = 0; i < 26; i++) { const t = G.time * (open ? 2.4 : 0.35) + i * 2.4, r = 33 * (1 - ((t * 0.21 + i * 0.13) % 1)), a = t * 1.1 + i; cx.globalAlpha = 0.75 * (r / 33); cx.fillStyle = i % 3 ? '#4fe8d0' : '#d9fff7'; const s = i % 4 === 0 ? 2 : 1; cx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 1.05), s, s); }
  if (open) { cx.globalAlpha = 0.5 + Math.sin(G.time * 20) * 0.2; cx.fillStyle = '#d9fff7'; cx.fillRect(x - 40, y - 40, 80, 80); }
  cx.restore(); cx.globalAlpha = 1;
}
export { spriteUrl };
