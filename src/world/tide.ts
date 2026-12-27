// How high the ground is, which the map’s never had to say. It’s worked out from how far every square is from the shore, so a world with a tide is still the map it always was.
import { noise2 } from '../engine/rng.ts';
import { CELL, FlowField, T_PATH, type GameMap } from './map.ts';

/** Never gets wet: a road, a doorstep, the way in. */
export const DRY = 1.35;
/** How far the sea goes, in squares, out from the shore and in from it. Three tiles cuts towns in half. Two only cuts them off from the fun. */
const REACH = 4;

/** Reads between the squares, so that what’s drawn from it is a shore and not a staircase. */
export function between(h: Float32Array, W: number, H: number, px: number, py: number): number {
  const x = Math.max(0, Math.min(W - 1.001, px / CELL - 0.5)), y = Math.max(0, Math.min(H - 1.001, py / CELL - 0.5)), i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, k = j * W + i;
  return (h[k]! * (1 - u) + h[k + 1]! * u) * (1 - v) + (h[k + W]! * (1 - u) + h[k + W + 1]! * u) * v;
}
/** The sea on a map. A square’s height goes from nought, which only shows when the water’s right out, to one, which only just gets its feet wet. */
export class Tide {
  readonly map: GameMap; readonly h: Float32Array;
  /** Every square that’s sometimes wet, lowest first, and how many of them are under. */
  readonly order: Int32Array; under = 0;
  /** Where the water’s got to. */
  lv = 0;
  constructor(m: GameMap, dry: { x: number; y: number; r: number }[] = []) {
    const W = m.w * 2, H = m.h * 2, n = W * H, was = new Uint8Array(n), s = (m.profile?.seed ?? 3) & 0xffff; this.map = m; this.h = new Float32Array(n);
    const road = m.field(T_PATH), keep = new Uint8Array(n), mark = (x: number, y: number, r: number) => { for (let b = Math.floor((y - r) / CELL); b <= (y + r) / CELL; b++) for (let a = Math.floor((x - r) / CELL); a <= (x + r) / CELL; a++) if (a >= 0 && b >= 0 && a < W && b < H && Math.hypot(a * CELL + 8 - x, b * CELL + 8 - y) <= r) keep[b * W + a] = 1; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; was[i] = m.wet(x * CELL + 8, y * CELL + 8) ? 1 : 0; if (road[Math.min(m.h, (y + 1) >> 1) * (m.w + 1) + Math.min(m.w, (x + 1) >> 1)]! > 0.3) keep[i] = 1; }
    for (const b of m.buildings) { for (let x = b.x - b.w / 2; x <= b.x + b.w / 2; x += CELL) mark(x, b.y - 12, 34); mark(b.doorX, b.doorY, 44); }
    mark(m.spawn.x, m.spawn.y, 84); mark(m.centre.x, m.centre.y, 70); for (const q of dry) mark(q.x, q.y, q.r);
    // There’s always a way into town with your boots dry. If there’s no road all the way, somebody’s built the ground up.
    const f = new FlowField(m); f.compute(m.centre.x, m.centre.y, 60000); for (const q of [m.spawn, ...dry]) { let x = q.x, y = q.y; for (let i = 0; i < 1400 && f.reach(x, y) > 2 && f.reach(x, y) !== 65535; i++) { const d = f.dir(x, y); if (!d) break; x += d.x * 8; y += d.y * 8; mark(x, y, 22); } }
    m.recede(REACH / 2);
    // How far each square is from the shore, both ways, going square to square.
    const far = (from: number): Float32Array => {
      const d = new Float32Array(n).fill(1e6); for (let i = 0; i < n; i++) if (was[i] === from) d[i] = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; let v = d[i]!; if (x) v = Math.min(v, d[i - 1]! + 1); if (y) { v = Math.min(v, d[i - W]! + 1); if (x) v = Math.min(v, d[i - W - 1]! + 1.41); if (x < W - 1) v = Math.min(v, d[i - W + 1]! + 1.41); } d[i] = v; }
      for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; let v = d[i]!; if (x < W - 1) v = Math.min(v, d[i + 1]! + 1); if (y < H - 1) { v = Math.min(v, d[i + W]! + 1); if (x < W - 1) v = Math.min(v, d[i + W + 1]! + 1.41); if (x) v = Math.min(v, d[i + W - 1]! + 1.41); } d[i] = v; }
      return d;
    }, sea = far(1), land = far(0), out: number[] = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, X = x * CELL + 8, Y = y * CELL + 8, u = (noise2(s + 21, X / 70, Y / 62) - 0.5) * 0.16 + (noise2(s + 22, X / 26, Y / 24) - 0.5) * 0.06, low = m.wet(X, Y), k = 0.5 + (was[i] ? -(land[i]! - 0.5) : sea[i]! - 0.5) / (REACH * 2) + u;
      this.h[i] = low ? Math.min(-0.04, k - 0.1) : keep[i] && !was[i] ? DRY : Math.max(0.03, was[i] ? Math.min(0.56, k) : Math.min(DRY, k)); if (!low && this.h[i]! < 1) out.push(i);
    }
    out.sort((a, b) => this.h[a]! - this.h[b]! || a - b); this.order = Int32Array.from(out); m.tide = this;
  }
  /** Whether it’s over this square just now. Anywhere that’s always sea has the map to say so. */
  over(i: number): boolean { const h = this.h[i]!; return h >= 0 && h < this.lv; }
  /** Brings the water in or takes it out. Says which squares have changed. */
  to(lv: number): number[] {
    const m = this.map, q = this.order, out: number[] = [], up = lv > this.lv; this.lv = lv;
    if (up) while (this.under < q.length && this.h[q[this.under]!]! < lv) out.push(q[this.under++]!); else while (this.under > 0 && this.h[q[this.under - 1]!]! >= lv) out.push(q[--this.under]!);
    for (const i of out) m.redo(i); return out;
  }
  /** How high it is just here, smoothly. The picture’s drawn from this. */
  at(px: number, py: number): number { return between(this.h, this.map.w * 2, this.map.h * 2, px, py); }
  /** Whether a square stays out of it even when the water’s right up. */
  stays(i: number): boolean { const h = this.h[i]!; return h >= 1; }
}
