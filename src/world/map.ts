import { noise2 } from '../engine/rng.ts';
import type { Site } from './sealed.ts';
import type { Biome, PoiKind, WorldProfile } from './profile.ts';
import type { Tide } from './tide.ts';

export const TILE = 32;
export const CELL = 16;          // collision grid
export const T_GROUND = 0, T_LIQUID = 1, T_PATH = 2;
/** The bottom, with the water off it. */
export const T_FLAT = 3;

export type PropKind = 'deco' | 'tree' | 'rock' | 'node' | 'chest' | 'building' | 'landmark' | 'light' | 'clue' | 'log' | 'use' | 'stall' | 'fence';
export interface Prop {
  id: number; sprite: string; x: number; y: number;      // foot point
  bw: number; bh: number;                                 // collision box, centred on x, bottom at y
  kind: PropKind; flip?: boolean; scale?: number;
  res?: string; n?: number;                               // resource nodes
  hp?: number;
  tag?: string;                                           // stable key for scripts and saves
  label?: string;                                         // shown when in reach
  light?: { r: number; c: string; dy?: number; flicker?: boolean };
  wild?: boolean;                                         // grows here: takes the world's colour cast
  floor?: boolean;                                        // drawn under everyone
  gone?: boolean;
  over?: { s: string; dx: number; dy: number; k?: number; flip?: boolean }[];   // pinned to the front of it
  hue?: number; alpha?: number; rot?: number;
  lift?: number;                                          // off the ground by this much, for the moment
  building?: number;
  data?: Record<string, unknown>;
}
export interface Building { i: number; sprite: string; x: number; y: number; w: number; doorX: number; doorY: number; role: string; interior: string; owner?: string; prop: number }
export interface Poi { i: number; kind: PoiKind; x: number; y: number; r: number; tag: string; found?: boolean; /** Which version of itself it is, when it isn’t the usual one. */ alt?: string }
export interface SpawnGroup { i: number; enemy: string; n: number; x: number; y: number; r: number; tag?: string; elite?: boolean }

export class GameMap {
  w: number; h: number;                                    // tiles
  terr: Uint8Array;                                       // corner terrain (w+1)*(h+1)
  solid: Uint8Array;                                      // 0 free, 1 wall, 2 liquid
  props: Prop[] = [];
  buildings: Building[] = [];
  pois: Poi[] = [];
  /** What is shut here, once it has been laid. */
  sites: Site[] = [];
  groups: SpawnGroup[] = [];
  passive: { sprite: string; x: number; y: number }[] = [];
  spawn = { x: 0, y: 0 };
  centre = { x: 0, y: 0 };
  tiles: string;                                          // tileset key
  bg?: string;                                            // painted background instead of tiles
  kind: 'world' | 'garage' | 'citadel' | 'interior' | 'under';
  /** Which of the Citadel’s rooms this is, if it is one. */
  hall?: string;
  vents: { x: number; y: number; t: number }[] = [];     // floor that breathes fire on a beat
  slick = false;                                          // liquid can be walked on (ice, fused glass)
  slick2 = false;
  /** Squares of ground that are following another world’s rules for now, and are frozen over. Water in them is a floor. */
  readonly iced = new Set<number>();
  /** Squares the water’s drawn back from, for now. You can stand on the bottom. */
  readonly bared = new Set<number>();
  /** Squares that are under water for now, and squares the water’s being kept off. */
  readonly flooded = new Set<number>(); readonly held = new Set<number>();
  /** The sea, where it won’t keep still. */
  tide?: Tide;
  /** How far it is once round, in pixels, where walking off one end brings you in at the other. */
  loop?: number;
  /** Whether any of the bottom shows by itself. */
  flats = false;
  tiles2?: string;                                        // the other half of a stitched world
  seam?: { a: number; off: number; patchy: boolean; s: number };
  dark = 0;                                               // indoor darkness 0..1, -1 follows the clock
  profile?: WorldProfile;
  byTag = new Map<string, Prop>();
  constructor(kind: GameMap['kind'], w: number, h: number, tiles: string) {
    this.kind = kind;
    this.w = w;
    this.h = h;
    this.tiles = tiles;
    this.terr = new Uint8Array((w + 1) * (h + 1));
    this.solid = new Uint8Array(w * 2 * h * 2);
    this.dark = kind === 'world' || kind === 'citadel' ? -1 : 0.35;
  }
  get pw(): number { return this.w * TILE; }
  get ph(): number { return this.h * TILE; }
  c(cx: number, cy: number): number {
    if (cx < 0 || cy < 0 || cx > this.w || cy > this.h) return T_LIQUID;
    return this.terr[cy * (this.w + 1) + cx]!;
  }
  setC(cx: number, cy: number, v: number): void {
    if (cx < 0 || cy < 0 || cx > this.w || cy > this.h) return;
    this.terr[cy * (this.w + 1) + cx] = v;
  }
  terrainAt(px: number, py: number): number {
    return this.c(Math.round(px / TILE), Math.round(py / TILE));
  }
  add(p: Omit<Prop, 'id'>): Prop {
    const q = p as Prop;
    q.id = this.props.length;
    this.props.push(q);
    if (q.tag) this.byTag.set(q.tag, q);
    return q;
  }
  private mark(p: Prop, v: number): void {
    if (p.bw <= 0 || p.bh <= 0) return;
    const W = this.w * 2, H = this.h * 2;
    const x0 = Math.floor((p.x - p.bw / 2) / CELL), x1 = Math.ceil((p.x + p.bw / 2) / CELL);
    const y0 = Math.floor((p.y - p.bh) / CELL), y1 = Math.ceil(p.y / CELL);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      // Half cells at the edge would make props feel fatter than they look.
      const cx = x * CELL + 8, cy = y * CELL + 8;
      if (cx < p.x - p.bw / 2 || cx > p.x + p.bw / 2 || cy < p.y - p.bh - 2 || cy > p.y + 2) continue;
      const i = y * W + x;
      if (v) this.solid[i] = 1;
      else if (this.solid[i] === 1) this.solid[i] = this.liquidCell(x, y) ? 2 : 0;
    }
  }
  private liquidCell(x: number, y: number): boolean {
    if (this.flooded.size || this.tide) { const i = y * this.w * 2 + x; if (this.iced.has(i)) return false; if (this.swamped(i)) return true; }
    if (this.slickAt(x * CELL + 8, y * CELL + 8) || this.bareAt(x * CELL + 8, y * CELL + 8)) return false;
    if (this.organic) return this.wet(x * CELL + 8, y * CELL + 8);
    return this.c(Math.round((x * CELL + 8) / TILE), Math.round((y * CELL + 8) / TILE)) === T_LIQUID;
  }
  // Shorelines and paths are smooth curves through the corner grid. The picture and the collision
  // grid both ask these two functions, so what looks like water is water.
  private soft: [Float32Array, Float32Array, Float32Array?] | null = null;
  get organic(): boolean { return this.kind === 'world' || this.kind === 'under'; }
  field(t: number): Float32Array {
    if (!this.soft || t === T_FLAT && !this.soft[2]) {
      const W = this.w + 1, H = this.h + 1;
      const [a, b, c] = (this.flats ? [T_LIQUID, T_PATH, T_FLAT] : [T_LIQUID, T_PATH]).map((k) => {
        const f = new Float32Array(W * H);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          let s = 0;
          for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = this.c(x + i, y + j); if (q === k || k === T_FLAT && q === T_LIQUID) s += (i ? 1 : 2) * (j ? 1 : 2); }
          f[y * W + x] = s / 16;
        }
        return f;
      }); this.soft = [a!, b!, c];
    }
    return this.soft[t === T_LIQUID ? 0 : t === T_FLAT ? 2 : 1] ?? this.soft[0];
  }
  /** Which side of the seam a point is on. Positive is the second world. */
  side(px: number, py: number): number {
    const q = this.seam;
    if (!q) return -1;
    if (q.patchy) return (noise2(q.s, px / 620, py / 620) * 0.7 + noise2(q.s + 1, px / 230, py / 230) * 0.3 - 0.52) * 3 + (noise2(q.s + 2, px / 12, py / 12) - 0.5) * 0.09;
    const d = ((px - this.pw / 2) * Math.cos(q.a) + (py - this.ph / 2) * Math.sin(q.a)) / 420 - q.off;
    return d + (noise2(q.s, px / 260, py / 260) - 0.5) * 0.9 + (noise2(q.s + 1, px / 46, py / 46) - 0.5) * 0.22 + (noise2(q.s + 2, px / 12, py / 12) - 0.5) * 0.06;
  }
  other(px: number, py: number): boolean { return !!this.seam && this.side(px, py) > 0; }
  slickAt(px: number, py: number): boolean { return this.icedAt(px, py) || this.frozen(px, py); }
  /** Frozen since long before you got here. */
  frozen(px: number, py: number): boolean { return this.seam ? (this.other(px, py) ? this.slick2 : this.slick) : this.slick; }
  cell(px: number, py: number): number { const x = Math.floor(px / CELL), y = Math.floor(py / CELL); return x < 0 || y < 0 || x >= this.w * 2 || y >= this.h * 2 ? -1 : y * this.w * 2 + x; }
  icedAt(px: number, py: number): boolean { return this.iced.size > 0 && this.iced.has(this.cell(px, py)); }
  /** Freezes one square, or lets it go again. Only that square’s worked out: doing the whole map takes long enough for a phone to stumble. */
  freeze(i: number): void { if (i < 0 || this.iced.has(i)) return; this.iced.add(i); if (this.solid[i] === 2) this.solid[i] = 0; }
  thaw(i: number): void { if (!this.iced.delete(i)) return; const W = this.w * 2; if (this.solid[i] === 0 && this.liquidCell(i % W, Math.floor(i / W))) this.solid[i] = 2; }
  bareAt(px: number, py: number): boolean { return this.bared.size > 0 && this.bared.has(this.cell(px, py)); }
  /** The same two things for the bottom of a lake. */
  bare(i: number): void { if (i < 0 || this.bared.has(i)) return; this.bared.add(i); if (this.solid[i] === 2) this.solid[i] = 0; }
  drown(i: number): void { if (!this.bared.delete(i)) return; const W = this.w * 2; if (this.solid[i] === 0 && this.liquidCell(i % W, Math.floor(i / W))) this.solid[i] = 2; }
  /** Is there water on this square that isn’t always there? */
  swamped(i: number): boolean { return this.flooded.has(i) || !!this.tide && this.tide.over(i) && !this.held.has(i); }
  underAt(px: number, py: number): boolean { return (this.flooded.size > 0 || !!this.tide) && this.swamped(this.cell(px, py)); }
  /** Works one square out again, water or floor. Anything standing on it’s still standing on it. */
  redo(i: number): void { if (i < 0 || this.solid[i] === 1) return; const W = this.w * 2; this.solid[i] = this.liquidCell(i % W, Math.floor(i / W)) ? 2 : 0; }
  flood(i: number, on: boolean): void { if (i < 0 || this.flooded.has(i) === on) return; if (on) this.flooded.add(i); else this.flooded.delete(i); this.redo(i); }
  hold(i: number, on: boolean): void { if (i < 0 || this.held.has(i) === on) return; if (on) this.held.add(i); else this.held.delete(i); this.redo(i); }
  /** The sea goes out by so many squares, all the way round, and stays out. Says how much of the bottom that shows. */
  recede(k: number): number {
    const W = this.w + 1, H = this.h + 1, out: number[] = [], R = Math.ceil(k);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (this.terr[y * W + x] !== T_LIQUID) continue; let near = false;
      for (let j = -R; j <= R && !near; j++) for (let i = -R; i <= R; i++) { const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= W || b >= H || i * i + j * j > (k + 0.35) ** 2) continue; const q = this.terr[b * W + a]; if (q !== T_LIQUID) { near = true; break; } }
      if (near) out.push(y * W + x);
    }
    for (const i of out) this.terr[i] = T_FLAT; if (out.length) this.flats = true; this.soft = null; return out.length;
  }
  wobble(px: number, py: number): number {
    const s = (this.profile?.seed ?? 5) & 0xfff;
    return (noise2(s, px / 34, py / 34) - 0.5) * 0.34 + (noise2(s + 9, px / 9, py / 9) - 0.5) * 0.12;
  }
  wet(px: number, py: number): boolean {
    if (this.underAt(px, py)) return true; if (this.bared.size && this.bareAt(px, py)) return false;
    const f = this.field(T_LIQUID), W = this.w + 1, x = Math.max(0, Math.min(this.w - 0.01, px / TILE)), y = Math.max(0, Math.min(this.h - 0.01, py / TILE));
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, k = j * W + i;
    const q = (f[k]! * (1 - u) + f[k + 1]! * u) * (1 - v) + (f[k + W]! * (1 - u) + f[k + W + 1]! * u) * v;
    return q <= 0.2 ? false : q >= 0.8 ? true : q + this.wobble(px, py) > 0.5;
  }
  rebuildSolid(): void {
    const W = this.w * 2, H = this.h * 2;
    this.solid.fill(0);
    this.soft = null;
    if (!this.bg) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (this.liquidCell(x, y)) this.solid[y * W + x] = 2;
    for (let x = 0; x < W; x++) this.solid[x] = this.solid[W + x] = this.solid[(H - 1) * W + x] = 1;
    for (let y = 0; y < H; y++) this.solid[y * W] = this.solid[y * W + 1] = this.solid[y * W + W - 1] = this.solid[y * W + W - 2] = 1;
    for (const p of this.props) if (!p.gone) this.mark(p, 1);
  }
  block(p: Prop): void { this.mark(p, 1); }
  removeProp(p: Prop): void {
    p.gone = true;
    this.mark(p, 0);
    // A neighbour may have shared those cells.
    for (const q of this.props) if (!q.gone && q !== p && Math.abs(q.x - p.x) < 200 && Math.abs(q.y - p.y) < 160) this.mark(q, 1);
  }
  solidAt(px: number, py: number): number {
    const x = Math.floor(px / CELL), y = Math.floor(py / CELL);
    if (x < 0 || y < 0 || x >= this.w * 2 || y >= this.h * 2) return 1;
    return this.solid[y * this.w * 2 + x]!;
  }
  /** Foot box test. Fliers ignore liquid. */
  blocked(px: number, py: number, hw = 6, fly = false): boolean {
    for (const [dx, dy] of [[-hw, -5], [hw, -5], [-hw, 1], [hw, 1]] as const) {
      const s = this.solidAt(px + dx, py + dy);
      if (s === 1 || (s === 2 && !fly)) return true;
    }
    return false;
  }
  nearestFree(px: number, py: number, hw = 7): { x: number; y: number } {
    if (!this.blocked(px, py, hw)) return { x: px, y: py };
    for (let r = 12; r < 900; r += 12) for (let a = 0; a < 16; a++) {
      const x = px + Math.cos((a / 16) * Math.PI * 2) * r, y = py + Math.sin((a / 16) * Math.PI * 2) * r;
      if (!this.blocked(x, y, hw)) return { x, y };
    }
    return { x: px, y: py };
  }
  /** Straight-line check used for shots and sight. */
  clear(ax: number, ay: number, bx: number, by: number): boolean {
    const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 12);
    for (let i = 1; i < n; i++) if (this.solidAt(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n) === 1) return false;
    return true;
  }
}

/** Breadth-first distance field on the collision grid, shared by everything chasing one target. */
export class FlowField {
  private d: Uint16Array;
  private q: Int32Array;
  private map: GameMap;
  tx = -1; ty = -1;
  constructor(map: GameMap) {
    this.map = map;
    this.d = new Uint16Array(map.w * 2 * map.h * 2);
    this.q = new Int32Array(map.w * 2 * map.h * 2);
  }
  compute(px: number, py: number, maxDist = 60): void {
    const W = this.map.w * 2, H = this.map.h * 2, d = this.d, q = this.q, s = this.map.solid;
    const x0 = Math.floor(px / CELL), y0 = Math.floor(py / CELL);
    if (x0 < 0 || y0 < 0 || x0 >= W || y0 >= H) return;
    this.tx = x0; this.ty = y0;
    d.fill(65535);
    let a = 0, b = 0;
    q[b++] = y0 * W + x0;
    d[y0 * W + x0] = 0;
    while (a < b) {
      const i = q[a++]!, v = d[i]!;
      if (v >= maxDist) continue;
      const x = i % W;
      for (const j of [i - 1, i + 1, i - W, i + W]) {
        if (j < 0 || j >= d.length || d[j] !== 65535 || s[j]) continue;
        if ((j === i - 1 && x === 0) || (j === i + 1 && x === W - 1)) continue;
        d[j] = v + 1;
        q[b++] = j;
      }
    }
  }
  /** Direction toward the target, or null when unreachable. */
  dir(px: number, py: number): { x: number; y: number } | null {
    const W = this.map.w * 2, H = this.map.h * 2, x = Math.floor(px / CELL), y = Math.floor(py / CELL);
    if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return null;
    let best = this.d[y * W + x]!, bx = 0, by = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const v = this.d[(y + dy) * W + x + dx]!;
      if (v === 65535) continue;
      if (dx && dy && (this.map.solid[y * W + x + dx] || this.map.solid[(y + dy) * W + x])) continue;
      if (v < best) { best = v; bx = dx; by = dy; }
    }
    if (!bx && !by) return null;
    const tx = (x + bx) * CELL + 8 - px, ty = (y + by) * CELL + 8 - py, m = Math.hypot(tx, ty) || 1;
    return { x: tx / m, y: ty / m };
  }
  reach(px: number, py: number): number {
    const W = this.map.w * 2;
    return this.d[Math.floor(py / CELL) * W + Math.floor(px / CELL)] ?? 65535;
  }
}
export type { Biome };
