// Atlas, pixel text and view sizing.
import { dress, recolour } from './hue.ts';
import { paints, type Worn } from '../content/wardrobe.ts';
import { lay } from './glyphs.ts';
export type Rect = [page: number, x: number, y: number, w: number, h: number, ax: number, ay: number];
interface AtlasJson { pages: string[]; s: Record<string, Rect>; f: Record<string, number> }

const pages: (HTMLImageElement | HTMLCanvasElement)[] = [];
let S: Record<string, Rect> = {}, F: Record<string, number> = {};
const images = new Map<string, HTMLImageElement>();

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(new Error('Could not load ' + url));
    i.src = url;
  });
}
/** In a locked-down web frame the game may show its own pictures but not copy them, and recolouring needs a copy. */
function copyable(i: HTMLImageElement): boolean {
  const c = document.createElement('canvas'), x = c.getContext('2d')!;
  c.width = c.height = 1; x.drawImage(i, 0, 0);
  try { x.getImageData(0, 0, 1, 1); return true; } catch { return false; }
}
/** tools/page.mjs puts the same picture beside the original as a script, which every frame allows. */
async function embedded(p: string, url: string): Promise<string> {
  await new Promise<void>((ok, no) => { const s = document.createElement('script'); s.src = url; s.onload = () => ok(); s.onerror = () => no(new Error('Could not load ' + url)); document.head.append(s); });
  return (globalThis as { MVX_ART?: Record<string, string> }).MVX_ART![p]!;
}
export async function loadAtlas(json: AtlasJson, base: string, onStep: (done: number, of: number) => void): Promise<void> {
  S = json.s;
  F = json.f;
  let n = 0;
  await Promise.all(json.pages.map(async (p, i) => {
    if (pages[i]) return onStep(++n, json.pages.length);
    let m = await loadImage(base + p);
    if (!copyable(m)) m = await loadImage(await embedded(p, base + p.replace('.png', '.js')));
    pages[i] = m; onStep(++n, json.pages.length); }));
}
export async function image(url: string): Promise<HTMLImageElement> {
  const hit = images.get(url);
  if (hit) return hit;
  const i = await loadImage(url);
  images.set(url, i);
  return i;
}
export const imageNow = (url: string) => images.get(url);
export const page = (i: number) => pages[i]!;
export const has = (n: string) => n in S;
export const frames = (n: string) => F[n] ?? 0;
export const rect = (n: string) => S[n];
export function frame(n: string, t: number, fps: number, loop = true): string {
  const c = F[n] ?? 0;
  if (!c) return n;
  const i = Math.floor(t * fps);
  return `${n}#${loop ? i % c : Math.min(c - 1, i)}`;
}

const scratch = document.createElement('canvas');
scratch.width = scratch.height = 320;
const sctx = scratch.getContext('2d', { willReadFrequently: false })!;
export interface DrawOpt { flip?: boolean; scale?: number; sx?: number; sy?: number; alpha?: number; flash?: string; flashA?: number; rot?: number; hue?: number; clipB?: number }

const hueCache = new Map<string, HTMLCanvasElement>();
/** Recolours clothing only: skin, hair and grey stay as drawn. In a portrait, so does anything as small as a pair of lips or the shine on a forehead. */
function hued(name: string, r: Rect, deg: number): HTMLCanvasElement {
  const k = name + '|' + deg;
  const hit = hueCache.get(k);
  if (hit) return hit;
  if (hueCache.size > 700) hueCache.clear();
  const c = document.createElement('canvas');
  c.width = r[3];
  c.height = r[4];
  const x = c.getContext('2d')!;
  x.drawImage(pages[r[0]]!, r[1], r[2], r[3], r[4], 0, 0, r[3], r[4]);
  const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
  recolour(a, c.width, deg, name.startsWith('po_') ? 14 : 0);
  x.putImageData(d, 0, 0);
  hueCache.set(k, c);
  return c;
}

// ---- the hero, in whatever they picked --------------------------------------------------------------------------
/** Where the hero’s own pictures are, while painted ones stand in for them. */
let drawn: Record<string, Rect> = {}, extra = -1;
const heroOf = (look: string) => new RegExp(`^(ch|wk|atk|aim|po)_${look}([_#]|$)`);
/** One picture of the hero, cut out and painted. */
function painted(name: string, w: Worn): HTMLCanvasElement {
  const r = drawn[name] ?? S[name]!, c = document.createElement('canvas'), x = c.getContext('2d')!, { hair, coat } = paints(w); c.width = r[3]; c.height = r[4];
  x.drawImage(pages[r[0]]!, r[1], r[2], r[3], r[4], 0, 0, r[3], r[4]);
  if (hair || coat) { const d = x.getImageData(0, 0, c.width, c.height); dress(d.data, c.width, name.startsWith('po_'), hair, coat); x.putImageData(d, 0, 0); }
  return c;
}
/** From now on every picture of the hero is in these colours, wherever it’s drawn. They go on a page of their own, once, so it costs nothing after that. */
export function wear(w: Worn): void {
  Object.assign(S, drawn); drawn = {}; hueCache.clear(); urls.clear();
  const { hair, coat } = paints(w); if (!hair && !coat) return;
  const mine = heroOf(w.look), names = Object.keys(S).filter((n) => mine.test(n)), W = 512, at: [string, HTMLCanvasElement, number, number][] = []; let x = 0, y = 0, tall = 0;
  for (const n of names) { const c = painted(n, w); if (x + c.width > W) { x = 0; y += tall + 1; tall = 0; } at.push([n, c, x, y]); x += c.width + 1; tall = Math.max(tall, c.height); }
  const sheet = document.createElement('canvas'), s = sheet.getContext('2d')!; sheet.width = W; sheet.height = y + tall; if (extra < 0) extra = pages.length; pages[extra] = sheet;
  for (const [n, c, X, Y] of at) { s.drawImage(c, X, Y); const r = drawn[n] = S[n]!; S[n] = [extra, X, Y, r[3], r[4], r[5], r[6]]; }
}
/** The hero in any colours, for a menu, whoever is playing. */
export const wornUrl = (kind: 'po' | 'ch', w: Worn): string => { const n = `${kind}_${w.look}${kind === 'ch' ? '_s' : ''}`, k = `${n}|${w.hair}|${w.coat}`; let u = urls.get(k); if (!u) urls.set(k, u = painted(n, w).toDataURL()); return u; };

export function draw(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, o: DrawOpt = {}): boolean {
  const r = S[name];
  if (!r) return false;
  const [pg, sx, sy, w, h, ax, ay] = r;
  let src: CanvasImageSource = pages[pg]!, ox = sx, oy = sy;
  if (o.hue) { src = hued(name, r, o.hue); ox = oy = 0; }
  const kx = (o.scale ?? 1) * (o.sx ?? 1), ky = (o.scale ?? 1) * (o.sy ?? 1), plain = kx === 1 && ky === 1 && !o.rot;
  const H = o.clipB ? Math.max(1, h - o.clipB) : h;
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  const X = Math.round(x), Y = Math.round(y);
  if (plain && !o.flip) ctx.drawImage(src, ox, oy, w, H, X - ax, Y - ay, w, H);
  else {
    ctx.save();
    ctx.translate(X, Y);
    if (o.rot) ctx.rotate(o.rot);
    ctx.scale(o.flip ? -kx : kx, ky);
    ctx.drawImage(src, ox, oy, w, H, -ax, -ay, w, H);
    ctx.restore();
  }
  if (o.flash && (o.flashA ?? 1) > 0 && w <= 320 && h <= 320) {
    sctx.globalCompositeOperation = 'copy';
    sctx.drawImage(src, ox, oy, w, H, 0, 0, w, H);
    sctx.globalCompositeOperation = 'source-in';
    sctx.fillStyle = o.flash;
    sctx.fillRect(0, 0, 320, 320);
    ctx.save();
    ctx.globalAlpha = (o.alpha ?? 1) * (o.flashA ?? 1);
    ctx.translate(X, Y);
    if (o.rot) ctx.rotate(o.rot);
    ctx.scale(o.flip ? -kx : kx, ky);
    ctx.drawImage(scratch, 0, 0, w, H, -ax, -ay, w, H);
    ctx.restore();
  }
  if (o.alpha !== undefined) ctx.globalAlpha = 1;
  return true;
}

/** Cuts one sprite out as a data URL so DOM menus can show it. */
const urls = new Map<string, string>();
export function spriteUrl(name: string, crop?: { x: number; y: number; w: number; h: number }, hue = 0): string {
  const k = name + (crop ? JSON.stringify(crop) : '') + (hue || '');
  const hit = urls.get(k);
  if (hit) return hit;
  const r = S[name];
  if (!r) return '';
  const c = document.createElement('canvas');
  c.width = crop?.w ?? r[3];
  c.height = crop?.h ?? r[4];
  if (hue) c.getContext('2d')!.drawImage(hued(name, r, hue), -(crop?.x ?? 0), -(crop?.y ?? 0));
  else c.getContext('2d')!.drawImage(pages[r[0]]!, r[1], r[2], r[3], r[4], -(crop?.x ?? 0), -(crop?.y ?? 0), r[3], r[4]);
  const u = c.toDataURL();
  urls.set(k, u);
  return u;
}

// ---- text: drawn once from the hand-made letters, then cached ------------------------------------------------
const textCache = new Map<string, HTMLCanvasElement>();
/** Letters nobody has drawn a square version of fall back to a font. */
const SPARE = '12.295px "Jersey 15"';
/** `body` is plain lettering. `small` is the same with room round it for an outline, for words that sit over the world. `big` and `huge` are the same letters two and three times the size. */
export type Font = 'small' | 'body' | 'big' | 'huge';
const SIZE: Record<Font, number> = { small: 1, body: 1, big: 2, huge: 3 };
export function textImg(t: string, color: string, font: Font = 'small', outline = '#1a1420'): HTMLCanvasElement {
  const k = font + color + outline + '|' + t;
  const hit = textCache.get(k);
  if (hit) return hit;
  if (textCache.size > 500) textCache.clear();
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true })!, L = lay(t), z = SIZE[font];
  if (!L) {
    x.font = SPARE; const w = Math.ceil(x.measureText(t).width) + 4, h = 18; c.width = w; c.height = h; x.font = SPARE; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; x.fillText(t, 2, 13);
    const a = x.getImageData(0, 0, w, h).data, on: [number, number][] = []; for (let i = 0; i < w * h; i++) if (a[i * 4 + 3]! > 120) on.push([i % w, Math.floor(i / w)]);
    x.clearRect(0, 0, w, h); if (outline) { x.fillStyle = outline; for (const [p, q] of on) x.fillRect(p - 1, q - 1, 3, 3); } x.fillStyle = color; for (const [p, q] of on) x.fillRect(p, q, 1, 1);
    textCache.set(k, c); return c;
  }
  c.width = (L.w + 4) * z; c.height = 13 * z;
  if (outline) { x.fillStyle = outline; for (const [p, q] of L.on) x.fillRect((p + 2) * z - 1, (q + 2) * z - 1, z + 2, z + 2); }
  x.fillStyle = color; for (const [p, q] of L.on) x.fillRect((p + 2) * z, (q + 2) * z, z, z);
  textCache.set(k, c);
  return c;
}
/** `y` is the line the letters stand on. */
export function text(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, color = '#fff', o: { font?: Font; align?: 'l' | 'c' | 'r'; outline?: string; alpha?: number; scale?: number } = {}): void {
  const i = textImg(t, color, o.font, o.outline ?? '#1a1420'), s = o.scale ?? 1, w = i.width * s;
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  ctx.drawImage(i, Math.round(x - (o.align === 'c' ? w / 2 : o.align === 'r' ? w : 0)), Math.round(y - 9 * s * SIZE[o.font ?? 'small']), Math.round(w), Math.round(i.height * s));
  if (o.alpha !== undefined) ctx.globalAlpha = 1;
}

// ---- view ------------------------------------------------------------------------------------
export interface View { w: number; h: number; scale: number; css: number }
/** Bigger windows show more world, not bigger pixels. Always a whole number of device pixels per game pixel. */
/** Whole-number scale for this screen. A small room may be drawn bigger, as long as all of it still fits. */
export function viewFor(cssW: number, cssH: number, dpr: number, room?: { w: number; h: number }): View {
  const short = Math.min(cssW, cssH), target = Math.max(286, Math.min(430, 190 + short * 0.31));
  const scale = Math.max(1, Math.round((short * dpr) / target), room ? Math.floor(Math.min((cssW * dpr) / (room.w + 4), (cssH * dpr) / (room.h + 4))) : 1);
  return { w: Math.ceil((cssW * dpr) / scale), h: Math.ceil((cssH * dpr) / scale), scale, css: scale / dpr };
}
