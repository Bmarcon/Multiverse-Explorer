// A place seen from above: the lie of the land, with whatever stands on it drawn small.
import { imageNow, page, rect } from '../engine/gfx.ts';
import { bgUrl } from '../game/render.ts';
import { T_LIQUID, T_PATH, type GameMap } from '../world/map.ts';
import { mapColours } from './minimap.ts';

/** What you’ve seen of it, in squares, `n` to a side. */
export interface Known { n: number; f: (i: number, j: number) => boolean }
type RGB = [number, number, number];
const cv = (w: number, h: number): HTMLCanvasElement => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const rgb = (c: string): RGB => { const m = /rgb\((\d+),\s*(\d+),\s*(\d+)/.exec(c); return m ? [+m[1]!, +m[2]!, +m[3]!] : [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; };
const DARK: RGB = [23, 17, 29];

/** Shrunk by halves, so that a house is still a house when it’s nine dots across. */
interface Mini { c: HTMLCanvasElement; ax: number; ay: number }
const minis = new Map<string, Mini | null>();
function mini(sprite: string, k: number, hue: number): Mini | null {
  const id = `${sprite}|${k.toFixed(3)}|${hue}`, hit = minis.get(id); if (hit !== undefined) return hit;
  const r = rect(sprite); let out: Mini | null = null;
  if (r) {
    const [pg, sx, sy, w, h, ax, ay] = r; let a = cv(w, h), x = a.getContext('2d')!, s = 1; if (hue) x.filter = `hue-rotate(${hue}deg)`; x.drawImage(page(pg), sx, sy, w, h, 0, 0, w, h);
    while (s > k * 2) { const b = cv(a.width / 2, a.height / 2); x = b.getContext('2d')!; x.drawImage(a, 0, 0, b.width, b.height); a = b; s /= 2; }
    const c = cv(Math.max(1, w * k), Math.max(1, h * k)); x = c.getContext('2d')!; x.imageSmoothingQuality = 'medium'; x.drawImage(a, 0, 0, c.width, c.height); out = { c, ax: ax * k, ay: ay * k };
  }
  if (minis.size > 500) minis.clear(); minis.set(id, out); return out;
}
/** The ground, W dots across. Land, water, paths and what you’ve seen of them are each a small yes-or-no picture, blown up soft and then cut at the half-way mark, which is what rounds the corners off. */
function ground(m: GameMap, known: Known | null, W: number, H: number): HTMLCanvasElement {
  const [land, wet, way] = mapColours(m).map(rgb) as [RGB, RGB, RGB];
  // `off` is half a square for something kept by the corner, and none for something kept by the square.
  const soft = (n: number, r: number, f: (i: number, j: number) => boolean, k: number, e: number, off: number): Uint8ClampedArray => {
    const a = cv(n, r), x = a.getContext('2d')!, d = x.createImageData(n, r); for (let j = 0; j < r; j++) for (let i = 0; i < n; i++) if (f(i, j)) d.data[(j * n + i) * 4 + 3] = 255; x.putImageData(d, 0, 0);
    const b = cv(W, H), y = b.getContext('2d')!; y.imageSmoothingEnabled = true; y.drawImage(a, -off * k, -off * e, n * k, r * e); return y.getImageData(0, 0, W, H).data;
  }, kx = W / m.w, ky = H / m.h;
  const L = soft(m.w + 1, m.h + 1, (i, j) => m.c(i, j) === T_LIQUID, kx, ky, 0.5), P = soft(m.w + 1, m.h + 1, (i, j) => m.c(i, j) === T_PATH, kx, ky, 0.5), K = known && soft(known.n, known.n, known.f, W / known.n, H / known.n, 0);
  const out = cv(W, H), x = out.getContext('2d')!, d = x.createImageData(W, H), q = d.data, is = (a: Uint8ClampedArray, i: number) => a[i * 4 + 3]! > 127;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const at = j * W + i, z = at * 4, seen = K ? K[z + 3]! : 255; let c = DARK, by = 0;
    // The edge of what you know is frayed, not cut.
    if (seen > 127 && !(seen < 178 && (i + j) % 2)) {
      const wetHere = is(L, at); c = wetHere ? wet : is(P, at) ? way : land; by = (((i * 73) ^ (j * 151)) >> 2) % 7 - 3;
      if (wetHere) { if (j && !is(L, at - W)) by = 46; else if (j > 1 && !is(L, at - W * 2)) by = 20; } else if (j < H - 1 && is(L, at + W)) by = -44; else if (j < H - 2 && is(L, at + W * 2)) by = -26;
    } else if ((i + j * 2) % 9 === 0) by = 5;
    for (let e = 0; e < 3; e++) q[z + e] = c[e]! + by; q[z + 3] = 255;
  }
  x.putImageData(d, 0, 0); return out;
}
/** `px` is how many real dots across. What stands up is drawn a little bigger than it is, the way it would be on a map you’d buy. */
const PROUD: Record<string, number> = { building: 1.4, landmark: 1.4, stall: 1.3, light: 0.9 };
export function chart(m: GameMap, px: number, known: Known | null, dot = 2): HTMLCanvasElement {
  const k = px / m.pw, out = cv(px, m.ph * k), x = out.getContext('2d')!; x.imageSmoothingEnabled = false;
  const room = m.bg ? imageNow(bgUrl(m.bg)) : null; if (room) { x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(room, 0, 0, room.width * k, room.height * k); }
  else { const g = ground(m, known, Math.ceil(out.width / dot), Math.ceil(out.height / dot)); x.drawImage(g, 0, 0, g.width * dot, g.height * dot); }
  const tint = m.profile?.tint ?? 0, cast = Math.abs(tint) > 16 ? tint : 0, l = m.props.filter((p) => !p.gone && !p.floor && p.sprite && (!known || known.f(Math.floor((p.x / m.pw) * known.n), Math.floor((p.y / m.ph) * known.n)))).sort((a, b) => a.y - b.y);
  for (const p of l) {
    const s = k * (p.scale ?? 1) * (room ? 1 : PROUD[p.kind] ?? 1), r = rect(p.sprite); if (!r || Math.max(r[3], r[4]) * s < 5) continue;
    const q = mini(p.sprite, s, p.hue ?? (p.wild ? cast : 0)); if (!q) continue; const X = Math.round(p.x * k), Y = Math.round(p.y * k);
    if (p.flip) { x.save(); x.translate(X, Y); x.scale(-1, 1); x.drawImage(q.c, -q.ax, -q.ay); x.restore(); } else x.drawImage(q.c, X - q.ax, Y - q.ay);
  }
  return out;
}
